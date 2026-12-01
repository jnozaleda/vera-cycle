// Hera · panel privado para el móvil: GET /panel?k=<DASH_KEY>&d=1|7|30 (sin d: hoy)
// Página generada en el servicio (sin JS, sin login: la clave va en el enlace, guárdalo en favoritos).
// Datos: recuentos por día (tabla counts, sin límite de fechas), actividad reciente (tabla activity, 31 días)
// y consultas abiertas (KV). Los dispositivos en modo equipo no envían nada, así que no aparecen.

import { eventText, deviceText } from './activity.js';
import { PLANS } from './stripe.js';
import { listFailures } from './bounces.js';
import { openEmail } from './relay.js';
import { serieCard } from './serie.js';
import { listWa, maskPhone, WA_STATES } from './whatsapp.js';
import { emailTypo } from '../../app/js/email-typo.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Formateadores en caché: crear un Intl.DateTimeFormat por fila agotaba el tiempo de CPU del Worker (error 1102)
const FMT = new Map();
const madrid = (ts, opts) => {
  const key = JSON.stringify(opts || {});
  let f = FMT.get(key);
  if (!f) { f = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', ...opts }); FMT.set(key, f); }
  return f.format(new Date(ts));
};
// Día de Madrid por hora (memoizado): la mayoría de filas comparten hora
const DAY = new Map();
const dayISO = (ts) => {
  const hk = Math.floor(ts / 3600000);
  let d = DAY.get(hk);
  if (!d) { d = madrid(hk * 3600000, { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-'); DAY.set(hk, d); }
  return d;
};
const PROS = [['gineco', 'Gonzalo'], ['matrona', 'Marina'], ['pediatra', 'Lucía']];
const STAGES = [['pregnancy', 'Embarazo'], ['postpartum', 'Posparto'], ['cycle', 'Ciclo'], ['menopause', 'Menopausia']];
// El embudo de la app se mide paso a paso desde el 31 oct por la noche: antes de eso solo cuenta como «abrieron»
const APP_FUNNEL_FROM = Date.parse('2026-11-01T00:00:00+01:00');
const is = (e, names) => names.some((n) => e === n || e.startsWith(`${n}:`));
const pct = (a, t) => (t ? `${Math.round((a * 100) / t)} %` : '—');
// Marcas de anuncio: la visita desde el anuncio y lo que la app o el servicio apuntan después con la marca guardada (30 días)
const AD_MARK = ['anuncio_visita', 'consulta_anuncio', 'instalada_anuncio', 'vuelta_anuncio'];
const AD_GROUPS = [['prioritaria', 'Consulta prioritaria (29 €)'], ['matrona', 'Matrona'], ['gineco', 'Ginecólogo'], ['pediatra', 'Pediatra'], ['lactancia', 'Lactancia'], ['gineco_latam', 'Ginecólogo · Argentina'], ['pediatra_latam', 'Pediatra · Argentina'], ['gineco_resto_latam', 'Ginecólogo · México, Chile y Colombia'], ['pediatra_resto_latam', 'Pediatra · México, Chile y Colombia'], ['matrona_resto_latam', 'Matrona · México, Chile y Colombia'], ['', 'Sin grupo (enlace de sitio u otro)']];
const TABS = [['today', 'Hoy'], ['diary', 'Diario'], ['care', 'Cuidados'], ['guide', 'Dudas'], ['baby', 'Tu bebé'], ['cycle', 'Ciclo'], ['trends', 'Patrones']];
const DIARY = [['sintoma', 'Síntomas'], ['animo', 'Ánimo'], ['regla', 'Regla'], ['dato', 'Peso, sueño o temperatura'], ['flujo', 'Flujo'], ['estres', 'Estrés'], ['intimidad', 'Relaciones'], ['ovulacion', 'Test de ovulación']];

/**
 * Embudo por persona y día (actividad anónima). Cada paso es [texto, ...eventos]; quien llega a un paso cuenta también
 * en los anteriores. Devuelve las personas de cada paso, cuántas se caen ahí y la lista de las últimas caídas.
 */
export function dropoff(act, steps, ad = null) {
  const reached = new Map(); // persona-día → { paso más avanzado, última hora, dispositivo }
  for (const r of act) {
    if (!r.p) continue;
    const i = steps.findIndex(([, ...ev]) => is(r.e, ev));
    if (i < 0) continue;
    const k = `${dayISO(r.ts)}:${r.p}`;
    const c = reached.get(k);
    if (!c) reached.set(k, { step: i, ts: r.ts, d: r.d, p: r.p });
    else { c.step = Math.max(c.step, i); if (r.ts > c.ts) { c.ts = r.ts; c.d = r.d; } }
  }
  const rows = steps.map(([label], i) => {
    const hit = [...reached].filter(([, c]) => c.step >= i);
    return { label, n: hit.length, ad: ad ? hit.filter(([k]) => ad.has(k)).length : 0 };
  });
  rows.forEach((row, i) => { const last = i === rows.length - 1; row.lost = last ? 0 : row.n - rows[i + 1].n; row.lostAd = last ? 0 : row.ad - rows[i + 1].ad; });
  const started = rows[0].n, done = rows[rows.length - 1].n;
  const lost = [...reached.values()].filter((c) => c.step < steps.length - 1).sort((a, b) => b.ts - a.ts);
  return { rows, started, done, dropped: started - done, lost, startedAd: rows[0].ad, doneAd: rows[rows.length - 1].ad };
}

/** Páginas más vistas de hera-gine.com según Cloudflare Web Analytics (sin cookies). Necesita el secreto CF_ANALYTICS_TOKEN. */
async function topPages(env, days) {
  if (!env.CF_ANALYTICS_TOKEN || !env.CF_ACCOUNT_ID) return { error: 'Falta la clave de Cloudflare (CF_ANALYTICS_TOKEN).' };
  const to = new Date(); const from = new Date(to.getTime() - days * 86400000);
  const query = `query($acc: string!, $from: Time!, $to: Time!) { viewer { accounts(filter: { accountTag: $acc }) {
    rumPageloadEventsAdaptiveGroups(limit: 25, orderBy: [count_DESC], filter: { datetime_geq: $from, datetime_leq: $to, requestHost: "hera-gine.com" }) { count dimensions { requestPath } } } } }`;
  try {
    const r = await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: { Authorization: `Bearer ${env.CF_ANALYTICS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables: { acc: env.CF_ACCOUNT_ID, from: from.toISOString(), to: to.toISOString() } }) });
    const j = await r.json();
    if (j.errors?.length) return { error: j.errors.map((e) => e.message).join(' · ').slice(0, 300) };
    const rows = j.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || [];
    // Une «/guias/x» y «/guias/x/» y quita /index.html
    const m = new Map();
    for (const x of rows) { const pth = (x.dimensions.requestPath || '/').replace(/index\.html$/, '').replace(/(.)\/$/, '$1'); m.set(pth, (m.get(pth) || 0) + x.count); }
    // Países: visitas a la web y a la app (/app) por país
    const q2 = `query($acc: string!, $from: Time!, $to: Time!) { viewer { accounts(filter: { accountTag: $acc }) {
      rumPageloadEventsAdaptiveGroups(limit: 2000, filter: { datetime_geq: $from, datetime_leq: $to, requestHost: "hera-gine.com" }) { count dimensions { countryName requestPath } } } } }`;
    const r2 = await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: { Authorization: `Bearer ${env.CF_ANALYTICS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q2, variables: { acc: env.CF_ACCOUNT_ID, from: from.toISOString(), to: to.toISOString() } }) });
    const j2 = await r2.json();
    const c = new Map();
    for (const x of j2.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || []) {
      const k = x.dimensions.countryName || '?'; const o = c.get(k) || { web: 0, app: 0 };
      if (/^\/app(\/|$)/.test(x.dimensions.requestPath || '')) o.app += x.count; else o.web += x.count;
      c.set(k, o);
    }
    const countries = [...c].sort((a, b) => (b[1].web + b[1].app) - (a[1].web + a[1].app)).slice(0, 12);
    return { rows: [...m].sort((a, b) => b[1] - a[1]).slice(0, 20), countries, countryError: j2.errors?.length ? j2.errors[0].message : '' };
  } catch (e) { return { error: e.message }; }
}
const countryName = (k) => { try { return new Intl.DisplayNames(['es'], { type: 'region' }).of(k) || k; } catch { return k; } };
const COUNTRY = { ES: 'España', MX: 'México', AR: 'Argentina', CO: 'Colombia', CL: 'Chile', PE: 'Perú', US: 'Estados Unidos', FR: 'Francia', DE: 'Alemania', GB: 'Reino Unido', PT: 'Portugal', IT: 'Italia', NL: 'Países Bajos', IE: 'Irlanda', VE: 'Venezuela', EC: 'Ecuador', UY: 'Uruguay', BR: 'Brasil' };

// Ruedita de carga (Noza, 1 dic): la página sale al momento con la ruedita y el panel llega después en la misma respuesta
// (se calcula mientras tanto). Al tocar una pestaña o un enlace del panel, la ruedita sale encima hasta que carga lo nuevo.
const SPIN_CSS = '<style>#hera-ld{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(250,249,244,.82);z-index:99;font:14px -apple-system,sans-serif;color:#6E6C67}#hera-ld i{width:34px;height:34px;border:3px solid #E5E1D8;border-top-color:#45574C;border-radius:50%;animation:hera-sp .8s linear infinite}@keyframes hera-sp{to{transform:rotate(360deg)}}@media (prefers-color-scheme:dark){#hera-ld{background:rgba(22,27,24,.85);color:#ABB2AC}#hera-ld i{border-color:#2E3832;border-top-color:#A9C2B2}}</style>';
const SPIN_HTML = '<div id="hera-ld"><i></i><span>Cargando…</span></div>';
export const SPIN_CLICK = `${SPIN_CSS}<script>document.addEventListener('click',(e)=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||a.target||e.metaKey||e.ctrlKey)return;const h=a.getAttribute('href')||'';if(!(h.startsWith('?')||h.startsWith('/panel')))return;if(!document.getElementById('hera-ld'))document.body.insertAdjacentHTML('beforeend',${JSON.stringify(SPIN_HTML)});});addEventListener('pageshow',(e)=>{if(e.persisted)document.getElementById('hera-ld')?.remove()});</script>`;
/** Respuesta que enseña la ruedita al momento y luego el HTML que devuelva work() */
export function withSpinner(work, headers) {
  const enc = new TextEncoder(); const { readable, writable } = new TransformStream(); const w = writable.getWriter();
  (async () => {
    await w.write(enc.encode(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">${SPIN_CSS}</head><body style="margin:0;background:#FAF9F4">${SPIN_HTML}`));
    let html; try { html = await work(); } catch (e) { console.log(`panel ${e.message}`); html = '<p style="font:15px -apple-system,sans-serif;padding:20px">No se ha podido cargar. Vuelve a intentarlo.</p>'; }
    await w.write(enc.encode(html.replace(/^<!doctype html>/i, '') + '<script>document.getElementById("hera-ld")?.remove()</script>'));
    await w.close();
  })();
  return new Response(readable, { headers });
}

export async function panel(env, url, openThreads) {
  const days = [1, 7, 30].includes(Number(url.searchParams.get('d'))) ? Number(url.searchParams.get('d')) : 1; // Noza, 1 dic: por defecto, hoy
  const now = Date.now();
  const from = dayISO(now - (days - 1) * 86400000);
  // La gráfica diaria necesita al menos 7 días; los totales solo cuentan el periodo elegido.
  const rows = (await env.DB.prepare('SELECT day, k, n FROM counts WHERE day >= ?1').bind(dayISO(now - (Math.max(days, 7) - 1) * 86400000)).all()).results || [];
  const tot = {}; const byDay = {};
  for (const r of rows) { if (r.day >= from) tot[r.k] = (tot[r.k] || 0) + r.n; (byDay[r.day] ||= {})[r.k] = r.n; }
  const g = (k) => tot[k] || 0;
  const sum = (prefix) => Object.entries(tot).filter(([k]) => k.startsWith(prefix)).reduce((a, [, n]) => a + n, 0);
  // La gráfica enseña al menos 7 días, así que se lee la actividad de max(días, 7); el resto de tarjetas usa solo el periodo elegido.
  const actAll = (await env.DB.prepare('SELECT ts, e, d, p FROM activity WHERE ts > ?1 ORDER BY ts DESC').bind(now - Math.max(days, 7) * 86400000).all()).results || [];
  // Mismos días de calendario (Madrid) que los contadores: «Hoy» es desde las 00:00, no las últimas 24 h
  const act = actAll.filter((r) => dayISO(r.ts) >= from);
  const open = openThreads ? await openThreads(env) : { pendientes: {}, fuera_plazo: {} };
  const fails = await listFailures(env).catch(() => []);
  // Quienes pidieron «Avísame» de WhatsApp (worker.js /avisame): fecha y correo, para avisarles cuando vuelva
  const waAvisos = await (async () => {
    const out = []; let cursor;
    do {
      const l = await env.KV.list({ prefix: 'wa_aviso:', cursor }); cursor = l.list_complete ? null : l.cursor;
      for (const k of l.keys) { const v = await env.KV.get(k.name, 'json'); if (v) out.push({ at: v.at, src: v.src, email: await openEmail(env, v.u).catch(() => '') }); }
    } while (cursor);
    return out.sort((a, b) => b.at - a.at);
  })().catch(() => []);
  // Consultas guardadas sin pagar (KV hold:, 7 días): solo el principio del correo, nunca el correo entero ni la duda
  const holds = [];
  try {
    const { keys = [] } = await env.KV.list({ prefix: 'hold:' });
    for (const k of keys.slice(0, 30)) {
      const raw = await env.KV.get(k.name, 'json');
      if (!raw) continue;
      let h = {};
      try { h = JSON.parse(await openEmail(env, raw.x)); } catch { /* sin descifrar */ }
      const [lp = '', dom = ''] = String(h.email || '').split('@');
      holds.push({ id: k.name.slice(5), to: raw.to || h.to, at: raw.at || 0, rem: raw.rem === true ? 1 : Number(raw.rem) || 0, r1: raw.r1 || 0, ad: h.src === 'ads' ? (h.camp || 'anuncio') : '', ver: raw.bf ? '1 €' : raw.prio ? '29 €' : '5 €', mail: lp ? `${lp.slice(0, 3)}…@${dom}` : '—' });
    }
    holds.sort((a, b) => b.at - a.at);
  } catch { /* sin KV */ }
  const was = await listWa(env).catch(() => []);
  const pages = await topPages(env, days);

  // Persona-día (etiqueta anónima diaria) → sus eventos. «De anuncio» = persona-día con una marca de anuncio, sin la
  // revisión automática de Google (todo lo suyo viene de un navegador «otro»).
  for (const r of actAll) r.k = r.p ? `${dayISO(r.ts)}:${r.p}` : '';
  const group = (list) => { const m = new Map(); for (const r of list) if (r.k) (m.get(r.k) || m.set(r.k, []).get(r.k)).push(r); return m; };
  const isAd = ([, v]) => { const ds = v.filter((r) => r.d); return v.some((r) => is(r.e, AD_MARK)) && !(ds.length && ds.every((r) => r.d === 'otro-web')); };
  // Prueba en México y Argentina (campañas …_latam): va aparte; «de anuncio» en el resto del panel es solo España
  const campOfV = (v) => { for (const r of v) { const m = /^(?:anuncio_visita|consulta_anuncio):([a-z0-9_]+)$/.exec(r.e); if (m) return m[1]; } return ''; };
  const isLatam = ([, v]) => /_latam$/.test(campOfV(v));
  const byKeyAll = group(actAll);
  const AD_ALL = new Set([...byKeyAll].filter((x) => isAd(x) && !isLatam(x)).map(([k2]) => k2));
  const byKey = group(act);
  const AD = new Set([...byKey].filter((x) => isAd(x) && !isLatam(x)).map(([k2]) => k2));
  const LATAM = new Set([...byKey].filter((x) => isAd(x) && isLatam(x)).map(([k2]) => k2));
  /** Cuántos eventos (o personas por día) de anuncio hay con estos nombres */
  const adCount = (names, persons = false) => {
    let c = 0; const ks = new Set();
    for (const r of act) if (r.k && AD.has(r.k) && is(r.e, names)) { c += 1; ks.add(r.k); }
    return persons ? ks.size : c;
  };
  const adNote = (a, x) => (a === undefined ? '' : `<small class="adn${a ? '' : ' zero'}">${a ? `${a} de anuncio · ${pct(a, x)}` : '0 de anuncio'}</small>`);
  /** pairs: [texto, total, parte de anuncio (opcional)]; all: también las filas a 0 */
  const bars = (pairs, all = false) => {
    const vis = all ? pairs : pairs.filter(([, x]) => x > 0);
    if (!vis.length || !vis.some(([, x]) => x > 0) && !all) return '<p class="mute">Nada todavía.</p>';
    const max = Math.max(1, ...vis.map(([, x]) => x));
    return `<ul class="bars">${vis.map(([k2, x, a]) => { const w = Math.round((x / max) * 100); return `<li><span>${esc(k2)}${adNote(a, x)}</span><b>${x}</b><i style="width:${w}%"></i>${a ? `<i class="ad" style="width:${(w * Math.min(a / (x || 1), 1)).toFixed(1)}%"></i>` : ''}</li>`; }).join('')}</ul>`;
  };
  const withAd = (label, total, names, persons = false) => [label, total, adCount(names, persons)];

  // Personas por día (app y web), con la huella diaria anónima
  const n = Math.max(days, 7);
  const slots = Array.from({ length: n }, (_, i) => now - (n - 1 - i) * 86400000);
  const adWeb = {}; const adApp = {};
  for (const k2 of AD_ALL) {
    const v = byKeyAll.get(k2); const d = k2.slice(0, 10);
    if (v.some((r) => r.e === 'portada')) adWeb[d] = (adWeb[d] || 0) + 1;
    if (v.some((r) => r.e === 'apertura')) adApp[d] = (adApp[d] || 0) + 1;
  }
  const perDay = slots.map((ts) => {
    const iso = dayISO(ts); const d = byDay[iso] || {};
    return { ts, label: madrid(ts, { day: 'numeric', month: 'short' }).replace('.', ''), a: d.personas_app || 0, w: d.personas_portada || 0, aa: adApp[iso] || 0, aw: adWeb[iso] || 0 };
  });
  const maxDay = Math.max(1, ...perDay.map((x) => Math.max(x.a, x.w)));
  const W = 360, H = 150, TOP = 16, CH = H - TOP - 22, gw = W / n, bw = Math.min(16, gw * 0.38);
  const y = (v) => TOP + CH - (CH * v) / maxDay;
  const rect = (x, v, fill, min = 1.5) => `<rect x="${x.toFixed(1)}" y="${(TOP + CH - Math.max((CH * v) / maxDay, min)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max((CH * v) / maxDay, min).toFixed(1)}" rx="2" fill="${fill}"/>`;
  const chart = [`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Personas por día" style="display:block">`];
  for (const gl of [0.5, 1]) { const yy = y(maxDay * gl); chart.push(`<line x1="0" x2="${W}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="var(--line)"/><text x="0" y="${(yy - 4).toFixed(1)}" font-size="9.5" fill="var(--mute)">${Math.round(maxDay * gl)}</text>`); }
  perDay.forEach((x, i) => {
    const cx = i * gw + gw / 2;
    const info = `${x.label} · App ${x.a}${x.aa ? ` (${x.aa} de anuncio)` : ''} · Web ${x.w}${x.aw ? ` (${x.aw} de anuncio)` : ''}`;
    chart.push(`<g class="day" data-t="${esc(info)}"><title>${esc(info)}</title><rect x="${(i * gw).toFixed(1)}" y="0" width="${gw.toFixed(1)}" height="${H}" fill="transparent"/>`);
    chart.push(rect(cx - bw - 1, x.a, 'var(--plum)'));
    if (x.aa) chart.push(rect(cx - bw - 1, Math.min(x.aa, x.a), 'var(--ad)', 0));
    chart.push(rect(cx + 1, x.w, 'var(--web)'));
    if (x.aw) chart.push(rect(cx + 1, Math.min(x.aw, x.w), 'var(--ad)', 0));
    if (n <= 7) chart.push(`<text x="${cx.toFixed(1)}" y="${(y(Math.max(x.a, x.w)) - 4).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="var(--mute)">${x.a + x.w}</text>`);
    if (n <= 7 || madrid(x.ts, { weekday: 'short' }).startsWith('lun') || i === n - 1) {
      const anc = i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'; const lx = i === n - 1 ? W : i === 0 ? 0 : cx;
      chart.push(`<text x="${lx.toFixed(1)}" y="${H - 8}" text-anchor="${anc}" font-size="9.5" fill="var(--mute)">${esc(x.label)}</text>`);
    }
    chart.push('</g>');
  });
  chart.push('</svg>');
  const sumOf = (f) => perDay.reduce((acc, x) => acc + x[f], 0);

  // Consultas por día: anuncio España, anuncio Latinoamérica y el resto (orgánico); de los contadores, sin equipo ni pruebas
  const cDay = slots.map((ts) => {
    const d = byDay[dayISO(ts)] || {};
    const total = (d['consulta:gineco'] || 0) + (d['consulta:matrona'] || 0) + (d['consulta:pediatra'] || 0);
    const es = Math.min(total, (d.anuncio_consulta || 0) + (d.anuncio_consulta_pagada || 0));
    const la = Math.min(total - es, (d.latam_consulta || 0) + (d.latam_consulta_pagada || 0));
    return { ts, label: madrid(ts, { day: 'numeric', month: 'short' }).replace('.', ''), total, es, la, org: total - es - la };
  });
  const maxC = Math.max(1, ...cDay.map((x) => x.total));
  const cbw = Math.min(26, gw * 0.6);
  const yc = (v) => TOP + CH - (CH * v) / maxC;
  const cchart = [`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Consultas por día" style="display:block">`];
  for (const gl of [0.5, 1]) { const yy = yc(maxC * gl); cchart.push(`<line x1="0" x2="${W}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="var(--line)"/><text x="0" y="${(yy - 4).toFixed(1)}" font-size="9.5" fill="var(--mute)">${Math.round(maxC * gl)}</text>`); }
  cDay.forEach((x, i) => {
    const cx = i * gw + gw / 2; const x0 = cx - cbw / 2;
    const info = `${x.label} · ${x.total} ${x.total === 1 ? 'consulta' : 'consultas'} · orgánico ${x.org} · anuncio España ${x.es} · anuncio Latinoamérica ${x.la}`;
    cchart.push(`<g class="day" data-t="${esc(info)}"><title>${esc(info)}</title><rect x="${(i * gw).toFixed(1)}" y="0" width="${gw.toFixed(1)}" height="${H}" fill="transparent"/>`);
    let base = 0;
    for (const [v, fill] of [[x.org, 'var(--plum)'], [x.es, 'var(--es)'], [x.la, 'var(--la)']]) {
      if (!v) continue;
      const h = (CH * v) / maxC; base += h;
      cchart.push(`<rect x="${x0.toFixed(1)}" y="${(TOP + CH - base).toFixed(1)}" width="${cbw.toFixed(1)}" height="${Math.max(h - 1, 1).toFixed(1)}" rx="2" fill="${fill}"/>`);
    }
    if (!x.total) cchart.push(`<rect x="${x0.toFixed(1)}" y="${(TOP + CH - 1.5).toFixed(1)}" width="${cbw.toFixed(1)}" height="1.5" rx="1" fill="var(--line)"/>`);
    if (n <= 7 || x.total === maxC) cchart.push(`<text x="${cx.toFixed(1)}" y="${(yc(x.total) - 4).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="var(--mute)">${x.total}</text>`);
    if (n <= 7 || madrid(x.ts, { weekday: 'short' }).startsWith('lun') || i === n - 1) {
      const anc = i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'; const lx = i === n - 1 ? W : i === 0 ? 0 : cx;
      cchart.push(`<text x="${lx.toFixed(1)}" y="${H - 8}" text-anchor="${anc}" font-size="9.5" fill="var(--mute)">${esc(x.label)}</text>`);
    }
    cchart.push('</g>');
  });
  cchart.push('</svg>');
  const cSum = (f) => cDay.reduce((acc, x) => acc + x[f], 0);

  // Visitas y consultas por día (Noza, 20 nov): mismos tres colores que el embudo (España, Latinoamérica, resto)
  // y selector Todo / Web / App. Todo sale de la actividad (personas del día), así personas y consultas cuadran.
  const dv = slots.map((ts) => ({ ts, iso: dayISO(ts), label: madrid(ts, { day: 'numeric', month: 'short' }).replace('.', ''),
    v: { all: { es: 0, la: 0, ot: 0 }, web: { es: 0, la: 0, ot: 0 }, app: { es: 0, la: 0, ot: 0 } },
    c: { all: { es: 0, la: 0, ot: 0 }, web: { es: 0, la: 0, ot: 0 }, app: { es: 0, la: 0, ot: 0 } } }));
  const dvBy = new Map(dv.map((x) => [x.iso, x]));
  for (const ent of byKeyAll) {
    const [k2, v] = ent; const x = dvBy.get(k2.slice(0, 10)); if (!x) continue;
    const o = isAd(ent) ? (isLatam(ent) ? 'la' : 'es') : 'ot';
    const web = v.some((r) => r.e === 'portada'), app = v.some((r) => r.e === 'apertura');
    if (web || app) x.v.all[o]++;
    if (web) x.v.web[o]++;
    if (app) x.v.app[o]++;
    const nc = v.filter((r) => /^consulta:(gineco|matrona|pediatra)$/.test(r.e)).length;
    if (nc) {
      const onApp = !v.some((r) => r.e === 'enviada_portada' || r.e === 'pregunta_portada') && v.some((r) => /-app$/.test(r.d || '') || r.e === 'apertura');
      x.c.all[o] += nc; x.c[onApp ? 'app' : 'web'][o] += nc;
    }
  }
  const ORG = [['es', 'var(--es)'], ['la', 'var(--la)'], ['ot', 'var(--plum)']];
  const tot3 = (o) => o.es + o.la + o.ot;
  const fmtPct = (a, b) => (b ? `${Math.round((a * 100) / b)} %` : '');
  const stack = (kind, mode, label) => {
    const mx = Math.max(1, ...dv.map((x) => tot3(x[kind][mode])));
    const bw2 = Math.min(26, gw * 0.6); const yk = (val) => TOP + CH - (CH * val) / mx;
    const out = [`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${label}" style="display:block">`];
    dv.forEach((x, i) => {
      const o = x[kind][mode]; const t = tot3(o); const cx = i * gw + gw / 2; const x0 = cx - bw2 / 2;
      const vis = tot3(x.v[mode]); const pc = kind === 'c' && t ? fmtPct(t, vis) : '';
      const info = `${x.label} · ${t} ${kind === 'v' ? (t === 1 ? 'persona' : 'personas') : (t === 1 ? 'consulta' : 'consultas')}${pc ? ` (${pc} de las visitas)` : ''} · anuncio España ${o.es} · anuncio Latinoamérica ${o.la} · resto ${o.ot}`;
      out.push(`<g class="day" data-t="${esc(info)}"><title>${esc(info)}</title><rect x="${(i * gw).toFixed(1)}" y="0" width="${gw.toFixed(1)}" height="${H}" fill="transparent"/>`);
      let base = 0;
      for (const [k3, fill] of ORG) { const val = o[k3]; if (!val) continue; const h = (CH * val) / mx; base += h; out.push(`<rect x="${x0.toFixed(1)}" y="${(TOP + CH - base).toFixed(1)}" width="${bw2.toFixed(1)}" height="${Math.max(h - 1, 1).toFixed(1)}" rx="2" fill="${fill}"/>`); }
      if (!t) out.push(`<rect x="${x0.toFixed(1)}" y="${(TOP + CH - 1.5).toFixed(1)}" width="${bw2.toFixed(1)}" height="1.5" rx="1" fill="var(--line)"/>`);
      if (n <= 7 || t === mx) out.push(`<text x="${cx.toFixed(1)}" y="${(yk(t) - 4).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="var(--ink)" font-weight="600">${t}</text>`);
      if (n <= 7 || madrid(x.ts, { weekday: 'short' }).startsWith('lun') || i === n - 1) {
        const anc = i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'; const lx = i === n - 1 ? W : i === 0 ? 0 : cx;
        out.push(`<text x="${lx.toFixed(1)}" y="${H - 8}" text-anchor="${anc}" font-size="9.5" fill="var(--mute)">${esc(x.label)}</text>`);
      }
      out.push('</g>');
    });
    out.push('</svg>'); return out.join('');
  };
  // Línea del % de visitas que consultó (Noza, 20 nov): franja propia encima de las consultas, mismos días
  const pctBand = (mode) => {
    const PH = 56, PT = 16, HB = PT + PH + 8;
    const ps = dv.map((x) => { const vv = tot3(x.v[mode]); return vv ? (tot3(x.c[mode]) * 100) / vv : null; });
    const pmx = Math.max(20, Math.ceil(Math.max(0, ...ps.filter((q) => q != null)) / 10) * 10);
    const yq = (q) => PT + PH - (PH * q) / pmx;
    const out = [`<svg viewBox="0 0 ${W} ${HB}" width="100%" role="img" aria-label="% de visitas que consultó" style="display:block">`];
    for (const q of [0, pmx / 2, pmx]) out.push(`<line x1="0" x2="${W}" y1="${yq(q).toFixed(1)}" y2="${yq(q).toFixed(1)}" stroke="var(--line)"${q ? ' stroke-dasharray="3 4"' : ''}/><text x="${W}" y="${(yq(q) - 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="var(--mute)">${q} %</text>`);
    const pts = ps.map((q, i) => (q == null ? null : [i * gw + gw / 2, yq(q), q]));
    let seg = [];
    const segs = [];
    for (const pt of pts) { if (pt) seg.push(pt); else { if (seg.length) segs.push(seg); seg = []; } }
    if (seg.length) segs.push(seg);
    for (const sg of segs) if (sg.length > 1) out.push(`<polyline fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" points="${sg.map(([x, y2]) => `${x.toFixed(1)},${y2.toFixed(1)}`).join(' ')}"/>`);
    for (const pt of pts) if (pt) out.push(`<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="2.8" fill="var(--card)" stroke="var(--ink)" stroke-width="1.6"/>${n <= 7 ? `<text x="${pt[0].toFixed(1)}" y="${(pt[1] - 6).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--ink)">${Math.round(pt[2])} %</text>` : ''}`);
    out.push('</svg>'); return out.join('');
  };
  // Prueba Black Friday (20 nov – 1 dic): las dos versiones para quien llega por anuncio
  const abPeople = (v) => new Set(act.filter((r) => r.e === `ab_visita:${v}` && r.p).map((r) => `${dayISO(r.ts)}:${r.p}`)).size;
  const abRows = [['pago', 'Consulta · 9 € (22–23 nov), 5 € desde el 24 nov'], ['prio', 'Prioritaria · 29 € (desde el 22 nov)'], ['bf', 'Black Friday · 1 €'], ['gratis', 'La de siempre · 2 gratis']].map(([v, t]) => ({ v, t, pp: abPeople(v), cq: g(`consulta_ab:${v}`), gu: g({ pago: 'consulta_guardada', prio: 'prio_guardada', bf: 'bf_guardada' }[v] || '-') }));
  // A medias (Noza, 22 nov): enviaron la consulta (se guardó) pero no pagaron
  const medias = (r) => (r.v === 'gratis' ? null : Math.max(0, r.gu - r.cq));
  // Escribir gratis, pagar después (24 nov): enviadas sin pagar → valoradas por la profesional → pagadas tras la valoración
  const valRows = [['Enviaron su duda gratis', g('valora_enviada')], ['La profesional la valoró', g('valorada')], ['Vieron la página de pago (Hera)', g('pago_pagina:valorada')], ['Pulsaron «Pagar» (fueron a Stripe)', g('pago_inicio:valorada')], ['Pagaron la respuesta (5 €)', g('valorada_pagada')], ['Respondidas gratis (rápidas)', g('valorada_gratis')], ['Urgentes (sin pago)', g('valorada_urgente')], ['Recordatorio de pago a las 24 h', g('valorada_recordatorio')], ['Correo de opinión enviado (no pagaron)', g('opinion_enviada')], ...[['precio', 'El precio'], ['pago', 'El pago (tarjeta, moneda…)'], ['saber', 'No sabía qué iba a recibir'], ['confianza', 'No me fiaba'], ['ya', 'Ya no lo necesitaba'], ['otra', 'Otra cosa']].map(([r, l]) => [`&nbsp;&nbsp;Motivo: ${l}`, g(`opinion:${r}`)])];
  const valCard = valRows.some(([, n]) => n) ? `<div class="card" id="valora"><h2>Escribir gratis, pagar después</h2><table>${valRows.map(([l, n]) => `<tr><td>${l}</td><td style="text-align:right;font-variant-numeric:tabular-nums"><b>${n}</b></td></tr>`).join('')}</table><p class="mute" style="margin-top:6px">Desde el 24 nov, en la portada: la duda llega gratis a la profesional. Si es rápida, la contesta gratis (con la oferta de seguir por 5 €); si necesita más, contesta en 2-3 líneas con lo que necesita y la usuaria paga 5 € por la respuesta completa.</p></div>` : '';
  const abCard = abRows.some((r) => r.pp || r.cq) ? `<div class="card" id="prueba-bf"><h2>Pruebas de precio</h2><table><tr><th>Versión</th><th>Personas</th><th>Enviaron</th><th>A medias</th><th>Pagadas</th><th>%</th><th>Pagos</th></tr>${abRows.map((r) => `<tr><td>${r.t}</td><td>${r.pp}</td><td>${r.v === 'gratis' ? r.cq : r.gu}</td><td>${medias(r) == null ? '—' : medias(r)}</td><td>${r.cq}</td><td>${r.pp ? fmtPct(r.cq, r.pp) : '—'}</td><td>${r.v === 'bf' ? g('pago:bf1') : r.v === 'prio' ? g('pago:prio29') : r.v === 'pago' ? g('pago:suelta') : '—'}</td></tr>`).join('')}</table><p class="mute" style="margin-top:6px">Black Friday y la de siempre: hasta el 21 nov, visitas de anuncio repartidas al azar 50/50; el 21 nov, cada uno vio la que le prometió su anuncio; desde el 22 nov ya no hay gratis para nadie (todos ven la de 1 €, salvo los enlaces de amigas y de las profesionales). Hasta el 1 dic; después, 9 €. Desde el 22 nov, 9 € y 29 € (respuesta en menos de 6 h) al azar, 50/50 y fijo por dispositivo, para todas las visitas salvo los enlaces con gratis; Desde el 24 nov, sin prueba: todas a 5 €. «Pagos» de 9 € / 5 € cuenta todas las consultas sueltas. En las de pago, la consulta llega a la profesional al pagar: «Enviaron» son las que la escribieron y pulsaron enviar, «A medias» las que no han pagado (todavía) y «Pagadas» las que ya llegaron. El % es de pagadas sobre personas.</p></div>` : '';
  // Página de menopausia y su cuestionario (Noza, 24 nov): personas por día que hicieron cada paso y qué pasó después en la portada
  const menoBy = new Map();
  for (const r of act) if (r.p) { const k = `${dayISO(r.ts)}:${r.p}`; (menoBy.get(k) || menoBy.set(k, []).get(k)).push(r.e); }
  const menoPeople = [...menoBy.values()].filter((ev) => ev.some((e) => e.startsWith('menopausia:')));
  const mDid = (...es) => menoPeople.filter((ev) => ev.some((e) => es.some((x) => e === x || e.startsWith(`${x}:`)))).length;
  const menoRows = [['Vieron la página', menoPeople.length], ['Empezaron el cuestionario', mDid('menopausia:test_empezado')], ['Lo completaron', mDid('menopausia:test_completo')],
    ['Enviaron su resultado a la portada', mDid('menopausia:enviar')], ['Pidieron su resultado por correo', mDid('menopausia:correo_resultado')], ['Abrieron el pago desde el correo', mDid('menopausia:pagar_correo')], ['Pusieron el correo', mDid('correo_portada')], ['Fueron al pago', mDid('pago_abierto')], ['Pagaron o enviaron la consulta', mDid('pago_hecho', 'consulta')]];
  // Página de buscando embarazo y su cuestionario (29 nov), mismo cálculo que menopausia
  const fertPeople = [...menoBy.values()].filter((ev) => ev.some((e) => e.startsWith('fertilidad:')));
  const fDid = (...es) => fertPeople.filter((ev) => ev.some((e) => es.some((x) => e === x || e.startsWith(`${x}:`)))).length;
  const fertRows = [['Vieron la página', fertPeople.length], ['Empezaron el cuestionario', fDid('fertilidad:test_empezado')], ['Lo completaron', fDid('fertilidad:test_completo')], ['Pulsaron escribir a Gonzalo', fDid('fertilidad:enviar')], ['Se apuntaron a los correos gratis', fDid('fertilidad:serie')], ['Fueron al acompañamiento de pago', fDid('fertilidad:pago')], ['Enviaron una consulta', fDid('consulta')]];
  const fertCard = fertPeople.length ? `<div class="card" id="fertilidad"><h2>Página de buscando embarazo</h2><table><tr><th>Paso</th><th>Personas</th><th>%</th></tr>${fertRows.map(([t, n2]) => `<tr><td>${t}</td><td>${n2}</td><td>${fmtPct(n2, fertPeople.length) || '—'}</td></tr>`).join('')}</table><p class="mute" style="margin-top:6px">Personas distintas por día. Las respuestas del cuestionario no se guardan. Desde el 29 nov.</p></div>` : '';
  const menoCard = menoPeople.length ? `<div class="card" id="menopausia"><h2>Página de menopausia</h2><table><tr><th>Paso</th><th>Personas</th><th>%</th></tr>${menoRows.map(([t, n2]) => `<tr><td>${t}</td><td>${n2}</td><td>${fmtPct(n2, menoPeople.length) || '—'}</td></tr>`).join('')}</table><p class="mute" style="margin-top:6px">Personas distintas por día. Las respuestas del cuestionario no se guardan: solo que lo empezaron, lo completaron o enviaron el resumen a la caja de la portada. Desde el 24 nov, al completarlo se enseña el botón con Gonzalo y el precio justo debajo del resultado. También pueden pedir el resultado por correo: se les escribe una vez más a los 2 días (seguimientos enviados: ${g('menopausia_seguimiento')}; bajas: ${g('menopausia_baja')}).</p></div>` : '';
  // Embudo del pago (21 nov): eligió pagar → fue a Stripe → pagó, o volvió sin pagar / lo dejó a medias (caduca a las 24 h; videollamadas, 2 h).
  // Stripe no avisa de quién «ve» su pantalla: «Fueron a Stripe» son las veces que se le mandó allí (justo después de pulsar pagar).
  const payRows = Object.keys(PLANS).map((k2) => ({ k2, t: PLANS[k2].label, el: g(`pago_elegido:${k2}`), st: g(`pago_inicio:${k2}`), ok: g(`pago:${k2}`), no: g(`pago_cancelado:${k2}`), cad: g(`pago_caducado:${k2}`) }))
    .filter((r) => r.el || r.st || r.ok || r.no || r.cad).sort((a, b) => b.st - a.st);
  const payCard = payRows.length ? `<div class="card" id="embudo-pago"><h2>Pago con Stripe, paso a paso</h2><div style="overflow-x:auto"><table><tr><th>Plan</th><th>Eligieron pagar</th><th>Fueron a Stripe</th><th>Pagaron</th><th>Volvieron sin pagar</th><th>A medias</th></tr>${payRows.map((r) => `<tr><td>${esc(r.t)}</td><td>${r.el}</td><td>${r.st}</td><td><b>${r.ok}</b>${r.st ? ` <span class="mute">${fmtPct(r.ok, r.st)}</span>` : ''}</td><td>${r.no}</td><td>${r.cad}</td></tr>`).join('')}</table></div><p class="mute" style="margin-top:6px">«Fueron a Stripe»: veces que se abrió la pantalla de pago (Stripe no dice si la llegaron a mirar). «Volvieron sin pagar»: pulsaron atrás en Stripe. «A medias»: la dejaron abierta sin pagar y Stripe la dio por perdida (a las 24 h; videollamadas, a las 2 h). «Eligieron pagar» solo cuenta la web, no el enlace del correo. Estos tres últimos se cuentan desde el 21 nov.</p>${g('guardada_recordatorio') || g('guardada_pagada') ? `<p class="mute" style="margin-top:6px">Consultas guardadas sin pagar: recordatorios enviados ${g('guardada_recordatorio')} (a la hora) y ${g('guardada_recordatorio2')} (a las 24 h). Pagaron ${g('guardada_pagada')}: ${g('guardada_pagada_tras:0')} sin recordatorio, ${g('guardada_pagada_tras:1')} tras el 1.º y ${g('guardada_pagada_tras:2')} tras el 2.º (estos tres, desde el 21 nov).</p>` : ''}</div>` : '';
  const sumMode = (kind, mode) => dv.reduce((a, x) => a + tot3(x[kind][mode]), 0);
  const MODES = [['all', 'Todo'], ['web', 'Web'], ['app', 'App']];
  // Consultas al chat con IA por día (1 dic, Noza): barras con las preguntas; dentro, en oscuro, las que respondió la IA
  const chatDays = dv.map((x) => ({ label: x.label, q: (byDay[x.iso] || {}).chat_pregunta || 0, ia: (byDay[x.iso] || {}).chat_ia || 0 }));
  const chatChart = (() => {
    const tq = chatDays.reduce((a, x) => a + x.q, 0), ti = chatDays.reduce((a, x) => a + x.ia, 0);
    const W = 600, H = 110, pad = 18, bw = (W - 2 * pad) / chatDays.length, max = Math.max(1, ...chatDays.map((x) => x.q));
    const bars = chatDays.map((x, i) => { const h = ((H - 34) * x.q) / max, hi = ((H - 34) * x.ia) / max, cx = pad + i * bw; return `<rect x="${(cx + bw * 0.18).toFixed(1)}" y="${(H - 18 - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="var(--line)"/><rect x="${(cx + bw * 0.18).toFixed(1)}" y="${(H - 18 - hi).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${hi.toFixed(1)}" rx="2" fill="var(--plum)"/>${x.q && chatDays.length <= 14 ? `<text x="${(cx + bw / 2).toFixed(1)}" y="${(H - 22 - h).toFixed(1)}" text-anchor="middle" font-size="11" fill="var(--ink)">${x.q}</text>` : ''}${chatDays.length <= 14 || i % 5 === 0 ? `<text x="${(cx + bw / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="10" fill="var(--mute)">${esc(x.label)}</text>` : ''}`; }).join('');
    return `<h3 class="fh" style="margin-top:12px">Consultas al chat (IA) · ${tq}${tq ? ` · ${ti} respondidas con IA` : ''}</h3><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Preguntas al chat por día">${bars}</svg><p class="mute" style="margin-top:2px"><span style="display:inline-block;width:10px;height:10px;background:var(--plum);border-radius:2px"></span> respondidas con IA · <span style="display:inline-block;width:10px;height:10px;background:var(--line);border-radius:2px"></span> el resto (alarma, a la profesional o texto de la guía). Sin el equipo.</p>`;
  })();
  const dailyCard = `<div class="card" id="diario"><h2>Visitas y consultas por día</h2>
<div class="legend" style="margin:0 0 6px"><span><b style="background:var(--es)"></b>Anuncio España</span><span><b style="background:var(--la)"></b>Anuncio Latinoamérica</span><span><b style="background:var(--plum)"></b>Resto (Google, directo, enlaces)</span></div>
${MODES.map(([m], i) => `<input type="radio" name="dmode" id="dm-${m}" class="dm"${i ? '' : ' checked'}>`).join('')}<div class="dchips">${MODES.map(([m, t]) => `<label for="dm-${m}">${t}</label>`).join('')}</div>
${MODES.map(([m, t]) => `<div class="cv cv-${m}"><h3 class="fh">Personas · ${sumMode('v', m)}</h3>${stack('v', m, `Personas por día (${t})`)}<h3 class="fh" style="margin-top:10px">Consultas · ${sumMode('c', m)} · ${fmtPct(sumMode('c', m), sumMode('v', m)) || '0 %'} de las visitas</h3><p class="mute" style="font-size:11.5px;margin:2px 0 0">% de visitas que consultó cada día</p>${pctBand(m)}${stack('c', m, `Consultas por día (${t})`)}<p class="mute dayinfo" style="margin-top:6px">Toca o pasa el ratón por un día para ver sus cifras.</p></div>`).join('')}
${chatChart}<p class="mute" style="margin-top:4px">Personas distintas por día. Encima de las consultas, la línea con el % de las visitas de cada día que consultó. Sin el equipo ni pruebas; no incluye WhatsApp.</p></div>`;

  // Dispositivos (personas distintas por día y dispositivo, de la actividad)
  const dev = new Map();
  for (const r of act) if (r.d && r.p) { const k = deviceText(r.d); (dev.get(k) || dev.set(k, new Set()).get(k)).add(`${dayISO(r.ts)}:${r.p}`); }
  const devices = [...dev.entries()].map(([k2, s2]) => [k2, s2.size, [...s2].filter((x) => AD.has(x)).length]).sort((a, b) => b[1] - a[1]);

  const mediasTot = Math.max(0, g('bf_guardada') + g('prio_guardada') + g('consulta_guardada') - g('guardada_pagada'));
  const consultas = PROS.reduce((a, [k]) => a + g(`consulta:${k}`), 0);
  const respondidas = PROS.reduce((a, [k]) => a + g(`respondida:${k}`), 0);
  const horas = PROS.reduce((a, [k]) => a + g(`resp_horas:${k}`), 0);
  const pendientes = Object.values(open.pendientes || {}).reduce((a, x) => a + x, 0);

  // Opiniones tras la consulta: valoraciones por profesional y últimos comentarios (sin correo ni número de consulta)
  let opiniones = [];
  try { opiniones = (await env.DB.prepare('SELECT ts, pro, rating, texto, nombre, publicable FROM opiniones WHERE ts > ?1 ORDER BY ts DESC LIMIT 40').bind(now - days * 86400000).all()).results || []; } catch { /* sin tabla */ }
  const RATE = { 1: 'Sí, mucho', 2: 'Más o menos', 3: 'No' };
  const opRows = PROS.map(([k2, name]) => { const v = [1, 2, 3].map((r) => g(`opinion:${k2}:${r}`)); return v.some(Boolean) ? `<tr><td>${esc(name)}</td>${v.map((x) => `<td>${x}</td>`).join('')}</tr>` : ''; }).join('');
  const opFeed = opiniones.map((o) => `<li><time>${madrid(o.ts, { day: 'numeric', month: 'short' })}</time><span>«${esc(o.texto)}»</span><small>${esc((PROS.find(([k2]) => k2 === o.pro) || [, o.pro])[1])} · ${RATE[o.rating] || ''}${o.publicable ? ` · <b>se puede publicar como «${esc(o.nombre)}»</b>` : ' · no publicar'}</small></li>`).join('');
  const funnels = [
    ['En la web', dropoff(act, [['Eligieron profesional (desde el 23 nov)', 'clic:elige_gineco', 'clic:elige_matrona', 'clic:elige_pediatra', 'clic:elige_no_se'], ['Empezaron a escribir', 'pregunta_portada', 'ejemplo_duda'], ['Llegaron al correo', 'correo_portada'], ['Pulsaron «Ir al pago» o enviar', 'intento_portada'], ['Fueron a Stripe', 'pago_abierto'], ['Pagaron o enviaron', 'pago_hecho', 'enviada_portada']], AD)],
    ['En la app', dropoff(act.filter((r) => r.ts >= APP_FUNNEL_FROM), [['Abrieron la consulta', 'consulta_abierta'], ['Empezaron a escribir', 'consulta_escribe', 'consulta_ejemplo'], ['Escribieron el correo', 'consulta_correo'], ['Pulsaron enviar', 'consulta_intento'], ['Enviaron', 'consulta_enviada']], AD)],
  ];
  // Quien llega por un anuncio: personas (por día) que hicieron cada cosa después, y sus recorridos
  // byKey va de lo más reciente a lo más antiguo (act viene ordenado así)
  const adPeople = [...AD].map((k2) => byKey.get(k2)).filter((v) => v.some((r) => r.e === 'portada'));
  const did = (...es) => adPeople.filter((v) => v.some((r) => is(r.e, es))).length;
  const adSteps = [['Llegaron y cargó la web', adPeople.length], ['Se quedaron 10 s o más', did('tiempo')], ['Bajaron a la mitad', did('scroll:50', 'scroll:75', 'scroll:100')],
    ['Vieron los precios', did('seccion:precio')], ['Pulsaron algún enlace', did('clic')], ['Empezaron a escribir una duda', did('pregunta_portada', 'ejemplo_duda')],
    ['Llegaron al correo', did('correo_portada')], ['Enviaron la consulta', did('enviada_portada')], ['Abrieron los planes', did('planes_abiertos', 'limite_portada')],
    ['Abrieron la app ese día', did('apertura')], ['Instalaron la app', did('instalada', 'instalada_anuncio')]];
  const SRC = { cabecera: 'Botón «Pregúntanos» de arriba', barra: 'Barra de la etapa', tema: 'Enlace de un tema', dudas: 'Pestaña Dudas', ajustes: 'Ajustes', web: 'Desde la web', otro: 'Otro' };
  const opens = {}; let closedFast = 0, closedSlow = 0, examples = 0;
  for (const r of act) {
    if (r.e.startsWith('consulta_abierta:')) { const k2 = r.e.slice(17); opens[k2] = (opens[k2] || 0) + 1; }
    else if (r.e === 'consulta_cerrada:rapido') closedFast += 1;
    else if (r.e === 'consulta_cerrada:sin_escribir') closedSlow += 1;
    else if (r.e === 'consulta_ejemplo') examples += 1;
  }
  const opensCard = Object.keys(opens).length || closedFast || closedSlow ? `<h3 class="fh">Desde dónde abren la consulta en la app</h3>${bars(Object.entries(opens).sort((a, b) => b[1] - a[1]).map(([k2, x]) => [SRC[k2] || k2, x]))}
<p class="mute" style="margin-top:6px">Cerraron sin escribir: ${closedFast} en menos de 5 s · ${closedSlow} después. Tocaron una duda de ejemplo: ${examples}.</p>` : '';
  const paren = (a) => ` <small class="adp${a ? '' : ' zero'}">(${a} anuncio)</small>`;
  const funnelCard = ([title, f]) => `<h3 class="fh">${title}</h3>${f.started ? `<p class="drop"><b>${f.dropped}</b> de ${f.started} se cayeron (${Math.round((f.dropped / f.started) * 100)} %) <small class="adp${f.startedAd ? '' : ' zero'}">${f.startedAd ? `· de las ${f.startedAd} de anuncio, se cayeron ${f.startedAd - f.doneAd}` : '· 0 de anuncio'}</small></p>
<table><tr><th></th><th>Personas</th><th>Se caen aquí</th></tr>${f.rows.map((r, i) => `<tr><td>${esc(r.label)}</td><td>${r.n}${paren(r.ad)}</td><td>${i < f.rows.length - 1 ? `${r.lost}${paren(r.lostAd)}` : '–'}</td></tr>`).join('')}</table>` : '<p class="mute">Nada todavía.</p>'}`;
  const lostFeed = funnels.flatMap(([title, f]) => f.lost.map((c) => ({ ...c, title, last: f.rows[c.step].label }))).sort((a, b) => b.ts - a.ts).slice(0, 12)
    .map((c) => `<li><time>${madrid(c.ts, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time><span>${esc(c.title)}: se quedó en «${esc(c.last)}»</span><small>Persona ${esc(c.p)}${c.d ? ` · ${esc(deviceText(c.d))}` : ''}</small></li>`).join('');

  const feed = act.slice(0, 80).map((r) => `<li><time>${madrid(r.ts, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
<span>${esc(eventText(r.e))}</span><small>${r.p ? `Persona ${esc(r.p)}` : 'Servicio'}${r.d ? ` · ${esc(deviceText(r.d))}` : ''}</small></li>`).join('');

  // ── Vista nueva (vera-backlog#90): resumen, lo que pide atención, 5 cifras, un embudo, de dónde vienen y visitas por persona
  const PLAN_EUR = Object.fromEntries(Object.entries(PLANS).map(([k2, p]) => [k2, p.eur]));
  // [a-z0-9]: también bf1 y prio29 (antes se quedaban fuera del total)
  const pagos = Object.entries(tot).filter(([k2]) => /^pago:[a-z0-9]+$/.test(k2) && PLAN_EUR[k2.slice(5)]);
  // Sin las devoluciones (pago:devuelto_<plan>)
  const net = (k2, x) => Math.max(0, x - g(`pago:devuelto_${k2.slice(5)}`));
  const nPagos = pagos.reduce((a, [k2, x]) => a + net(k2, x), 0);
  const eur = pagos.reduce((a, [k2, x]) => a + net(k2, x) * PLAN_EUR[k2.slice(5)], 0);
  const nVideo = net('pago:video', g('pago:video')) + net('pago:lactancia', g('pago:lactancia')) + net('pago:llamada', g('pago:llamada'));
  // Origen de cada persona-día: anuncio España, anuncio Latinoamérica, enlace propio (?via=, invitación) o sin etiqueta
  const VIA_NAME = { ig_hera: 'Instagram de Hera', fup_ia: 'Correo «Ya puedes preguntar a Hera»', ig_marina: 'Instagram de Marina', wa_guia: 'Guías por WhatsApp', reddit_gonzalo: 'Reddit de Gonzalo', q7m: 'Enlace de Maite', g8w: 'Grupo de Maite (2 gratis)', k2v: 'Enlace de Noza', x4d: 'Enlace de Gonzalo', p9t: 'Enlace de Lucía', lidia: 'Enlace de Lidia', jaime: 'Enlace de Jaime', atempocare: 'Clínica atempocare' };
  const viaOf = (v) => { for (const r of v) { const m = /^via_visita:([a-z0-9_]+)$/.exec(r.e); if (m) return m[1]; } return ''; };
  const srcOf = (k2, v) => (AD.has(k2) ? 'es' : LATAM.has(k2) ? 'la' : viaOf(v) ? `via:${viaOf(v)}` : v.some((r) => is(r.e, ['invitacion_visita', 'consulta_invitada'])) ? 'inv' : 'ot');
  const people = [...byKey].map(([k2, v]) => ({ k: k2, v, src: srcOf(k2, v) }));
  const WRITE = ['pregunta_portada', 'ejemplo_duda', 'consulta_escribe', 'consulta_ejemplo'];
  const has = (v, names) => v.some((r) => is(r.e, names));
  const nCons = (v) => v.filter((r) => /^consulta:(gineco|matrona|pediatra)$/.test(r.e)).length;
  const split = (pred, count = (v) => (pred(v) ? 1 : 0)) => { const o = { es: 0, la: 0, ot: 0 }; for (const p of people) o[p.src === 'es' || p.src === 'la' ? p.src : 'ot'] += count(p.v); return o; };
  const vis = split((v) => has(v, ['portada']));
  const visTotal = Math.max(g('personas_portada'), vis.es + vis.la + vis.ot);
  vis.ot = Math.max(0, visTotal - vis.es - vis.la);
  const wr = split((v) => has(v, WRITE));
  const wrTotal = wr.es + wr.la + wr.ot;
  const cs = split(null, nCons);
  cs.ot = Math.max(0, consultas - cs.es - cs.la);
  const media = respondidas ? Math.round(horas / respondidas) : 0;
  const PERIOD = { 1: 'Hoy', 7: 'Estos 7 días', 30: 'Estos 30 días' }[days];
  const fromAds = cs.es + cs.la;
  const lead = `${PERIOD} ${consultas === 1 ? 'llegó <b>1 consulta</b>' : `llegaron <b>${consultas} consultas</b>`}${respondidas ? ` y <b>${respondidas} ${respondidas === 1 ? 'ya tiene' : 'ya tienen'} respuesta</b>, en ${media} h de media` : ''}.${consultas ? ` ${fromAds === consultas ? (consultas === 1 ? 'Vino' : 'Todas vinieron') : `${fromAds} de ${consultas} ${fromAds === 1 ? 'vino' : 'vinieron'}`} de un anuncio.` : ''} ${nPagos ? `<b>${nPagos} ${nPagos === 1 ? 'pago' : 'pagos'}, ${eur} €.</b>` : '<b>Nadie ha pagado todavía.</b>'}`;
  const pendBy = PROS.filter(([k2]) => (open.pendientes || {})[k2]).map(([k2, nm]) => `${nm} ${(open.pendientes || {})[k2]}`);
  const late = PROS.reduce((a, [k2]) => a + ((open.fuera_plazo || {})[k2] || 0), 0);
  // Pulsaron enviar sin correo y ese día no llegaron a enviar (persona del día; Noza, 20 nov)
  const sinCorreo = (() => {
    const byP = {};
    for (const r of act) { if (!r.p) continue; const k3 = `${r.p}|${dayISO(r.ts)}`; const o = (byP[k3] ||= { miss: false, sent: false }); if (r.e === 'clic:fallo_sin_correo') o.miss = true; if (/^consulta:|^enviada_portada$/.test(r.e)) o.sent = true; }
    return Object.values(byP).filter((o) => o.miss && !o.sent).length;
  })();
  const errores = g('error_portada') + g('consulta_error');
  const guardadas = Math.max(0, g('consulta_guardada') - g('guardada_pagada'));
  const bounced = fails.filter((x) => x.kind !== 'retrasado').length;
  // Correos en espera de reintento (Resend saturado o caído; worker.js, mailq)
  const mailq = ((await env.KV.get('mailq', 'json').catch(() => null)) || []).length;
  // Programas por etapa (27 nov): reservas sin pagar (D1 reservas) y clics en «Reservar mi plaza»
  const PROG_N = { embarazo: 'Hera Embarazo', bebe: 'Hera Bebé · 100 días', menopausia: 'Hera Menopausia', fertilidad: 'Hera Buscando embarazo' };
  let reservas = [];
  try { reservas = (await env.DB.prepare('SELECT ts, prog, u, src, plan, sem FROM reservas ORDER BY ts DESC LIMIT 200').bind().all()).results || []; } catch { /* sin tabla */ }
  for (const r of reservas) r.email = await openEmail(env, r.u).catch(() => '');
  const progRows = Object.keys(PROG_N).map((p) => `<tr><td>${PROG_N[p]}</td><td style="text-align:right">${g(`clic:programa_${p}`)}</td><td style="text-align:right"><b>${reservas.filter((r) => r.prog === p).length}</b>${reservas.filter((r) => r.prog === p && r.plan === 'plus').length ? ` <span class="mute">(${reservas.filter((r) => r.prog === p && r.plan === 'plus').length} Plus)</span>` : ''}</td></tr>`).join('');
  const chatErr = await env.KV?.get('chat:ia:error', 'json').catch(() => null);
  const progCard = `<div class="card" id="programas"><h2>Programas: reservas (49 € o Plus 149 €, sin pagar)</h2><p class="mute" style="margin-bottom:8px">Vieron la sección (periodo): <b>${g('programas_vistos')}</b>. «Pulsaron» = abrieron «Reservar mi plaza» en el periodo; «Reservas» = total desde el 27 nov.</p><table><tr><th>Programa</th><th style="text-align:right">Pulsaron</th><th style="text-align:right">Reservas</th></tr>${progRows}</table>${reservas.length ? `<table style="margin-top:10px">${reservas.slice(0, 30).map((r) => `<tr><td>${madrid(r.ts, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${PROG_N[r.prog] || esc(r.prog)}${r.plan === 'plus' ? ' <b>Plus</b>' : ''}${r.sem ? ` <span class="mute">· ${{ t1: '&lt;12 sem', t2: '12–27 sem', t3: '28+ sem' }[r.sem] || ''}</span>` : ''}</td><td>${esc(r.email || '—')}</td><td class="mute">${esc(r.src || '')}</td></tr>`).join('')}</table>` : ''}<p class="mute" style="margin-top:6px">Su correo solo para avisarles del programa; se borra a los 12 meses.</p></div>`;
  const chips = [
    mailq ? `<span class="chip warn">${mailq === 1 ? '1 correo' : `${mailq} correos`} en espera: Resend no los aceptó y se reintentan solos cada 15 min</span>` : '',
    fails.length ? `<a class="chip red" href="#fallos" style="text-decoration:none">${fails.length === 1 ? '1 correo no ha llegado' : `${fails.length} correos no han llegado`}${bounced < fails.length ? ` (${fails.length - bounced} retrasado${fails.length - bounced === 1 ? '' : 's'})` : ''}</a>` : '',
    pendientes ? `<span class="chip warn">${pendientes} ${pendientes === 1 ? 'consulta esperando' : 'consultas esperando'} respuesta: ${pendBy.join(' · ')}</span>` : '<span class="chip ok">Ninguna consulta esperando respuesta</span>',
    late ? `<span class="chip red">${late} fuera de plazo (más de 24 h)</span>` : pendientes ? '<span class="chip ok">Ninguna fuera de plazo (24 h)</span>' : '',
    sinCorreo ? `<span class="chip red">${sinCorreo} ${sinCorreo === 1 ? 'pulsó' : 'pulsaron'} enviar sin correo y no llegaron a enviar</span>` : '',
    errores ? `<span class="chip red">${errores === 1 ? '1 envío falló' : `${errores} envíos fallaron`} (servicio o conexión)</span>` : '',
    guardadas ? `<span class="chip warn">${guardadas === 1 ? '1 consulta guardada' : `${guardadas} consultas guardadas`} sin pagar</span>` : '',
  ].join('');
  const splitTxt = (o) => (o.es || o.la ? `<span class="split"><span class="c-es">${o.es} anuncio</span>${o.la ? ` · <span class="c-la">${o.la} Latam</span>` : ''}</span>` : '<span class="split mute">0 de anuncio</span>');
  // Embudo con el origen en colores (ancho proporcional a la primera fila)
  const funRows = [['Visitaron la web', visTotal, vis], ['Empezaron a escribir', wrTotal, wr], ['Enviaron', consultas, cs], ['Tienen respuesta', respondidas, null], ['Pagaron', nPagos, null]];
  // % frente a la fila de arriba (Noza, 20 nov): 20 de 68 = 29,41 %
  const pct = (a, b) => (b ? `${((a * 100) / b).toLocaleString('es-ES', { maximumFractionDigits: 2 })} %` : '');
  const fun = funRows.map(([l, x, o], i) => {
    const w = visTotal ? Math.max(x ? 1.5 : 0, (x * 100) / visTotal) : 0;
    const seg = o && x ? ['es', 'la', 'ot'].map((s) => (o[s] ? `<i class="i-${s}" style="width:${((o[s] * 100) / x).toFixed(1)}%"></i>` : '')).join('') : x ? '<i class="i-ot" style="width:100%"></i>' : '';
    return `<div class="fr"><span>${l}</span><div class="lane"><div class="track" style="width:${w.toFixed(1)}%">${seg}</div></div><b>${x}</b><span class="pc">${i ? pct(x, funRows[i - 1][1]) : ''}</span></div>`;
  }).join('');
  const lostWrite = funnels[0][1].rows; // web: escribir → correo → enviar → enviaron
  const funNote = wrTotal ? `De ${wrTotal} que empezaron a escribir, enviaron ${consultas > wrTotal ? wrTotal : consultas}.${lostWrite[0].lost ? ` En la web, ${lostWrite[0].lost} se fueron antes de llegar al correo` : ''}${lostWrite[2].lost ? ` y ${lostWrite[2].lost} se quedaron en el botón de enviar` : ''}${lostWrite[0].lost || lostWrite[2].lost ? '.' : ''}` : '';
  // De dónde vienen: una fila por origen
  const rowOf = (ps, label, consOverride) => {
    const pers = ps.filter((p) => has(p.v, ['portada', 'apertura', 'video_pagina', 'via_visita', 'invitacion_visita', 'anuncio_visita'])).length;
    const w2 = ps.filter((p) => has(p.v, WRITE)).length;
    const c2 = consOverride ?? ps.reduce((a, p) => a + nCons(p.v), 0);
    const pg = ps.filter((p) => has(p.v, ['pago_hecho'])).length;
    return [label, pers, w2, c2, pg];
  };
  const campOfP = (p) => campOfV(p.v);
  const knownCamp = new Set(AD_GROUPS.map(([c2]) => c2).filter(Boolean));
  const srcRows = [];
  const esRows = AD_GROUPS.filter(([c2]) => !/_latam$/.test(c2)).map(([c2, l]) => rowOf(people.filter((p) => p.src === 'es' && (c2 ? campOfP(p) === c2 : !knownCamp.has(campOfP(p)))), c2 ? l : 'Sitelinks y otros')).filter((r) => r[1] || r[3]);
  const laRows = AD_GROUPS.filter(([c2]) => /_latam$/.test(c2)).map(([c2, l]) => rowOf(people.filter((p) => p.src === 'la' && campOfP(p) === c2), l.replace(' · Latinoamérica', ''))).filter((r) => r[1] || r[3]);
  const vias = [...new Set([...Object.keys(tot).filter((k2) => /^(via_visita|consulta_via):/.test(k2)).map((k2) => k2.split(':')[1]), 'ig_hera', 'ig_marina', 'q7m', 'g8w', 'k2v', 'x4d', 'p9t', 'lidia', 'jaime', 'atempocare'])];
  const ownRows = [...vias.map((v) => rowOf(people.filter((p) => p.src === `via:${v}`), VIA_NAME[v] || v, g(`consulta_via:${v}`))), rowOf(people.filter((p) => p.src === 'inv'), 'Invitaciones', g('consulta_invitada'))];
  const otRow = rowOf(people.filter((p) => p.src === 'ot'), 'Google, directo y otros');
  if (esRows.length) srcRows.push(['Google Ads · España', esRows]);
  if (laRows.length) srcRows.push(['Google Ads · Latinoamérica', laRows]);
  // Anuncios que llevan a una guía (anuncio_guia:<campaña>, 21 nov): quién entró en la guía y qué hizo después (mismo día)
  const guideCamps = [...new Set(people.flatMap((p) => p.v.filter((r) => r.e.startsWith('anuncio_guia:')).map((r) => r.e.slice(13))))];
  const gdRows = guideCamps.map((c2) => {
    const ps = people.filter((p) => has(p.v, [`anuncio_guia:${c2}`]));
    const [, , w2, c3, pg] = rowOf(ps, '');
    return [`${(AD_GROUPS.find(([k3]) => k3 === c2) || [])[1] || c2} → guía`, ps.length, w2, c3, pg];
  }).sort((a, b) => b[1] - a[1]);
  if (gdRows.length) srcRows.push(['Google Ads · a una guía', gdRows]);
  srcRows.push(['Enlaces propios', ownRows], ['Sin etiqueta', [otRow]]);
  const td = (x) => `<td${x ? '' : ' class="zero"'}>${x}</td>`;
  const srcTable = `<div style="overflow-x:auto"><table class="src-t"><tr><th></th><th>Personas</th><th>Escrib.</th><th>Consult.</th><th>Pagos</th></tr>${srcRows.map(([h, rs]) => `<tr class="grp"><td colspan="5">${esc(h)}</td></tr>${rs.map(([l, ...v]) => `<tr><td>${esc(l)}</td>${v.map(td).join('')}</tr>`).join('')}`).join('')}</table></div>`;
  // Visitas por persona: una línea con lo que hizo, en orden; las que enviaron, arriba
  const PRO_NAME = Object.fromEntries(PROS);
  const STEP = (e) => {
    const [n2, v2 = ''] = e.split(':');
    if (n2 === 'consulta' && PRO_NAME[v2]) return `<b>envió a ${PRO_NAME[v2]}</b>`;
    if (n2 === 'consulta_guardada' && PRO_NAME[v2]) return `<b>envió a ${PRO_NAME[v2]} sin pagar</b>`;
    return ({ pregunta_portada: 'escribió', consulta_escribe: 'escribió', ejemplo_duda: 'tocó un ejemplo', consulta_ejemplo: 'tocó un ejemplo', correo_portada: 'puso el correo', consulta_correo: 'puso el correo',
      adjunto_portada: 'adjuntó un archivo', consulta_adjunto: 'adjuntó un archivo', elige_pro: 'cambió de profesional', intento_portada: 'pulsó enviar', consulta_intento: 'pulsó enviar',
      consulta_abierta: 'abrió la consulta en la app', apertura: 'abrió la app', instalada: 'instaló la app', video_pagina: 'vio la videollamada', consultas_pagina: 'vio la página de consultas', video_reserva: 'pulsó reservar videollamada', pago_hecho: '<b>pagó</b>', pago_elegido: 'eligió pagar', pago_abierto: '<b>fue a Stripe</b>', pago_cancelado: 'volvió de Stripe sin pagar', pago_caducado: 'dejó el pago a medias',
      limite_portada: 'agotó las gratuitas', consulta_limite: 'agotó las gratuitas', planes_abiertos: 'vio los planes', invitacion_vista: 'vio su enlace para invitar' })[n2]
      || (n2 === 'clic' && v2.startsWith('fallo_sin_correo') ? '<b>sin correo</b>' : n2 === 'seccion' && v2 === 'precio' ? 'vio precios' : n2 === 'seccion' && v2 === 'equipo' ? 'vio el equipo' : '');
  };
  const SRC_LABEL = (p) => {
    if (p.src === 'es' || p.src === 'la') { const c2 = campOfP(p); const l = (AD_GROUPS.find(([x]) => x === c2) || [, 'Sitelinks'])[1]; return [`Anuncio ${l}`, p.src]; }
    if (p.src.startsWith('via:')) return [VIA_NAME[p.src.slice(4)] || `Enlace ${p.src.slice(4)}`, 'own'];
    if (p.src === 'inv') return ['Invitación', 'own'];
    return ['Sin etiqueta', 'ot'];
  };
  const trips = people.filter((p) => has(p.v, ['portada', 'apertura', 'video_pagina', 'consultas_pagina'])).map((p) => {
    const seq = [...p.v].reverse();
    const steps = []; for (const r of seq) { const s2 = STEP(r.e); if (s2 && steps[steps.length - 1] !== s2) steps.push(s2); }
    const secs = Math.max(0, ...seq.filter((r) => r.e.startsWith('tiempo:')).map((r) => Number(r.e.slice(7)) || 0));
    const scr = Math.max(0, ...seq.filter((r) => r.e.startsWith('scroll:')).map((r) => Number(r.e.slice(7)) || 0));
    const tail = [secs ? `${secs} s` : '', scr >= 50 ? `bajó al ${scr} %` : ''].filter(Boolean).join(', ');
    const sent = nCons(p.v) > 0 || has(p.v, ['pago_hecho']) || p.v.some((r) => r.e.startsWith('consulta_guardada'));
    const txt = steps.length ? `${steps.join(' → ')}${sent ? '' : ' → se fue'}${tail ? ` · ${tail}` : ''}` : `entró${tail ? ` · ${tail}` : ''} y se fue`;
    const dv = seq.find((r) => r.d)?.d; const [sl, sc] = SRC_LABEL(p);
    // Prueba Black Friday (20 nov): qué versión vio
    const abv = has(p.v, ['ab_visita:prio']) ? '<span class="tagk warn">Vio 29 €</span>' : has(p.v, ['ab_visita:pago']) ? '<span class="tagk ok2">Vio 9 € / 5 €</span>' : has(p.v, ['ab_visita:bf']) ? '<span class="tagk bad">Black Friday 1 €</span>' : has(p.v, ['ab_visita:gratis']) ? '<span class="tagk ok2">2 gratis</span>' : '';
    return { sent, ts: seq[0].ts, html: `<li><time>${madrid(seq[0].ts, days === 1 ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time><div><span class="tag">${esc(seq[0].p)}</span> ${dv ? esc(deviceText(dv)) : ''} <span class="src s-${sc}">${esc(sl)}</span>${abv ? ` ${abv}` : ''}<br><span class="steps">${txt}</span></div></li>` };
  }).sort((a, b) => b.ts - a.ts);
  const tripsHtml = trips.slice(0, 15).map((t) => t.html).join('');
  const opTotal = sum('opinion:');

  // Consultas recientes con su estado (25 nov): por valorar, pago pedido, pagada, gratis, urgente, respondida
  const hhmm = (ts) => madrid(ts, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const PRO_N = { gineco: 'Gonzalo', matrona: 'Marina', pediatra: 'Lucía' };
  const stateOf = (m) => {
    if (m.ve) return ['warn', 'Sin texto', 'Llegó vacía: le pedimos su duda por correo; aún no le ha llegado a la profesional'];
    if (m.v === 1) return m.a ? ['warn', 'Pidió más datos', `Le escribió ${hhmm(m.a)} · aún no ha decidido si cobrar`] : ['warn', 'Por valorar', 'Aún no ha elegido qué hacer'];
    if (m.v === 2 && m.vc && !m.va) return ['warn', 'Pago pedido', `Esperando su respuesta por correo, que irá con el botón de pago (desde ${hhmm(m.vc)}; si no escribe en 2 h, sale un mensaje corto con el pago)`];
    if (m.v === 2) return ['warn', 'Pago pedido', `Enlace de pago enviado a la usuaria ${hhmm(m.va)}${m.vr ? ' · recordatorio enviado' : ''} · sin pagar${m.pay ? ` · <a href="${esc(m.pay)}" style="color:var(--plum);font-weight:600" rel="noopener">enlace de pago</a> (para copiarlo y mandárselo; si lo abres tú, cuenta como que ella abrió el pago)` : ''}`];
    if (m.v === 3) return m.vf ? ['ok', 'Pagada y respondida', `Pagó ${hhmm(m.vp)}`] : ['warn', 'Pagada · falta responder', `Pagó ${hhmm(m.vp)}`];
    if (m.v === 0 && m.vu) return [m.a ? 'ok' : 'warn', 'Urgente', m.a ? `Respondida ${hhmm(m.a)}` : 'Falta responder'];
    if (m.v === 0) return [m.a ? 'ok' : 'warn', 'Gratis (rápida)', m.a ? `Respondida ${hhmm(m.a)}` : 'Falta responder'];
    return [m.a ? 'ok' : 'warn', m.a ? 'Respondida' : 'Sin responder', m.a ? hhmm(m.a) : ''];
  };
  const rec = (open.recientes || []).sort((x, y) => y.c - x.c).slice(0, 30);
  const recCard = rec.length ? `<div class="card" id="recientes"><h2>Consultas recientes</h2><div style="overflow-x:auto"><table><tr><th>Consulta</th><th>Llegó</th><th>Estado</th></tr>${rec.map((m) => { const [cls, st, det] = stateOf(m); return `<tr><td><a href="/panel/consulta?k=${encodeURIComponent(url.searchParams.get('k') || '')}&c=${esc(m.id)}" style="color:var(--plum);font-weight:700">#${esc(m.id.toUpperCase())}</a><br><span class="mute">${PRO_N[m.p] || esc(m.p)}</span></td><td>${hhmm(m.c)}</td><td><span class="chip ${cls}">${st}</span>${det ? `<br><span class="mute">${det}</span>` : ''}</td></tr>`; }).join('')}</table></div><p class="mute" style="margin-top:6px">Últimos 3 días. «Enlace de pago enviado» = el correo salió y el proveedor lo aceptó; si rebota, aparece en «Correos que no han llegado».</p></div>` : '';
  // Correos que no han llegado (bounces.js): corregir el correo y reenviar, o quitar de la lista
  const kRaw = esc(url.searchParams.get('k') || '');
  const failCard = fails.length ? `<div class="card" id="fallos"><h2>Correos que no han llegado</h2><p class="mute" style="margin-bottom:8px">Antes de reenviar a un correo corregido, confirma con ella que es el suyo.</p>${fails.map((x) => {
    const sug = emailTypo(x.to) || x.to;
    const when = madrid(x.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const fix = x.id ? `<form method="post" action="/panel/correo" class="fx"><input type="hidden" name="k" value="${kRaw}"><input type="hidden" name="id" value="${esc(x.id)}"><input type="hidden" name="ids" value="${esc(x.eid)}"><input type="hidden" name="resend" value="1"><input name="email" type="email" required value="${esc(sug)}" aria-label="Correo correcto"><button type="submit">Corregir y reenviar</button></form>`
      : '<p class="mute">No es de una consulta: no se puede reenviar desde aquí.</p>';
    return `<div class="fail"><p><span class="tagk ${x.kind === 'retrasado' ? 'warn' : 'bad'}">${esc(x.kind)}</span> ${when}${x.id ? ` · <b>#${esc(x.id.toUpperCase())}</b>` : ''}</p><p class="mute">${esc(x.sub)}</p><p class="mute">Para: <b style="color:var(--ink)">${esc(x.to || '—')}</b>${x.to && sug !== x.to ? ` · ¿quería decir <b style="color:var(--ink)">${esc(sug)}</b>?` : ''}${x.why ? `<br>Motivo: ${esc(x.why)}` : ''}${x.kind === 'retrasado' ? '<br>Puede acabar llegando: si llega, desaparece de aquí.' : ''}</p>${fix}<form method="post" action="/panel/fallo"><input type="hidden" name="k" value="${kRaw}"><input type="hidden" name="eid" value="${esc(x.eid)}"><button type="submit" class="lnk">Quitar de la lista</button></form></div>`;
  }).join('')}</div>` : '';
  const PRO_SHORT = { gineco: 'Gonzalo', matrona: 'Marina', pediatra: 'Lucía' };
  // Recordatorios (worker.js, remindHolds): se mandan siempre, sin pedir permiso; aquí, cuál ha salido y cuándo sale el siguiente.
  // La revisión es cada 15 min, así que «sale» es aproximado (hasta 15 min más tarde).
  const hm = (t) => madrid(t, { hour: '2-digit', minute: '2-digit' });
  const remTxt = (x) => x.rem >= 2 ? 'Los 2 enviados'
    : x.rem === 1 ? `1.º enviado${x.r1 ? ` (${hm(x.r1)})` : ''} · 2.º hacia ${madrid(Math.max(x.at + 86400000, (x.r1 || 0) + 12 * 3600000), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
    : `1.º hacia las ${hm(x.at + 3600000)}`;
  const holdCard = holds.length ? `<div class="card" id="guardadas"><h2>Consultas guardadas sin pagar</h2><p class="mute" style="margin-bottom:8px">No llegan a la profesional hasta que pagan. Se borran solas a los 7 días. A todas les mandamos dos recordatorios (a la hora y a las 24 h), sin tener que pedir permiso. «Borrar» la quita al momento (para pruebas).</p><div style="overflow-x:auto"><table><tr><th>Número</th><th>Para</th><th>Precio</th><th>Cuándo</th><th>Correo</th><th>Anuncio</th><th>Recordatorio</th><th>Caduca</th><th></th></tr>${holds.map((x) => `<tr><td><b>#${esc(x.id.toUpperCase())}</b></td><td>${esc(PRO_SHORT[x.to] || x.to || '—')}</td><td>${x.ver}</td><td>${madrid(x.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(x.mail)}</td><td>${esc(x.ad || '—')}</td><td>${remTxt(x)}</td><td>${madrid(x.at + 7 * 86400000, { day: 'numeric', month: 'short' })}</td><td><form method="post" action="/panel/guardada"><input type="hidden" name="k" value="${kRaw}"><input type="hidden" name="id" value="${esc(x.id)}"><button type="submit" class="lnk">Borrar</button></form></td></tr>`).join('')}</table></div></div>` : '';
  // Consultas por WhatsApp (whatsapp.js): añadir con el número, qué consulta es, estado y abrir el chat
  const PRO_LABEL = Object.fromEntries(PROS);
  const waErr = { tel: 'Ese número no parece válido: ponlo con el prefijo del país (por ejemplo +54 9 11 1234 5678).', pro: 'Elige la profesional.' }[url.searchParams.get('wa')] || '';
  const waCard = `<div class="card" id="wa"><h2>Consultas por WhatsApp</h2>
<form method="post" action="/panel/wa" class="fx" style="margin-bottom:10px"><input type="hidden" name="k" value="${kRaw}"><input name="tel" type="tel" required placeholder="Número con prefijo, p. ej. +34 600 000 000" aria-label="Número de WhatsApp"><select name="pro" required aria-label="Profesional" style="padding:9px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;background:var(--bg);color:var(--ink)"><option value="">Profesional…</option>${PROS.map(([k2, nm]) => `<option value="${k2}">${nm}</option>`).join('')}</select><button type="submit">Añadir</button></form>
${waErr ? `<p class="mute late" style="margin-bottom:8px">${esc(waErr)}</p>` : ''}
${was.length ? `<div style="overflow-x:auto"><table class="wa-t"><tr><th>Llegó</th><th>Número</th><th>Para</th><th>Consulta</th><th>Estado</th><th></th></tr>${was.map((w) => {
    const pay = !w.free;
    const next = { nueva: 'enviada', enviada: 'respondida', respondida: pay && !w.code ? 'pagada' : '', pagada: w.code ? 'enviada' : '' }[w.state];
    const NEXT_LABEL = { enviada: 'Marcar enviada', respondida: 'Marcar respondida', pagada: 'Marcar pagada' };
    return `<tr><td>${madrid(w.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${w.d ? esc(maskPhone(w.d)) : '—'}</td><td>${esc(PRO_LABEL[w.pro] || w.pro || '—')}</td><td><span class="tagk ${pay && w.state !== 'pagada' ? 'bad' : 'ok2'}">${pay && w.state !== 'pagada' ? 'Toca pagar' : w.code ? `Pagada · ${esc(w.code)}` : `${w.nth}.ª${pay ? '' : ' gratis'}`}</span></td><td>${esc(WA_STATES[w.state] || w.state)}${next ? `<form method="post" action="/panel/wa/estado" style="display:inline"><input type="hidden" name="k" value="${kRaw}"><input type="hidden" name="id" value="${esc(w.id)}"><input type="hidden" name="state" value="${next}"> <button type="submit" class="lnk">${NEXT_LABEL[next]}</button></form>` : ''}</td><td>${w.d ? `<a class="wa-go" href="https://wa.me/${esc(w.d)}" target="_blank" rel="noopener">Abrir WhatsApp</a>` : ''}${pay && w.state !== 'pagada' ? ' <a class="lnk2" href="https://hera-gine.com/whatsapp/" target="_blank" rel="noopener">Enlace de pago</a>' : ''}<form method="post" action="/panel/wa/estado" style="display:inline"><input type="hidden" name="k" value="${kRaw}"><input type="hidden" name="id" value="${esc(w.id)}"><input type="hidden" name="state" value="quitar"> <button type="submit" class="lnk" style="color:var(--mute);font-weight:400">Quitar</button></form></td></tr>`;
  }).join('')}</table></div>` : '<p class="mute">Nada todavía. Las consultas pagadas aparecen solas («Pagada · código»). Cuando te escriba, pega su número y elige la profesional: se asigna a su pago. Si no ha pagado, sale «Toca pagar».</p>'}
<p class="mute" style="margin-top:8px">El número se guarda cifrado 30 días solo para el botón «Abrir WhatsApp»; para contar sus consultas, solo una huella.</p></div>`;
  const k = encodeURIComponent(url.searchParams.get('k') || '');
  const tab = (d, label) => `<a class="${d === days ? 'on' : ''}" href="?k=${k}&d=${d}">${label}</a>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#FAF9F4"><title>Hera · Panel</title>
<style>
:root{--bg:#FAF9F4;--card:#fff;--ink:#2F3631;--mute:#6E6C67;--line:#E5E1D8;--bar:#EFECE4;--plum:#45574C;--web:#B8C4BC;--ad:#BCA172;--adbar:#EFE4CC;--es:#C98B6B;--es2:#F4E6DD;--es-t:#9A5B3E;--la:#C9A84E;--la2:#F3EDD9;--la-t:#8A6D1F;--ok2:#E6ECE6;--red:#B3261E;--red2:#FBE9E6;--grp:#F5F3EC;--tag:#FFF6A8;--tag-t:#2F3631}
@media (prefers-color-scheme:dark){:root{--bg:#161B18;--card:#1F2622;--ink:#F0F1EC;--mute:#ABB2AC;--line:#2E3832;--bar:#2A332D;--plum:#A9C2B2;--web:#55695C;--ad:#D4B97F;--adbar:#4A4330;--es:#D9997A;--es2:#3A2A22;--es-t:#E8B49A;--la:#D4B65E;--la2:#332C18;--la-t:#E2C878;--ok2:#26332B;--red:#F08A80;--red2:#3B2321;--grp:#252D28;--tag:#5A5320;--tag-t:#F0F1EC}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
.w{max-width:720px;margin:0 auto;padding:18px 16px 40px}
h1{font:500 28px/1.1 Georgia,serif;color:var(--plum);margin:4px 0 2px}h2{font-size:14px;font-weight:650;color:var(--plum);margin:0 0 10px;text-transform:uppercase;letter-spacing:.06em}
.mute{color:var(--mute);font-size:13px;margin:0}
.fh{font-size:14px;font-weight:600;margin:16px 0 6px}.drop{margin:0 0 8px;font-size:15px}.drop b{font-size:22px}
.tabs{display:flex;gap:6px;margin:14px 0}.tabs a{flex:1;text-align:center;padding:9px;border-radius:6px;background:var(--card);border:1px solid var(--line);color:var(--ink);text-decoration:none;font-weight:600;font-size:14px}
.tabs a.on{background:var(--plum);border-color:var(--plum);color:var(--bg)}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;margin-top:12px}
.lead{font:400 20px/1.4 Georgia,serif;margin:0}.lead b{color:var(--plum);font-weight:600}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.chip{border-radius:999px;padding:4px 11px;font-size:13px;font-weight:500}
.chip.ok{background:var(--ok2);color:var(--plum)}.chip.warn{background:var(--la2);color:var(--la-t)}.chip.red{background:var(--red2);color:var(--red)}
.kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin-top:12px}
.k{border-top:2px solid var(--plum);padding-top:8px}.k b{display:block;font:500 28px/1.05 Georgia,serif;color:var(--plum);font-variant-numeric:tabular-nums}.k>span{font-size:12.5px;color:var(--mute);display:block}
.split{display:block;font-size:12px;margin-top:3px}.c-es{color:var(--es-t);font-weight:600}.c-la{color:var(--la-t);font-weight:600}
.leg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--mute);margin-bottom:10px}.leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.fr{display:grid;grid-template-columns:140px minmax(0,1fr) 40px 64px;gap:10px;align-items:center;font-size:14px;margin-bottom:7px}.fr b{text-align:right;font-variant-numeric:tabular-nums}.fr .pc{text-align:right;font-size:12.5px;color:var(--mute,#8A8A8E);font-variant-numeric:tabular-nums}
.lane{background:var(--bar);border-radius:5px;height:20px;overflow:hidden}.track{display:flex;height:100%;border-radius:5px;overflow:hidden}.track i{display:block;height:100%}
.i-es{background:var(--es)}.i-la{background:var(--la)}.i-ot{background:var(--plum)}
.day{cursor:pointer}.day.on rect[fill="transparent"]{fill:var(--bar)}
.dm{position:absolute;opacity:0;pointer-events:none}.dchips{display:flex;gap:6px;margin:4px 0 10px}.dchips label{font-size:12.5px;padding:5px 12px;border-radius:99px;border:1px solid var(--line);color:var(--mute);cursor:pointer}.cv{display:none}#dm-all:checked~.cv-all,#dm-web:checked~.cv-web,#dm-app:checked~.cv-app{display:block}#dm-all:checked~.dchips label[for=dm-all],#dm-web:checked~.dchips label[for=dm-web],#dm-app:checked~.dchips label[for=dm-app]{background:var(--plum);border-color:var(--plum);color:var(--bg);font-weight:600}
.legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--mute);margin-top:8px}.legend b{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.adn{display:block;font-size:11.5px;color:var(--plum);font-weight:600;margin-top:1px}.adn.zero,.adp.zero{color:var(--mute);font-weight:400}
.adp{font-size:12px;color:var(--plum);font-weight:600;white-space:nowrap}.bars li i.ad{background:var(--adbar)}
ul{list-style:none;margin:0;padding:0}
.bars li{position:relative;display:flex;justify-content:space-between;gap:10px;padding:7px 9px;margin-bottom:4px;border-radius:6px;overflow:hidden;font-size:14px}
.bars li span,.bars li b{position:relative;z-index:1}.bars li i{position:absolute;left:0;top:0;bottom:0;background:var(--bar);border-radius:6px}.bars li span{min-width:0}
table{width:100%;border-collapse:collapse;font-size:13.5px;font-variant-numeric:tabular-nums}th{text-align:left;font-weight:500;color:var(--mute);font-size:12.5px;padding:4px 0}td{padding:6px 0;border-top:1px solid var(--line)}td+td,th+th{text-align:right;padding-left:8px}
td.zero{color:var(--mute);opacity:.6}tr.grp td{background:var(--grp);font-size:11.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--mute);padding:5px 6px}
.src-t td:first-child{padding-left:6px;white-space:normal}.src-t th+th,.src-t td+td{padding-left:6px}
.feed li{padding:9px 0;border-bottom:1px solid var(--line);display:grid;grid-template-columns:auto 1fr;column-gap:10px}
.feed time{font-size:12px;color:var(--mute);grid-row:span 2;min-width:92px}.feed small{color:var(--mute);font-size:12px}
.trips li{padding:9px 0;border-bottom:1px solid var(--line);display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:10px;font-size:14px}.trips li:last-child{border-bottom:0}
.trips time{font-size:12px;color:var(--mute);min-width:52px}.steps{color:var(--mute)}.steps b{color:var(--ink)}
.tag{font-family:ui-monospace,Menlo,monospace;font-size:12px;background:var(--tag);color:var(--tag-t);padding:1px 5px;border-radius:3px}
.src{font-size:12px;border-radius:4px;padding:1px 6px;white-space:nowrap}.s-es{background:var(--es2);color:var(--es-t)}.s-la{background:var(--la2);color:var(--la-t)}.s-own{background:var(--ok2);color:var(--plum)}.s-ot{background:var(--bar);color:var(--mute)}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.two .card{margin-top:12px}
details.more{margin-top:12px;background:var(--card);border:1px solid var(--line);border-radius:12px}
details.more>summary{cursor:pointer;padding:14px 16px;font-weight:650;color:var(--plum);list-style:none;display:flex;justify-content:space-between}details.more>summary::after{content:"＋";color:var(--mute)}details.more[open]>summary::after{content:"－"}
details.more>.in{padding:0 12px 12px}details.more .card{border-color:var(--line)}
details.sub>summary{cursor:pointer;color:var(--plum);font-size:13.5px;font-weight:600;margin-top:10px}
.late{color:var(--red)}
.fail{display:grid;gap:4px;padding:12px 0;border-top:1px solid var(--line)}.fail p{margin:0}
.tagk{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;border-radius:4px;padding:1px 6px}.tagk.bad{background:var(--red2);color:var(--red)}.tagk.warn{background:var(--la2);color:var(--la-t)}
.fx{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}.fx input{flex:1;min-width:180px;padding:9px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;background:var(--bg);color:var(--ink)}
.fx button{padding:9px 12px;border:0;border-radius:8px;background:var(--plum);color:var(--bg);font:600 14px -apple-system,sans-serif;cursor:pointer}
table.wa-t td,table.wa-t th{white-space:nowrap;padding-left:8px}table.wa-t td:first-child,table.wa-t th:first-child{padding-left:0}.tagk.ok2{background:var(--ok2);color:var(--plum)}
.wa-go{display:inline-block;background:#25803A;color:#fff;text-decoration:none;font-weight:600;font-size:13px;border-radius:999px;padding:5px 11px}.lnk2{font-size:12.5px;color:var(--plum)}
#wa .lnk{background:none;border:0;padding:0;color:var(--plum);font:600 12.5px -apple-system,sans-serif;text-decoration:underline;cursor:pointer}
.fail .lnk{background:none;border:0;padding:0;color:var(--mute);font:13px -apple-system,sans-serif;text-decoration:underline;cursor:pointer}
@media(max-width:640px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.two{grid-template-columns:1fr}.fr{grid-template-columns:96px minmax(0,1fr) 30px 54px}}
</style></head><body><div class="w">
<p class="mute">HERA · sin el equipo (modo equipo)</p><h1>Panel</h1>
<p class="mute">Actualizado ${madrid(now, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} (hora de Madrid). Datos anónimos, sin cookies.</p>
<p class="mute" style="margin-top:6px;line-height:1.9"><a href="/panel/mapa?k=${k}" style="color:var(--plum);font-weight:600">Mapa de calor de la portada →</a> dónde tocan y dónde se van<br><a href="/panel/consulta?k=${k}" style="color:var(--plum);font-weight:600">Buscar una consulta →</a><br><a href="/panel/fup-ia?k=${k}" style="color:var(--plum);font-weight:600">Correo «Ya puedes preguntar a Hera» →</a> lista para enviar${g('fup_ia_enviado') ? ` · enviados en el periodo: ${g('fup_ia_enviado')}` : ''}</p>
<div class="tabs">${tab(1, 'Hoy')}${tab(7, '7 días')}${tab(30, '30 días')}</div>

<div class="card"><p class="lead">${lead}</p><div class="chips">${chips}</div></div>
${failCard}
${holdCard}

<div class="kpis">
<div class="k"><b>${visTotal}</b><span>personas en la web</span>${splitTxt(vis)}</div>
<div class="k"><b>${wrTotal}</b><span>empezaron a escribir</span>${splitTxt(wr)}</div>
<div class="k"><b>${consultas}</b><span>consultas enviadas</span>${splitTxt(cs)}</div>
<div class="k"><b>${mediasTot}</b><span>a medias</span><span class="split mute">enviaron sin pagar</span></div>
<div class="k"><b>${respondidas}</b><span>respondidas</span><span class="split mute">${respondidas ? `media ${media} h` : '—'}</span></div>
<div class="k"><b>${eur} €</b><span>${nPagos === 1 ? '1 pago' : `${nPagos} pagos`}</span><span class="split mute">${nVideo === 1 ? '1 videollamada' : `${nVideo} videollamadas`}</span></div>
</div>

<div class="card"><h2>De la visita al pago</h2>
<div class="leg"><span><i class="i-es"></i>Anuncio España</span><span><i class="i-la"></i>Anuncio Latinoamérica</span><span><i class="i-ot"></i>Resto (Google, directo, enlaces)</span></div>
${fun}${funNote ? `<p class="mute" style="margin-top:6px">${funNote}</p>` : ''}</div>
${dailyCard}
${(() => { const q = g('chat_pregunta'); const pc = (n) => (q ? ` <span class="mute">(${Math.round((n / q) * 100)} %)</span>` : ''); return `<div class="card" id="chat"><h2>Chat de la web (IA de Cloudflare, beta)</h2><table><tr><td>Preguntas</td><td style="text-align:right"><b>${q}</b></td></tr><tr><td>Desde la portada / /pregunta/ / una guía</td><td style="text-align:right">${g('chat_desde:portada')} / ${g('chat_desde:pregunta')} / ${g('chat_desde:guia')}</td></tr><tr><td>Desde el correo «Ya puedes preguntar a Hera»: visitas · preguntas</td><td style="text-align:right">${g('via_visita:fup_ia')} · ${g('chat_via:fup_ia')}</td></tr><tr><td>Respondidas con IA / con el texto de la guía (beta)</td><td style="text-align:right">${g('chat_ia')} / ${g('chat_beta')}</td></tr><tr><td>Uso de la IA de Cloudflare: llamadas · tokens (entrada + salida)</td><td style="text-align:right">${g('chat_ia_llamada')} · ${(g('chat_ia_tok_in') + g('chat_ia_tok_out')).toLocaleString('es-ES')}</td></tr><tr><td>Fallos de la IA (plan B por error, tiempo o límite gratis)</td><td style="text-align:right">${g('chat_ia_fallo')}</td></tr><tr><td>Señal de alarma (mandadas a urgencias)</td><td style="text-align:right">${g('chat_alarma')}${pc(g('chat_alarma'))}</td></tr><tr><td>Fuera de las guías (pasan a la profesional)</td><td style="text-align:right">${g('chat_fuera')}${pc(g('chat_fuera'))}</td></tr><tr><td>No eran de salud (no se responden)</td><td style="text-align:right">${g('chat_fuera_tema')}${pc(g('chat_fuera_tema'))}</td></tr><tr><td>Dejaron el correo</td><td style="text-align:right">${g('chat_correo')}</td></tr><tr><td>Pulsaron «que me lo responda la profesional»</td><td style="text-align:right">${g('clic:chat_profesional')}</td></tr><tr><td>Seguimientos enviados (a los 2 días)</td><td style="text-align:right">${g('chat_seguimiento')}</td></tr></table><p class="mute" style="margin-top:6px">El texto de las preguntas no se guarda; solo estos recuentos. Incluye el modo equipo en el uso de la IA (el gasto es real). El consumo exacto en «neuronas» (lo gratis son unas 10.000 al día) está en el panel de Cloudflare: AI → Workers AI.</p>${chatErr ? `<p class="mute" style="margin-top:6px;color:#B3261E">Último fallo de la IA: ${madrid(chatErr.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${esc(chatErr.msg)}</p>` : ''}<p style="margin-top:6px"><a href="/panel/chat-reglas?k=${k}" style="color:var(--plum);font-weight:600">Reglas del chat →</a></p></div>`; })()}${recCard}${valCard}${abCard}
${menoCard}${fertCard}
${payCard}

<div class="card"><h2>De dónde vienen</h2>${srcTable}
<p class="mute" style="margin-top:8px">Personas por día. Coste por consulta: lo gastado en cada grupo ÷ sus consultas. Enlaces propios: <b>?via=</b> (ig_marina, wa_guia…) e invitaciones (?r=).</p></div>

<div class="card"><h2>Consultas por profesional</h2>
<table><tr><th></th><th>Enviadas</th><th>Resp.</th><th>Media</th><th>Esperan</th></tr>
${PROS.map(([k2, name]) => { const r = g(`respondida:${k2}`); const fp = (open.fuera_plazo || {})[k2] || 0; return `<tr><td>${name}</td>${td(g(`consulta:${k2}`))}${td(r)}<td>${r ? `${Math.round(g(`resp_horas:${k2}`) / r)} h` : '—'}</td><td${fp ? ' class="late"' : (open.pendientes || {})[k2] ? '' : ' class="zero"'}>${(open.pendientes || {})[k2] || 0}</td></tr>`; }).join('')}
</table>${late ? '<p class="mute late" style="margin-top:8px">En rojo: alguna de más de 24 h sin responder.</p>' : ''}</div>

${await serieCard(env, openEmail, madrid)}${progCard}
<div class="card"><h2>Últimas visitas</h2><p class="mute" style="margin-bottom:6px">Una línea por persona y día, con lo que hizo en orden. Las más recientes, arriba.</p>
<ul class="trips">${tripsHtml || '<li><span class="mute">Nada todavía.</span></li>'}</ul>
<details class="sub"><summary>Ver toda la actividad, evento a evento</summary><ul class="feed">${feed || '<li><span class="mute">Nada todavía.</span></li>'}</ul></details></div>
<div class="card"><h2>Lo que se mueve</h2>
<table>
<tr><td>Vieron la página de videollamada</td>${td(g('video_pagina') + sum('video_pagina:'))}</tr>
<tr><td>Pagaron una videollamada o llamada</td>${td(nVideo)}</tr>
<tr><td>Agotaron las gratuitas</td>${td(g('gratuitas_agotadas'))}</tr>
<tr><td>Consultas guardadas sin pagar</td>${td(guardadas)}</tr>
<tr><td>Consultas por WhatsApp</td>${td(sum('consulta_wa:'))}</tr>
<tr><td>Pidieron aviso cuando vuelva WhatsApp</td>${td(g('whatsapp_avisame'))}</tr>
<tr><td>Instalaron la app</td>${td(g('instalada'))}</tr>
<tr><td>Opiniones recibidas</td>${td(opTotal)}</tr>
<tr><td>Consultas regaladas por invitar</td>${td(g('consulta_regalada'))}</tr>
</table></div>
${waAvisos.length ? `<div class="card" id="avisos-wa"><h2>Pidieron aviso cuando vuelva WhatsApp (${waAvisos.length})</h2><p class="mute" style="margin-bottom:8px">Su correo solo para ese aviso; se borra solo a los 12 meses.</p><table>${waAvisos.map((a) => `<tr><td>${madrid(a.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(a.email ? `${a.email.split('@')[0].slice(0, 3)}…@${a.email.split('@')[1]}` : '—')}</td><td class="mute">${a.src === 'whatsapp' ? 'página de WhatsApp' : 'portada'}</td></tr>`).join('')}</table></div>` : ''}

${opFeed || opRows ? `<div class="card"><h2>Opiniones tras la consulta</h2>${opRows ? `<table><tr><th></th><th>Sí, mucho</th><th>Más o menos</th><th>No</th></tr>${opRows}</table>` : ''}${opFeed ? `<h3 class="fh">Comentarios</h3><ul class="feed">${opFeed}</ul>` : ''}</div>` : ''}

<details class="more"><summary>Corregir a mano el correo de una consulta</summary><div class="in" style="padding:0 16px 16px">
<p class="mute" style="margin-bottom:10px">Si la consulta rebotó porque la usuaria escribió mal su correo y ya te ha confirmado el bueno. Cambia a dónde va el hilo y le reenvía lo que no le llegó (la confirmación y las respuestas). Lo que la profesional responda después ya le llega al correo nuevo.</p>
<form method="post" action="/panel/correo" style="display:grid;gap:8px"><input type="hidden" name="k" value="${esc(url.searchParams.get('k') || '')}">
<label class="mute">Número de consulta<input name="id" required placeholder="T6NVC8NM" autocomplete="off" style="display:block;width:100%;margin-top:4px;padding:9px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;background:var(--bg);color:var(--ink)"></label>
<label class="mute">Correo correcto<input name="email" type="email" required placeholder="nombre@gmail.com" autocomplete="off" style="display:block;width:100%;margin-top:4px;padding:9px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;background:var(--bg);color:var(--ink)"></label>
<label class="mute" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="resend" value="1" checked>Reenviarle ahora lo que no le llegó</label>
<label class="mute">Solo para consultas de antes del 15 de noviembre: identificadores de Resend de los correos rebotados (abre cada uno en Resend y copia el código de la dirección, uno por línea)<textarea name="ids" rows="2" placeholder="p. ej. 4ef9a417-02e9-4d39-ad75-9611e0fcc33c" style="display:block;width:100%;margin-top:4px;padding:9px 10px;border:1px solid var(--line);border-radius:8px;font:13px ui-monospace,Menlo,monospace;background:var(--bg);color:var(--ink)"></textarea></label>
<button type="submit" style="padding:10px;border:0;border-radius:8px;background:var(--plum);color:var(--bg);font:600 15px -apple-system,sans-serif;cursor:pointer">Cambiar el correo y reenviar</button></form></div></details>
<details class="more"><summary>Más detalle</summary><div class="in">
<div class="card"><h2>Dónde se caen, paso a paso</h2><p class="mute">Personas distintas por día; entre paréntesis, las de anuncio en España. En la app, desde el 1 de noviembre.</p>${funnels.map(funnelCard).join('')}${(() => { const why = [['Sin correo', g('clic:fallo_sin_correo')], ['Correo mal escrito', g('clic:fallo_correo_mal')], ['Duda demasiado corta', g('clic:fallo_texto_corto')], ['Sin elegir profesional', g('clic:fallo_sin_profesional')], ['Error al enviar (servicio o conexión)', g('error_portada')], ['Agotó las gratuitas', g('limite_portada')]]; return why.some(([, n]) => n) ? `<h3 class="fh">En la web, por qué no se envió al pulsar</h3>${bars(why)}` : ''; })()}${opensCard}${lostFeed ? `<h3 class="fh">Últimas caídas</h3><ul class="feed">${lostFeed}</ul>` : ''}</div>
<div class="card"><h2>Qué hacen quienes llegan por un anuncio (España)</h2>${adPeople.length ? bars(adSteps) : '<p class="mute">Nada todavía.</p>'}
<p class="mute" style="margin-top:8px">Ingresos de anuncios: España ${g('anuncio_eur')} € · Latinoamérica ${g('latam_eur')} € (sin restar reembolsos). Instalaciones de anuncio: en Android, exacto; en iPhone, aproximado.</p></div>
<div class="card"><h2>Invitaciones</h2>${bars([['Vieron su enlace (tras valorar «Sí, mucho»)', g('invitacion_vista')], ['Lo compartieron por WhatsApp', g('invitacion_whatsapp')], ['Lo copiaron', g('invitacion_copiar')], ['Visitas con un enlace de invitación', g('invitacion_visita')], ['Primeras consultas con invitación', g('consulta_invitada')], ['Consultas regaladas (ya respondidas)', g('consulta_regalada')], ['Guías compartidas por WhatsApp', g('guia_compartir')]], true)}<p class="mute" style="margin-top:8px">El enlace también va al pie de la primera respuesta y del correo de videollamada pagada (esos clics no se pueden contar).</p></div>
<div class="card"><h2>En la app</h2>${bars([withAd('Abrieron la app', g('apertura'), ['apertura']), withAd('Completaron la bienvenida', sum('onboarding:'), ['onboarding']), withAd('Añadieron fecha de parto', g('fecha_parto'), ['fecha_parto']), withAd('Añadieron fecha de nacimiento', g('fecha_nacimiento'), ['fecha_nacimiento']), withAd('Activaron el aviso semanal', g('push_on'), ['push_on']), withAd('Conectaron Google Drive', g('sync_on'), ['sync_on']), withAd('Pulsaron «Contacto»', g('contacto'), ['contacto'])])}
<h3 class="fh">Etapa al empezar</h3>${bars(STAGES.map(([k2, l]) => withAd(l, g(`onboarding:${k2}`), [`onboarding:${k2}`])))}
<h3 class="fh">Qué apuntan en el diario</h3>${bars(DIARY.map(([k2, l]) => withAd(l, g(`diario:${k2}`), [`diario:${k2}`])))}
<h3 class="fh">Pestañas visitadas</h3>${bars(TABS.map(([k2, l]) => withAd(l, g(`pestana:${k2}`), [`pestana:${k2}`])))}</div>
<div class="card"><h2>En la web</h2>${bars([withAd('Tocaron una duda de ejemplo', g('ejemplo_duda'), ['ejemplo_duda']), withAd('Cambiaron de profesional', g('elige_pro'), ['elige_pro']), withAd('Pulsaron «Abrir la app» (arriba)', g('abrir_portada'), ['abrir_portada']), withAd('Pulsaron la franja de la app', g('clic:abrir_franja'), ['clic:abrir_franja'])])}</div>
<div class="card"><h2>Páginas más visitadas</h2>${pages.error ? `<p class="mute">${esc(pages.error)}</p>` : pages.rows.length ? bars(pages.rows.map(([pth, n]) => [pth, n])) : '<p class="mute">Nada todavía.</p>'}<p class="mute" style="margin-top:8px">Según Cloudflare Web Analytics, sin cookies. Incluye al equipo.</p></div>
<div class="card"><h2>Visitas por país</h2>${pages.error || !pages.countries ? `<p class="mute">${esc(pages.error || pages.countryError || 'Sin datos.')}</p>` : pages.countries.length ? `<table><tr><th></th><th>Cargas web</th><th>App</th><th>Personas</th><th>Consultas</th><th>%</th></tr>${pages.countries.map(([k3, o]) => { const pp = g(`personas_pais_${k3}`), cq = g(`consulta_pais:${k3}`); return `<tr><td>${esc(COUNTRY[k3] || countryName(k3))}</td><td>${o.web}</td><td>${o.app}</td><td>${pp || '—'}</td><td>${cq}</td><td>${pp ? fmtPct(cq, pp) : '—'}</td></tr>`; }).join('')}</table><p class="mute" style="margin-top:6px">Cargas: páginas vistas (incluye robots, p. ej. la revisión de anuncios de Google). Personas y consultas por país: desde el 20 nov.</p>` : '<p class="mute">Nada todavía.</p>'}</div>
<div class="card"><h2>Dispositivos</h2>${bars(devices)}</div>
</div></details>
<p class="mute" style="margin-top:14px">«Persona XXXX» es una etiqueta anónima que cambia cada día; «personas» suma días, así que una misma persona cuenta una vez por cada día que entra. La actividad detallada se guarda 31 días.</p>
</div>${SPIN_CLICK}<script>document.querySelectorAll('.day').forEach((g)=>{const f=()=>{(g.closest('.cv')||g.closest('.card')).querySelectorAll('.day.on').forEach((x)=>x.classList.remove('on'));g.classList.add('on');(g.closest('.cv')||g.closest('.card')).querySelector('.dayinfo').textContent=g.dataset.t;};g.addEventListener('click',f);g.addEventListener('mouseenter',f);});</script></body></html>`;
}

// Mapa de calor de la portada (Noza, 24 nov): GET /panel/mapa?k=…&v=movil|ordenador&d=1|7
// Dónde tocan (tabla taps, 31 días) dibujado encima de la portada real (iframe en modo equipo: no cuenta en las métricas),
// el embudo de la portada (personas distintas de la tabla activity) y la lista de lo que más tocan.
const TAPS_FROM = Date.parse('2026-12-01T14:53:00Z'); // 1 dic: portada corta (chat + etapas, «No es un buscador», sin equipo ni «Elige cómo») (foto rehecha)
const MAP_IMG = { movil: [390, 4373, 'https://hera-gine.com/portada/mapa/movil.jpg?v=202612011'], ordenador: [1280, 3829, 'https://hera-gine.com/portada/mapa/ordenador.jpg?v=202612011'] };
export async function heatmap(env, url) {
  const k = encodeURIComponent(url.searchParams.get('k') || '');
  const v = url.searchParams.get('v') === 'ordenador' ? 'ordenador' : 'movil';
  const days = url.searchParams.get('d') === '1' ? 1 : 7;
  const all = url.searchParams.get('a') === '1'; // también los toques de antes del 25 nov (con deslizamientos)
  const now = Date.now();
  // Hoy = desde las 0:00 de Madrid; 7 días = las últimas 7×24 h
  const since = days === 1 ? Date.parse(`${dayISO(now)}T00:00:00+01:00`) : now - 7 * 86400000;
  let taps = [];
  // Hasta el 25 nov se contaba también empezar a deslizar el dedo (pointerdown): esos toques no se dibujan
  try { taps = (await env.DB.prepare('SELECT x, y, w, h, el, act, p FROM taps WHERE pg = ?1 AND ts > ?2').bind('portada', all ? since : Math.max(since, TAPS_FROM)).all()).results || []; } catch { /* sin tabla */ }
  const inV = (t) => (v === 'movil' ? t.w < 700 : t.w >= 1000);
  const mine = taps.filter(inV);
  // Fondo: foto fija de la portada (portada/mapa/*.jpg, hecha con tools: ver ESTADO 25 nov). El iframe no se pintaba en Safari del iPhone
  const [W, H, IMG] = MAP_IMG[v]; const S = v === 'movil' ? 0.76 : 0.23; // cabe en la tarjeta del panel en el móvil (~300 px)
  const dots = mine.map((t) => {
    const f = v === 'movil' ? W / t.w : 1; // en el móvil, los anchos van de 360 a 430: se ajusta al de 390
    const x = (W / 2 + t.x * f) * S, y = t.y * S;
    return y < H * S + 40 ? `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${v === 'movil' ? 9 : 6}" class="${t.act ? 'a' : 'n'}"/>` : '';
  }).join('');
  // Embudo: personas distintas de la portada en el periodo (mismo dispositivo y día)
  let act = [];
  try { act = (await env.DB.prepare("SELECT e, p FROM activity WHERE ts > ?1 AND p IS NOT NULL AND e IN ('portada','scroll:50','seccion:precio','pregunta_portada','correo_portada','intento_portada','bf_guardada')").bind(since).all()).results || []; } catch { /* sin tabla */ }
  const pp = (e) => new Set(act.filter((r) => r.e === e).map((r) => r.p)).size;
  const tapP = new Set(taps.map((t) => t.p).filter(Boolean)).size;
  const steps = [['Entraron en la portada', pp('portada')], ['Bajaron hasta la mitad', pp('scroll:50')], ['Llegaron a los precios', pp('seccion:precio')], ['Tocaron algo', tapP], ['Empezaron a escribir', pp('pregunta_portada')], ['Tocaron el correo', pp('correo_portada')], ['Pulsaron enviar', pp('intento_portada')]];
  const top = steps[0][1] || 1;
  const funnel = steps.map(([l, n]) => `<div class="fr"><span>${l}</span><div class="lane"><i style="width:${Math.round((n / top) * 100)}%"></i></div><b>${n}</b><span class="pc">${Math.round((n / top) * 100)} %</span></div>`).join('');
  // Lo que más tocan: por elemento, toques y personas
  const by = new Map();
  for (const t of mine) { const r = by.get(t.el) || { n: 0, p: new Set(), act: t.act }; r.n++; if (t.p) r.p.add(t.p); by.set(t.el, r); }
  const rows = [...by].sort((a, b) => b[1].p.size - a[1].p.size || b[1].n - a[1].n).slice(0, 25)
    .map(([el, r]) => `<tr><td>${esc(el)}</td><td>${r.act ? 'Sí' : '<span class="no">No</span>'}</td><td>${r.n}</td><td>${r.p.size}</td></tr>`).join('');
  const q = (o) => { const x = { v, d: days, a: all ? 1 : 0, ...o }; return `/panel/mapa?k=${k}&v=${x.v}&d=${x.d}${x.a ? '&a=1' : ''}`; };
  const tab = (key, val, label, cur) => `<a class="${cur === val ? 'on' : ''}" href="${q({ [key]: val })}">${label}</a>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Mapa de calor · Hera</title>
<style>
:root{--bg:#FAF9F4;--card:#fff;--ink:#2F3631;--mute:#6E6C67;--line:#E5E1D8;--bar:#EFECE4;--plum:#45574C;--red:#B4442F}
@media (prefers-color-scheme:dark){:root{--bg:#161B18;--card:#1F2622;--ink:#F0F1EC;--mute:#ABB2AC;--line:#2E3832;--bar:#2A332D;--plum:#A9C2B2;--red:#E58A74}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
.w{max-width:720px;margin:0 auto;padding:18px 16px 40px}h1{font:500 26px/1.1 Georgia,serif;color:var(--plum);margin:4px 0 6px}h2{font-size:14px;font-weight:650;color:var(--plum);margin:0 0 10px;text-transform:uppercase;letter-spacing:.06em}
.mute{color:var(--mute);font-size:13px;margin:0}a{color:var(--plum)}
.tabs{display:flex;gap:6px;margin:12px 0 0}.tabs a{flex:1;text-align:center;padding:9px;border-radius:6px;background:var(--card);border:1px solid var(--line);color:var(--ink);text-decoration:none;font-weight:500}.tabs a.on{background:var(--plum);border-color:var(--plum);color:var(--bg)}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;margin-top:12px}
.fr{display:grid;grid-template-columns:150px minmax(0,1fr) 36px 46px;gap:10px;align-items:center;font-size:14px;margin-bottom:7px}.fr b{text-align:right;font-variant-numeric:tabular-nums}.fr .pc{text-align:right;color:var(--mute);font-size:13px}
.lane{background:var(--bar);border-radius:5px;height:18px;overflow:hidden}.lane i{display:block;height:100%;background:var(--plum)}
.leg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px;color:var(--mute);margin-bottom:10px}.leg i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:6px;vertical-align:-1px}
.map{overflow:auto;border:1px solid var(--line);border-radius:8px;max-height:80vh;background:#fff}
.stage{position:relative;width:${Math.round(W * S)}px;height:${Math.round(H * S)}px;margin:0 auto}
.stage img{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.stage svg{position:absolute;left:0;top:0}circle.a{fill:#3E6B52;fill-opacity:.55;stroke:#fff;stroke-width:1.5}circle.n{fill:#C2412B;fill-opacity:.6;stroke:#fff;stroke-width:1.5}
table{width:100%;border-collapse:collapse;font-size:13.5px}th,td{text-align:left;padding:7px 6px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--mute);font-weight:500}td:nth-child(n+3),th:nth-child(n+3){text-align:right;font-variant-numeric:tabular-nums}td:first-child{word-break:break-word}.no{color:var(--red);font-weight:600}
@media (max-width:520px){.fr{grid-template-columns:110px minmax(0,1fr) 30px 40px;font-size:13px}}
</style></head><body><div class="w">
<p class="mute"><a href="/panel?k=${k}">← Panel</a></p>
<h1>Mapa de calor · portada</h1>
<p class="mute">Dónde tocan quienes visitan la portada. Sin cookies y sin lo que escriben. Los dispositivos en modo equipo no cuentan.</p>
<div class="tabs">${tab('v', 'movil', 'Móvil', v)}${tab('v', 'ordenador', 'Ordenador', v)}</div>
<div class="tabs">${tab('d', 1, 'Hoy', days)}${tab('d', 7, '7 días', days)}</div>
<div class="tabs">${tab('a', 0, 'Solo toques', all ? 1 : 0)}${tab('a', 1, 'Con los de antes', all ? 1 : 0)}</div>
${all ? '<p class="mute" style="margin-top:8px">Incluye los toques de antes del 25 nov a las 8:23: entonces también contaba empezar a deslizar el dedo para bajar, así que hay más puntos rojos de los reales.</p>' : ''}
<div class="card"><h2>Dónde se van</h2>${funnel}<p class="mute" style="margin-top:6px">Personas distintas en la portada (móvil y ordenador juntos). «Tocaron algo» cuenta desde el 25 nov por la mañana (antes, deslizar el dedo también contaba como toque).</p></div>
<div class="card"><h2>Toques en ${v === 'movil' ? 'el móvil' : 'el ordenador'} (${mine.length})</h2>
<div class="leg"><span><i style="background:var(--plum);opacity:.6"></i>Botón o enlace</span><span><i style="background:var(--red);opacity:.7"></i>No es botón: lo tocaron esperando algo</span></div>
${mine.length ? '' : '<p class="mute" style="margin-bottom:8px">Todavía no hay toques en este periodo: los puntos irán apareciendo sobre la portada.</p>'}<div class="map"><div class="stage"><img src="${IMG}" alt="Portada de Hera" width="${Math.round(W * S)}" height="${Math.round(H * S)}"><svg width="${Math.round(W * S)}" height="${Math.round(H * S)}" aria-hidden="true">${dots}</svg></div></div>
<p class="mute" style="margin-top:8px">El dibujo es la portada de hoy, a ${W} px de ancho y a escala para que quepa. Si alguien la vio con otro texto o más alta (por ejemplo, con la caja de consulta abierta), los puntos de abajo pueden no caer en su sitio: la lista de abajo dice qué tocaron exactamente.</p></div>
<div class="card"><h2>Lo que más tocan</h2>${rows ? `<table><tr><th>Qué</th><th>¿Botón?</th><th>Toques</th><th>Personas</th></tr>${rows}</table>` : '<p class="mute">Todavía no hay toques.</p>'}
<p class="mute" style="margin-top:8px">«Sección › elemento». Si mucha gente toca algo que no es botón (una foto, una tarjeta, un precio), esperaban que hiciera algo.</p></div>
</div>${SPIN_CLICK}</body></html>`;
}
