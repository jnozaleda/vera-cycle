// Chat de la web (1 dic, Noza: «implementa con respuestas dummy de momento, para confirmar que todo OK antes de meter IA»).
// POST /chat: responde a una pregunta. Ahora SIN IA (CHAT_AI distinto de "1"): busca la guía de Hera que más se parece y
// devuelve su texto. Antes de responder, siempre: señales de alarma → urgencias; dosis, resultados o «mi caso» → profesional.
// POST /chat/correo: con su permiso, le manda la conversación y guarda 3 días (cifrado) lo justo para un seguimiento a los
// 2 días: su correo, la guía y la profesional. El texto de la conversación no se guarda en Hera.
// Límite: 30 preguntas al día por persona (huella diaria de IP y navegador), para evitar abusos.
import { GUIAS } from './chat-index.js';
import { ALARMAS, ALARMA_TEXTO, NO_RESPONDE, INSTRUCCIONES, AJUSTES, PALABRAS_SALUD, FUERA_DE_TEMA_TEXTO, DATOS_CLAVE, INSTRUCCIONES_DATOS } from './chat-reglas.js';

const DAY = 86400000;
const WEB = 'https://hera-gine.com';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ');
export const PRO_NAME = { gineco: 'Gonzalo', matrona: 'Marina', pediatra: 'Lucía' };

// Las reglas (alarmas, temas que no se responden, instrucciones de la IA) están en chat-reglas.js
const ALARM = ALARMAS.map((x) => x.re);
const isOutside = (t) => NO_RESPONDE.some((x) => x.re.test(t));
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
  if (ALARM.some((re) => re.test(t))) return { kind: 'alarm', text: ALARMA_TEXTO, source: null, pro: suggestPro(q) };
  const hit = bestGuide(q, from);
  // No es de salud (ni palabras de salud ni ninguna guía parecida): servicio de salud de la mujer y de los niños
  if (!hit && !isOutside(t) && !PALABRAS_SALUD.test(t)) return { kind: 'offtopic', text: FUERA_DE_TEMA_TEXTO, source: null, pro: 'gineco' };
  if (isOutside(t) || !hit) {
    const pro = suggestPro(q, hit?.g);
    return { kind: 'outside', text: isOutside(t) ? `Sobre medicamentos, dosis, resultados o tu caso concreto no respondemos de forma automática: depende de ti y de tu situación. Pregúntaselo a ${PRO_NAME[pro]} o a tu médico.` : `No lo tenemos en las guías de Hera, así que no queremos inventarlo. Pregúntaselo a ${PRO_NAME[pro]}: te responde por escrito.`, source: null, pro };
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
export const AI_MODEL = AJUSTES.modelo;
const SYSTEM = INSTRUCCIONES;
async function aiAnswer(env, q, prev, from) {
  const ctx = topGuides(`${q} ${prev.map((x) => x.q).join(' ')}`, from, 3);
  if (!ctx.length) return null;
  const guides = ctx.map((g, i) => `[${i + 1}] ${g.title}\n${g.text}\n${g.qa.map(([a, b]) => `${a} ${b}`).join('\n')}`).join('\n\n').slice(0, 9000);
  const messages = [{ role: 'system', content: `${SYSTEM}\n\nGUÍAS:\n${guides}` }];
  for (const x of prev.slice(-2)) { messages.push({ role: 'user', content: x.q }); if (x.a) messages.push({ role: 'assistant', content: x.a }); }
  messages.push({ role: 'user', content: q });
  const run = env.AI.run(AI_MODEL, { messages, max_tokens: 300, temperature: 0.2 });
  const out = await Promise.race([run, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), AJUSTES.segundosMaximo * 1000))]);
  const text = String(out?.response || '').trim();
  const usage = out?.usage || null; // tokens de entrada y salida, si Cloudflare los da (para el panel)
  if (/FUERA_TEMA/.test(text)) return { offtopic: true, g: ctx[0], usage };
  if (!text || /NO_ESTA/.test(text)) return { no: true, g: ctx[0], usage };
  return { text: text.slice(0, 1200), g: ctx[0], usage };
}

// Pasar a la profesional desde el chat (Noza, 2 dic: «implementa»). POST /chat/datos:
//  - sin answers: qué datos faltan (0 a 3 preguntas con opciones). Con IA si está; si no, o si falla, las 2 primeras de la lista.
//  - con answers: comprueba las señales de alarma con la duda y lo que ha contestado (p. ej. «menos de 3 meses» + fiebre).
// La consulta se envía después con /ask, como la del formulario, con la duda, los datos y lo que le respondió el chat.
const cleanQs = (list) => (Array.isArray(list) ? list : []).slice(0, 3).map((x) => ({
  q: String(x?.q || '').replace(/\s+/g, ' ').trim().slice(0, 120),
  opts: (Array.isArray(x?.opts) ? x.opts : []).map((o) => String(o || '').replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean).slice(0, 5),
})).filter((x) => x.q.length > 3 && x.q.includes('?')).map((x) => (x.opts.length === 1 ? { ...x, opts: [] } : x));
const tryParse = (x) => { try { const o = JSON.parse(x); return Array.isArray(o.preguntas) ? cleanQs(o.preguntas) : null; } catch { return null; } };
export function parseDatos(text) {
  // Workers AI a veces devuelve el JSON ya convertido en objeto
  if (text && typeof text === 'object') return Array.isArray(text.preguntas) ? cleanQs(text.preguntas) : null;
  // El primer objeto JSON completo (contando llaves): la IA a veces añade texto o una llave de más al final
  const t = String(text || ''); const i = t.indexOf('{'); if (i < 0) return null;
  let depth = 0, inStr = false, esc2 = false;
  for (let j = i; j < t.length; j++) {
    const c = t[j];
    if (inStr) { if (esc2) esc2 = false; else if (c === '\\') esc2 = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true; else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return tryParse(t.slice(i, j + 1));
  }
  // Le faltan llaves al final (también pasa): se cierran y se intenta
  return depth > 0 && !inStr ? tryParse(t.slice(i).trimEnd() + '}'.repeat(depth)) : null;
}
export async function handleChatDatos(env, request, body, deps) {
  const pro = DATOS_CLAVE[body.pro] ? body.pro : '';
  const q = String(body.q || '').trim().slice(0, 600);
  if (!pro || q.length < 3) return { status: 400, body: { error: 'bad' } };
  const team = body.t === 1;
  // Comprobación de alarma con lo contestado
  if (Array.isArray(body.answers)) {
    const all = norm(`${q} ${body.answers.slice(0, 3).map((x) => `${String(x?.q || '').slice(0, 120)} ${String(x?.a || '').slice(0, 120)}`).join(' ')}`);
    if (ALARM.some((re) => re.test(all))) { if (!team) await deps.bump(env, 'chat_pasa_alarma'); return { status: 200, body: { alarm: ALARMA_TEXTO } }; }
    return { status: 200, body: { ok: true } };
  }
  // Mismo límite diario que las preguntas del chat
  const ip = request.headers.get('cf-connecting-ip') || '';
  const key = `chatq:${(await deps.hmac(env.HASH_SALT, `${deps.madridDay()}:${ip}:${request.headers.get('user-agent') || ''}`)).slice(0, 20)}`;
  const n = Number(await env.KV.get(key)) || 0;
  if (n >= AJUSTES.preguntasAlDia && !team) return { status: 429, body: { error: 'limit' } };
  await env.KV.put(key, String(n + 1), { expirationTtl: 2 * 86400 });
  const fallback = DATOS_CLAVE[pro].slice(0, 2).map(({ q: x, opts }) => ({ q: x, opts: [...opts] }));
  let preguntas = fallback, mode = 'lista';
  if (env.CHAT_AI === '1' && env.AI) {
    try {
      const lista = DATOS_CLAVE[pro].map((x) => `- ${x.q}${x.opts.length ? ` (${x.opts.join(' / ')})` : ''}`).join('\n');
      const a = String(body.a || '').slice(0, 1200);
      const messages = [{ role: 'system', content: `${INSTRUCCIONES_DATOS}\n\nPROFESIONAL: ${PRO_NAME[pro]} (${pro === 'gineco' ? 'ginecólogo' : pro})\nLISTA:\n${lista}` },
        { role: 'user', content: `DUDA: ${q}${a ? `\n\nLO QUE YA LE RESPONDIÓ EL CHAT: ${a}` : ''}` }];
      const run = env.AI.run(AJUSTES.modelo, { messages, max_tokens: 300, temperature: 0.1 });
      const out = await Promise.race([run, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), AJUSTES.segundosMaximo * 1000))]);
      await deps.bump(env, 'chat_ia_llamada');
      if (out?.usage) { await deps.bump(env, 'chat_ia_tok_in', undefined, Number(out.usage.prompt_tokens) || 0); await deps.bump(env, 'chat_ia_tok_out', undefined, Number(out.usage.completion_tokens) || 0); }
      const parsed = parseDatos(out?.response);
      if (parsed) { preguntas = parsed; mode = 'ia'; } else await env.KV.put('chat:datos:raw', JSON.stringify({ at: Date.now(), out: typeof out?.response === 'string' ? out.response.slice(0, 600) : out?.response ?? null }).slice(0, 1200), { expirationTtl: 86400 }).catch(() => {}); // para ver por qué no se entendió
    } catch (e) { console.log(`chat datos ${e.message}`); await deps.bump(env, 'chat_ia_fallo'); }
  }
  if (!team) { await deps.bump(env, 'chat_pasa'); await deps.bump(env, `chat_pasa:${pro}`); if (!preguntas.length) await deps.bump(env, 'chat_pasa_sin_datos'); }
  return { status: 200, body: { preguntas, mode } };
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
  if (n >= AJUSTES.preguntasAlDia && !team) return { status: 429, body: { error: 'limit' } };
  await env.KV.put(key, String(n + 1), { expirationTtl: 2 * 86400 });
  const from = /^(portada|pregunta|ninos|guia:[a-z0-9-]{1,60})$/.test(String(body.from || '')) ? body.from : '';
  const via = /^[a-z0-9_]{1,20}$/.test(String(body.via || '')) ? body.via : ''; // enlace propio del que vino (p. ej. fup_ia, el correo)
  let r = dummyAnswer(q, from);
  // Con IA (CHAT_AI = "1"): solo cuando las reglas dejan responder (no alarma, no dosis/resultados); si no hay guía clara, la IA
  // tampoco tiene de dónde sacarlo. Plan B: el texto de la guía, marcado como beta.
  let mode = 'guia';
  const prev = (Array.isArray(body.prev) ? body.prev : []).slice(-2).map((x) => ({ q: String(x?.q || '').slice(0, 600), a: String(x?.a || '').slice(0, 1200) })).filter((x) => x.q);
  if (env.CHAT_AI === '1' && env.AI && r.kind === 'answer') {
    try {
      const a = await aiAnswer(env, q, prev, from);
      // Consumo de la IA (cuenta también el modo equipo: el gasto es real)
      await deps.bump(env, 'chat_ia_llamada');
      if (a?.usage) { await deps.bump(env, 'chat_ia_tok_in', undefined, Number(a.usage.prompt_tokens) || 0); await deps.bump(env, 'chat_ia_tok_out', undefined, Number(a.usage.completion_tokens) || 0); }
      if (a?.offtopic) { r = { kind: 'offtopic', text: FUERA_DE_TEMA_TEXTO, source: null, pro: 'gineco' }; mode = 'ia'; }
      else if (a?.text) { r = { ...r, text: a.text, source: { title: a.g.title, url: a.g.url } }; mode = 'ia'; }
      // La IA dice que no está en las guías (NO_ESTA): mejor «no lo tenemos» y pasar a la profesional que enseñar el texto de una
      // guía que quizá no tiene nada que ver (4 dic: «mi hijo de 3 años ha vomitado» salía con la guía de los dientes)
      else if (a?.no) { const pro = r.pro || suggestPro(q); r = { kind: 'outside', text: `No lo tenemos en las guías de Hera, así que prefiero no responderte a ciegas. Pregúntaselo a ${PRO_NAME[pro]}: te contesta por escrito en menos de 24 h.`, source: null, pro }; mode = 'noesta'; }
      else mode = 'beta';
    } catch (e) {
      console.log(`chat ia ${e.message}`); mode = 'beta';
      await deps.bump(env, 'chat_ia_fallo');
      await env.KV.put('chat:ia:error', JSON.stringify({ at: Date.now(), msg: String(e.message || e).slice(0, 200) })).catch(() => {});
    }
  }
  // Aviso al equipo cuando alguien empieza a usar el chat (Noza, 1 dic: «aunque sea del equipo»): su primera pregunta
  if (body.first === 1 && deps.notify) {
    const how = r.kind === 'alarm' ? 'alarma: le hemos dicho que vaya a urgencias' : r.kind === 'offtopic' ? 'no es de salud: le hemos dicho que solo respondemos preguntas de salud de la mujer y de los niños' : r.kind === 'outside' ? `no responde: le proponemos a ${PRO_NAME[r.pro]}` : mode === 'ia' ? 'respondida con IA' : 'respondida con el texto de la guía';
    const where = from === 'portada' ? 'la portada' : from === 'pregunta' ? '/pregunta/' : from.startsWith('guia:') ? `la guía ${from.slice(5)}` : 'la web';
    await deps.notify(`Chat · alguien ha empezado a preguntar${team ? ' (equipo)' : ''}`, `Alguien ha empezado a usar el chat desde ${where}${team ? ' (en modo equipo)' : ''}.\n\nPrimera pregunta: «${q}»\n\nQué ha hecho el chat: ${how}.\n\nRespuesta que ha visto:\n${r.text}${mode !== 'ia' && r.kind === 'answer' && env.CHAT_AI === '1' ? '\n(Plan B: texto de la guía, marcado como beta)' : ''}${r.source ? `\n\nGuía: ${r.source.title}\n${r.source.url}` : ''}\n\nSolo te avisamos de la primera pregunta de cada conversación. En el panel, «Chat de la web».`);
  }
  if (!team) { await deps.bump(env, 'chat_pregunta'); if (r.kind !== 'answer') await deps.bump(env, `chat_${r.kind === 'alarm' ? 'alarma' : r.kind === 'offtopic' ? 'fuera_tema' : 'fuera'}`); else if (env.CHAT_AI === '1') await deps.bump(env, mode === 'ia' ? 'chat_ia' : 'chat_beta'); if (from) await deps.bump(env, `chat_desde:${from.startsWith('guia:') ? 'guia' : from}`); if (via) await deps.bump(env, `chat_via:${via}`); }
  return { status: 200, body: { ...r, ai: mode === 'ia', beta: env.CHAT_AI === '1' && r.kind === 'answer' && mode !== 'ia', dummy: env.CHAT_AI !== '1' } };
}

function convoEmail(convo, pro) {
  const P = PRO_NAME[pro] || 'la profesional';
  const ask = `${WEB}/?via=chat_correo#preguntar-${pro}`;
  const items = convo.map((x) => `<p style="margin:12px 0 4px;font-weight:600">${esc(x.q)}</p><p style="margin:0">${esc(x.a)}</p>${x.src?.url ? `<p style="margin:4px 0 0;font-size:13px"><a href="${esc(x.src.url)}" style="color:#45574C;font-weight:600">${esc(x.src.title)} →</a></p>` : ''}`).join('');
  const html = `<div style="background:#FAF9F4;padding:24px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631;font-size:15px;line-height:1.55"><div style="max-width:520px;margin:0 auto"><img src="https://hera-gine.com/app/brand/hera-logo-correo.png" alt="Hera" width="120" height="33" style="display:block;border:0;width:120px;height:33px;margin-bottom:18px">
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
  const html = `<div style="background:#FAF9F4;padding:24px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631;font-size:15px;line-height:1.55"><div style="max-width:520px;margin:0 auto"><img src="https://hera-gine.com/app/brand/hera-logo-correo.png" alt="Hera" width="120" height="33" style="display:block;border:0;width:120px;height:33px;margin-bottom:18px">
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

/** Página del panel con las reglas del chat en castellano (chat-reglas.js) */
export function chatRulesPage(env) {
  const li = (x) => `<li>${esc(x.que)}</li>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Reglas del chat · Hera</title>
<style>body{margin:0;background:#FAF9F4;font:16px/1.55 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631}.w{max-width:720px;margin:0 auto;padding:24px 16px 50px}h1{font:400 28px Georgia,serif;color:#45574C;margin:0 0 6px}h2{font:400 21px Georgia,serif;color:#45574C;margin:24px 0 6px}.c{background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:12px 16px}pre{white-space:pre-wrap;font:14px/1.5 ui-monospace,monospace;margin:0}.m{color:#6E6C67;font-size:14px}</style></head><body><div class="w">
<h1>Reglas del chat</h1><p class="m">Lo que decide qué responde el chat, en este orden. Para cambiar algo, díselo a Claude en palabras (por ejemplo: «si preguntan por la vacuna de la gripe, que pase a Gonzalo»). Está en <code>consult-worker/src/chat-reglas.js</code>.</p>
<h2>1. Alarmas: no responde, manda a urgencias o al 112</h2><div class="c"><ul>${ALARMAS.map(li).join('')}</ul><p class="m">Lo que dice: «${esc(ALARMA_TEXTO)}»</p></div>
<h2>2. Nunca responde: pasa a la profesional</h2><div class="c"><ul>${NO_RESPONDE.map(li).join('')}</ul><p class="m">Medicamentos y resultados, a Gonzalo; si es de un bebé, a Lucía.</p></div>
<h2>3. Si no es una pregunta de salud</h2><div class="c">Si no tiene ninguna palabra de salud y no se parece a ninguna guía (por ejemplo, «¿quién ganó el Mundial?»), contesta: «${esc(FUERA_DE_TEMA_TEXTO)}»</div>
<h2>4. Si es de salud pero no está en las guías</h2><div class="c">No se inventa nada: dice que no lo tenemos y propone a la profesional.</div>
<h2>5. Instrucciones que sigue la IA al redactar</h2><div class="c"><pre>${esc(INSTRUCCIONES)}</pre></div>
<h2>6. Ajustes</h2><div class="c"><ul><li>IA: ${esc(AJUSTES.modelo)} (Cloudflare, Workers AI) · ${env.CHAT_AI === '1' ? 'activada' : 'apagada (solo texto de las guías)'}</li><li>Hasta ${AJUSTES.preguntasAlDia} preguntas al día por persona; ${AJUSTES.preguntasSinCorreo} sin dejar el correo</li><li>Si la IA tarda más de ${AJUSTES.segundosMaximo} s o falla: plan B, el texto de la guía marcado como beta</li></ul></div>
</div></body></html>`;
}
