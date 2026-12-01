// Chat de la web (1 dic, Noza: «implementa con respuestas dummy de momento, para confirmar que todo OK antes de meter IA»).
// POST /chat: responde a una pregunta. Ahora SIN IA (CHAT_AI distinto de "1"): busca la guía de Hera que más se parece y
// devuelve su texto. Antes de responder, siempre: señales de alarma → urgencias; dosis, resultados o «mi caso» → profesional.
// POST /chat/correo: con su permiso, le manda la conversación y guarda 3 días (cifrado) lo justo para un seguimiento a los
// 2 días: su correo, la guía y la profesional. El texto de la conversación no se guarda en Hera.
// Límite: 30 preguntas al día por persona (huella diaria de IP y navegador), para evitar abusos.
import { GUIAS } from './chat-index.js';

const DAY = 86400000;
const WEB = 'https://hera-gine.com';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ');
export const PRO_NAME = { gineco: 'Gonzalo', matrona: 'Marina', pediatra: 'Lucía' };

// Señales de alarma: no se responde, se manda a urgencias. Pendiente de validar con las profesionales.
const ALARM = [
  /sangr\w*.*(dolor|duele|fuerte|mucho|abundante)|(dolor|duele).*(sangr)/, /no (se )?(mueve|noto que se mueve)|se mueve (menos|poco)/,
  /(perdid\w*|pierdo|rompi\w*|rotura).*(liquido|aguas)/, /convuls|desmay|inconscien|no respira|le cuesta respirar|morad[oa]|labios azules/,
  /(fiebre|38|39|40).*(recien nacido|\b[0-9] semanas?\b|menos de 3 meses|[12] mes)/, /(recien nacido|\b[0-9] semanas?\b|\b1[0-2] semanas\b|menos de 3 meses|\b[12] mes(es)?\b).*(fiebre|38|39|40)/, /dolor (de cabeza )?(muy )?fuerte.*(vista|veo|luces)|vision borrosa/,
  /(suicid|quitarme la vida|hacerme dano|no quiero vivir)/, /(embarazad|semanas? de embarazo|estoy de \d+ semanas).*dolor (muy )?(fuerte|intenso|insoportable)|dolor (muy )?(fuerte|intenso|insoportable).*(embarazad|semanas? de embarazo)/,
];
// Temas que no se responden de forma automática: pasan a la profesional
const OUTSIDE = /\b(dosis|mg|miligram|ibuprofeno|paracetamol|nolotil|antibiotic|amoxicilin|medicament|pastillas? (para|de) (?!del dia)|cuanto (tomo|le doy)|resultad|analitica|valores|me ha salido|informe|ecografia (dice|pone)|es grave|que tengo|diagnostic)/;
const STOP = new Set('de la el en y a que es se un una los las lo por con para mi me si no al del como mas pero ya o le su sus cuando cual puedo puede hay tengo estoy esta este esto eso ser son muy tan desde hace'.split(' '));
const words = (s) => norm(s).split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

function suggestPro(q, guide) {
  const t = norm(q);
  if (/dosis|mg\b|ibuprofeno|paracetamol|antibiotic|medicament|pastilla|resultad|analitica/.test(t) && !/bebe|hij[oa]/.test(t)) return 'gineco';
  if (/bebe|recien nacido|hij[oa]|pediatr|fiebre|caca|vomit|colic|dientes|papilla/.test(t) && !/embaraz|lactancia|pecho|teta/.test(t)) return 'pediatra';
  if (/embaraz|parto|matrona|lactancia|pecho|teta|posparto|puntos|contracc|semanas? de/.test(t)) return 'matrona';
  return guide?.pro || 'gineco';
}

/** La guía (y la pregunta frecuente) que más se parece a la pregunta; null si no hay ninguna clara */
export function bestGuide(q, from = '') {
  const qw = new Set(words(q));
  if (!qw.size) return null;
  let best = null;
  for (const g of GUIAS) {
    const tw = words(`${g.title} ${g.title}`), bw = new Set(words(`${g.text} ${g.qa.map(([a, b]) => `${a} ${b}`).join(' ')}`));
    let s = 0;
    for (const w of qw) { if (tw.includes(w)) s += 3; else if (bw.has(w)) s += 1; }
    if (from === `guia:${g.slug}`) s += 1.5; // la guía en la que está, si empata
    if (!best || s > best.s) best = { g, s };
  }
  if (!best || best.s < Math.min(3, qw.size)) return null;
  // Dentro de la guía, la pregunta frecuente que más se parece
  let qa = null, qs = 0;
  for (const [a, b] of best.g.qa) { let s = 0; const aw = new Set(words(`${a} ${a} ${b}`)); for (const w of qw) if (aw.has(w)) s++; if (s > qs) { qs = s; qa = [a, b]; } }
  return { g: best.g, qa: qs >= 2 ? qa : null };
}

const firstSentences = (t, n = 2) => (String(t).match(/[^.!?]+[.!?]+/g) || [t]).slice(0, n).join(' ').trim();

/** Respuesta de prueba (sin IA). kind: answer | alarm | outside */
export function dummyAnswer(q, from = '') {
  const t = norm(q);
  if (ALARM.some((re) => re.test(t))) return { kind: 'alarm', text: 'Esto no puede esperar: ve a urgencias o llama al 112 ahora. Es algo que hay que ver en el momento y no podemos responder por aquí.', source: null, pro: suggestPro(q) };
  const hit = bestGuide(q, from);
  if (OUTSIDE.test(t) || !hit) {
    const pro = suggestPro(q, hit?.g);
    return { kind: 'outside', text: OUTSIDE.test(t) ? `Sobre medicamentos, dosis, resultados o tu caso concreto no respondemos de forma automática: depende de ti y de tu situación. Pregúntaselo a ${PRO_NAME[pro]} o a tu médico.` : `No lo tenemos en las guías de Hera, así que no queremos inventarlo. Pregúntaselo a ${PRO_NAME[pro]}: te responde por escrito.`, source: null, pro };
  }
  const text = hit.qa ? hit.qa[1] : firstSentences(hit.g.text, 3);
  return { kind: 'answer', text, source: { title: hit.g.title, url: hit.g.url }, pro: suggestPro(q, hit.g) };
}

/** Las k guías que más se parecen (para dar contexto a la IA) */
export function topGuides(q, from = '', k = 3) {
  const qw = new Set(words(q));
  if (!qw.size) return [];
  return GUIAS.map((g) => {
    const tw = words(`${g.title} ${g.title}`), bw = new Set(words(`${g.text} ${g.qa.map(([a, b]) => `${a} ${b}`).join(' ')}`));
    let s = 0; for (const w of qw) { if (tw.includes(w)) s += 3; else if (bw.has(w)) s += 1; }
    if (from === `guia:${g.slug}`) s += 1.5;
    return { g, s };
  }).filter((x) => x.s >= Math.min(3, qw.size)).sort((a, b) => b.s - a.s).slice(0, k).map((x) => x.g);
}

// IA de Cloudflare (Workers AI, 1 dic, Noza): redacta la respuesta SOLO con el texto de las guías que le damos.
// Las reglas de antes (alarma, dosis/resultados, fuera de las guías) se aplican siempre antes; si la IA falla, tarda, se acaba
// lo gratis del día o dice que no está en las guías, plan B: el texto de la guía, marcado como beta.
export const AI_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const SYSTEM = `Eres el asistente de Hera, un servicio de salud de la mujer en España con un ginecólogo (Gonzalo), una matrona (Marina) y una pediatra (Lucía).
Respondes dudas usando SOLO el texto de las GUÍAS que te damos. Reglas:
- Si la respuesta no está en las guías, responde exactamente: NO_ESTA
- No diagnostiques, no des dosis de medicamentos ni interpretes resultados de pruebas.
- Castellano de España, claro y cercano, tuteando. Máximo 90 palabras. Sin listas largas, sin títulos, sin emojis.
- No digas que eres una IA ni menciones las guías por su nombre; no añadas saludos ni despedidas.
- Si algo puede ser urgente, di que acuda a urgencias o llame al 112.`;
async function aiAnswer(env, q, prev, from) {
  const ctx = topGuides(`${q} ${prev.map((x) => x.q).join(' ')}`, from, 3);
  if (!ctx.length) return null;
  const guides = ctx.map((g, i) => `[${i + 1}] ${g.title}\n${g.text}\n${g.qa.map(([a, b]) => `${a} ${b}`).join('\n')}`).join('\n\n').slice(0, 9000);
  const messages = [{ role: 'system', content: `${SYSTEM}\n\nGUÍAS:\n${guides}` }];
  for (const x of prev.slice(-2)) { messages.push({ role: 'user', content: x.q }); if (x.a) messages.push({ role: 'assistant', content: x.a }); }
  messages.push({ role: 'user', content: q });
  const run = env.AI.run(AI_MODEL, { messages, max_tokens: 300, temperature: 0.2 });
  const out = await Promise.race([run, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000))]);
  const text = String(out?.response || '').trim();
  if (!text || /NO_ESTA/.test(text)) return { no: true, g: ctx[0] };
  return { text: text.slice(0, 1200), g: ctx[0] };
}

/** POST /chat */
export async function handleChat(env, request, body, deps) {
  const q = String(body.q || '').trim().slice(0, 600);
  if (q.length < 3) return { status: 400, body: { error: 'empty' } };
  const team = body.t === 1;
  const ip = request.headers.get('cf-connecting-ip') || '';
  const day = deps.madridDay();
  const key = `chatq:${(await deps.hmac(env.HASH_SALT, `${day}:${ip}:${request.headers.get('user-agent') || ''}`)).slice(0, 20)}`;
  const n = Number(await env.KV.get(key)) || 0;
  if (n >= 30 && !team) return { status: 429, body: { error: 'limit' } };
  await env.KV.put(key, String(n + 1), { expirationTtl: 2 * 86400 });
  const from = /^(portada|pregunta|guia:[a-z0-9-]{1,60})$/.test(String(body.from || '')) ? body.from : '';
  let r = dummyAnswer(q, from);
  // Con IA (CHAT_AI = "1"): solo cuando las reglas dejan responder (no alarma, no dosis/resultados); si no hay guía clara, la IA
  // tampoco tiene de dónde sacarlo. Plan B: el texto de la guía, marcado como beta.
  let mode = 'guia';
  const prev = (Array.isArray(body.prev) ? body.prev : []).slice(-2).map((x) => ({ q: String(x?.q || '').slice(0, 600), a: String(x?.a || '').slice(0, 1200) })).filter((x) => x.q);
  if (env.CHAT_AI === '1' && env.AI && r.kind === 'answer') {
    try {
      const a = await aiAnswer(env, q, prev, from);
      if (a?.text) { r = { ...r, text: a.text, source: { title: a.g.title, url: a.g.url } }; mode = 'ia'; }
      else mode = a?.no ? 'beta_noesta' : 'beta';
    } catch (e) { console.log(`chat ia ${e.message}`); mode = 'beta'; }
  }
  if (!team) { await deps.bump(env, 'chat_pregunta'); if (r.kind !== 'answer') await deps.bump(env, `chat_${r.kind === 'alarm' ? 'alarma' : 'fuera'}`); else if (env.CHAT_AI === '1') await deps.bump(env, mode === 'ia' ? 'chat_ia' : 'chat_beta'); if (from) await deps.bump(env, `chat_desde:${from.startsWith('guia:') ? 'guia' : from}`); }
  return { status: 200, body: { ...r, ai: mode === 'ia', beta: env.CHAT_AI === '1' && r.kind === 'answer' && mode !== 'ia', dummy: env.CHAT_AI !== '1' } };
}

function convoEmail(convo, pro) {
  const P = PRO_NAME[pro] || 'la profesional';
  const ask = `${WEB}/?via=chat_correo#preguntar-${pro}`;
  const items = convo.map((x) => `<p style="margin:12px 0 4px;font-weight:600">${esc(x.q)}</p><p style="margin:0">${esc(x.a)}</p>${x.src?.url ? `<p style="margin:4px 0 0;font-size:13px"><a href="${esc(x.src.url)}" style="color:#45574C;font-weight:600">${esc(x.src.title)} →</a></p>` : ''}`).join('');
  const html = `<div style="background:#FAF9F4;padding:24px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631;font-size:15px;line-height:1.55"><div style="max-width:520px;margin:0 auto"><div style="font-family:Georgia,serif;font-size:28px;color:#45574C;margin-bottom:18px">Hera</div>
<div style="font-family:Georgia,serif;font-size:23px;color:#45574C;margin-bottom:4px">Lo que nos preguntaste</div>${items}
<div style="background:#F6E0E2;border-radius:12px;padding:14px 16px;margin:20px 0"><div style="font-family:Georgia,serif;font-size:19px;color:#45574C;margin-bottom:4px">¿Quieres que lo mire ${esc(P)}?</div><div style="font-size:14.5px">Cuéntale tu caso: si es algo rápido, te responde gratis; la respuesta completa, 5 €. En menos de 24 h.</div><a href="${ask}" style="display:inline-block;margin-top:10px;background:#45574C;color:#ffffff;text-decoration:none;font-weight:600;border-radius:8px;padding:10px 16px">Preguntar a ${esc(P)}</a></div>
<p style="font-size:14px">¿Quieres recibir lo que toca en tu etapa, una vez a la semana y gratis? <a href="${WEB}/?via=chat_correo#etapa" style="color:#45574C;font-weight:600">Empezar acompañamiento</a></p>
<p style="font-size:12px;color:#8A8A8E;margin-top:22px;border-top:1px solid #E5E1D8;padding-top:12px">Respuestas automáticas a partir de las guías de Hera: no son un diagnóstico ni sustituyen a un profesional. Si es urgente, llama al 112. Dentro de 2 días te escribiremos una sola vez para preguntarte qué tal.</p></div></div>`;
  const text = `Lo que nos preguntaste\n\n${convo.map((x) => `${x.q}\n${x.a}${x.src?.url ? `\n${x.src.title}: ${x.src.url}` : ''}`).join('\n\n')}\n\n¿Quieres que lo mire ${P}? Si es algo rápido, gratis; la respuesta completa, 5 €: ${ask}\n\nRespuestas automáticas a partir de las guías de Hera: no son un diagnóstico. Si es urgente, llama al 112.`;
  return { subject: `Tu consulta en Hera: ${convo[0].q.slice(0, 60)}${convo[0].q.length > 60 ? '…' : ''}`, html, text };
}

/** POST /chat/correo */
export async function handleChatMail(env, body, deps) {
  const email = deps.normalizeEmail(body.email);
  if (!email) return { status: 400, body: { error: 'bad_email' } };
  if (body.consent !== true) return { status: 400, body: { error: 'consent' } };
  const convo = (Array.isArray(body.convo) ? body.convo : []).slice(-10).map((x) => ({
    q: String(x?.q || '').slice(0, 600), a: String(x?.a || '').slice(0, 1500),
    src: x?.src?.url && /^https:\/\/hera-gine\.com\//.test(x.src.url) ? { title: String(x.src.title || '').slice(0, 120), url: x.src.url } : null,
  })).filter((x) => x.q && x.a);
  if (!convo.length) return { status: 400, body: { error: 'empty' } };
  const pro = PRO_NAME[body.pro] ? body.pro : 'gineco';
  const sent = await deps.sendMail(env, { to: email, replyTo: 'contacto@hera-gine.com', ...convoEmail(convo, pro) });
  if (!sent) return { status: 502, body: { error: 'send' } };
  // Seguimiento a los 2 días: solo correo cifrado, título de la guía y profesional; se borra a los 3 días como mucho
  const id = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const title = convo.find((x) => x.src)?.src.title || '';
  await env.KV.put(`chatfu:${id}`, JSON.stringify({ u: await deps.sealEmail(env, email), pro, title, due: Date.now() + 2 * DAY }), { expirationTtl: 3 * 86400 });
  if (body.t !== 1) await deps.bump(env, 'chat_correo');
  return { status: 200, body: { ok: true } };
}

function followEmail(pro, title) {
  const P = PRO_NAME[pro] || 'la profesional';
  const about = title ? ` sobre «${title}»` : '';
  const ok = `${WEB}/etapas/?via=chat_ok`, more = `${WEB}/?via=chat_dudas#preguntar-${pro}`;
  const btn = (u, t, solid) => `<a href="${u}" style="display:inline-block;margin:6px 8px 0 0;${solid ? 'background:#45574C;color:#ffffff;' : 'border:1.5px solid #45574C;color:#45574C;'}text-decoration:none;font-weight:600;border-radius:8px;padding:9px 14px;font-size:14.5px">${t}</a>`;
  const html = `<div style="background:#FAF9F4;padding:24px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631;font-size:15px;line-height:1.55"><div style="max-width:520px;margin:0 auto"><div style="font-family:Georgia,serif;font-size:28px;color:#45574C;margin-bottom:18px">Hera</div>
<p>Hola. Hace dos días nos hiciste una pregunta${esc(about)}. ¿Te quedó claro?</p><p>${btn(ok, 'Sí, todo claro')}${btn(more, 'Sigo con dudas')}</p>
<div style="background:#F6E0E2;border-radius:12px;padding:14px 16px;margin:18px 0"><div style="font-family:Georgia,serif;font-size:19px;color:#45574C;margin-bottom:4px">Si quieres, que lo mire ${esc(P)}</div><div style="font-size:14.5px">Cuéntale tu caso y te dice qué hacer. Si es algo rápido, gratis; la respuesta completa, 5 €.</div>${btn(more, `Escribir a ${esc(P)}`, true)}</div>
<p style="font-size:12px;color:#8A8A8E;margin-top:22px;border-top:1px solid #E5E1D8;padding-top:12px">Solo te escribimos esta vez. Si es urgente, llama al 112.</p></div></div>`;
  return { subject: `¿Te sirvió lo que nos preguntaste?`, html, text: `Hola. Hace dos días nos hiciste una pregunta${about}. ¿Te quedó claro?\n\nSí, todo claro: ${ok}\nSigo con dudas: ${more}\n\nSi quieres, que lo mire ${P}: si es algo rápido, gratis; la respuesta completa, 5 €. ${more}\n\nSolo te escribimos esta vez.` };
}

/** Cron: seguimientos que tocan (una sola vez) */
export async function sendChatFollowups(env, deps, now = Date.now()) {
  let cursor, n = 0;
  do {
    const page = await env.KV.list({ prefix: 'chatfu:', cursor });
    for (const k of page.keys) {
      const x = await env.KV.get(k.name, 'json').catch(() => null);
      if (!x || x.due > now) continue;
      const to = await deps.openEmail(env, x.u).catch(() => '');
      await env.KV.delete(k.name);
      if (!to) continue;
      if (await deps.sendMail(env, { to, replyTo: 'contacto@hera-gine.com', ...followEmail(x.pro, x.title) })) { n++; await deps.bump(env, 'chat_seguimiento'); }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return n;
}
