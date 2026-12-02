// Acompañamiento gratis por correo (28 nov, Noza: «dale a todo, incluye las 3 etapas»).
// Embarazo: un correo por semana según su semana. Bebé: 8 correos los primeros 3 meses y uno al mes hasta el año, según la
// fecha de nacimiento. Menopausia: 8 temas, uno por semana, empezando por el que elige.
// Alta: POST /serie (con su permiso expreso: la semana o la fecha de nacimiento son datos de salud). El primer correo sale al
// momento; los siguientes, con el cron (pasada de los :15). Baja en un clic desde cada correo: se borra la fila.
// D1 (tabla serie): correo cifrado (u) y su hash (h), etapa, dato (ref), fecha de referencia (anchor), siguiente correo (idx,
// next_at) y correo único del día siguiente (intro_at: 0 = alta anterior o etapa cerrada, >0 = programado, -1 = cerrado).
// Se borra 60 días después del último correo. SERIES (variable): etapas que ya envían; las demás guardan el alta y
// mandan solo la bienvenida (la menopausia, hasta que la revise Gonzalo).
import { SERIE } from './serie-data.js';

const DAY = 86400000;
const WEEK = 7 * DAY;
const WORKER_URL = 'https://hera-consultas.tempcheck-app.workers.dev';
const WEB = 'https://hera-gine.com';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ETAPAS = {
  embarazo: { name: 'Embarazo', team: 'Marina y Gonzalo', faces: ['marina', 'gineco'], firma: 'Marina, matrona, y Gonzalo, ginecólogo' },
  bebe: { name: 'Bebé', team: 'Lucía y Marina', faces: ['lucia', 'marina'], firma: 'Lucía, pediatra, y Marina, matrona' },
  menopausia: { name: 'Menopausia', team: 'Gonzalo', faces: ['gonzalo'], firma: 'Gonzalo, ginecólogo' },
  fertilidad: { name: 'Buscando embarazo', team: 'Gonzalo', faces: ['gonzalo'], firma: 'Gonzalo, ginecólogo' },
  ninos: { name: 'Niños', team: 'Lucía', faces: ['lucia'], firma: 'Lucía, pediatra' }, // BORRADOR (2 dic): sin activar en SERIES hasta que lo revise Lucía
};
export const MENO_KEYS = SERIE.menopausia.map((t) => t.key);
// Etapas por temas (un tema por semana, empezando por el que elige): menopausia y buscando embarazo (29 nov)
// Niños: ref = la edad (n1 = 1 a 3 años, n3 = 3 a 6, n6 = 6 a 10, n10 = 10 a 14); recibe los 6 temas de esa edad, uno por semana
export const NINOS_BANDS = ['n1', 'n3', 'n6', 'n10'];
export const TOPICS = { menopausia: MENO_KEYS, fertilidad: SERIE.fertilidad.map((t) => t.key), ninos: NINOS_BANDS };
const enabled = (env, etapa) => String(env.SERIES ?? 'embarazo,bebe,menopausia,fertilidad').split(',').map((s) => s.trim()).includes(etapa);

/** Lista de correos de cada alta, con cuándo toca cada uno */
export function stepsFor(row) {
  if (row.etapa === 'embarazo') return SERIE.embarazo.map((s) => ({ ...s, due: row.anchor + s.w * WEEK }));
  if (row.etapa === 'bebe') return SERIE.bebe.map((s) => ({ ...s, due: row.anchor + s.day * DAY }));
  if (row.etapa === 'ninos') { const band = NINOS_BANDS.includes(row.ref) ? row.ref : 'n3'; return SERIE.ninos.filter((t) => t.band === band).map((t, i) => ({ ...t, due: row.anchor + i * WEEK })); }
  const keys = TOPICS[row.etapa] || MENO_KEYS; const list = SERIE[row.etapa] || SERIE.menopausia;
  const first = keys.includes(row.ref) ? row.ref : keys[0];
  const order = [first, ...keys.filter((k) => k !== first)];
  return order.map((k, i) => ({ ...list.find((t) => t.key === k), due: row.anchor + i * WEEK }));
}
/** El correo que toca ahora: el último cuya fecha ya ha llegado (embarazo y bebé); en menopausia, por orden */
const currentIdx = (steps, now) => { let i = 0; steps.forEach((s, j) => { if (s.due <= now) i = j; }); return i; };
/** A las 9:00 de Madrid (aprox., 8:00 UTC) del día que toca; nunca antes de ahora */
const at9 = (due, now) => Math.max(now, Math.floor(due / DAY) * DAY + 8 * 3600000);
/** 09:00 reales del día natural siguiente en Madrid, con horario de verano */
export function nextMadrid9(now = Date.now()) {
  const parts = (ts) => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
  const p = parts(now);
  const next = new Date(Date.UTC(+p.year, +p.month - 1, +p.day) + DAY);
  const y = next.getUTCFullYear(), m = next.getUTCMonth() + 1, d = next.getUTCDate();
  const guess = Date.UTC(y, m - 1, d, 9);
  const q = parts(guess);
  const hm = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(guess));
  const [hh, mm] = hm.split(':').map(Number);
  return guess - (Date.UTC(+q.year, +q.month - 1, +q.day, hh, mm) - guess);
}

// Correo único del día siguiente (1 dic, Noza: «dale»): el texto aprobado en el borrador visual v2, sin tabla de precios.
const INTRO = {
  embarazo: {
    subject: 'Quién te escribe cada semana: Marina y Gonzalo',
    eyebrow: 'Embarazo · gratis en tu correo',
    intro: 'Ayer te apuntaste a los correos de tu embarazo. Detrás no hay un robot: te escriben Marina Fernández, matrona de atención primaria, y Gonzalo Nozaleda, ginecólogo del Hospital Gregorio Marañón. Llevan más de 15 años cada uno acompañando embarazos, partos y pospartos.',
    people: [['marina', 'Marina Fernández', 'Matrona · Atención primaria'], ['gonzalo', 'Gonzalo Nozaleda', 'Ginecólogo · Hospital Gregorio Marañón']],
    series: 'Cada semana te contamos qué le pasa a tu bebé, qué es normal en ti y qué pruebas tocan. Es gratis y lo seguirá siendo.',
    ctaBody: 'Tus dudas por WhatsApp o correo, respondidas por Marina y Gonzalo en menos de 24 h. Planes desde 49 € los 3 meses.',
    ctaNote: '¿Solo una duda? Desde 5 €.',
    quiet: 'No tienes que hacer nada para seguir recibiendo los correos de tu semana: si no necesitas nada más, no hagas nada.',
    team: 'Marina y Gonzalo',
    reason: 'te apuntaste a los correos de Embarazo en hera-gine.com',
  },
  bebe: {
    subject: 'Quién te escribe cada semana: Lucía y Marina',
    eyebrow: 'Tu bebé · gratis en tu correo',
    intro: 'Ayer te apuntaste a los correos de tu bebé. Te escriben Lucía Carrascón, pediatra del Hospital Gregorio Marañón, y Marina Fernández, matrona de atención primaria. Llevan más de 15 años cada una acompañando bebés, lactancias y pospartos.',
    people: [['lucia', 'Lucía Carrascón', 'Pediatra · Hospital Gregorio Marañón'], ['marina', 'Marina Fernández', 'Matrona · Atención primaria']],
    series: 'Cada semana, durante los primeros 3 meses, y luego una vez al mes hasta su primer año: qué hace, qué es normal y cuándo hay que consultar. Es gratis y lo seguirá siendo.',
    ctaBody: 'Tus dudas por WhatsApp o correo, respondidas por Lucía y Marina en menos de 24 h. Planes desde 49 € los 3 meses.',
    ctaNote: '¿Solo una duda? Desde 5 €. ¿Lactancia? Desde 99 €.',
    quiet: 'No tienes que hacer nada para seguir recibiendo los correos de tu bebé: si no necesitas nada más, no hagas nada.',
    team: 'Lucía y Marina',
    reason: 'te apuntaste a los correos de Bebé en hera-gine.com',
  },
  menopausia: {
    subject: 'Quién te escribe cada semana: Gonzalo',
    eyebrow: 'Menopausia · gratis en tu correo',
    intro: 'Ayer te apuntaste a los correos de menopausia. Te escribe Gonzalo Nozaleda, ginecólogo del Hospital Gregorio Marañón. Lleva más de 15 años acompañando esta etapa y ha elegido los temas que te vamos a mandar.',
    people: [['gonzalo', 'Gonzalo Nozaleda', 'Ginecólogo · Hospital Gregorio Marañón']],
    series: 'Durante 8 semanas, un correo a la semana: sofocos, sueño, regla, ánimo, huesos, intimidad, tratamientos y tu revisión. Empezamos por el tema que elegiste. Es gratis y lo seguirá siendo.',
    ctaBody: 'Tus dudas por WhatsApp o correo, respondidas por Gonzalo en menos de 24 h. Planes desde 49 € los 3 meses.',
    ctaNote: '¿Solo una duda? Desde 5 €.',
    quiet: 'No tienes que hacer nada para seguir recibiendo los correos de tu menopausia: si no necesitas nada más, no hagas nada.',
    team: 'Gonzalo',
    reason: 'te apuntaste a los correos de Menopausia en hera-gine.com',
  },
};
const INTRO_CTA = `${WEB}/consultas/#acompanamiento`;

const PHOTO = { marina: 'marina', gineco: 'gonzalo', gonzalo: 'gonzalo', lucia: 'lucia' };
const withVia = (url, etapa) => { const [base, hash] = url.split('#'); return `${base}${base.includes('?') ? '&' : '?'}via=serie_${etapa === 'menopausia' ? 'meno' : etapa === 'fertilidad' ? 'fert' : etapa}${hash ? `#${hash}` : ''}`; };

function offerBox(kind, etapa) {
  const O = {
    gineco: etapa === 'menopausia'
      ? ['¿Quieres contarle tus síntomas a Gonzalo?', 'Escríbele: si es algo rápido te responde gratis; la respuesta completa, 5 €. En menos de 24 h.', 'Preguntar a Gonzalo', '/#preguntar-gineco']
      : etapa === 'fertilidad'
      ? ['¿Tienes una duda tuya o unos resultados?', 'Escríbele a Gonzalo: si es algo rápido te responde gratis; la respuesta completa, 5 €. En menos de 24 h.', 'Preguntar a Gonzalo', '/#preguntar-gineco']
      : ['¿Te dan los resultados y quieres entenderlos?', 'Escríbele a Gonzalo lo que pone: si es algo rápido te responde gratis; la respuesta completa, 5 €. En menos de 24 h.', 'Preguntar a Gonzalo', '/#preguntar-gineco'],
    matrona: ['¿Tienes una duda de esta semana?', 'Escríbele a Marina, matrona: si es algo rápido te responde gratis; la respuesta completa, 5 €. En menos de 24 h.', 'Preguntar a Marina', '/#preguntar-matrona'],
    pediatra: [etapa === 'ninos' ? '¿Una duda con tu hijo?' : '¿Una duda con tu bebé?', 'Escríbele a Lucía, pediatra: si es algo rápido te responde gratis; la respuesta completa, 5 €. En menos de 24 h.', 'Preguntar a Lucía', '/#preguntar-pediatra'],
    plan: ['¿Quieres que te acompañe una profesional?', `Tus dudas sin límite por WhatsApp o correo con ${ETAPAS[etapa].team}, respuesta en menos de 24 h. 49 € los 3 meses; te escribimos para conocer tu caso antes de cobrar nada.`, 'Quiero que me acompañen', `/consultas/?etapa=${etapa}#seguimiento`],
    parto: ['Prepara el parto con Marina', 'Una videollamada de 30 minutos para resolver tus dudas del parto y la vuelta a casa: 55 €.', 'Reservar la videollamada', '/videollamada/#reservar-matrona'],
    bebe: ['Cuando nazca, seguimos contigo', 'Apúntate a «Bebé» y te escribiremos cada semana los primeros 3 meses, y luego una vez al mes.', 'Apuntarme a Bebé', '/?etapa=bebe'],
  }[kind];
  if (!O) return { html: '', text: '' };
  const url = withVia(WEB + O[3], etapa);
  return {
    html: `<div style="background:#F6E0E2;border-radius:12px;padding:14px 16px;margin:18px 0"><div style="font-family:Georgia,serif;font-size:19px;color:#45574C;margin-bottom:4px">${esc(O[0])}</div><div style="font-size:14.5px;color:#2F3631">${esc(O[1])}</div><a href="${url}" style="display:inline-block;margin-top:10px;background:#45574C;color:#ffffff;text-decoration:none;font-weight:600;border-radius:8px;padding:10px 16px;font-size:14.5px">${esc(O[2])}</a></div>`,
    text: `${O[0]} ${O[1]} ${url}`,
  };
}

const urgency = (etapa) => etapa === 'ninos'
  ? 'Si a tu hijo le cuesta respirar, está muy decaído o le cuesta despertarse, tiene manchas en la piel que no desaparecen al estirarla o convulsiones, ve a urgencias o llama al 112.'
  : etapa === 'bebe'
  ? 'Si tu bebé tiene menos de 3 meses y fiebre de 38 °C o más, le cuesta respirar o está muy decaído, ve a urgencias o llama al 112.'
  : etapa === 'embarazo'
  ? 'Si sangras, pierdes líquido, tienes un dolor fuerte o notas que el bebé se mueve menos, ve a urgencias o llama al 112.'
  : 'Si tienes un síntoma fuerte o que te preocupa, consulta o llama al 112 si es urgente.';
const footFor = (etapa, unsub, reason = 'te apuntaste en hera-gine.com', extra = '') => `<p style="font-size:12px;color:#8A8A8E;margin-top:22px;border-top:1px solid #E5E1D8;padding-top:12px">${urgency(etapa)} Esta información es general y no sustituye la valoración de un profesional.${extra ? ` ${extra}` : ''}<br>Recibes este correo porque ${reason}. ${etapa === 'embarazo' ? 'Si tu semana no es esta, responde con la correcta. ' : ''}<a href="${unsub}" style="color:#45574C">Darme de baja</a></p>`;
const footText = (etapa, unsub, reason = 'te apuntaste en hera-gine.com', extra = '') => `${urgency(etapa)} Esta información es general y no sustituye la valoración de un profesional.${extra ? ` ${extra}` : ''} Recibes este correo porque ${reason}. Darme de baja: ${unsub}`;

/** Correo de un paso de la serie. first: es el primero (lleva la bienvenida). gated: etapa aún sin envíos (solo bienvenida) */
export function serieEmail(etapa, step, { first = false, gated = false, unsub, ref } = {}) {
  const E = ETAPAS[etapa];
  const H = (t) => `<div style="font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;color:#6E6C67;font-weight:600;margin:18px 0 6px">${esc(t)}</div>`;
  const list = (items) => `<ul style="margin:0 0 6px;padding-left:20px">${items.map((x) => `<li style="margin-bottom:5px">${esc(x)}</li>`).join('')}</ul>`;
  const faces = E.faces.map((f) => `<img src="${WEB}/portada/equipo/${PHOTO[f]}.jpg?v=3" alt="" width="36" height="36" style="border-radius:50%;vertical-align:middle;margin-right:4px">`).join('');
  const footer = footFor(etapa, unsub);
  const welcome = {
    embarazo: `Desde hoy, cada semana te llegará un correo corto con lo que le pasa a tu bebé, lo que es normal en ti y lo que toca hacer. Si tienes una duda tuya, responde a cualquiera de estos correos.`,
    bebe: 'Desde hoy te escribiremos cada semana los primeros 3 meses, y luego una vez al mes hasta su primer año: qué hace, qué es normal y cuándo consultar. Si tienes una duda tuya, responde a cualquiera de estos correos.',
    fertilidad: 'Durante las próximas 8 semanas te llegará un correo a la semana sobre un tema: días fértiles, cuánto se tarda, cuándo consultar, pruebas, él también cuenta, hábitos y cómo llevarlo. Empezamos por lo que más te interesa. Si tienes una duda tuya, responde a cualquiera de estos correos.',
    menopausia: 'Durante las próximas 8 semanas te llegará un correo a la semana sobre un tema: sofocos, sueño, regla, ánimo, huesos, intimidad, tratamientos y tu revisión. Empezamos por lo que más te preocupa. Si tienes una duda tuya, responde a cualquiera de estos correos.',
    ninos: 'Durante las próximas 6 semanas te llegará un correo a la semana con lo más importante para la edad de tu hijo: comida, sueño, desarrollo, salud y cuándo consultar. Si tienes una duda tuya, responde a cualquiera de estos correos y te contesta Lucía.',
  }[etapa];
  if (gated) {
    const subject = `Te has apuntado a Hera · ${E.name}`;
    const html = `<div style="background:#FAF9F4;padding:24px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631;font-size:15px;line-height:1.55"><div style="max-width:520px;margin:0 auto"><img src="https://hera-gine.com/app/brand/hera-logo-correo.png" alt="Hera" width="120" height="33" style="display:block;border:0;width:120px;height:33px;margin-bottom:18px"><div style="font-family:Georgia,serif;font-size:24px;color:#45574C;line-height:1.2;margin-bottom:10px">Ya estás dentro</div><p>${esc(welcome)}</p><p>Tu primer correo te llegará en los próximos días.</p><p style="margin-top:16px">${faces} <span style="color:#6E6C67;font-size:13.5px">${esc(E.firma)}, de Hera</span></p>${footer}</div></div>`;
    return { subject, html, text: `${welcome}\n\nTu primer correo te llegará en los próximos días.\n\n${E.firma}, de Hera\n\nDarme de baja: ${unsub}` };
  }
  const toca = etapa === 'embarazo' ? (first ? step.tocaAll : step.toca) || [] : [];
  const offer = offerBox(step.offer, etapa);
  const soft = step.offer !== 'plan' && step.offer !== 'bebe' ? `<p style="font-size:14px;color:#4F4E49">¿Prefieres que te acompañe una profesional, con tus dudas sin límite? <a href="${withVia(`${WEB}/consultas/?etapa=${etapa}#seguimiento`, etapa)}" style="color:#45574C;font-weight:600">Acompañamiento con ${esc(E.team)} · 49 € los 3 meses</a></p>` : '';
  const stats = step.stats ? `<table role="presentation" width="100%" cellspacing="6" cellpadding="0" style="margin:6px -6px 4px"><tr>${step.stats.map(([v, l]) => `<td style="background:#DCEBE4;border-radius:10px;padding:10px 6px;text-align:center"><div style="font-family:Georgia,serif;font-size:19px;color:#45574C">${esc(v)}</div><div style="font-size:11.5px;color:#6E6C67">${esc(l)}</div></td>`).join('')}</tr></table>` : '';
  const hi = first ? `<p style="background:#fff;border:1px solid #E5E1D8;border-radius:10px;padding:12px 14px;font-size:14.5px"><b>Bienvenida.</b> ${esc(welcome)}</p>` : '';
  const html = `<div style="background:#FAF9F4;padding:24px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631;font-size:15px;line-height:1.55"><div style="max-width:520px;margin:0 auto">
<img src="https://hera-gine.com/app/brand/hera-logo-correo.png" alt="Hera" width="120" height="33" style="display:block;border:0;width:120px;height:33px;margin-bottom:18px">${hi}
<div style="font-family:Georgia,serif;font-size:25px;color:#45574C;line-height:1.2;margin:4px 0 10px">${esc(step.title)}</div>
<p>${esc(step.intro)}</p>${stats}
${step.blocks.map((b) => H(b.h) + list(b.items)).join('')}
${toca.length ? H('Lo que toca') + toca.map((x) => `<p style="margin:0 0 8px"><b>${esc(x.t)}.</b> ${esc(x.p)}</p>`).join('') : ''}
${step.faq ? H('Duda frecuente') + `<p style="margin:0"><b>${esc(step.faq.q)}</b> ${esc(step.faq.a)}</p>` : ''}
${offer.html}${soft}
<p style="font-size:14px"><a href="${withVia(step.page, etapa)}" style="color:#45574C;font-weight:600">Leer más en Hera →</a></p>
<p style="margin-top:16px">${faces} <span style="color:#6E6C67;font-size:13.5px">${esc(E.firma)}, de Hera</span></p>${footer}</div></div>`;
  const tx = (b) => `${b.h.toUpperCase()}\n${b.items.map((x) => `· ${x}`).join('\n')}`;
  const text = [first ? `Bienvenida. ${welcome}` : '', step.title, step.intro, step.stats ? step.stats.map(([v, l]) => `${v} (${l})`).join(' · ') : '', ...step.blocks.map(tx),
    toca.length ? `LO QUE TOCA\n${toca.map((x) => `· ${x.t}. ${x.p}`).join('\n')}` : '', step.faq ? `DUDA FRECUENTE\n${step.faq.q} ${step.faq.a}` : '', offer.text,
    `Leer más: ${withVia(step.page, etapa)}`, `${E.firma}, de Hera`, `Darme de baja: ${unsub}`].filter(Boolean).join('\n\n');
  return { subject: step.subject, html, text };
}

/** Correo único del día siguiente: presenta al equipo y deja la opción de pago, sin tabla de precios */
export function introEmail(etapa, { unsub } = {}) {
  const I = INTRO[etapa];
  if (!I) return null;
  const people = I.people.map(([k, name, role]) => `<tr>
<td style="padding:6px 10px 6px 0;vertical-align:middle"><img src="${WEB}/portada/equipo/${PHOTO[k]}.jpg?v=3" alt="" width="40" height="40" style="border-radius:50%;display:block"></td>
<td style="padding:6px 0;vertical-align:middle;font-size:14px;line-height:1.35"><b>${esc(name)}</b><br><span style="color:#6E6C67">${esc(role)}</span></td>
</tr>`).join('');
  const extra = 'Si algo no va bien, llama al 112 o acude a tu centro de salud.';
  const html = `<div style="background:#FAF9F4;padding:24px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631;font-size:15px;line-height:1.55">
<div style="max-width:520px;margin:0 auto">
<div style="font-family:Georgia,serif;font-size:28px;color:#45574C;margin-bottom:18px">Hera</div>
<p style="font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;color:#6E6C67;font-weight:600;margin:0 0 6px">${esc(I.eyebrow)}</p>
<div style="font-family:Georgia,serif;font-size:25px;color:#45574C;line-height:1.2;margin:0 0 10px">Quién te escribe cada semana</div>
<p>${esc(I.intro)}</p>
<table role="presentation" style="border-collapse:collapse;margin:14px 0 4px">${people}</table>
<p style="margin-top:12px">${esc(I.series)}</p>
<p style="margin:18px 0 4px;font-weight:600">Si algún día quieres algo más</p>
<div style="background:#F6E0E2;border-radius:12px;padding:16px;margin:10px 0 12px">
<div style="font-family:Georgia,serif;font-size:20px;color:#45574C;line-height:1.25;margin-bottom:6px">¿Quieres un acompañamiento más personalizado?</div>
<div style="font-size:14px;color:#2F3631">${esc(I.ctaBody)}</div>
<div style="font-size:13px;color:#6E6C67;margin-top:4px">${esc(I.ctaNote)}</div>
<a href="${INTRO_CTA}" style="display:inline-block;margin-top:12px;background:#45574C;color:#ffffff;text-decoration:none;font-weight:600;border-radius:8px;padding:10px 16px;font-size:14.5px">Ver planes y precios</a>
</div>
<p style="font-size:14px;color:#4F4E49;margin-top:16px">${esc(I.quiet)}</p>
<p style="margin-top:18px">Un abrazo,<br><b>${esc(I.team)}</b>, de Hera</p>
${footFor(etapa, unsub, I.reason, extra)}
</div></div>`;
  const text = [
    'Hera', I.eyebrow, 'Quién te escribe cada semana', I.intro,
    ...I.people.map(([, name, role]) => `${name} — ${role}`),
    I.series, 'Si algún día quieres algo más', '¿Quieres un acompañamiento más personalizado?',
    I.ctaBody, I.ctaNote, `Ver planes y precios: ${INTRO_CTA}`, I.quiet,
    `Un abrazo, ${I.team}, de Hera`, footText(etapa, unsub, I.reason, extra),
  ].join('\n\n');
  return { subject: I.subject, html, text };
}

async function sig(env, hmac, id) { return (await hmac(env.HASH_SALT, `serie:${id}`)).slice(0, 16); }
const unsubUrl = async (env, hmac, id) => `${WORKER_URL}/serie/baja?i=${id}&s=${await sig(env, hmac, id)}`;

/** Envía el correo idx de una fila y devuelve la fila actualizada (o null si no se pudo) */
async function sendStep(env, deps, row, idx, first) {
  const steps = stepsFor(row);
  const to = await deps.openEmail(env, row.u);
  if (!to) return null;
  const unsub = await unsubUrl(env, deps.hmac, row.id);
  const gated = !enabled(env, row.etapa);
  const mail = serieEmail(row.etapa, steps[idx], { first, gated, unsub });
  const sent = await deps.sendMail(env, { to, replyTo: 'contacto@hera-gine.com', ...mail });
  if (!sent) return null;
  // Copia de cada correo para el equipo (Noza, 2 dic), en un correo aparte y sin el enlace de baja (pulsarlo daría de baja a la usuaria)
  if (env.COPY_TO && String(env.COPY_TO).toLowerCase() !== String(to).toLowerCase()) {
    const off = (x) => String(x || '').split(unsub).join('https://hera-gine.com/');
    const note = `Copia para el equipo del correo que acaba de recibir ${to} (acompañamiento de ${row.etapa}). El enlace de baja está desactivado en esta copia.`;
    await deps.sendMail(env, { to: env.COPY_TO, replyTo: 'contacto@hera-gine.com', subject: `Copia · ${mail.subject}`, html: `<p style="font:13px -apple-system,sans-serif;color:#6E6C67;background:#F0EDE6;padding:8px 12px;border-radius:8px">${note.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>${off(mail.html)}`, text: `${note}\n\n${off(mail.text)}` }).catch(() => null);
  }
  const now = Date.now();
  if (gated) return { ...row, idx, next_at: now, last_ts: now }; // aún sin envíos: se queda esperando a que se active
  const next = idx + 1;
  return { ...row, idx: next, next_at: next < steps.length ? at9(steps[next].due, now) : null, last_ts: now };
}
const save = (env, r) => env.DB.prepare('UPDATE serie SET idx = ?1, next_at = ?2, last_ts = ?3 WHERE id = ?4').bind(r.idx, r.next_at, r.last_ts, r.id).run();

/** POST /serie */
export async function handleSerie(env, body, deps) {
  const etapa = ETAPAS[body.etapa] ? body.etapa : '';
  if (!etapa) return { status: 400, body: { error: 'bad_etapa' } };
  const norm = deps.normalizeEmail(body.email);
  if (!norm) return { status: 400, body: { error: 'bad_email' } };
  if (body.consent !== true) return { status: 400, body: { error: 'consent' } };
  const now = Date.now();
  let ref = '', anchor = now;
  if (etapa === 'embarazo') {
    const w = Math.round(Number(body.ref));
    if (!Number.isFinite(w) || w < 1 || w > 42) return { status: 400, body: { error: 'bad_ref' } };
    const ww = Math.min(40, Math.max(4, w)); ref = String(ww); anchor = now - ww * WEEK;
  } else if (etapa === 'bebe') {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(body.ref || ''));
    const t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
    if (!Number.isFinite(t) || t > now + DAY) return { status: 400, body: { error: 'bad_ref' } };
    if (now - t > 380 * DAY) return { status: 400, body: { error: 'too_old' } };
    ref = m[0]; anchor = t;
  } else {
    ref = TOPICS[etapa].includes(body.ref) ? body.ref : TOPICS[etapa][0];
  }
  const h = (await deps.hmac(env.HASH_SALT, `${etapa}:${norm}`)).slice(0, 24);
  const id = [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 14);
  const src0 = body.src === 'ads' ? `anuncio${body.camp ? `:${String(body.camp).slice(0, 24)}` : ''}` : /^[a-z0-9_]{1,20}$/.test(String(body.via || '')) ? `via:${body.via}` : '';
  const from = /^(portada|guia:[a-z0-9-]{1,60}|semana:\d{1,2}|bebe:\d{1,2}|menopausia|fertilidad)$/.test(String(body.from || '')) ? body.from : '';
  const src = [src0, from].filter(Boolean).join(' · ');
  const row = { id, ts: now, etapa, h, u: await deps.sealEmail(env, norm), ref, anchor, idx: 0, next_at: now, last_ts: null, src, intro_at: enabled(env, etapa) ? nextMadrid9(now) : 0 };
  const r = await env.DB.prepare('INSERT OR IGNORE INTO serie (id, ts, etapa, h, u, ref, anchor, idx, next_at, last_ts, src, intro_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)')
    .bind(row.id, row.ts, row.etapa, row.h, row.u, row.ref, row.anchor, row.idx, row.next_at, row.last_ts, row.src, row.intro_at).run();
  if ((r?.meta?.changes ?? 1) === 0) return { status: 200, body: { ok: true, ya: true } };
  const steps = stepsFor(row);
  const upd = await sendStep(env, deps, row, TOPICS[etapa] ? 0 : currentIdx(steps, now), true);
  if (upd) await save(env, upd);
  await deps.bump(env, `serie_alta:${etapa}`);
  const what = etapa === 'embarazo' ? `semana ${ref}` : etapa === 'bebe' ? `bebé de ${Math.max(0, Math.floor((now - anchor) / WEEK))} semanas` : `empieza por ${SERIE[etapa].find((t) => t.key === ref)?.label || ref}`;
  if (deps.notify) await deps.notify(env, `Alta gratis · ${ETAPAS[etapa].name} · ${what} · ${norm}`, `Alguien se ha apuntado al acompañamiento gratis por correo: ${ETAPAS[etapa].name} (${what}).\n\nCorreo: ${norm}${src ? `\nOrigen: ${src}` : ''}\n\n${enabled(env, etapa) ? 'Ya le ha llegado su primer correo.' : 'Esta etapa aún no envía: le ha llegado solo la bienvenida.'}\n\nEstá en el panel, en «Acompañamiento gratis».`);
  return { status: 200, body: { ok: true } };
}

/** Cron: envía los correos que tocan y borra las altas terminadas hace más de 60 días */
export async function sendSerieDue(env, deps, now = Date.now()) {
  let n = 0;
  // Correo único del día siguiente: no se manda a quien ya reservó o pagó, y solo a etapas con serie activa.
  const intros = (await env.DB.prepare('SELECT * FROM serie WHERE intro_at > 0 AND intro_at <= ?1 ORDER BY intro_at LIMIT 40').bind(now).all()).results || [];
  for (const row of intros) {
    if (!enabled(env, row.etapa) || !INTRO[row.etapa]) continue;
    const to = await deps.openEmail(env, row.u);
    if (!to) continue;
    const close = () => env.DB.prepare('UPDATE serie SET intro_at = -1 WHERE id = ?1').bind(row.id).run();
    const norm = deps.normalizeEmail ? deps.normalizeEmail(to) || to : to;
    const full = await deps.hmac(env.HASH_SALT, norm); // pagos y reservas usan la misma huella del correo
    const paid = await env.DB.prepare('SELECT 1 FROM pagos WHERE h = ?1 LIMIT 1').bind(full).first();
    const booked = await env.DB.prepare('SELECT 1 FROM reservas WHERE h = ?1 LIMIT 1').bind(full.slice(0, 24)).first();
    if (paid || booked) { await close(); continue; }
    const unsub = await unsubUrl(env, deps.hmac, row.id);
    const mail = introEmail(row.etapa, { unsub });
    const sent = await deps.sendMail(env, { to, replyTo: 'contacto@hera-gine.com', ...mail });
    if (sent) { n++; await deps.bump(env, `serie_intro:${row.etapa}`); await close(); }
  }
  const rows = (await env.DB.prepare('SELECT * FROM serie WHERE next_at IS NOT NULL AND next_at <= ?1 ORDER BY next_at LIMIT 40').bind(now).all()).results || [];
  for (const row of rows) {
    if (!enabled(env, row.etapa)) continue;
    const steps = stepsFor(row);
    // Si estuvo parada (etapa sin envíos o fallo), salta al correo que toca ahora en vez de mandar los atrasados
    let idx = row.idx;
    if (!TOPICS[row.etapa]) idx = Math.max(idx, currentIdx(steps, now));
    if (idx >= steps.length) { await save(env, { ...row, next_at: null, last_ts: row.last_ts || now }); continue; }
    const upd = await sendStep(env, deps, row, idx, row.last_ts == null || (row.idx === idx && row.next_at === row.last_ts));
    if (upd) { await save(env, upd); n++; await deps.bump(env, `serie_envio:${row.etapa}`); }
  }
  await env.DB.prepare('DELETE FROM serie WHERE next_at IS NULL AND last_ts < ?1').bind(now - 60 * DAY).run().catch(() => {});
  return n;
}

/** GET (confirmar) y POST (borrar) /serie/baja */
export async function handleSerieBaja(env, request, url, deps) {
  const page = (h, p) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Hera</title><body style="font:16px/1.5 -apple-system,system-ui,sans-serif;max-width:32em;margin:40px auto;padding:0 18px;color:#2F3631;background:#FAF9F4"><h1 style="font:400 26px Georgia,serif;color:#45574C">${h}</h1>${p}</body>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' } });
  const id = String(url.searchParams.get('i') || '').slice(0, 20), s = String(url.searchParams.get('s') || '');
  if (!id || s !== (await sig(env, deps.hmac, id))) return page('Enlace no válido', '<p>Si quieres darte de baja, responde a cualquiera de nuestros correos con «baja».</p>');
  if (request.method === 'POST') {
    await env.DB.prepare('DELETE FROM serie WHERE id = ?1').bind(id).run();
    await deps.bump(env, 'serie_baja');
    return page('Te has dado de baja', '<p>No te volveremos a escribir y hemos borrado tus datos de esta serie.</p><p><a href="https://hera-gine.com" style="color:#45574C;font-weight:600">Volver a Hera</a></p>');
  }
  return page('¿Darte de baja?', `<p>Dejarás de recibir los correos de acompañamiento y borraremos tus datos de esta serie.</p><form method="post"><button style="font:600 16px -apple-system,sans-serif;background:#45574C;color:#fff;border:0;border-radius:8px;padding:12px 18px;cursor:pointer">Sí, darme de baja</button></form>`);
}

/** Tarjeta del panel */
export async function serieCard(env, openEmail, madrid) {
  let rows = [];
  try { rows = (await env.DB.prepare('SELECT id, ts, etapa, u, ref, idx, next_at, src, intro_at FROM serie ORDER BY ts DESC LIMIT 300').bind().all()).results || []; } catch { return ''; }
  rows = rows.filter((r) => ETAPAS[r.etapa] && Number.isFinite(r.ts));
  const by = (e) => rows.filter((r) => r.etapa === e).length;
  const label = (r) => (r.etapa === 'embarazo' ? `semana ${esc(r.ref)}` : r.etapa === 'bebe' ? `nació ${esc(r.ref)}` : esc((SERIE[r.etapa] || []).find((t) => t.key === r.ref)?.label || r.ref));
  const last = await Promise.all(rows.slice(0, 25).map(async (r) => `<tr><td>${madrid(r.ts, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${ETAPAS[r.etapa]?.name || esc(r.etapa)} · ${label(r)}</td><td>${esc((await openEmail(env, r.u).catch(() => '')) || '—')}</td><td class="mute">${r.next_at ? `${r.idx} enviados` : 'terminada'}${r.src ? ` · ${esc(r.src)}` : ''}</td></tr>`));
  return `<div class="card" id="serie"><h2>Acompañamiento gratis por correo</h2><p class="mute" style="margin-bottom:8px">Apuntadas ahora: <b>${rows.length}</b> · Embarazo ${by('embarazo')} · Bebé ${by('bebe')} · Menopausia ${by('menopausia')} · Buscando embarazo ${by('fertilidad')}. Etapas que envían: ${esc(env.SERIES ?? 'embarazo,bebe,menopausia')}.</p>${last.length ? `<table>${last.join('')}</table>` : ''}<p class="mute" style="margin-top:6px">Correo del día siguiente: ${rows.filter((r) => r.intro_at === -1).length} enviados · ${rows.filter((r) => r.intro_at > 0).length} pendientes. Con su permiso expreso; baja en un clic; se borra 60 días después del último correo.</p></div>`;
}
