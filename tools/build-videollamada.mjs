// Redirección de /videollamada/ a /consultas/ (Noza, 29 nov: unificar precios y consultas con las videollamadas).
// Conservative la query (?pago=, ?cs=, ?de=) y los anclas antiguos (#reservar-*, #llamada-*, #lactancia):
// la página única de /consultas/ usa los mismos anclas y confirma allí la vuelta de Stripe.
//
//   node tools/build-videollamada.mjs

import fs from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Videollamadas y llamadas · Hera</title>
<meta name="description" content="La información y los precios de videollamadas, llamadas y asesoría de lactancia están en Consultas y precios.">
<link rel="canonical" href="https://hera-gine.com/consultas/">
<meta http-equiv="refresh" content="1; url=/consultas/#videollamada">
<script>location.replace('/consultas/' + location.search + location.hash)<\/script>
</head><body style="font:16px/1.55 Inter,system-ui,sans-serif;color:#2F3631;background:#FAF9F4;max-width:40em;margin:15vh auto;padding:0 24px">
<p>Ya solo hay una página con todos los precios. Te llevamos a <a style="color:#45574C;font-weight:600" href="/consultas/#videollamada">Consultas y precios</a>.</p>
</body></html>
`;
fs.mkdirSync(new URL('videollamada/', ROOT), { recursive: true });
fs.writeFileSync(new URL('videollamada/index.html', ROOT), html);
console.log('videollamada/index.html', html.length, 'redirección a /consultas/');
