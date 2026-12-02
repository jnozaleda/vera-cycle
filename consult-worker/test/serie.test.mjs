// Acompañamiento gratis por correo (serie.js): alta, primer correo, envíos programados, etapa sin envíos y baja.
import assert from 'node:assert/strict';
import { handleSerie, sendSerieDue, handleSerieBaja, stepsFor, serieEmail, introEmail, serieCard, nextMadrid9, MENO_KEYS } from '../src/serie.js';
import { SERIE } from '../src/serie-data.js';

const rows = new Map();
const paid = new Set(), booked = new Set();
const DB = { prepare(sql) { return { bind(...a) { return {
  async run() {
    if (sql.startsWith('INSERT OR IGNORE INTO serie')) {
      if ([...rows.values()].some((r) => r.etapa === a[2] && r.h === a[3])) return { meta: { changes: 0 } };
      rows.set(a[0], { id: a[0], ts: a[1], etapa: a[2], h: a[3], u: a[4], ref: a[5], anchor: a[6], idx: a[7], next_at: a[8], last_ts: a[9], src: a[10], intro_at: a[11] ?? 0 }); return { meta: { changes: 1 } };
    }
    if (sql.startsWith('UPDATE serie SET intro_at')) { const r = rows.get(a[0]); if (r) r.intro_at = -1; return { meta: { changes: 1 } }; }
    if (sql.startsWith('UPDATE serie')) { const r = rows.get(a[3]); Object.assign(r, { idx: a[0], next_at: a[1], last_ts: a[2] }); return { meta: { changes: 1 } }; }
    if (sql.startsWith('DELETE FROM serie WHERE id')) { rows.delete(a[0]); return { meta: { changes: 1 } }; }
    if (sql.startsWith('DELETE FROM serie WHERE next_at IS NULL')) { for (const [k, r] of rows) if (r.next_at == null && r.last_ts < a[0]) rows.delete(k); return { meta: { changes: 1 } }; }
    return { meta: { changes: 0 } };
  },
  async first() { if (sql.includes('FROM pagos')) return paid.has(a[0]) ? { ok: 1 } : null; if (sql.includes('FROM reservas')) return booked.has(a[0]) ? { ok: 1 } : null; return null; },
  async all() { if (sql.includes('intro_at >')) return { results: [...rows.values()].filter((r) => r.intro_at > 0 && r.intro_at <= a[0]) }; if (sql.includes('next_at <=')) return { results: [...rows.values()].filter((r) => r.next_at != null && r.next_at <= a[0]) }; return { results: [...rows.values()] }; },
}; } }; } };
const sent = []; const bumps = []; const notes = [];
const deps = {
  normalizeEmail: (e) => (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(String(e || '').trim()) ? String(e).trim().toLowerCase() : null),
  hmac: async (k, t) => { let a = 2166136261, b = 5381; for (const c of k + t) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b ^ c.charCodeAt(0), 33); } return ((a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0')).repeat(4); },
  sealEmail: async (env, e) => `sealed:${e}`, openEmail: async (env, u) => u.replace('sealed:', ''),
  sendMail: async (env, m) => { sent.push(m); return { id: 'x' }; }, bump: async (env, k) => bumps.push(k), notify: async (env, s, t) => { notes.push(s); notes.push(t); },
};
const env = { DB, HASH_SALT: 'sal', SERIES: 'embarazo,bebe' };
const DAY = 86400000;

// Datos generados: semanas 4 a 41, bebé 17 correos, menopausia 8
assert.equal(SERIE.embarazo.length, 38); assert.equal(SERIE.bebe.length, 17); assert.equal(MENO_KEYS.length, 8);

// Alta de embarazo en la semana 20: primer correo al momento con la bienvenida y lo que toca (la morfológica está en marcha)
let r = await handleSerie(env, { etapa: 'embarazo', email: 'ana@example.com', ref: 20, consent: true, from: 'portada' }, deps);
assert.equal(r.status, 200);
assert.equal(sent.length, 1); assert.equal(sent[0].to, 'ana@example.com'); assert.match(sent[0].subject, /^Semana 20/);
assert.match(sent[0].html, /Bienvenida/); assert.match(sent[0].html, /Ecografía morfológica/); assert.match(sent[0].html, /serie\/baja\?i=/);
assert.match(sent[0].html, /via=serie_embarazo/);
const ana = [...rows.values()][0];
assert.equal(ana.idx, 17); assert.ok(ana.next_at > Date.now() + 5 * DAY && ana.next_at < Date.now() + 8 * DAY, 'el siguiente, en la semana 21');
assert.equal(ana.src, 'portada'); assert.ok(bumps.includes('serie_alta:embarazo')); assert.match(notes[0], /Embarazo · semana 20 · ana@example\.com/); assert.match(notes[1], /Correo: ana@example\.com/);

// Correo del día siguiente: a las 9:00 de Madrid del día natural posterior, una sola vez
assert.equal(ana.intro_at, nextMadrid9(ana.ts));
const madridDate = (ts) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
assert.ok(ana.intro_at > ana.ts && ana.intro_at < ana.ts + 2 * DAY);
assert.notEqual(madridDate(ana.intro_at), madridDate(ana.ts), 'día natural siguiente');
assert.equal(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ana.intro_at)), '09:00');
assert.equal(sent.filter((m) => /^Quién te escribe/.test(m.subject)).length, 0);
assert.equal(await sendSerieDue(env, deps, ana.intro_at - 1000), 0);
assert.equal(await sendSerieDue(env, deps, ana.intro_at + 1000), 1);
const intro = sent.at(-1);
assert.equal(intro.subject, 'Quién te escribe cada semana: Marina y Gonzalo');
assert.match(intro.html, /¿Quieres un acompañamiento más personalizado\?/);
assert.match(intro.html, /hera-gine\.com\/consultas\/#acompanamiento/);
assert.match(intro.html, /Ver planes y precios<\/a>/);
assert.doesNotMatch(intro.html, /Una duda por escrito/);
assert.match(intro.html, /serie\/baja\?i=/);
assert.match(intro.text, /Marina Fernández — Matrona · Atención primaria/);
assert.equal(rows.get(ana.id).intro_at, -1);
assert.equal(await sendSerieDue(env, deps, ana.intro_at + 2000), 0, 'una sola vez');
assert.ok(bumps.includes('serie_intro:embarazo'));

// Quien ya pagó o reservó antes del día siguiente no recibe el correo con opciones de pago
const hPago = await deps.hmac(env.HASH_SALT, 'pago@example.com');
const hRes = await deps.hmac(env.HASH_SALT, 'reserva@example.com');
paid.add(hPago); booked.add(hRes.slice(0, 24));
await handleSerie(env, { etapa: 'embarazo', email: 'pago@example.com', ref: 20, consent: true }, deps);
await handleSerie(env, { etapa: 'embarazo', email: 'reserva@example.com', ref: 20, consent: true }, deps);
const rowPago = [...rows.values()].find((r) => r.u === 'sealed:pago@example.com');
const rowRes = [...rows.values()].find((r) => r.u === 'sealed:reserva@example.com');
assert.equal(await sendSerieDue(env, deps, Math.max(rowPago.intro_at, rowRes.intro_at) + 1000), 0);
assert.equal(rows.get(rowPago.id).intro_at, -1);
assert.equal(rows.get(rowRes.id).intro_at, -1);
assert.equal(sent.filter((m) => m.to === 'pago@example.com' && /^Quién te escribe/.test(m.subject)).length, 0, 'sin correo de pago');
assert.equal(sent.filter((m) => m.to === 'reserva@example.com' && /^Quién te escribe/.test(m.subject)).length, 0, 'sin correo de pago');

// Sin permiso, sin correo o sin semana: no
assert.equal((await handleSerie(env, { etapa: 'embarazo', email: 'b@example.com', ref: 20 }, deps)).body.error, 'consent');
assert.equal((await handleSerie(env, { etapa: 'embarazo', email: 'nope', ref: 20, consent: true }, deps)).body.error, 'bad_email');
assert.equal((await handleSerie(env, { etapa: 'embarazo', email: 'b@example.com', ref: 'x', consent: true }, deps)).body.error, 'bad_ref');
assert.equal((await handleSerie(env, { etapa: 'otra', email: 'b@example.com', consent: true }, deps)).body.error, 'bad_etapa');
// Repetida: no vuelve a mandar
const n0 = sent.length; assert.equal((await handleSerie(env, { etapa: 'embarazo', email: 'ana@example.com', ref: 22, consent: true }, deps)).body.ya, true); assert.equal(sent.length, n0);

// El cron manda el siguiente cuando toca (semana 21) y no antes
assert.equal(await sendSerieDue(env, deps), 0);
assert.equal(await sendSerieDue(env, deps, ana.next_at + 1000), 3, 'una semanal por alta');
assert.match(sent.at(-1).subject, /^Semana 21/); assert.doesNotMatch(sent.at(-1).html, /Bienvenida/);
assert.equal(rows.get(ana.id).idx, 18);
// Si el cron estuvo parado 3 semanas, manda la semana que toca ahora, no las atrasadas
await sendSerieDue(env, deps, ana.anchor + 24 * 7 * DAY + 3600000);
assert.match(sent.at(-1).subject, /^Semana 24/);

// Bebé de 10 días: el correo de la semana 2; nacimiento en el futuro o de hace más de un año, no
const d10 = new Date(Date.now() - 10 * DAY).toISOString().slice(0, 10);
r = await handleSerie(env, { etapa: 'bebe', email: 'ana@example.com', ref: d10, consent: true, from: 'bebe:1' }, deps);
assert.equal(r.status, 200); assert.match(sent.at(-1).subject, /Semana 2/); assert.match(sent.at(-1).html, /Lucía/);
assert.equal((await handleSerie(env, { etapa: 'bebe', email: 'c@example.com', ref: '2099-01-01', consent: true }, deps)).body.error, 'bad_ref');
assert.equal((await handleSerie(env, { etapa: 'bebe', email: 'c@example.com', ref: '2020-01-01', consent: true }, deps)).body.error, 'too_old');

// Menopausia: aún sin envíos (SERIES) → solo bienvenida; se queda esperando. Al activarla, empieza por el tema elegido
r = await handleSerie(env, { etapa: 'menopausia', email: 'meno@example.com', ref: 'sueno', consent: true }, deps);
assert.equal(r.status, 200); assert.match(sent.at(-1).subject, /Te has apuntado a Hera · Menopausia/); assert.match(sent.at(-1).html, /próximos días/);
const meno = [...rows.values()].find((x) => x.etapa === 'menopausia');
assert.equal(meno.intro_at, 0, 'etapa cerrada: sin correo del día siguiente');
assert.equal(meno.idx, 0);
assert.equal(stepsFor(meno)[0].key, 'sueno');
const before = sent.length; await sendSerieDue(env, deps, Date.now() + 1000); assert.equal(sent.filter((m) => m.to === 'meno@example.com').length, 1, 'sigue sin enviar'); assert.ok(sent.length >= before);
await sendSerieDue({ ...env, SERIES: 'embarazo,bebe,menopausia' }, deps, Date.now() + 2000);
assert.equal(sent.at(-1).to, 'meno@example.com'); assert.match(sent.at(-1).subject, /Dormir mal/);

// Buscando embarazo (29 nov): sin envíos hasta que Gonzalo lo revise → solo bienvenida; al activarla, empieza por el tema elegido
r = await handleSerie(env, { etapa: 'fertilidad', email: 'fert@example.com', ref: 'pruebas', consent: true, from: 'fertilidad' }, deps);
assert.equal(r.status, 200); assert.match(sent.at(-1).subject, /Te has apuntado a Hera · Buscando embarazo/);
const fert = [...rows.values()].find((x) => x.etapa === 'fertilidad');
assert.equal(stepsFor(fert)[0].key, 'pruebas'); assert.equal(stepsFor(fert).length, 8); assert.match(fert.src, /fertilidad/);
await sendSerieDue({ ...env, SERIES: 'embarazo,bebe,menopausia' }, deps, Date.now() + 1000); assert.equal(sent.filter((m) => m.to === 'fert@example.com').length, 1, 'fertilidad sigue sin enviar');
await sendSerieDue({ ...env, SERIES: 'embarazo,bebe,menopausia,fertilidad' }, deps, Date.now() + 2000);
assert.equal(sent.at(-1).to, 'fert@example.com'); assert.match(sent.at(-1).subject, /pruebas/); assert.match(sent.at(-1).html, /Preguntar a Gonzalo/);
assert.equal(sent.filter((m) => /^Quién te escribe/.test(m.subject)).length, 1, 'solo el correo del día siguiente de Embarazo');
assert.match(introEmail('bebe', { unsub: 'https://x' }).html, /¿Lactancia\? Desde 99 €\./);
assert.match(introEmail('menopausia', { unsub: 'https://x' }).text, /Gonzalo Nozaleda/);

// Correos: sin HTML inyectado y con aviso de urgencias
const m = serieEmail('embarazo', SERIE.embarazo[0], { first: true, unsub: 'https://x' });
assert.match(m.text, /Darme de baja: https:\/\/x/); assert.match(m.html, /112/);

// Baja: el enlace firmado borra la fila; uno falso, no
const link = sent.find((x) => x.to === 'meno@example.com').html.match(/href="([^"]*serie\/baja[^"]*)"/)[1].replace(/&amp;/g, '&');
const u = new URL(link);
const bad = await handleSerieBaja(env, new Request(u.href.replace(/s=[^&]+/, 's=mal')), new URL(u.href.replace(/s=[^&]+/, 's=mal')), deps);
assert.match(await bad.text(), /no válido/);
const conf = await handleSerieBaja(env, new Request(u.href), u, deps); assert.match(await conf.text(), /Sí, darme de baja/);
assert.ok(rows.has(meno.id));
await handleSerieBaja(env, new Request(u.href, { method: 'POST' }), u, deps);
assert.ok(!rows.has(meno.id)); assert.ok(bumps.includes('serie_baja'));

// Panel
const card = await serieCard(env, deps.openEmail, (ts) => new Date(ts).toISOString());
assert.match(card, /Acompañamiento gratis por correo/); assert.match(card, /ana@example\.com/); assert.match(card, /semana 20/);
assert.match(card, /Correo del día siguiente: 3 enviados · 1 pendientes/);

// Fin de la serie: tras el último correo, next_at queda vacío y a los 60 días se borra
const last = rows.get(ana.id); last.idx = 38; last.next_at = Date.now(); last.last_ts = Date.now();
await sendSerieDue(env, deps, Date.now() + 1000); assert.equal(rows.get(ana.id).next_at, null);
await sendSerieDue(env, deps, Date.now() + 61 * DAY); assert.ok(!rows.has(ana.id));
// Copia para el equipo (COPY_TO): un correo aparte, con el asunto marcado y sin el enlace de baja de la usuaria
{ const e2 = { ...env, COPY_TO: 'equipo@example.com' }; const c0 = sent.length;
  assert.equal((await handleSerie(e2, { etapa: 'embarazo', email: 'copia-prueba@example.com', ref: 12, consent: true }, deps)).status, 200);
  const nuevos = sent.slice(c0); const orig = nuevos.find((m) => m.to === 'copia-prueba@example.com'); const copia = nuevos.find((m) => m.to === 'equipo@example.com');
  assert.ok(orig && copia, 'llega a la usuaria y una copia al equipo'); assert.match(copia.subject, /^Copia · /); assert.match(copia.html, /copia-prueba@example\.com/);
  assert.match(orig.html, /serie\/baja/); assert.doesNotMatch(copia.html, /serie\/baja/); assert.doesNotMatch(copia.text, /serie\/baja/); }
// Niños (borrador, sin activar): 6 temas de la edad elegida, uno por semana; la portada no lo ofrece todavía
{ const st = stepsFor({ etapa: 'ninos', ref: 'n10', anchor: 0 }); assert.equal(st.length, 6); assert.ok(st.every((x) => x.band === 'n10')); assert.equal(st[1].due, 7 * DAY);
  assert.equal(stepsFor({ etapa: 'ninos', ref: 'raro', anchor: 0 })[0].band, 'n3');
  const m = serieEmail('ninos', st[0], { first: true, unsub: '#' }); assert.match(m.html, /Lucía, pediatra/); assert.match(m.html, /6 semanas/); assert.match(m.html, /¿Una duda con tu hijo\?|Quiero que me acompañen/); }
console.log('Acompañamiento gratis por correo: OK');
