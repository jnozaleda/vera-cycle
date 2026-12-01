// Correo único «Ya puedes preguntar a Hera sin esperar» (fupia.js): destinatarios, envío por tandas y sin repetir.
import assert from 'node:assert/strict';
import { fupRecipients, handleFupPage, fupEmail } from '../src/fupia.js';

const store = new Map();
const KV = { async get(k, t) { const v = store.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { store.set(k, String(v)); },
  async list({ prefix }) { return { keys: [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; } };
const th = (id, email, extra = {}) => store.set(`t:${id}`, JSON.stringify({ id, u: `sealed:${email}`, uh: `h-${email}`, p: 'matrona', c: Date.now(), ...extra }));
th('a1', 'ana@gmail.com'); th('a2', 'ana@gmail.com'); th('b1', 'bea@hotmail.com'); th('p1', 'prueba@gmail.com', { p: 'prueba' });
th('c1', 'copia@hera-gine.com'); th('d1', 'equipo@gmail.com'); th('e1', 'baja@gmail.com'); store.set('nf:h-baja@gmail.com', '1');
const sent = []; const bumps = [];
const deps = { PROS: { gineco: { email: 'gonzalo@hera-gine.com' } }, normalizeEmail: (e) => (e ? String(e).toLowerCase() : null), openEmail: async (env, u) => u.replace('sealed:', ''),
  sendMail: async (env, m) => { sent.push(m); return { id: 'x' }; }, bump: async (env, k, d, n) => bumps.push([k, n]) };
const env = { KV, COPY_TO: 'equipo@gmail.com', DASH_KEY: 'dk' };

const list = await fupRecipients(env, deps);
assert.deepEqual(list.map((r) => r.email).sort(), ['ana@gmail.com', 'bea@hotmail.com'], 'sin repetidos, pruebas, equipo, @hera-gine ni bajas');

const url = new URL('https://w/panel/fup-ia?k=dk');
let html = await (await handleFupPage(env, new Request(url), url, deps)).text();
assert.match(html, /2 por enviar/); assert.match(html, /ana@gmail\.com/); assert.doesNotMatch(html, /baja@gmail/);
assert.equal(sent.length, 0, 'ver la página no envía nada');

// Enviar solo a la marcada
const fd = new FormData(); fd.append('uh', 'h-bea@hotmail.com');
html = await (await handleFupPage(env, new Request(url, { method: 'POST', body: fd }), url, deps)).text();
assert.equal(sent.length, 1); assert.equal(sent[0].to, 'bea@hotmail.com'); assert.equal(sent[0].subject, 'Ya puedes preguntar a Hera sin esperar');
assert.match(sent[0].html, /hera-gine\.com\/pregunta\/\?via=fup_ia/); assert.match(html, /Enviados 1/); assert.match(html, /1 por enviar/);
assert.deepEqual(bumps.at(-1), ['fup_ia_enviado', 1]);
// No se repite aunque se vuelva a marcar
const fd2 = new FormData(); fd2.append('uh', 'h-bea@hotmail.com');
await handleFupPage(env, new Request(url, { method: 'POST', body: fd2 }), url, deps);
assert.equal(sent.length, 1, 'nunca dos veces a la misma persona');
assert.match(fupEmail().text, /aviso único/);
console.log('Correo «Ya puedes preguntar a Hera»: OK');
