// Genera /fertilidad/: página pública para mujeres que buscan embarazo (Noza, 29 nov: «dale»).
// Comparte los 8 temas con los correos de la serie (tools/data/serie-textos.mjs) y usa la misma caja de alta
// gratis que las guías (tools/web-shell.mjs). La reserva de pago lleva a /consultas/?etapa=fertilidad#seguimiento.
// Los textos de los correos siguen siendo BORRADOR: Gonzalo los revisa antes de activar los envíos (SERIES).
// Uso: node tools/build-fertilidad.mjs
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { SITE, PRO, esc, shell, face, acompBox } from './web-shell.mjs';
import { FERT } from './data/serie-textos.mjs';

const UPDATED = '2026-11-29';
const g = PRO.gineco;
const short = (s) => `${s.split('. ')[0].replace(/\.$/, '')}.`;

const CSS = `<style>
.f-band{background:#EFE6D3;border-radius:14px;padding:clamp(22px,5vw,48px);display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:26px;align-items:end;margin-bottom:8px}
.f-band h1{font-size:clamp(36px,6vw,58px);margin:10px 0 14px;max-width:14em}.f-band h1 em{font-weight:300}
.f-lead{font-size:18px;color:#4F4E49;max-width:36em}
.f-ctas{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.f-btn{display:inline-block;border-radius:999px;padding:12px 20px;font-weight:600;font-size:15px;text-decoration:none;border:0;cursor:pointer;font-family:inherit}
.f-btn.p{background:#45574C;color:#fff}.f-btn.p:hover{background:#384A3F}.f-btn.s{background:#fff;color:#45574C;border:1.5px solid #E5E1D8}
.f-who{background:#fff;border-radius:12px;padding:16px;display:grid;grid-template-columns:56px 1fr;gap:4px 12px;align-items:center}
.f-who img{width:56px;height:56px;border-radius:50%;object-fit:cover;grid-row:span 2}.f-who b{font:400 21px/1.1 Newsreader,Georgia,serif;color:#45574C}
.f-who span{font-size:13px;color:#6E6C67}.f-who p{grid-column:1/-1;font-size:13.5px;color:#4F4E49;margin-top:6px}
.f-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;grid-column:1/-1}
.f-tile{background:#F7F1E4;border-radius:10px;padding:12px 14px}.f-tile b{display:block;font:400 25px/1.1 Newsreader,Georgia,serif;color:#45574C}
.f-tile span{display:block;font-size:13px;color:#6E6C67;margin-top:4px;line-height:1.35}
.f-blk{padding-block:40px 6px}.f-blk>h2{font-size:clamp(30px,4vw,40px);margin-bottom:8px}.f-sub{font-size:17px;color:#4F4E49;max-width:42em;margin-bottom:20px}
.f-topics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.f-topic{background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:16px 18px;display:grid;gap:6px;align-content:start}
.f-topic .f-n{font:600 12px/1.3 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#8A7045}
.f-topic h3{font-size:22px}.f-topic p{font-size:14.5px;color:#4F4E49;line-height:1.45;margin:0}
.f-when{background:#fff;border:1px solid #E5E1D8;border-radius:14px;padding:20px 22px}
.f-when ul{list-style:none;padding:0;margin:0;display:grid;gap:10px}.f-when li{font-size:15px;line-height:1.45;color:#2F3631;padding-left:24px;position:relative}
.f-when li::before{content:"";position:absolute;left:0;top:8px;width:10px;height:10px;border-radius:50%;background:#8A7045}
.f-final{margin-block:36px 20px;background:#EFE6D3;border-radius:14px;padding:clamp(20px,4vw,36px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:center}
.f-final h2{font-size:clamp(28px,4vw,38px)}.f-final p{color:#4F4E49;margin-top:8px}
.f-opts{display:grid;gap:10px}.f-opt{background:#fff;border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;gap:14px;align-items:center;text-decoration:none;color:inherit;border:1px solid transparent}
.f-opt:hover{border-color:#8A7045}.f-opt b{display:block;font-size:15.5px}.f-opt span{font-size:13px;color:#6E6C67}.f-opt em{font-style:normal;font-weight:700;color:#45574C;white-space:nowrap}
@media (max-width:860px){.f-band,.f-final{grid-template-columns:1fr}.f-tiles{grid-template-columns:1fr 1fr}.f-topics{grid-template-columns:1fr}}
@media (max-width:420px){.f-tiles{grid-template-columns:1fr}}
</style>`;

const JS = `<script>(()=>{
const A='https://hera-consultas.tempcheck-app.workers.dev';
const off=(()=>{try{return localStorage.getItem('hera-equipo')==='1'}catch(e){return false}})()||/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname);
const h=(e)=>{if(!off)fetch(A+'/hit',{method:'POST',body:JSON.stringify({e}),keepalive:true}).catch(()=>{})};
h('fertilidad:visita');document.querySelectorAll('[data-hit]').forEach((a)=>a.addEventListener('click',()=>h('fertilidad:'+a.dataset.hit)));
})()</script>`;

const body = `${CSS}<div class="w">
<div class="f-band">
  <div><p class="ey">Buscando embarazo</p><h1>Buscar un embarazo <em>también se acompaña.</em></h1>
  <p class="f-lead">Ocho correos gratis, uno por semana, para entender tus días fértiles, saber cuándo conviene consultar y llegar a la consulta con las preguntas claras.</p>
  <div class="f-ctas"><a class="f-btn p" href="#gratis" data-hit="clic_gratis">Empezar gratis</a><a class="f-btn s" href="/#preguntar-gineco" data-hit="clic_preguntar">Preguntar a ${g.name}</a></div></div>
  <div class="f-who">${face(g)}<b>Dr. Gonzalo Nozaleda</b><span>Ginecólogo</span><p>Te responde por escrito en menos de 24 h, o por videollamada si prefieres hablarlo.</p></div>
  <div class="f-tiles"><div class="f-tile"><b>1 de cada 4–5</b><span>Probabilidad de embarazo en un ciclo, en parejas sin problemas</span></div><div class="f-tile"><b>12 meses</b><span>6 si tienes 35 años o más: cuándo consultar si no llega</span></div><div class="f-tile"><b>1 mes antes</b><span>Cuándo empezar el ácido fólico</span></div></div>
</div>

<section class="f-blk" id="temas"><h2>Ocho semanas, ocho temas</h2>
  <p class="f-sub">Empiezas por lo que más te interesa y sigues un tema por semana. Información general para llegar mejor preparada a la consulta; no sustituye la valoración de tu ginecólogo.</p>
  <div class="f-topics">${FERT.map((t, i) => `<div class="f-topic"><span class="f-n">Semana ${i + 1}</span><h3>${esc(t.title)}</h3><p>${esc(short(t.intro))}</p></div>`).join('')}</div></section>

<section class="f-blk" id="cuando"><h2>Cuándo no esperar</h2>
  <p class="f-sub">No hace falta cumplir un tiempo si hay algo que puede influir. Estas son las situaciones que conviene comentar antes.</p>
  <div class="f-when"><ul>${[...FERT[3].consulta, ...FERT[2].consulta, `Si tienes más de 40 años, no esperes a cumplir los seis meses: consulta antes.`].map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></section>

<section class="f-blk" id="gratis"><h2>Recíbelo gratis en tu correo</h2>
  <p class="f-sub">Elige por dónde quieres empezar, deja tu correo y acepta que guardemos ese tema para enviártelo. Un correo a la semana, sin tarjeta y con baja en un clic.</p>
  ${acompBox('fertilidad', 'fertilidad')}</section>

<div class="f-final" id="consulta"><div><h2>¿Prefieres que te acompañe ${g.name}?</h2><p>Tus dudas sin límite por WhatsApp o correo durante 3 meses. Reservas sin pagar: te escribimos primero para conocer tu caso.</p></div>
  <div class="f-opts"><a class="f-opt" href="/consultas/?etapa=fertilidad#seguimiento" data-hit="clic_acomp"><div><b>Acompañamiento · 49 €</b><span>Dudas sin límite por WhatsApp o correo · 3 meses</span></div><em>49 €</em></a>
  <a class="f-opt" href="/#preguntar-gineco" data-hit="clic_escrito"><div><b>Solo una consulta</b><span>Gratis si es rápida; respuesta completa, 5 €</span></div><em>desde 0 €</em></a></div></div>
<p class="urg" style="margin-bottom:30px">Esta información es general y no sustituye la valoración de un profesional. Si tienes dolor fuerte, sangrado u otra molestia importante, consulta o llama al 112 si es urgente.</p>
<div class="lnk" style="margin-bottom:30px"><a href="/ciclo/ovulacion/">Días de ovulación →</a><a href="/calculadoras/">Calculadoras de ciclo →</a><a href="/equipo.html">Conoce al equipo →</a></div>
</div>${JS}`;

const desc = 'Acompañamiento para buscar embarazo: 8 correos gratis, días fértiles, cuándo consultar, pruebas y hábitos. Pregúntale a Gonzalo, ginecólogo, o reserva su acompañamiento.';
const ld = { '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: 'Buscando embarazo: guía y acompañamiento', inLanguage: 'es-ES', url: `${SITE}/fertilidad/`, dateModified: UPDATED, about: { '@type': 'MedicalCondition', name: 'Búsqueda del embarazo' } };
mkdirSync('fertilidad', { recursive: true });
writeFileSync('fertilidad/index.html', shell({ title: 'Buscando embarazo: guía y acompañamiento · Hera', desc, path: '/fertilidad/', ld, body }));
let sm = readFileSync('sitemap.xml', 'utf8');
if (!sm.includes(`${SITE}/fertilidad/`)) writeFileSync('sitemap.xml', sm.replace('</urlset>', `  <url><loc>${SITE}/fertilidad/</loc><lastmod>${UPDATED}</lastmod></url>\n</urlset>`));
console.log('fertilidad/index.html');
