// Chat de la web (chat.js): respuestas de prueba, alarma, fuera de las guías, límite diario, correo y seguimiento.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dummyAnswer, handleChat, handleChatMail, sendChatFollowups, handleChatDatos, parseDatos } from '../src/chat.js';

const store = new Map();
const KV = { async get(k, t) { const v = store.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { store.set(k, v); }, async delete(k) { store.delete(k); },
  async list({ prefix }) { return { keys: [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; } };
const sent = []; const bumps = [];
const deps = {
  hmac: async (k, t) => createHash('sha256').update(k + t).digest('hex'),
  bump: async (env, k) => bumps.push(k), madridDay: () => '2026-12-01',
  normalizeEmail: (e) => (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(String(e || '').trim()) ? String(e).trim().toLowerCase() : null),
  sealEmail: async (env, e) => `sealed:${e}`, openEmail: async (env, u) => u.replace('sealed:', ''),
  sendMail: async (env, m) => { sent.push(m); return { id: 'x' }; },
};
const env = { KV, HASH_SALT: 'sal' };
const req = (ip = '1.1.1.1') => new Request('https://w/chat', { method: 'POST', headers: { 'cf-connecting-ip': ip, 'user-agent': 'x' } });

// Respuestas de prueba
let r = dummyAnswer('¿Puedo comer jamón estando embarazada?');
assert.equal(r.kind, 'answer'); assert.match(r.source.url, /jamon-y-embutidos/); assert.equal(r.pro, 'matrona');
assert.equal(dummyAnswer('Estoy de 30 semanas, sangro y me duele mucho la tripa').kind, 'alarm');
assert.equal(dummyAnswer('Mi bebé de 3 semanas tiene 38 de fiebre').kind, 'alarm');
assert.equal(dummyAnswer('Mi bebé de 8 meses tiene 38 de fiebre').kind, 'answer');
assert.equal(dummyAnswer('Tengo un dolor fuerte de regla').kind, 'answer');
assert.equal(dummyAnswer('¿Qué dosis de ibuprofeno puedo tomar?').kind, 'outside');
assert.equal(dummyAnswer('Me ha salido el O Sullivan alto').kind, 'outside');
assert.equal(dummyAnswer('¿Cómo cambio una rueda del coche?').kind, 'offtopic');
assert.equal(dummyAnswer('¿Qué hago si mi bebé tiene fiebre?').pro, 'pediatra');

// POST /chat: responde, cuenta y limita a 30 al día por persona (el modo equipo no cuenta ni se limita)
r = await handleChat(env, req(), { q: '¿Cuánto dura el sangrado después del parto?', from: 'guia:cuanto-dura-el-sangrado-despues-del-parto' }, deps);
assert.equal(r.status, 200); assert.equal(r.body.kind, 'answer'); assert.equal(r.body.dummy, true);
assert.ok(bumps.includes('chat_pregunta') && bumps.includes('chat_desde:guia'));
await handleChat(env, req('4.4.4.4'), { q: '¿Qué son los sofocos?', via: 'fup_ia' }, deps); assert.ok(bumps.includes('chat_via:fup_ia'), 'cuenta las preguntas que vienen del correo');
const nv = bumps.length; await handleChat(env, req('4.4.4.5'), { q: '¿Qué son los sofocos?', via: 'mal-via!' }, deps); assert.ok(!bumps.slice(nv).some((b) => b.startsWith('chat_via')));
assert.equal((await handleChat(env, req(), { q: 'a' }, deps)).status, 400);
for (let i = 0; i < 29; i++) await handleChat(env, req(), { q: '¿Qué son los sofocos?' }, deps);
assert.equal((await handleChat(env, req(), { q: '¿Qué son los sofocos?' }, deps)).status, 429);
assert.equal((await handleChat(env, req('2.2.2.2'), { q: '¿Qué son los sofocos?' }, deps)).status, 200);
const nb = bumps.length; await handleChat(env, req('3.3.3.3'), { q: '¿Qué son los sofocos?', t: 1 }, deps); assert.equal(bumps.length, nb, 'modo equipo no cuenta');

// POST /chat/correo: con permiso, manda la conversación y programa un seguimiento a los 2 días
const convo = [{ q: '¿Puedo comer jamón?', a: 'Si eres inmune, sí.', src: { title: 'Jamón y embutidos', url: 'https://hera-gine.com/guias/jamon-y-embutidos-en-el-embarazo/' } }, { q: '<b>x</b>', a: 'y', src: { title: 'mal', url: 'https://otra.com/' } }];
assert.equal((await handleChatMail(env, { email: 'ana@example.com', convo, pro: 'matrona' }, deps)).body.error, 'consent');
assert.equal((await handleChatMail(env, { email: 'no', consent: true, convo }, deps)).body.error, 'bad_email');
r = await handleChatMail(env, { email: 'ana@example.com', consent: true, convo, pro: 'matrona' }, deps);
assert.equal(r.status, 200);
const m = sent.at(-1); assert.equal(m.to, 'ana@example.com'); assert.match(m.subject, /Tu consulta en Hera/);
assert.match(m.html, /Preguntar a Marina/); assert.match(m.html, /&lt;b&gt;x/); assert.doesNotMatch(m.html, /otra\.com/);
assert.ok(bumps.includes('chat_correo'));
const fk = [...store.keys()].find((k) => k.startsWith('chatfu:'));
const fu = JSON.parse(store.get(fk)); assert.equal(fu.u, 'sealed:ana@example.com'); assert.equal(fu.pro, 'matrona'); assert.ok(!JSON.stringify(fu).includes('jamón?'), 'no guarda las preguntas');

// Seguimiento: no antes de tiempo; a los 2 días, una sola vez
assert.equal(await sendChatFollowups(env, deps), 0);
assert.equal(await sendChatFollowups(env, deps, Date.now() + 2 * 86400000 + 1000), 1);
assert.match(sent.at(-1).subject, /Te sirvió/); assert.match(sent.at(-1).html, /Escribir a Marina/);
assert.equal(await sendChatFollowups(env, deps, Date.now() + 3 * 86400000), 0);
// Con IA (CHAT_AI = 1): responde la IA; si dice NO_ESTA, pasa a la profesional; si falla o no hay IA, plan B (texto de la guía) marcado como beta
let calls = 0; const aiEnv = (out) => ({ ...env, CHAT_AI: '1', AI: { run: async (m, inp) => { calls++; assert.match(inp.messages[0].content, /GUÍAS:/); if (out instanceof Error) throw out; return { response: out }; } } });
r = await handleChat(aiEnv('Sí, cocinado sí.'), req('9.9.9.1'), { q: '¿Puedo comer jamón estando embarazada?', prev: [{ q: 'hola', a: 'x' }] }, deps);
assert.equal(r.body.text, 'Sí, cocinado sí.'); assert.equal(r.body.ai, true); assert.equal(r.body.beta, false); assert.match(r.body.source.url, /jamon/);
r = await handleChat(aiEnv('NO_ESTA'), req('9.9.9.2'), { q: '¿Puedo comer jamón estando embarazada?' }, deps);
assert.equal(r.body.kind, 'outside', 'NO_ESTA: a la profesional, sin texto de otra guía'); assert.match(r.body.text, /No lo tenemos en las guías/); assert.equal(r.body.source, null);
r = await handleChat(aiEnv(new Error('limite')), req('9.9.9.3'), { q: '¿Puedo comer jamón estando embarazada?' }, deps);
assert.equal(r.body.beta, true);
const c0 = calls; r = await handleChat(aiEnv('x'), req('9.9.9.4'), { q: 'Estoy de 30 semanas, sangro y me duele mucho la tripa' }, deps);
assert.equal(r.body.kind, 'alarm'); assert.equal(calls, c0, 'la alarma no pasa por la IA');
r = await handleChat(aiEnv('x'), req('9.9.9.5'), { q: '¿Qué dosis de ibuprofeno puedo tomar?' }, deps); assert.equal(r.body.kind, 'outside'); assert.equal(calls, c0);
assert.ok(bumps.includes('chat_ia') && bumps.includes('chat_beta'));
// Aviso al empezar: lleva la primera pregunta y la respuesta que vio
const avisos = []; r = await handleChat(aiEnv('Suelen mejorar hacia la semana 12 a 16.'), req('9.9.9.6'), { q: '¿Hasta cuándo duran las náuseas del embarazo?', first: 1, t: 1 }, { ...deps, notify: async (sub, text) => avisos.push([sub, text]) });
assert.equal(avisos.length, 1); assert.match(avisos[0][0], /empezado a preguntar \(equipo\)/); assert.match(avisos[0][1], /náuseas/); assert.match(avisos[0][1], /Suelen mejorar hacia la semana 12 a 16/); assert.match(avisos[0][1], /respondida con IA/);
await handleChat(aiEnv('x'), req('9.9.9.7'), { q: '¿Hasta cuándo duran las náuseas del embarazo?' }, { ...deps, notify: async (sub, text) => avisos.push([sub, text]) }); assert.equal(avisos.length, 1, 'solo la primera pregunta');
// Fuera de tema: no es de salud → mensaje de servicio de salud, sin IA; y si la IA dice FUERA_TEMA, también
r = await handleChat(aiEnv('x'), req('9.9.9.8'), { q: '¿Quién ganó el Mundial?' }, deps); assert.equal(r.body.kind, 'offtopic'); assert.match(r.body.text, /salud de la mujer y de los niños/);
r = await handleChat(aiEnv('FUERA_TEMA'), req('9.9.9.9'), { q: '¿Puedo comer jamón estando embarazada?' }, deps); assert.equal(r.body.kind, 'offtopic');
assert.equal(dummyAnswer('¿Puedo ir al gimnasio embarazada?').kind, 'outside', 'de salud pero sin guía: a la profesional');
// Pasar a la profesional (2 dic): datos que faltan y comprobación de alarma
{ const q = 'Mi bebé tiene fiebre desde ayer, ¿qué hago?';
  const dEnv = (out) => ({ ...env, CHAT_AI: '1', AI: { run: async (m, inp) => { assert.match(inp.messages[0].content, /LISTA:/); if (out instanceof Error) throw out; return { response: out }; } } });
  let d = await handleChatDatos(env, req('7.7.7.1'), { q, pro: 'pediatra' }, deps);
  assert.equal(d.status, 200); assert.equal(d.body.mode, 'lista'); assert.equal(d.body.preguntas.length, 2); assert.match(d.body.preguntas[0].q, /edad/);
  d = await handleChatDatos(dEnv('Claro: {"preguntas":[{"q":"¿Qué edad tiene tu bebé?","opts":["Menos de 3 meses","6 a 12 meses"]},{"q":"¿Cuánta fiebre?","opts":[]},{"q":"x","opts":[]},{"q":"¿Una?","opts":["a"]},{"q":"¿Otra más?","opts":[]}]}'), req('7.7.7.2'), { q, pro: 'pediatra' }, deps);
  assert.equal(d.body.mode, 'ia'); assert.equal(d.body.preguntas.length, 2, 'como mucho 3 y sin preguntas inválidas'); assert.deepEqual(d.body.preguntas[1].opts, []);
  d = await handleChatDatos(dEnv('{"preguntas":[]}'), req('7.7.7.3'), { q: 'Tengo 30 años y no estoy embarazada, ¿la regla de 40 días es normal?', pro: 'gineco' }, deps); assert.equal(d.body.preguntas.length, 0, 'si no falta nada, ninguna');
  d = await handleChatDatos(dEnv(new Error('caida')), req('7.7.7.4'), { q, pro: 'pediatra' }, deps); assert.equal(d.body.mode, 'lista', 'si la IA falla, la lista');
  d = await handleChatDatos(env, req(), { q, pro: 'pediatra', answers: [{ q: '¿Qué edad tiene tu bebé?', a: 'Menos de 3 meses' }] }, deps); assert.ok(d.body.alarm, 'fiebre + menos de 3 meses = urgencias');
  d = await handleChatDatos(env, req(), { q, pro: 'pediatra', answers: [{ q: '¿Qué edad tiene tu bebé?', a: '6 a 12 meses' }] }, deps); assert.equal(d.body.ok, true);
  assert.equal((await handleChatDatos(env, req(), { q, pro: 'otro' }, deps)).status, 400);
  assert.equal(parseDatos('nada'), null); assert.equal(parseDatos('{"preguntas":[{"q":"¿Edad?","opts":["a","b"]}]}}').length, 1, 'con una llave de más'); assert.equal(parseDatos('{"preguntas":[{"q":"¿Edad?","opts":["a","b"]},{"q":"¿Peso?"}]').length, 2, 'con una llave de menos'); assert.equal(parseDatos({ preguntas: [{ q: '¿Qué edad tiene?', opts: ['a', 'b'] }] }).length, 1, 'también si llega como objeto'); }
console.log('Chat de la web: OK');
