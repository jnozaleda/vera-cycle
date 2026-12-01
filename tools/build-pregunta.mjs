// Genera /pregunta/ (1 dic, Noza): la página del chat. Solo el chat, sin ofertas alrededor: la oferta de la profesional sale
// dentro de la conversación («Que me lo responda…»). Usa el mismo chat que la portada y las guías (/chat/chat.js).
// Uso: node tools/build-pregunta.mjs · añade la URL a sitemap.xml si falta.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { SITE, esc, shell } from './web-shell.mjs';

const EX = ['¿Puedo comer jamón estando embarazada?', '¿Hasta cuándo duran las náuseas?', '¿Cuánto dura el sangrado después del parto?', 'Mi bebé llora mucho, ¿son cólicos?', '¿Qué son los sofocos?', '¿Cuándo son mis días fértiles?'];
const body = `<style>.pq{max-width:680px;margin:0 auto;padding:30px 0 50px}.pq .ey{margin:0 0 6px}.pq h1{font-size:clamp(36px,7vw,56px);margin:0 0 12px}.pq .sub{font-size:16px;color:#4F4E49;margin:0 0 20px;line-height:1.5}
@media(max-width:560px){.pq{padding-top:18px}}</style>
<div class="w"><div class="pq"><p class="ey">Pregunta tu duda</p><h1>Te respondemos al momento.</h1>
<p class="sub">Con lo que dicen las guías de Hera, gratis y sin registro. Es una respuesta automática: si lo necesitas, te pasamos con Gonzalo, Marina o Lucía.</p>
<div data-hera-chat data-from="pregunta" data-chat-ex='${esc(JSON.stringify(EX))}'></div></div></div>
<script src="/chat/chat.js" defer></script>`;
mkdirSync('pregunta', { recursive: true });
writeFileSync('pregunta/index.html', shell({
  title: 'Pregunta tu duda: respuesta al momento · Hera',
  desc: 'Pregunta tu duda de regla, embarazo, posparto, bebé o menopausia y te respondemos al momento con las guías de Hera, gratis y sin registro.',
  path: '/pregunta/',
  ld: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Pregunta tu duda', inLanguage: 'es-ES', url: `${SITE}/pregunta/` },
  body,
}));
const sm = readFileSync('sitemap.xml', 'utf8');
if (!sm.includes(`${SITE}/pregunta/`)) writeFileSync('sitemap.xml', sm.replace('</urlset>', `  <url><loc>${SITE}/pregunta/</loc><lastmod>2026-12-01</lastmod></url>\n</urlset>`));
console.log('pregunta/index.html');
