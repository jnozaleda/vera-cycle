import { MENU_BUTTON, MENU_PANEL, MENU_CSS, MENU_JS } from './menu.mjs';
import { FERT } from './data/serie-textos.mjs';
// Plantilla común de las páginas estáticas de Hera (guías y semanas de embarazo): estilos, cabecera y pie.

export const SITE = 'https://hera-gine.com';
export const PRO = {
  gineco: { name: 'Gonzalo', role: 'ginecólogo', photo: 'gonzalo.jpg?v=2' },
  matrona: { name: 'Marina', full: 'Marina Fernández', role: 'matrona', photo: 'marina.jpg?v=2' },
  pediatra: { name: 'Lucía', role: 'pediatra', photo: 'lucia.jpg?v=3' },
};
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const BEACON = `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "edc55b126e2943d8828e3241ae0c4efd"}'></script>`;
// Canales (?via=…) y «compartir por WhatsApp» en las páginas generadas. Sin contar el modo equipo ni localhost.
// Anuncios que llevan a una guía (21 nov): quien llega con gclid o utm_medium=cpc ve el recuadro [data-adask], y los enlaces
// para preguntar (/#…, /videollamada/) llevan el gclid y la campaña a la portada, que es la que se los manda al servicio con
// la consulta. Así Google Ads sigue viendo la conversión. El gclid solo viaja en esos enlaces: no se guarda en el dispositivo.
// 23 nov: también en /pediatria/ (los anuncios de pediatría llevan ahí).
// 22 nov: en las guías, a quien llega por anuncio también se le mide tiempo, lectura y clics (guia_tiempo, guia_scroll, guia_clic).
export const SITE_JS = `<script>(()=>{try{const A='https://hera-consultas.tempcheck-app.workers.dev',off=localStorage.getItem('hera-equipo')==='1'||/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname);const h=(e)=>{if(!off)fetch(A+'/hit',{method:'POST',body:JSON.stringify({e}),keepalive:true}).catch(()=>{})};const q=new URLSearchParams(location.search);const v=(q.get('via')||'').toLowerCase();if(/^[a-z0-9_]{1,20}$/.test(v)){localStorage.setItem('hera-via',JSON.stringify({v,at:Date.now()}));h('via_visita:'+v)}document.querySelectorAll('[data-share]').forEach((a)=>a.addEventListener('click',()=>h('guia_compartir')));const g=q.get('gclid')||'',gok=/^[\\w-]{10,200}$/.test(g);if(gok||/^(cpc|ppc|paid)$/i.test(q.get('utm_medium')||'')){const c=(q.get('utm_campaign')||'guia').toLowerCase().replace(/[^a-z0-9_]/g,'_').slice(0,24);if(location.pathname.startsWith('/guias/')||location.pathname.startsWith('/menopausia/')||location.pathname.startsWith('/pediatria/')){h('anuncio_guia:'+c);const once=new Set(),h1=(e)=>{if(!once.has(e)){once.add(e);h(e)}};addEventListener('scroll',()=>{const d=document.documentElement,pc=(d.scrollTop+innerHeight)/d.scrollHeight*100;for(const x of[25,50,75,100])if(pc>=x-2)h1('guia_scroll:'+x)},{passive:true});let t=0;const iv=setInterval(()=>{if(document.hidden)return;t+=5;for(const x of[10,30,60,180])if(t===x)h1('guia_tiempo:'+x);if(t>180)clearInterval(iv)},5000);document.addEventListener('click',(ev)=>{const a=ev.target.closest&&ev.target.closest('a[href]');if(!a)return;const hr=a.getAttribute('href')||'';h1('guia_clic:'+(hr.includes('preguntar')||hr.includes('#ask')?'preguntar':hr.includes('videollamada')?'videollamada':hr.includes('/guias/')?'otra_guia':hr.startsWith('https://wa.me')?'whatsapp':'otro'))},true)}const p={utm_source:q.get('utm_source')||'google',utm_medium:'cpc',utm_campaign:c};if(gok)p.gclid=g;document.querySelectorAll('a[href="/"],a[href^="/#"],a[href^="/?"],a[href^="/videollamada/"]').forEach((a)=>{const u=new URL(a.getAttribute('href'),location.origin);for(const k in p)u.searchParams.set(k,p[k]);a.setAttribute('href',u.pathname+u.search+u.hash)});document.querySelectorAll('[data-adask]').forEach((x)=>{x.hidden=false})}}catch(e){}})()</script>`;
export const CSS = `@font-face{font-family:Newsreader;src:url('/app/fonts/newsreader.woff2') format('woff2');font-weight:200 800;font-display:swap}
@font-face{font-family:Newsreader;font-style:italic;src:url('/app/fonts/newsreader-italic.woff2') format('woff2');font-weight:200 800;font-display:swap}
@font-face{font-family:Inter;src:url('/app/fonts/inter.woff2') format('woff2');font-weight:100 900;font-display:swap}
*{box-sizing:border-box;margin:0}body{background:#FAF9F4;color:#2F3631;font:16px/1.55 Inter,system-ui,sans-serif}a{color:inherit}
.w{max-width:1120px;margin:0 auto;padding:0 28px}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:18px;padding-bottom:18px}.wm{font:400 30px/1 Newsreader,Georgia,serif;color:#45574C;letter-spacing:-.02em;text-decoration:none}
.top nav{display:flex;align-items:center;gap:18px;font-size:14px;color:#45574C}.top nav a{text-decoration:none}.top nav a:hover{text-decoration:underline}.top nav .pill{background:#45574C;color:#fff;border-radius:999px;padding:8px 15px;font-weight:600;white-space:nowrap}.top nav .pill:hover{background:#384A3F;text-decoration:none}
h1,h2,h3{font-family:Newsreader,Georgia,serif;font-weight:400;letter-spacing:-.02em;line-height:1.08;color:#45574C;text-wrap:balance}h1 em{font-weight:300;color:#45574C}.ey{font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#8A7045}
.ih{padding-top:26px;padding-bottom:30px}.ih h1{font-size:clamp(38px,6vw,58px);margin:10px 0 12px;max-width:14em}.ih .sub{font-size:18px;color:#4F4E49}.ih .sub a{color:#45574C}
.grp{padding-bottom:26px}.grph{border-radius:12px;padding:20px 22px;margin-bottom:12px}.grph h2{font-size:30px;color:#45574C}.grph p{font-size:14.5px;color:#4F4E49}
.gcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}.gc{display:flex;flex-direction:column;gap:9px;background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:18px;text-decoration:none;transition:border-color .15s}.gc:hover{border-color:#8A7045}.gc h3{font-size:22px}.gc p{font-size:14px;color:#6E6C67;flex:1}.by{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#6E6C67}.by img,.who img{border-radius:50%;object-fit:cover}.by img{width:24px;height:24px}
.band{padding:clamp(24px,5vw,48px);border-radius:12px;margin-bottom:30px}.band h1{font-size:clamp(38px,6vw,60px);margin:10px 0 12px;max-width:15em}.band .m{font-size:14px;color:#6E6C67}
.art{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:44px;padding-bottom:34px;align-items:start}.body{font-size:17.5px;line-height:1.65;max-width:38em}.body p{margin-bottom:16px}.body .lead{font:400 25px/1.3 Newsreader,Georgia,serif;color:#45574C;margin-bottom:20px}.body ul{list-style:none;padding:0;margin:0 0 20px;border-top:1px solid #E5E1D8}.body li{padding:12px 0;border-bottom:1px solid #E5E1D8}
.ask{position:sticky;top:86px;background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:20px;display:flex;flex-direction:column;gap:12px;font-size:14.5px}.who{display:flex;gap:11px;align-items:center}.who img{width:52px;height:52px}.who b{display:block;font:400 22px/1.1 Newsreader,Georgia,serif}.who span{font-size:13px;color:#6E6C67}.btn{display:block;background:#45574C;color:#fff;text-align:center;font-weight:600;border-radius:6px;padding:12px;text-decoration:none}.btn:hover{background:#384A3F}.ask small{color:#6E6C67;font-size:12.5px}
.note{font-size:14px;color:#6E6C67;margin-top:22px;padding-top:14px;border-top:1px solid #E5E1D8}.note b{color:#8C1D18;font-weight:600}.more{padding-bottom:30px}.more h2{font-size:26px;margin-bottom:12px}
.final{margin-bottom:28px;padding:28px;border-radius:12px;background:#E9C7B8 url('/portada/fluido/seda-melocoton.webp') center/cover}.fin{background:#fff;border-radius:12px;padding:22px;max-width:440px}.fin h2{font-size:27px;margin-bottom:6px}.fin p{font-size:14.5px;margin-bottom:12px}
footer{padding-top:18px;}.mnav{display:none}footer{padding-bottom:40px;font-size:14px;color:#6E6C67}footer a{color:#45574C}
.secs{display:flex;flex-direction:column;gap:14px;min-width:0}.sec{background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:20px 22px}.sec.tint{border:0}
.sec h2{font:600 12px/1.3 Inter,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#8A7045;margin:0 0 10px}
.sec p,.sec li{font-size:16.5px;line-height:1.6;color:#2F3631}.sec p{margin:0}.sec .big{font-size:18px;line-height:1.55}
.sec ul{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:10px}.sec li{position:relative;padding-left:18px}.sec li:before{content:'';position:absolute;left:0;top:.62em;width:7px;height:7px;border-radius:50%;background:#BCA172}
.sec li b{font-weight:600}.sec p+p,.sec p+ul,.sec ul+p,.sec ul+ul{margin-top:14px}.sec h2+p.big{margin-bottom:0}
details{border-top:1px solid #ECE9E1}details:first-of-type{border-top:0}summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:12px;padding:12px 0;font-weight:600;font-size:16.5px;color:#45574C}summary::-webkit-details-marker{display:none}summary:after{content:'+';color:#8A7045;font-weight:400;font-size:20px;line-height:1}details[open] summary:after{content:'–'}
details p{padding:0 0 14px}details a{color:#45574C;font-weight:600;white-space:nowrap}
.urg{border-left:3px solid #B3261E;background:#FCEAE6;border-radius:8px;padding:12px 14px;font-size:14.5px;line-height:1.5;color:#4F4E49}.urg b{color:#8C1D18}
.ask2{position:sticky;top:86px;background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:20px;display:flex;flex-direction:column;gap:14px;font-size:14.5px}.ask2 h2{font:400 23px/1.15 Newsreader,Georgia,serif;color:#45574C}
.pro{display:grid;grid-template-columns:48px 1fr;gap:4px 12px;align-items:center;padding-top:14px;border-top:1px solid #ECE9E1}.pro img{width:48px;height:48px;border-radius:50%;grid-row:span 2}.pro b{font-weight:600;font-size:15px}.pro span{font-size:13px;color:#6E6C67}.pro a{grid-column:1/-1;display:block;text-align:center;background:#45574C;color:#fff;border-radius:8px;padding:10px;font-weight:600;text-decoration:none;margin-top:6px}.pro a:hover{background:#384A3F}
.ask2 small{color:#6E6C67;font-size:13px}.ask2 .app{color:#45574C;font-size:14px}
.stick{display:none}
@media(max-width:760px){body.has-stick{padding-bottom:76px}.stick{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:5;align-items:center;gap:10px;background:#fff;border-top:1px solid #E5E1D8;box-shadow:0 -6px 18px rgba(47,54,49,.08);padding:10px 14px calc(12px + env(safe-area-inset-bottom,0px));text-decoration:none}.stick img{width:36px;height:36px;border-radius:50%;border:2px solid #fff}.stick img+img{margin-left:-22px}.stick span{flex:1;font-size:13px;line-height:1.3;color:#4F4E49}.stick span b{display:block;color:#45574C;font-size:14px}.stick em{font-style:normal;background:#45574C;color:#fff;border-radius:999px;padding:9px 14px;font-weight:600;font-size:14px}.ask2{position:static}.sec{padding:18px}.w{padding:0 18px}.top{padding-top:18px;padding-bottom:18px}.art{grid-template-columns:1fr;gap:24px}.ask{position:static}.top nav a:not(.pill){display:none}.top{padding-bottom:10px}.mnav{display:flex;gap:8px;overflow-x:auto;padding-bottom:14px;scrollbar-width:none}.mnav::-webkit-scrollbar{display:none}.mnav a{flex:none;font-size:14px;font-weight:600;color:#45574C;text-decoration:none;background:#fff;border:1px solid #E5E1D8;border-radius:999px;padding:7px 13px}.mnav a[aria-current]{background:#F6E0E2;border-color:#D9D3C3}.body{font-size:17px}}`;
export const shell = ({ title, desc, path, ld, body }) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}/portada/compartir.jpg"><meta property="og:type" content="article"><meta property="og:locale" content="es_ES">
<meta name="theme-color" content="#FAF9F4"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/svg+xml" href="/app/brand/favicon.svg"><link rel="icon" type="image/png" sizes="96x96" href="/app/icons/favicon-96.png"><link rel="apple-touch-icon" href="/app/icons/apple-touch-icon.png">
<script type="application/ld+json">${JSON.stringify(ld)}</script><style>${CSS}
.top>nav{margin-left:auto}.topbar{position:sticky;top:0;z-index:20;background:#FAF9F4;border-bottom:1px solid #ECE9E1}.topbar .top{padding-top:12px;padding-bottom:12px}[id]{scroll-margin-top:84px}${MENU_CSS}</style></head><body>
<header class="topbar"><div class="w top"><a class="wm" href="/">Hera</a><nav aria-label="Principal"><a href="/ciclo/">Ciclo</a><a href="/embarazo/">Embarazo</a><a href="/bebe/">Tu bebé</a><a href="/guias/">Guías</a><a href="/equipo.html">El equipo</a><a class="pill" href="/app/">Abrir la app</a></nav>${MENU_BUTTON}</div></header>
<main>${body}</main>
<footer class="w"><a href="/">Inicio</a> · <a href="/ciclo/">Fases del ciclo</a> · <a href="/embarazo/">Embarazo semana a semana</a> · <a href="/bebe/">Tu bebé mes a mes</a> · <a href="/calculadoras/">Calculadoras</a> · <a href="/guias/">Guías</a> · <a href="/equipo.html">El equipo</a> · <a href="/privacy.html">Privacidad</a> · <a href="/support.html">Soporte</a></footer>${MENU_PANEL}${MENU_JS}${SITE_JS}${BEACON}</body></html>
`;
export const face = (pro) => `<img src="/portada/equipo/${pro.photo}" alt="" width="52" height="52" loading="lazy">`;


/** Recuadro «¿Tienes una duda?» con varias profesionales: [clave, temas] */
export const askBox = (title, list, extra = '') => `<aside class="ask2"><h2>${esc(title)}</h2>${list.map(([k, topics]) => { const pr = PRO[k]; return `<div class="pro">${face(pr)}<b>${pr.name} · ${pr.role}</b><span>${esc(topics)}</span><a href="/#preguntar-${k}">Preguntar a ${pr.name}</a></div>`; }).join('')}<small>Te responden por escrito en menos de 24 h, sin nombre ni registro.</small>${extra}</aside>`;

/** Barra fija en el móvil para preguntar: una o dos profesionales (con dos, va al formulario sin elegir) */
export const stickyAsk = (keys, title) => {
  const pros = keys.map((k) => PRO[k]);
  const who = pros.length === 1 ? `${pros[0].name} te responde en 24 h` : `${pros.map((x) => x.name).join(' y ')}, en 24 h`;
  const href = keys.length === 1 ? `/#preguntar-${keys[0]}` : '/#ask';
  return `<a class="stick" href="${href}">${pros.map((x) => face(x)).join('')}<span><b>${esc(title)}</b>${who}</span><em>Preguntar</em></a><script>document.body.classList.add('has-stick')</script>`;
};

// Acompañamiento gratis por correo dentro de las guías, semanas y meses (28 nov): quien llega con una duda concreta lee la
// respuesta y, justo después, se apunta gratis a los correos de su etapa (POST /serie, con su permiso). Debajo, enlace a la
// versión de pago con la profesional. etapa: embarazo | bebe | menopausia | fertilidad; preset: semana ya elegida (páginas de semanas).
// Sin contar el modo equipo ni localhost (en ese caso no se envía nada y se enseña la confirmación).
const CHK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const ACB = {
  embarazo: { ey: 'Gratis en tu correo', h: 'Recibe tu embarazo semana a semana', team: [['matrona', 'Marina', 'matrona'], ['gineco', 'Gonzalo', 'ginecólogo']], l: ['Qué le pasa a tu bebé y a ti cada semana', 'Qué pruebas tocan y qué preguntar en la consulta', 'Cuándo es normal y cuándo hay que consultar'], ok: 'el correo de tu semana' },
  bebe: { ey: 'Gratis en tu correo', h: 'Recibe los primeros meses de tu bebé', team: [['pediatra', 'Lucía', 'pediatra'], ['matrona', 'Marina', 'matrona']], l: ['Cada semana los primeros 3 meses; luego, una vez al mes', 'Sueño, tomas, llanto, piel y desarrollo', 'Cuándo es normal y cuándo hay que consultar'], ok: 'el primer correo' },
  menopausia: { ey: 'Gratis en tu correo', h: 'Entiende tu menopausia en 8 semanas', team: [['gineco', 'Gonzalo', 'ginecólogo']], l: ['Un tema cada semana: sofocos, sueño, regla, ánimo, huesos e intimidad', 'Qué ayuda y cuándo consultar', 'Con Gonzalo, ginecólogo'], ok: 'la bienvenida' },
  fertilidad: { ey: 'Gratis en tu correo', h: 'Busca el embarazo con información clara', team: [['gineco', 'Gonzalo', 'ginecólogo']], l: ['8 semanas, un tema cada semana, empezando por el que elijas', 'Días fértiles, cuándo consultar, pruebas y hábitos que ayudan', 'Con Gonzalo, ginecólogo'], ok: 'la bienvenida' },
};
export const acompBox = (from, etapa = 'embarazo', preset = 0) => {
  const c = ACB[etapa];
  const field = etapa === 'embarazo'
    ? `<label class="q" for="acb-sem">¿En qué semana estás?</label><select id="acb-sem"><option value="">Elige tu semana</option><option value="4">Menos de 5 semanas</option>${Array.from({ length: 36 }, (_, i) => i + 5).map((w) => `<option value="${w}"${w === preset ? ' selected' : ''}>Semana ${w}</option>`).join('')}</select>`
    : etapa === 'bebe' ? '<label class="q" for="acb-nac">¿Cuándo nació?</label><input id="acb-nac" type="date">'
      : etapa === 'fertilidad' ? `<p class="q">Elige por dónde empezar <span class="qo">opcional</span></p><div class="ch ch8" role="radiogroup">${FERT.map((t, i) => `<label><input type="radio" name="tema" value="${t.key}"${i === 0 ? ' checked' : ''}>${esc(t.label)}</label>`).join('')}</div>`
        : `<p class="q">Elige lo que más te preocupa <span class="qo">opcional</span></p><div class="ch" role="radiogroup">${[['sofocos', 'Sofocos'], ['sueno', 'Sueño'], ['regla', 'Regla irregular'], ['animo', 'Ánimo']].map(([v, t], i) => `<label><input type="radio" name="tema" value="${v}"${i === 0 ? ' checked' : ''}>${t}</label>`).join('')}</div>`;
  return `<style>.acb{background:#fff;border:1px solid #D9D3C3;border-radius:14px;padding:16px 18px;margin:0 0 6px}.acb .aey{margin:0 0 4px;font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;color:#45574C;font-weight:600}.acb h2{font-size:25px;line-height:1.15;margin:0 0 12px}
.acb .tm{display:flex;flex-wrap:wrap;gap:10px 16px;margin-bottom:10px}.acb .tm>span{display:flex;align-items:center;gap:8px;font-size:13px;line-height:1.25;color:#6E6C67}.acb .tm>span>span{display:block}.acb .tm img{width:38px;height:38px;border-radius:50%;object-fit:cover}.acb .tm b{display:block;color:#2F3631;font-weight:600}
.acb ul{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:5px}.acb li{display:grid;grid-template-columns:16px 1fr;gap:8px;font-size:14.5px;line-height:1.4;color:#2F3631;margin:0}.acb li::before{display:none}.acb li svg{margin-top:3px;color:#45574C}
.acb form{display:grid;gap:10px;max-width:520px}.acb .q{font-weight:600;font-size:14px;color:#2F3631;margin:0}.acb .qo{font-weight:400;font-size:12px;color:#6E6C67;margin-left:4px}.acb .ch{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}.acb .ch label{position:relative;text-align:center;border:1.5px solid #E5E1D8;border-radius:10px;padding:9px 2px;font-size:13.5px;background:#FAF9F4;cursor:pointer}.acb .ch input{position:absolute;opacity:0;pointer-events:none}.acb .ch label:has(input:checked){border-color:#45574C;background:#DCEBE4;font-weight:600;box-shadow:0 0 0 1px #45574C inset}
.acb .ch8 label{font-size:12.5px;padding:8px 2px;line-height:1.25}
.acb select,.acb input[type=date],.acb input[type=email]{font:16px Inter,sans-serif;padding:12px;border:1px solid #E5E1D8;border-radius:8px;background:#FAF9F4;width:100%;min-width:0;max-width:100%;height:48px;color:#2F3631}.acb .bad{border-color:#B3261E}
.acb .ok2{display:grid;grid-template-columns:18px 1fr;gap:8px;font-size:12.5px;line-height:1.4;color:#4F4E49;cursor:pointer}.acb .ok2 input{width:17px;height:17px;margin:1px 0 0;accent-color:#45574C}.acb .ok2 a{color:#45574C}.acb .ok2.bad span{color:#B3261E}
.acb button{font:600 16px Inter,sans-serif;background:#45574C;color:#fff;border:0;border-radius:6px;padding:0 13px;height:48px;cursor:pointer}.acb button:hover{background:#384A3F}.acb button:disabled{opacity:.6}
.acb .sm{font-size:12.5px;color:#6E6C67;text-align:center;margin:0;line-height:1.4}.acb .sm.err{color:#B3261E}.acb .ok{background:#DCEBE4;border-radius:10px;padding:12px;font-size:14.5px;color:#2F3631;margin:0}.acb .pay{margin:12px 0 0;font-size:13.5px;color:#4F4E49}.acb .pay a{color:#45574C;font-weight:600}</style>
<section class="acb" id="acompanamiento"><p class="aey">${c.ey}</p><h2>${c.h}</h2>
<div class="tm">${c.team.map(([k, n, r]) => `<span>${face(PRO[k])}<span><b>${n}</b>${r}</span></span>`).join('')}</div>
<ul>${c.l.map((x) => `<li>${CHK}<span>${x}</span></li>`).join('')}</ul>
<form novalidate data-from="${esc(from)}" data-etapa="${etapa}" data-ok="${esc(c.ok)}">${field}
<input type="email" inputmode="email" autocomplete="email" placeholder="Tu correo" aria-label="Tu correo"><label class="ok2"><input type="checkbox"><span>Acepto que Hera guarde mi etapa para enviarme estos correos. Me puedo dar de baja cuando quiera. <a href="/privacy.html#serie">Privacidad</a></span></label><button type="submit">Empezar acompañamiento</button>
<p class="sm" aria-live="polite">Un correo a la semana. Gratis, sin tarjeta. Te das de baja cuando quieras.</p></form>
<p class="pay">¿Prefieres que te acompañe una profesional, con tus dudas sin límite? <a href="/?etapa=${etapa}#pago">Acompañamiento · 49 € los 3 meses</a></p></section>
<script>(()=>{const box=document.getElementById('acompanamiento');if(!box)return;const A='https://hera-consultas.tempcheck-app.workers.dev',off=(()=>{try{return localStorage.getItem('hera-equipo')==='1'}catch(e){return false}})()||/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname);const h=(e)=>{if(!off)fetch(A+'/hit',{method:'POST',body:JSON.stringify({e}),keepalive:true}).catch(()=>{})};const f=box.querySelector('form'),et=f.dataset.etapa,m=f.querySelector('input[type=email]'),n=f.querySelector('.sm'),b=f.querySelector('button'),ok=f.querySelector('.ok2 input'),nac=f.querySelector('input[type=date]'),sel=f.querySelector('select');
if(nac){const d=new Date();nac.max=d.toISOString().slice(0,10);d.setDate(d.getDate()-380);nac.min=d.toISOString().slice(0,10)}
if('IntersectionObserver' in window){const io=new IntersectionObserver((es)=>{if(es.some((x)=>x.isIntersecting)){h('acomp_caja_vista');io.disconnect()}},{threshold:.4});io.observe(box)}
try{const s=localStorage.getItem('hera-ask-email');if(s)m.value=s}catch(e){}
const bad=(el,t)=>{n.classList.add('err');n.textContent=t;if(el){el.classList.add('bad');el.focus&&el.focus()}};
f.addEventListener('change',(ev)=>{ev.target.classList.remove('bad');if(ev.target===ok)ok.closest('.ok2').classList.remove('bad')});
f.addEventListener('submit',async(ev)=>{ev.preventDefault();n.classList.remove('err');let ref='';
if(et==='embarazo'){ref=sel.value;if(!ref)return bad(sel,'Elige en qué semana estás.')}
if(et==='bebe'){ref=nac.value;if(!ref)return bad(nac,'Escribe cuándo nació tu bebé.');if(ref>nac.max)return bad(nac,'Si aún no ha nacido, apúntate a Embarazo.');if(ref<nac.min)return bad(nac,'Estos correos son para el primer año del bebé.')}
if(et==='menopausia')ref=(f.querySelector('input[name=tema]:checked')||{}).value||'sofocos';
if(et==='fertilidad')ref=(f.querySelector('input[name=tema]:checked')||{}).value||${JSON.stringify(FERT[0].key)};
const v=m.value.trim();if(!/^[^\\s@<>()",;]+@[^\\s@<>()",;]+\\.[a-z]{2,24}$/i.test(v))return bad(m,'Escribe tu correo para recibirlo.');
if(!ok.checked){ok.closest('.ok2').classList.add('bad');return bad(null,'Para enviártelo necesitamos que aceptes guardar tu etapa.')}
b.disabled=true;const q=new URLSearchParams(location.search),ad=/^(cpc|ppc|paid)$/i.test(q.get('utm_medium')||'')||q.has('gclid');let via='';try{const x=JSON.parse(localStorage.getItem('hera-via')||'null');if(x&&Date.now()-x.at<30*864e5)via=x.v}catch(e){}
try{if(!off){const r=await fetch(A+'/serie',{method:'POST',body:JSON.stringify({email:v,etapa:et,ref,consent:true,from:f.dataset.from,...(ad?{src:'ads',camp:(q.get('utm_campaign')||'').toLowerCase().replace(/[^a-z0-9_]/g,'_').slice(0,24)}:via?{via}:{})})});if(!r.ok)throw new Error()}}catch(e){b.disabled=false;return bad(null,'No se ha podido enviar. Inténtalo en un momento.')}
try{localStorage.setItem('hera-ask-email',v)}catch(e){}const p=document.createElement('p');p.className='ok';p.innerHTML='<b>Ya estás dentro.</b> Te acabamos de enviar '+f.dataset.ok+'. Si no lo ves, mira en promociones o spam.';f.replaceWith(p)})})()</script>`;
};
