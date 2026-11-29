// Genera /etapas/: una sola página con las cinco etapas, las guías y las calculadoras (Noza, 29 nov: «otra landing que
// lleve a todas las etapas… y pon ahí también las calculadoras y guías»). El menú de hamburguesa enlaza solo esta
// página en lugar de un enlace por etapa. La información ya estaba en la portada; aquí se junta para poder enlazarla
// desde anuncios, correos y respuestas. Cada tarjeta lleva un icono de línea, como los de la portada (Noza, 30 nov).
// Uso: node tools/build-etapas.mjs · añade la URL a sitemap.xml.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { SITE, PRO, esc, shell, face } from './web-shell.mjs';

const UPDATED = '2026-11-29';

const ETAPAS = [
  ['/ciclo/', 'Regla y ciclo', 'Fases, retrasos y dolor'],
  ['/fertilidad/', 'Buscando embarazo', 'Días fértiles y primeros pasos'],
  ['/embarazo/', 'Embarazo', 'Semana a semana'],
  ['/bebe/', 'Posparto y bebé', 'Mes a mes'],
  ['/menopausia/', 'Menopausia', 'Síntomas y cuestionario'],
];
const HERRAMIENTAS = [
  ['/guias/', 'Guías', 'Regla, lactancia, sueño, menopausia y más'],
  ['/calculadoras/', 'Calculadoras', 'Ovulación, fecha de parto y peso'],
];

const chev = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
// Iconos de línea, mismo dibujo que los de la portada (sin emojis ni rellenos)
const ic = (paths) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ICONS = {
  '/ciclo/': ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/><circle cx="12" cy="15" r="1.5"/>'),
  '/fertilidad/': ic('<path d="M20 8.5c0 4.5-8 10-8 10s-8-5.5-8-10a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8Z"/>'),
  '/embarazo/': ic('<circle cx="12" cy="5" r="2.5"/><path d="M12 8v6M12 9c-2.5 0-4 2-4 4.5V20M12 14c3 0 5 2 5 6"/>'),
  '/bebe/': ic('<circle cx="9" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 9h13l-1 6H7M9 9V6a3 3 0 0 1 6 0v3"/>'),
  '/menopausia/': ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>'),
  '/guias/': ic('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>'),
  '/calculadoras/': ic('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>'),
};
const card = ([href, name, sub], key) => `<a class="ep-card" href="${href}" data-hit="${key}"><span class="ep-ic">${ICONS[href]}</span><span class="ep-txt"><b>${esc(name)}</b><span>${esc(sub)}</span></span>${chev}</a>`;

const CSS = `<style>
.ep-hero{padding:38px 0 26px}.ep-hero h1{font-size:clamp(38px,6vw,58px);margin:10px 0 12px;max-width:15em}
.ep-hero p{font-size:18px;color:#4F4E49;max-width:48em}
.ep-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding-bottom:10px}
.ep-card{display:flex;justify-content:space-between;align-items:center;gap:12px;min-width:0;background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:17px 19px;text-decoration:none;color:#2F3631;transition:border-color .15s}
.ep-card:hover{border-color:#8A7045}.ep-card svg{color:#45574C;flex:none}
.ep-ic{display:flex;align-items:center;justify-content:center;width:40px;height:40px;flex:none;border-radius:10px;background:#EDF1EC;color:#45574C}
.ep-txt{min-width:0;flex:1}
.ep-card b{display:block;font-size:16px;font-weight:600;margin-bottom:2px}.ep-txt>span{display:block;font-size:13.5px;color:#6E6C67;line-height:1.35}
.ep-tools{padding:20px 0 8px}.ep-tools>p{font:600 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#8A7045;margin:0 0 8px}
.ep-ask{display:flex;align-items:center;gap:18px;background:#EDF1EC;border-radius:14px;padding:22px 24px;margin:26px 0 34px}
.ep-faces{display:flex;flex:none}.ep-faces img{width:42px;height:42px;border-radius:50%;border:2px solid #fff;object-fit:cover}.ep-faces img+img{margin-left:-10px}
.ep-ask div{flex:1;font-size:14.5px;line-height:1.45;color:#4F4E49}.ep-ask div b{display:block;font:400 21px/1.15 Newsreader,Georgia,serif;color:#45574C;margin-bottom:3px}
.ep-cta{display:block;flex:none;background:#45574C;color:#fff;border-radius:8px;padding:13px 17px;font-weight:600;font-size:14.5px;text-decoration:none}.ep-cta:hover{background:#384A3F}
.ep-lnk{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:14px;color:#45574C;padding-bottom:30px}.ep-lnk a{font-weight:600;text-decoration:none}.ep-lnk a:hover{text-decoration:underline}
@media(max-width:760px){.ep-hero{padding-top:28px}.ep-hero p{font-size:16.5px}.ep-grid{grid-template-columns:1fr}.ep-ask{align-items:flex-start;flex-wrap:wrap;gap:12px;padding:18px}.ep-ask div{flex:1 1 180px}.ep-cta{width:100%;text-align:center}.ep-card{padding:15px 16px}}
</style>`;

const JS = `<script>(()=>{const A='https://hera-consultas.tempcheck-app.workers.dev',off=localStorage.getItem('hera-equipo')==='1'||/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname);
const h=(e)=>{if(!off)fetch(A+'/hit',{method:'POST',body:JSON.stringify({e}),keepalive:true}).catch(()=>{})};
h('etapas:visita');document.querySelectorAll('[data-hit]').forEach((a)=>a.addEventListener('click',()=>h('etapas:'+a.dataset.hit)));})()</script>`;

const body = `${CSS}<div class="w">
<div class="ep-hero"><p class="ey">Para cada etapa</p><h1>Te acompañamos en <em>cada etapa.</em></h1>
<p>Guías gratis para cada momento y, cuando tengas una duda, tu consulta con Gonzalo, Marina o Lucía.</p></div>
<div class="ep-grid">${ETAPAS.map((x) => card(x, x[0].replace(/^\//, '').replace(/\/$/, ''))).join('')}</div>
<section class="ep-tools"><p>Herramientas</p><div class="ep-grid">${HERRAMIENTAS.map((x) => card(x, x[0].replace(/^\//, '').replace(/\/$/, ''))).join('')}</div></section>
<div class="ep-ask"><span class="ep-faces">${face(PRO.gineco)}${face(PRO.matrona)}${face(PRO.pediatra)}</span>
<div><b>¿No sabes por dónde empezar?</b>Pregunta a Gonzalo, Marina o Lucía. Te responden por escrito en menos de 24 h.</div>
<a class="ep-cta" href="/#ask" data-hit="preguntar">Pregunta tu duda</a></div>
<div class="ep-lnk"><a href="/consultas/">Consultas y precios →</a><a href="/equipo.html">Conoce al equipo →</a></div>
</div>${JS}`;

const desc = 'Todas las etapas de Hera en un solo lugar: regla y ciclo, buscando embarazo, embarazo, bebé y menopausia, con guías y calculadoras gratis. Si tienes una duda, te responden Gonzalo, Marina o Lucía.';
const ld = {
  '@context': 'https://schema.org', '@type': 'CollectionPage',
  name: 'Todas las etapas · Hera', description: desc, inLanguage: 'es-ES',
  url: `${SITE}/etapas/`, dateModified: UPDATED,
  mainEntity: {
    '@type': 'ItemList',
    itemListElement: [...ETAPAS, ...HERRAMIENTAS].map(([href, name], i) => ({ '@type': 'ListItem', position: i + 1, name, url: `${SITE}${href}` })),
  },
};

mkdirSync('etapas', { recursive: true });
writeFileSync('etapas/index.html', shell({ title: 'Todas las etapas: ciclo, fertilidad, embarazo, bebé y menopausia · Hera', desc, path: '/etapas/', ld, body }));
let sm = readFileSync('sitemap.xml', 'utf8');
if (!sm.includes(`${SITE}/etapas/`)) writeFileSync('sitemap.xml', sm.replace('</urlset>', `  <url><loc>${SITE}/etapas/</loc><lastmod>${UPDATED}</lastmod></url>\n</urlset>`));
console.log('etapas/index.html');
