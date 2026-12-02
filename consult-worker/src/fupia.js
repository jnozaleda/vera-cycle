// Correo único «Ya puedes preguntar a Hera sin esperar» (1 dic, Noza: «implementa»): a quien nos escribió una consulta y
// todavía tiene su conversación guardada (30 días; lo anterior ya está borrado). Lo envía Noza desde el panel:
// GET /panel/fup-ia?k=… enseña la lista (sin repetidos, sin el equipo ni pruebas, sin quien pidió no recibir más correos)
// con casillas para quitar a alguien; POST envía a las marcadas en tandas de 40 (límite de peticiones por vez de Cloudflare)
// y apunta a quién se ha enviado (fupia:<huella>, 90 días) para no repetir nunca.
const WEB = 'https://hera-gine.com';
const URL_IA = `${WEB}/pregunta/?via=fup_ia`;
const BATCH = 40;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const FUP_SUBJECT = 'Ya puedes preguntar a Hera sin esperar';
export function fupEmail() {
  const ex = ['¿Puedo comer jamón estando embarazada?', '¿Cuánto dura el sangrado después del parto?', 'Mi bebé llora mucho por la tarde, ¿son cólicos?', '¿Qué ayuda con los sofocos?'];
  const faces = ['gonzalo', 'marina', 'lucia'].map((f) => `<img src="${WEB}/portada/equipo/${f}.jpg?v=3" alt="" width="34" height="34" style="border-radius:50%;vertical-align:middle;margin-right:2px">`).join('');
  const html = `<div style="display:none;max-height:0;overflow:hidden">Respuesta al momento, gratis y sin registro. Y si hace falta, te pasamos con Gonzalo, Marina o Lucía.</div>
<div style="background:#FAF9F4;padding:24px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631;font-size:15px;line-height:1.55"><div style="max-width:520px;margin:0 auto">
<img src="https://hera-gine.com/app/brand/hera-logo-correo.png" alt="Hera" width="120" height="33" style="display:block;border:0;width:120px;height:33px;margin-bottom:18px">
<div style="font-family:Georgia,serif;font-size:25px;color:#45574C;line-height:1.2;margin-bottom:10px">Ahora puedes resolver tus dudas al momento, gratis</div>
<p>Hola. Hace unos días nos escribiste una consulta en Hera. Queremos contarte una novedad: ya puedes preguntar tus dudas de regla, embarazo, posparto, tu bebé o menopausia y te respondemos <b>al momento</b>, gratis y sin registro.</p>
<p style="margin:20px 0"><a href="${URL_IA}" style="display:inline-block;background:#45574C;color:#ffffff;text-decoration:none;font-weight:600;border-radius:8px;padding:13px 20px;font-size:16px">Preguntar mi duda</a></p>
<p style="font-size:14px;color:#6E6C67;margin-bottom:6px">Por ejemplo:</p><div>${ex.map((q) => `<a href="${URL_IA}" style="display:inline-block;margin:0 6px 6px 0;border:1px solid #E5E1D8;border-radius:999px;padding:7px 11px;font-size:13.5px;color:#45574C;text-decoration:none;background:#fff">${q}</a>`).join('')}</div>
<div style="background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:14px 16px;margin:18px 0"><p style="margin:0 0 8px">${faces}</p><p style="margin:0;font-size:14.5px">Las respuestas salen del contenido de Hera. Y si tu caso necesita que lo mire una profesional, desde ahí mismo te pasamos con Gonzalo, ginecólogo, Marina, matrona, o Lucía, pediatra.</p></div>
<p>Un saludo,<br>Equipo de Hera</p>
<p style="font-size:12px;color:#8A8A8E;margin-top:22px;border-top:1px solid #E5E1D8;padding-top:12px">Te escribimos porque hiciste una consulta en Hera. Es un aviso único: no te volveremos a escribir sobre esto. Las respuestas automáticas no son un diagnóstico; si es urgente, llama al 112.</p></div></div>`;
  const text = `Hola. Hace unos días nos escribiste una consulta en Hera. Queremos contarte una novedad: ya puedes preguntar tus dudas de regla, embarazo, posparto, tu bebé o menopausia y te respondemos al momento, gratis y sin registro:\n\n${URL_IA}\n\nLas respuestas salen del contenido de Hera. Y si tu caso necesita que lo mire una profesional, desde ahí mismo te pasamos con Gonzalo, ginecólogo, Marina, matrona, o Lucía, pediatra.\n\nUn saludo,\nEquipo de Hera\n\nTe escribimos porque hiciste una consulta en Hera. Es un aviso único: no te volveremos a escribir sobre esto. Las respuestas automáticas no son un diagnóstico; si es urgente, llama al 112.`;
  return { subject: FUP_SUBJECT, html, text };
}

/** Destinatarios: una por persona (huella del correo), sin pruebas, equipo, bajas ni ya enviados */
export async function fupRecipients(env, deps) {
  const skip = new Set([env.COPY_TO, env.ALERT_TO, ...Object.values(deps.PROS).map((p) => p.email)].filter(Boolean).map((e) => String(e).toLowerCase()));
  const byH = new Map(); let cursor;
  do {
    const page = await env.KV.list({ prefix: 't:', cursor });
    for (const k of page.keys) {
      const t = await env.KV.get(k.name, 'json').catch(() => null);
      if (!t?.u || !t.uh || t.p === 'prueba' || byH.has(t.uh)) continue;
      const email = deps.normalizeEmail(await deps.openEmail(env, t.u).catch(() => '')) || '';
      if (!email || skip.has(email) || /@(hera-gine\.com|example\.com|resend\.dev)$/.test(email)) continue;
      byH.set(t.uh, { uh: t.uh, email, c: t.c || 0 });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  const out = [];
  for (const r of byH.values()) {
    if (await env.KV.get(`nf:${r.uh}`)) continue; // pidió no recibir más correos
    r.sent = !!(await env.KV.get(`fupia:${r.uh}`));
    out.push(r);
  }
  return out.sort((a, b) => b.c - a.c);
}

const page = (body) => new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Correo del chat · Hera</title>
<style>body{margin:0;background:#FAF9F4;font:15px/1.5 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2F3631}.w{max-width:720px;margin:0 auto;padding:22px 16px 50px}h1{font:400 26px Georgia,serif;color:#45574C;margin:0 0 6px}.m{color:#6E6C67;font-size:14px}.c{background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:12px 16px;margin:14px 0}
label{display:flex;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid #F0EDE6;font-size:14px}label.s{color:#9A978F}button{font:600 16px -apple-system,sans-serif;background:#45574C;color:#fff;border:0;border-radius:8px;padding:12px 18px;cursor:pointer}.ok{background:#DCEBE4;border-radius:10px;padding:12px 14px}.bad{background:#FCEAE6;border-radius:10px;padding:12px 14px}a{color:#45574C}</style></head><body><div class="w">${body}</div></body></html>`,
{ headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' } });

/** GET (lista y vista previa) y POST (enviar a las marcadas, en tandas) /panel/fup-ia */
export async function handleFupPage(env, request, url, deps) {
  const k = String(url.searchParams.get('k') || '');
  const list = await fupRecipients(env, deps);
  const pending = list.filter((r) => !r.sent);
  let note = '';
  if (request.method === 'POST') {
    const f = await request.formData();
    const pick = new Set(f.getAll('uh').map(String));
    const go = pending.filter((r) => pick.has(r.uh)).slice(0, BATCH);
    let ok = 0, fail = 0;
    const m = fupEmail();
    for (const r of go) {
      const sent = await deps.sendMail(env, { to: r.email, replyTo: 'contacto@hera-gine.com', ...m, noQueue: true }).catch(() => null);
      if (sent) { ok++; r.sent = true; await env.KV.put(`fupia:${r.uh}`, '1', { expirationTtl: 90 * 86400 }); } else { fail++; break; }
    }
    if (ok) await deps.bump(env, 'fup_ia_enviado', undefined, ok);
    const left = [...pick].filter((h) => pending.some((r) => r.uh === h && !r.sent)).length;
    note = `<p class="${fail ? 'bad' : 'ok'}"><b>Enviados ${ok}.</b>${fail ? ' El proveedor de correo ha fallado (puede ser el límite diario): prueba más tarde con los que quedan.' : ''}${left ? ` Quedan ${left} marcados: vuelve a pulsar «Enviar» para la siguiente tanda (van de ${BATCH} en ${BATCH}).` : ' No queda ninguno por enviar.'}</p>`;
  }
  const rows = list.map((r) => `<label class="${r.sent ? 's' : ''}"><input type="checkbox" name="uh" value="${esc(r.uh)}"${r.sent ? ' disabled' : ' checked'}>${esc(r.email)}${r.sent ? ' · ya enviado' : ''}</label>`).join('');
  const prev = fupEmail();
  return page(`<h1>Correo «${esc(FUP_SUBJECT)}»</h1><p class="m">Un único correo a quien nos escribió una consulta (conversaciones de los últimos 30 días; lo anterior ya se borró). Sin repetidos, sin el equipo ni pruebas internas, y sin quien pidió no recibir más correos. <b>Quita la marca a las vuestras (pruebas tuyas o de tu hermano) antes de enviar.</b></p>
${note}<form method="post" action="/panel/fup-ia?k=${encodeURIComponent(k)}"><div class="c"><p class="m" style="margin:0 0 6px">${list.filter((r) => !r.sent).length} por enviar · ${list.filter((r) => r.sent).length} ya enviados</p>${rows || '<p class="m">No hay nadie a quien enviar.</p>'}</div>
${list.some((r) => !r.sent) ? `<button type="submit">Enviar a las marcadas</button> <span class="m">(de ${BATCH} en ${BATCH})</span>` : ''}</form>
<div class="c"><p class="m" style="margin:0 0 8px">Así le llega (asunto: «${esc(prev.subject)}»):</p>${prev.html}</div><p><a href="/panel?k=${encodeURIComponent(k)}">Volver al panel</a></p>`);
}
