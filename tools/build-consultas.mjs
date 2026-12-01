// Página única de consultas y precios: /consultas/ (Noza, 29 nov: unificar con /videollamada/)
// Aquí están todos los precios y formas de contacto: por escrito (5 €), acompañamiento (49 € los 3 meses,
// Plus 149 €), videollamada (55 €), llamada (25 €) y asesoría de lactancia (99 €). /videollamada/ solo redirige
// aquí, conservando ?pago=, ?de= y los anclas #reservar-*, #llamada-* y #lactancia.
// Todos los pagos vuelven a /consultas/ con ?pago=… y se confirman en esta misma página.
//
//   node tools/build-consultas.mjs

import fs from 'node:fs';
import { shell, BEACON } from './web-shell.mjs';

const ROOT = new URL('../', import.meta.url);
const tick = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const ico = {
  user: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
  doc: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
  lock: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
};

const TEAM = [
  ['gineco', 'Dr. Gonzalo Nozaleda', 'Ginecólogo', 'gonzalo.jpg?v=2', 'Hospital Gregorio Marañón'],
  ['matrona', 'Marina Fernández', 'Matrona y asesora de lactancia', 'marina.jpg?v=2', 'Atención primaria'],
  ['pediatra', 'Dra. Lucía Carrascón', 'Pediatra', 'lucia.jpg?v=3', 'Hospital Gregorio Marañón'],
];
const SHORT = { gineco: 'Gonzalo', matrona: 'Marina', pediatra: 'Lucía' };
const pick = (name) => `<fieldset class="cq-who"><legend>¿Con quién?</legend>${TEAM.map(([k, , role, photo]) => `<label><input type="radio" name="${name}" value="${k}"><img src="/portada/equipo/${photo}" alt="" width="34" height="34" loading="lazy"><span><b>${SHORT[k]}</b><small>${role.split(' y ')[0]}</small></span></label>`).join('')}</fieldset>`;
const mailField = '<label class="cq-f">Tu correo<input type="email" name="email" inputmode="email" autocomplete="email" placeholder="nombre@correo.com" required></label>';

const VIDEO = [
  { k: 'gineco', name: 'Dr. Gonzalo Nozaleda', role: 'Ginecólogo', photo: 'gonzalo.jpg?v=2', short: 'Gonzalo',
    topics: ['Regla, ciclo y anticoncepción', 'Revisar un informe o una analítica', 'Embarazo y menopausia'],
    offers: [['video', 'Videollamada · 30 min', 55, 'Solicitar cita con Gonzalo'], ['llamada', 'Llamada · 15 min', 25, 'Solicitar llamada con Gonzalo']] },
  { k: 'matrona', name: 'Marina Fernández', role: 'Matrona y asesora de lactancia', photo: 'marina.jpg?v=2', short: 'Marina',
    topics: ['Lactancia: agarre, dolor, crisis, sacaleches', 'Preparar el parto', 'Posparto y recuperación'],
    offers: [['video', 'Videollamada · 30 min', 55, 'Solicitar cita con Marina'], ['llamada', 'Llamada · 15 min', 25, 'Solicitar llamada con Marina'], ['lactancia', 'Asesoría de lactancia · 1 h 30', 99, 'Solicitar asesoría de lactancia']] },
  { k: 'pediatra', name: 'Dra. Lucía Carrascón', role: 'Pediatra', photo: 'lucia.jpg?v=3', short: 'Lucía',
    topics: ['Sueño, alimentación y tomas', 'Piel, granitos, cólicos', 'Desarrollo del bebé'],
    offers: [['video', 'Videollamada · 30 min', 55, 'Solicitar cita con Lucía'], ['llamada', 'Llamada · 15 min', 25, 'Solicitar llamada con Lucía']] },
];
const videoCard = (c) => `<article class="vc-card" id="vc-${c.k}">
  <div class="vc-h"><img src="/portada/equipo/${c.photo}" alt="" width="56" height="56" loading="lazy"><span><b>${c.name}</b><small>${c.role}</small></span></div>
  <ul class="vc-t">${c.topics.map((t) => `<li>${t}</li>`).join('')}</ul>
  ${c.offers.map(([plan, dur, eur, label]) => `<div class="vc-o">
    <div class="vc-p"><span>${dur}</span><strong>${eur} €</strong></div>
    <button type="button" class="vc-btn${plan !== 'video' ? ' vc-btn2' : ''}" data-plan="${plan}" data-pro="${c.k}" data-eur="${eur}" data-who="${c.short}">${label}</button>
  </div>`).join('')}
  <p class="vc-when">La hora no se elige al pagar: después del pago te proponemos día y hora en menos de 24 h laborables.</p>
</article>`;

const STYLE = `<style>
.cq{padding-bottom:24px}.cq-hero{padding-top:18px;padding-bottom:4px}.cq-hero h1{font-size:clamp(38px,6vw,58px);margin:10px 0 12px;max-width:13em}.cq-hero h1 em{font-style:italic}
.cq-lead{font-size:18px;color:#4F4E49;max-width:34em}
.cq-team{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:22px}
.cq-p{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:12px 14px;text-decoration:none}
.cq-p img{width:48px;height:48px;border-radius:50%;object-fit:cover;flex:none}.cq-p b{display:block;font-size:15px}.cq-p span{display:block;font-size:13px;color:#6E6C67;line-height:1.4}
.cq-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));max-width:860px;gap:14px;margin-top:26px;align-items:start}
.cq-card{background:#fff;border:1.5px solid #E8DCD6;border-radius:12px;padding:20px;display:flex;flex-direction:column;gap:14px;scroll-margin-top:20px}
.cq-card.cq-top{border-color:#45574C}
.cq-k{font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#8A7045}.cq-card.cq-top .cq-k{color:#45574C}
.cq-card h2{font-size:28px;margin:2px 0 0;color:#45574C}
.cq-pr{display:flex;align-items:baseline;gap:8px}.cq-pr strong{font:600 32px/1 Inter,sans-serif;color:#2F3631}.cq-pr span{font-size:14px;color:#6E6C67}
.cq-l{list-style:none;padding:0;margin:0;display:grid;gap:7px;font-size:14.5px;color:#2F3631}.cq-l li{display:flex;gap:8px;align-items:flex-start}.cq-l svg{flex:none;margin-top:4px;color:#45574C}
.cq-btn{font:600 15px/1.2 Inter,sans-serif;color:#fff;background:#45574C;border:0;border-radius:6px;padding:14px;cursor:pointer;width:100%}.cq-btn:hover{background:#384A3F}.cq-btn:disabled{opacity:.6;cursor:default}
.cq-btn2{background:#fff;color:#45574C;border:1.5px solid #45574C}.cq-btn2:hover{background:#F6E0E2}
.cq-form{display:grid;gap:12px;background:#FAF9F4;border-radius:10px;padding:14px}
.cq-f{font-size:13.5px;color:#4F4E49;display:grid;gap:6px}
.cq-form input[type=email],.cq-form textarea{width:100%;border:1px solid #E5E1D8;border-radius:6px;padding:11px 12px;font:400 16px/1.45 Inter,sans-serif;background:#fff;color:#2F3631}
.cq-form textarea{min-height:110px;resize:vertical}
.cq-form input:focus,.cq-form textarea:focus{outline:none;border-color:#45574C;box-shadow:0 0 0 3px rgba(69,87,76,.18)}
.cq-who{border:0;padding:0;margin:0;display:grid;gap:6px}.cq-who legend{font-size:13.5px;color:#4F4E49;margin-bottom:6px;padding:0}
.cq-who label{display:flex;align-items:center;gap:10px;background:#fff;border:1.5px solid #E5E1D8;border-radius:8px;padding:8px 10px;cursor:pointer}
.cq-who label:has(input:checked){border-color:#45574C;background:#F3F6F1}.cq-who input{accent-color:#45574C;margin:0}
.cq-who img{width:34px;height:34px;border-radius:50%;object-fit:cover}.cq-who b{display:block;font-size:14px;font-weight:600}.cq-who small{display:block;font-size:12.5px;color:#6E6C67}
.cq-form small{font-size:12.5px;color:#6E6C67;line-height:1.45}.cq-err{color:#B3261E;font-size:13.5px;margin:0}
.cq-note{background:#DCEBE4;border-radius:12px;padding:16px 18px;margin-top:18px;font-size:15px;color:#2D4A3A}.cq-note b{display:block;font:400 22px/1.2 Newsreader,Georgia,serif;color:#2D4A3A;margin-bottom:4px}.cq-note a{color:#2D4A3A;font-weight:600}
.cq-why{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin-top:44px;padding-top:26px;border-top:1px solid #E5E1D8}
.cq-why div{display:grid;gap:4px}.cq-why svg{color:#45574C}.cq-why b{font-size:15.5px}.cq-why p{font-size:14.5px;color:#4F4E49}
.cq h2.cq-h{font-size:30px;color:#45574C;margin:48px 0 6px}.cq h3.cq-h3{font:400 24px/1.15 Newsreader,Georgia,serif;color:#45574C;margin:34px 0 6px}
.sg{margin-top:28px;max-width:860px;scroll-margin-top:20px}.sg-k{margin:0 0 10px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#45574C;font-weight:700}.sg-box{background:#fff;border:1.5px solid #45574C;border-radius:12px;padding:18px;display:grid;gap:10px;max-width:620px}
.sg-q{margin:0;font-weight:600;font-size:15px;color:#2F3631}.sg-et{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.sg-et label{position:relative;text-align:center;border:1.5px solid #E5E1D8;border-radius:10px;padding:10px 4px;font-size:14px;background:#FAF9F4;cursor:pointer}.sg-et input,.sg-tier input{position:absolute;opacity:0;pointer-events:none}.sg-et label:has(input:checked){border-color:#45574C;background:#DCEBE4;font-weight:600}
.sg-tier{position:relative;display:flex;gap:12px;align-items:center;border:1.5px solid #E5E1D8;border-radius:10px;padding:12px 14px;background:#FAF9F4;cursor:pointer}.sg-tier span{flex:1;min-width:0}.sg-tier b{display:block;font-size:15px;color:#2F3631}.sg-tier small{display:block;font-size:12.5px;color:#6E6C67;line-height:1.35;margin-top:2px}.sg-tier em{font-style:normal;text-align:right;font:400 22px/1 Newsreader,Georgia,serif;color:#45574C;white-space:nowrap}.sg-tier em small{font:400 11.5px Inter,sans-serif;margin-top:3px}.sg-tier:has(input:checked){border-color:#45574C;background:#fff;box-shadow:0 0 0 1px #45574C inset}
#sg-mail{font:16px Inter,sans-serif;padding:12px;border:1px solid #E5E1D8;border-radius:8px;background:#FAF9F4;width:100%;min-height:48px}#sg-mail.bad{border-color:#B3261E}.sg-n{margin:0;font-size:12.5px;color:#6E6C67;text-align:center}.sg-n.err{color:#B3261E}.sg-ok{background:#DCEBE4;border-radius:10px;padding:12px;font-size:14.5px;margin:0}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.cq-faq{max-width:660px;margin-top:10px}.cq-faq div{border-top:1px solid #E5E1D8;padding:14px 0}.cq-faq b{display:block;font-size:15.5px;margin-bottom:3px}.cq-faq p{font-size:14.5px;color:#4F4E49}.cq-faq a{color:#45574C;font-weight:600}
.cq-urg{font-size:13.5px;color:#B3261E;margin:18px 0 26px;max-width:660px}
/* Hablar con la profesional (videollamada, llamada y lactancia) */
.vc-ticks{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;font-weight:500;color:#45574C}.vc-ticks li{display:flex;align-items:center;gap:5px}
.vc-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:14px;margin-top:22px;align-items:start}
.vc-card{background:#fff;border:1.5px solid #E8DCD6;border-radius:12px;padding:18px;display:flex;flex-direction:column;gap:12px;scroll-margin-top:20px}
.vc-h{display:flex;gap:12px;align-items:center}.vc-h img{width:56px;height:56px;border-radius:50%;object-fit:cover;flex:none}.vc-h b{display:block;font-size:16px}.vc-h small{display:block;font-size:13px;color:#6E6C67}
.vc-t{margin:0;padding-left:18px;font-size:14px;color:#4F4E49}.vc-t li{margin-bottom:3px}
.vc-o{display:flex;flex-direction:column;gap:10px;border-top:1px solid #E5E1D8;padding-top:12px}
.vc-p{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:14px;color:#6E6C67}.vc-p strong{font:600 22px/1 Inter,sans-serif;color:#2F3631}
.vc-btn{font:600 15px/1 Inter,sans-serif;color:#fff;background:#45574C;border:0;border-radius:6px;padding:14px;cursor:pointer}.vc-btn:hover{background:#384A3F}
.vc-when{font-size:12.5px;color:#6E6C67;margin:0;line-height:1.45}.vc-btn2{background:#fff;color:#45574C;border:1.5px solid #45574C}.vc-btn2:hover{background:#F6E0E2}
.vc-form{display:grid;gap:10px;background:#FAF9F4;border-radius:10px;padding:14px}.vc-form label{font-size:13.5px;color:#4F4E49;display:grid;gap:6px}
.vc-form input{width:100%;border:1px solid #E5E1D8;border-radius:6px;padding:11px 12px;font:400 16px/1.4 Inter,sans-serif;background:#fff;color:#2F3631}
.vc-form input:focus{outline:none;border-color:#45574C;box-shadow:0 0 0 3px rgba(69,87,76,.18)}
.vc-form .vc-btn{width:100%}.vc-form small{font-size:12.5px;color:#6E6C67;line-height:1.45}.vc-err{color:#B3261E;font-size:13.5px;margin:0}
.vc-steps{list-style:none;counter-reset:s;margin:18px 0 0;padding:0;max-width:640px}
.vc-steps li{counter-increment:s;display:grid;grid-template-columns:34px 1fr;gap:14px;padding:14px 0;border-top:1px solid #E5E1D8}
.vc-steps li:before{content:counter(s);width:30px;height:30px;border-radius:50%;background:#F6E0E2;color:#45574C;font:600 14px/30px Inter,sans-serif;text-align:center}
.vc-steps b{display:block;font-size:15.5px}.vc-steps span{font-size:14.5px;color:#4F4E49}
.vc-free{background:#DCEBE4;border-radius:12px;padding:18px 20px;margin-top:16px;display:grid;gap:8px;color:#2D4A3A}.vc-free b{font:400 23px/1.2 Newsreader,Georgia,serif;color:#2D4A3A}.vc-free p{font-size:15px;max-width:40em}
.vc-free-l{display:flex;flex-wrap:wrap;gap:8px}.vc-free-l a{font-size:14.5px;font-weight:600;color:#2D4A3A;text-decoration:none;background:#fff;border:1px solid #BFD3C7;border-radius:999px;padding:8px 14px}.vc-free-l a:hover{border-color:#2D4A3A}
@media(max-width:760px){.vc-ticks{gap:4px 12px}}
</style>`;

const body = `${STYLE}<div class="w cq">
<section class="cq-hero">
  <p class="ey">Con tu profesional</p>
  <h1>Atención personalizada. <em>Para tu caso, no para cualquiera.</em></h1>
  <p class="cq-lead">Gonzalo, Marina y Lucía leen tu caso entero y te responden. Elige si quieres que te acompañen toda la etapa o una consulta suelta. Sin desplazarte y desde el móvil.</p>
  <div class="cq-team">${TEAM.map(([k, name, role, photo, where]) => `<a class="cq-p" href="/equipo.html#${{ gineco: 'gonzalo', matrona: 'marina', pediatra: 'lucia' }[k]}"><img src="/portada/equipo/${photo}" alt="" width="48" height="48" loading="lazy"><span><b>${name}</b><span>${role}</span><span>${where} · más de 15 años</span></span></a>`).join('')}</div>
  <div class="cq-note" id="cq-note" hidden aria-live="polite"></div>
</section>

<!-- Seguimiento (1 dic, Noza: portada corta; lo de pago, aquí): Acompañamiento 49 € / Plus 149 €, reserva sin pagar (/reserva) -->
<section class="sg" id="seguimiento">
  <p class="sg-k">Seguimiento · te acompaña toda la etapa</p>
  <form class="sg-box" id="sg-form" novalidate>
    <p class="sg-q">¿En qué etapa estás?</p>
    <div class="sg-et" role="radiogroup" aria-label="Tu etapa">${[['embarazo', 'Embarazo'], ['bebe', 'Bebé'], ['menopausia', 'Menopausia'], ['fertilidad', 'Buscando embarazo']].map(([v, t]) => `<label><input type="radio" name="prog" value="${v}">${t}</label>`).join('')}</div>
    <label class="sg-tier"><input type="radio" name="plan" value="base" checked><span><b>Acompañamiento</b><small>Tus dudas sin límite por WhatsApp o correo · respuesta en menos de 24 h · qué esperar en cada momento</small></span><em>49 €<small>3 meses</small></em></label>
    <label class="sg-tier"><input type="radio" name="plan" value="plus"><span><b>Plus</b><small>Todo lo anterior, respuesta en menos de 6 h, una videollamada de 30 min al mes y llamadas de 15 min (hasta 2 al mes)</small></span><em>149 €<small>3 meses</small></em></label>
    <label class="sr" for="sg-mail">Tu correo</label><input id="sg-mail" type="email" inputmode="email" autocomplete="email" placeholder="Tu correo">
    <button class="cq-btn" type="submit">Quiero que me acompañen</button>
    <p class="sg-n" aria-live="polite">No pagas nada ahora: te escribimos para conocer tu caso y, si te encaja, te enviamos el enlace de pago.</p>
  </form>
</section>

<h2 class="cq-h" id="una-vez">Una sola vez</h2>
<div class="cq-cards">
  <article class="cq-card" id="consulta">
    <div><p class="cq-k">Por escrito</p><h2 id="c1-t">Una consulta</h2></div>
    <div class="cq-pr"><strong id="c1-eur">5 €</strong><span id="c1-sub">respuesta en menos de 24 h</span></div>
    <ul class="cq-l" id="c1-l">
      <li>${tick}<span id="c1-l1">Respuesta personal y detallada en menos de 24 h</span></li>
      <li>${tick}<span>Seguimiento incluido: puedes responderle por correo</span></li>
      <li>${tick}<span>Puedes enviarle fotos o informes respondiendo al correo</span></li>
    </ul>
    <button type="button" class="cq-btn" data-open="consulta">Escribir mi consulta</button>
  </article>
</div>

<h3 class="cq-h3" id="videollamada">Si prefieres hablarlo</h3>
<p class="cq-lead">30 minutos cara a cara con el ginecólogo, la matrona o la pediatra que elijas, desde casa. Si prefieres sin cámara, una llamada de 15 minutos. Para lactancia, Marina ofrece una asesoría de 1 h 30.</p>
<ul class="vc-ticks"><li>${tick}Sin desplazarte</li><li>${tick}Día y hora a tu medida</li><li>${tick}Sin instalar nada en el ordenador</li></ul>
<div class="vc-cards">${VIDEO.map(videoCard).join('')}</div>
<div class="vc-free" id="gratis"><b>¿No sabes si necesitas hablarlo?</b><p>Pregúntalo antes por escrito: te responden en menos de 24 h y te dicen si te conviene una videollamada.</p>
  <div class="vc-free-l"><a href="#consulta">Escribir mi duda</a></div></div>

<h2 class="cq-h">Cómo funciona la videollamada</h2>
<ol class="vc-steps">
  <li><div><b>Elige con quién y paga</b><span>Con tarjeta, Apple Pay o Google Pay, en una página de pago segura. Hera no ve tu tarjeta.</span></div></li>
  <li><div><b>Te llega el correo de pago completado</b><span>Respóndelo con 3 franjas que te vengan bien y, si quieres, una línea sobre tu duda.</span></div></li>
  <li><div><b>Te proponemos día y hora</b><span>Lo cuadramos con la profesional y te escribimos en menos de 24 h laborables.</span></div></li>
  <li><div><b>Recibes el enlace de Google Meet</b><span>En el ordenador se abre en el navegador. En el móvil, con la app de Google Meet.</span></div></li>
  <li><div><b>Habláis</b><span>A la hora acordada, entra en el enlace. Ten a mano lo que quieras enseñar.</span></div></li>
</ol>

<div class="cq-why">
  <div>${ico.user}<b>Especialistas colegiados</b><p>Nada de chats automáticos: te responde la profesional que eliges.</p></div>
  <div>${ico.doc}<b>Tu caso, entero</b><p>Leen lo que cuentas y te responden a ti, no con un texto general.</p></div>
  <div>${ico.lock}<b>Privado</b><p>Solo lo lee tu profesional. No ve tu correo y no lo compartimos con nadie.</p></div>
  <div>${ico.back}<b>Garantía</b><p>Si no quedas satisfecha, te devolvemos el dinero. Basta con responder al correo.</p></div>
</div>

<h2 class="cq-h">Lo que conviene saber</h2>
<div class="cq-faq">
  <div><b>¿Quién responde a mi consulta?</b><p>El ginecólogo Gonzalo Nozaleda, la matrona Marina Fernández o la pediatra Lucía Carrascón, según a quién elijas. Te responde esa persona, con su nombre, no un chat automático. <a href="/equipo.html">Conoce al equipo</a>.</p></div>
  <div><b>¿Por qué no buscarlo en internet?</b><p>En foros y buscadores las respuestas se contradicen, no sabes quién las escribe y están pensadas para cualquiera. Aquí te responde una profesional con nombre, a ti, con tu semana de embarazo o la edad de tu bebé, y te dice cuándo sí hay que ir a urgencias.</p></div>
  <div><b>¿Tengo que crear una cuenta o instalar algo?</b><p>No. Escribes tu duda y tu correo, y la respuesta te llega por correo. La app de Hera es gratis y opcional: <a href="/support.html">cómo instalarla</a>.</p></div>
  <div><b>¿Cuándo se cobra la consulta?</b><p>Primero escribes tu duda y después pagas. Hasta que no pagas no se cobra nada, y la consulta no le llega a la profesional. En la videollamada o la llamada pagas antes de elegir hora.</p></div>
  <div><b>¿Y si la respuesta no me sirve?</b><p>Puedes responderle por correo con lo que te falte. Si aun así no quedas satisfecha, escríbenos y te devolvemos el dinero.</p></div>
  <div><b>¿Qué incluye el WhatsApp del acompañamiento?</b><p>Un número de Hera para hablar con la profesional que elijas, de 9:00 a 21:00 (hora de España), para dudas rápidas. Para algo largo, mejor por escrito o en la videollamada. Te escribimos nosotros en menos de 24 h desde que empiezas.</p></div>
  <div><b>¿Cómo se reserva la videollamada del mes?</b><p>Respondes al correo de bienvenida con 3 franjas que te vengan bien y te proponemos día y hora en menos de 24 h laborables.</p></div>
  <div><b>¿Puedo dejar el acompañamiento cuando quiera?</b><p>Sí. No hay permanencia: lo dejas respondiendo a cualquier correo nuestro y no se te vuelve a cobrar.</p></div>
  <div><b>¿Solo quieres hablar una vez?</b><p>Sí: <a href="#videollamada">videollamada de 30 minutos (55 €), llamada de 15 minutos (25 €) y asesoría de lactancia con Marina (99 €)</a>, sin suscripción.</p></div>
  <div><b>¿Y si no puedo a la hora acordada?</b><p>Puedes cambiarla o cancelarla hasta 1 hora antes y te devolvemos el dinero entero. Si avisas con menos de 1 hora o no te conectas, no se devuelve.</p></div>
  <div><b>¿Cómo es la llamada de 15 minutos?</b><p>Igual que la videollamada, pero por teléfono y sin cámara: después del pago nos dices 3 franjas y tu teléfono, y la profesional te llama a la hora acordada desde un número oculto. Si estás fuera de España, hablamos por Google Meet solo con voz.</p></div>
  <div><b>¿Se graba la llamada?</b><p>No. La llamada no se graba y en ella solo estáis tú y la profesional.</p></div>
  <div><b>¿Necesito una cuenta de Google?</b><p>En el ordenador, no: basta con abrir el enlace en el navegador. En el móvil, la app de Google Meet puede pedirte iniciar sesión.</p></div>
</div>

<p class="cq-urg">No es para urgencias. Si hay sangrado abundante, pérdida de líquido, el bebé no se mueve, dolor muy fuerte o fiebre alta en un bebé pequeño, llama al 112 o ve a urgencias.</p>
</div>

<template id="t-consulta"><form class="cq-form" novalidate>
  ${pick('to')}
  <label class="cq-f">Tu duda<textarea name="text" placeholder="Cuéntaselo con tus palabras: qué te pasa, desde cuándo, tu edad o tu semana de embarazo…" required></textarea></label>
  ${mailField}
  <button class="cq-btn" type="submit"></button>
  <p class="cq-err" hidden></p>
  <small>No se cobra nada hasta que lo confirmas. Tarjeta, Apple Pay o Google Pay. Si no quedas satisfecha, te devolvemos el dinero.</small>
</form></template>
<template id="t-video"><form class="vc-form" novalidate>
  <label>Tu correo, para enviarte los pasos<input type="email" name="email" inputmode="email" autocomplete="email" placeholder="nombre@correo.com" required></label>
  <button class="vc-btn" type="submit"></button>
  <p class="vc-err" hidden></p>
  <small>Después del pago te llega un correo: respóndelo con 3 franjas que te vengan bien y te proponemos hora en menos de 24 h laborables. Cancelación gratis hasta 1 hora antes. Si no terminas el pago, te escribiremos una sola vez por si te quedó alguna duda.</small>
</form></template>
<script>
  // Seguimiento (1 dic): ?etapa= y ?plan= llegan ya elegidos (desde la portada, los correos y las guías); reserva sin pagar
  (() => {
    const f = document.getElementById('sg-form'); if (!f) return;
    const API = 'https://hera-consultas.tempcheck-app.workers.dev';
    const q = new URLSearchParams(location.search);
    const ls = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
    const off = ls('hera-equipo') === '1' || /^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname);
    const hit = (e) => { if (!off) fetch(API + '/hit', { method: 'POST', body: JSON.stringify({ e }), keepalive: true }).catch(() => {}); };
    const et = f.querySelector('input[name=prog][value="' + (q.get('etapa') || '').replace(/[^a-z]/g, '') + '"]'); if (et) et.checked = true;
    const pl = f.querySelector('input[name=plan][value="' + (q.get('plan') || '').replace(/[^a-z]/g, '') + '"]'); if (pl) pl.checked = true;
    const m = document.getElementById('sg-mail'), n = f.querySelector('.sg-n'), b = f.querySelector('button'); m.value = ls('hera-ask-email');
    f.addEventListener('change', (ev) => { if (ev.target.name === 'plan') hit('clic:pago_' + ev.target.value); if (ev.target.name === 'prog') hit('clic:programa_' + ev.target.value); });
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const prog = (f.querySelector('input[name=prog]:checked') || {}).value, plan = (f.querySelector('input[name=plan]:checked') || {}).value || 'base', v = m.value.trim();
      const bad = (t) => { n.classList.add('err'); n.textContent = t; };
      if (!prog) return bad('Elige tu etapa.');
      if (!/^[^\\s@<>()",;]+@[^\\s@<>()",;]+\\.[a-z]{2,24}$/i.test(v)) { m.classList.add('bad'); m.focus(); return bad('Escribe tu correo para que te escribamos.'); }
      m.classList.remove('bad'); b.disabled = true;
      let src = {}; try { const a = JSON.parse(ls('hera-src') || 'null'); if (a && Date.now() - a.at < 30 * 864e5) src = { src: 'ads', ...(a.c ? { camp: a.c } : {}) }; else { const x = JSON.parse(ls('hera-via') || 'null'); if (x && Date.now() - x.at < 30 * 864e5) src = { via: x.v }; } } catch {}
      try { if (!off) { const r = await fetch(API + '/reserva', { method: 'POST', body: JSON.stringify({ email: v, prog, plan, ...src }) }); if (!r.ok) throw new Error(); } }
      catch { b.disabled = false; return bad('No se ha podido enviar. Inténtalo en un momento.'); }
      try { localStorage.setItem('hera-ask-email', v); } catch {}
      const p = document.createElement('p'); p.className = 'sg-ok'; p.innerHTML = '<b>Hecho.</b> Te escribiremos con unas preguntas para conocer tu caso. No se ha cobrado nada.'; f.replaceWith(p);
    });
  })();
</script>
<script type="module">
  import { device, isTeam } from '/app/js/track.js';
  const API = 'https://hera-consultas.tempcheck-app.workers.dev';
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  let ptag = ''; let line = null;
  const hit = (e) => {
    if (local || isTeam()) return;
    const send = () => fetch(API + '/hit', { method: 'POST', body: JSON.stringify({ e, d: device(), p: ptag }), keepalive: true }).then((r) => r.json()).then((j) => { if (/^[0-9A-F]{4}$/.test(j?.p || '')) ptag = j.p; }).catch(() => {});
    line = !ptag && line ? line.then(send) : send();
  };
  const store = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const isEmail = (e) => /^[^\\s@<>()",;]+@[^\\s@<>()",;]+\\.[a-z]{2,24}$/i.test(e.trim());
  const NAMES = { gineco: 'Gonzalo', matrona: 'Marina', pediatra: 'Lucía' };
  const q = new URLSearchParams(location.search);
  hit('consultas_pagina');
  // La sección de hablar se mide aparte, solo si se ve (antes era otra página)
  if ('IntersectionObserver' in window) {
    const sec = document.getElementById('videollamada');
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { hit(['respuesta', 'app', 'web', 'medias'].includes(q.get('de')) ? 'video_pagina:' + q.get('de') : 'video_pagina'); io.disconnect(); } }, { threshold: .25 });
    io.observe(sec);
  }
  // Anuncios: misma marca de 30 días que la portada (sin cookies)
  const AD_KEY = 'hera-src';
  if (q.has('gclid') || /^(cpc|ppc|paid)$/i.test(q.get('utm_medium') || '')) {
    const c = (q.get('utm_campaign') || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 24);
    store.set(AD_KEY, JSON.stringify({ c, at: Date.now() }));
    hit(c ? 'anuncio_visita:' + c : 'anuncio_visita');
  }
  const ad = () => { try { const a = JSON.parse(store.get(AD_KEY) || 'null'); return a && Date.now() - a.at < 30 * 86400000 ? { src: 'ads', ...(a.c ? { camp: a.c } : {}) } : {}; } catch { return {}; } };
  // Noza, 24 nov: sin la prueba 9 € / 29 €; todas las consultas por escrito a 5 €
  const ab = 'pago';
  const PRIO = ab === 'prio';
  const PRICE = PRIO ? '29 €' : '5 €';
  if (PRIO) {
    document.getElementById('c1-t').textContent = 'Consulta prioritaria';
    document.getElementById('c1-eur').textContent = '29 €';
    document.getElementById('c1-sub').textContent = 'respuesta en menos de 6 h';
    document.getElementById('c1-l1').textContent = 'Respuesta personal y detallada en menos de 6 h';
    const li = document.createElement('li'); li.innerHTML = document.querySelector('#c1-l li').innerHTML; li.querySelector('span').textContent = 'Revisa tus analíticas, ecografías o informes';
    document.getElementById('c1-l').appendChild(li);
  }

  const note = document.getElementById('cq-note');
  const say = (html) => { note.innerHTML = html; note.hidden = false; note.scrollIntoView({ block: 'center' }); };
  const checkout = async (plan, email, extra) => {
    const r = await fetch(API + '/checkout', { method: 'POST', body: JSON.stringify({ email, plan, back: 'consultas', p: ptag, ...(isTeam() ? { team: true } : {}), ...ad(), ...extra }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url) throw new Error();
    location.href = j.url;
  };
  let open = null;
  const close = () => { if (open) { open.form.remove(); open.btn.hidden = false; open = null; } };
  function openForm(btn, auto = false) {
    close();
    const kind = btn.dataset.open;
    const form = document.getElementById('t-' + kind).content.firstElementChild.cloneNode(true);
    const send = form.querySelector('button[type=submit]');
    const label = 'Pagar ' + PRICE + ' y enviar';
    send.textContent = label;
    const email = form.querySelector('input[type=email]');
    email.value = store.get('hera-ask-email');
    btn.hidden = true; btn.after(form); open = { form, btn };
    if (!auto) hit('clic:consultas_' + kind);
    const err = form.querySelector('.cq-err');
    const fail = (t) => { err.textContent = t; err.hidden = false; send.disabled = false; send.textContent = label; };
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      err.hidden = true;
      const who = form.querySelector('input[type=radio]:checked')?.value || '';
      const text = form.querySelector('textarea')?.value.trim() || '';
      if (!who) return fail('Elige con quién.');
      if (text.length < 10) return fail('Cuéntanos un poco más tu duda.');
      if (!isEmail(email.value)) return fail('Revisa tu correo: ahí te llega la respuesta.');
      const mail = email.value.trim(); store.set('hera-ask-email', mail);
      send.disabled = true; send.textContent = 'Un momento…';
      try {
        // Consulta: se guarda primero (no llega a la profesional hasta pagar) y después se paga
        const r = await fetch(API + '/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: mail, to: who, text, context: '', situation: '', p: ptag, ab, ...(isTeam() ? { team: true } : {}), ...ad() }) });
        const j = await r.json().catch(() => ({}));
        if (r.status === 429) return fail('Has enviado varias consultas seguidas. Espera unos minutos y vuelve a intentarlo.');
        if (j.error === 'bad_email') return fail('Revisa tu correo: parece que no es válido.');
        if (j.ok) { hit('enviada_consultas'); form.remove(); btn.hidden = false; open = null; say('<b>Consulta enviada a ' + esc(NAMES[who]) + '</b>Te responderá por correo en menos de ' + (j.acomp ? '6' : '24') + ' h. Mira también en «Promociones» o «Spam».'); return; }
        if (!j.held) return fail('No se ha podido enviar. Inténtalo de nuevo en un rato.');
        const plan = j.prio ? 'prio29' : 'suelta';
        hit('pago_elegido:' + plan);
        try { await checkout(plan, mail, { hold: j.held }); }
        catch { form.remove(); btn.hidden = false; open = null; say('<b>Tu consulta está guardada</b>No se ha podido abrir el pago. Te hemos mandado un correo a ' + esc(mail) + ' con el enlace para pagar ' + (j.prio ? '29 €' : '5 €') + ' y enviarla.'); }
      } catch { fail('No hemos podido abrir el pago. Inténtalo en un momento o escríbenos a contacto@hera-gine.com.'); }
    });
  }
  function openVideo(btn, auto = false) {
    close();
    const form = document.getElementById('t-video').content.firstElementChild.cloneNode(true);
    const { plan, pro, eur } = btn.dataset;
    const send = form.querySelector('button');
    const label = 'Pagar ' + eur + ' €';
    send.textContent = label;
    const email = form.querySelector('input');
    email.value = store.get('hera-ask-email');
    btn.hidden = true; btn.after(form); open = { form, btn };
    if (!auto) hit('video_reserva:' + pro);
    setTimeout(() => email.focus({ preventScroll: true }), 50);
    const err = form.querySelector('.vc-err');
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      err.hidden = true;
      if (!isEmail(email.value)) { err.textContent = 'Revisa tu correo: ahí te enviamos los pasos.'; err.hidden = false; return; }
      const mail = email.value.trim(); store.set('hera-ask-email', mail);
      send.disabled = true; send.textContent = 'Abriendo el pago…';
      hit('video_pago:' + pro);
      try { await checkout(plan, mail, { pro }); }
      catch {
        send.disabled = false; send.textContent = label;
        err.textContent = 'No hemos podido abrir el pago. Inténtalo en un momento o escríbenos a contacto@hera-gine.com.'; err.hidden = false;
      }
    });
  }
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => openForm(b)));
  document.querySelectorAll('.vc-btn[data-plan]').forEach((b) => b.addEventListener('click', () => openVideo(b)));
  // Enlaces directos: #consulta, #bono y los antiguos #reservar-*, #llamada-* y #lactancia de /videollamada/
  const direct = { '#consulta': 'consulta', '#bono': 'consulta' }[location.hash];
  if (direct && !q.get('pago')) { const b = document.querySelector('[data-open=' + direct + ']'); if (b) { b.closest('.cq-card').scrollIntoView({ block: 'start' }); openForm(b, true); } }
  const m = /^#(reservar-(gineco|matrona|pediatra)|llamada-(gineco|matrona|pediatra)|lactancia)$/.exec(location.hash);
  if (m && !q.get('pago')) {
    const b = m[1] === 'lactancia' ? document.querySelector('[data-plan=lactancia]') : m[3] ? document.querySelector('[data-plan=llamada][data-pro=' + m[3] + ']') : document.querySelector('[data-plan=video][data-pro=' + m[2] + ']');
    if (b) { b.closest('.vc-card').scrollIntoView({ block: 'start' }); openVideo(b, true); }
  }
  // Vuelta de Stripe
  const pago = q.get('pago');
  if (pago === 'no') { const pl = (q.get('plan') || '').toLowerCase(); hit(/^[a-z0-9]{1,24}$/.test(pl) ? 'pago_cancelado:' + pl : 'pago_cancelado'); }
  if (pago) {
    history.replaceState(null, '', location.pathname);
    if (pago === 'no') say('<b>No se ha hecho ningún pago</b>Puedes volver a intentarlo cuando quieras. Si tu consulta estaba escrita, sigue guardada: te hemos mandado el enlace por correo. ¿Prefieres preguntarlo antes? <a href="#consulta">Escribe tu duda</a>.');
    else {
      say('<b>Comprobando el pago…</b>');
      fetch(API + '/checkout/status?cs=' + encodeURIComponent(q.get('cs') || '')).then((r) => r.json()).then((j) => {
        if (!j.paid) throw new Error();
        hit('pago_hecho:' + j.plan);
        const mail = esc(store.get('hera-ask-email') || 'tu correo');
        if (j.video) {
          const who = NAMES[j.pro] || 'la profesional';
          const phone = j.plan === 'llamada' ? ' y tu teléfono' : '';
          const lact = j.plan === 'lactancia' ? ' para tu asesoría de lactancia de 1 h 30 con Marina' : '';
          say('<b>Pago hecho. Ahora elige tu hora</b>Te hemos enviado un correo a ' + mail + '. Respóndelo con 3 franjas que te vengan bien' + phone + lact + ' y te proponemos día y hora con ' + who + ' en menos de 24 h laborables. Si no lo ves, mira en «Promociones» o «Spam».');
        }
        else if (j.held) say('<b>Pago hecho. Tu consulta ya ha llegado a ' + esc(NAMES[j.pro] || 'la profesional') + '</b>Te responderá por correo en menos de ' + (j.plan === 'prio29' ? '6' : '24') + ' h, a ' + mail + '. Si no lo ves, mira en «Promociones» o «Spam».');
        else if (j.acomp) say('<b>Bienvenida al acompañamiento con ' + esc(NAMES[j.pro] || 'tu profesional') + '</b>Te hemos enviado un correo a ' + mail + ': respóndelo con 3 franjas para tu videollamada de este mes. En menos de 24 h te escribimos por WhatsApp desde el número de Hera. Ya puedes escribir tus consultas: te responden en menos de 6 h. <a href="#consulta" id="cq-go">Escribir una consulta</a>');
        else say('<b>Pago hecho</b>Tienes ' + (j.credits === 1 ? '1 consulta' : (j.credits || 5) + ' consultas') + ' a nombre de ' + mail + '. <a href="#consulta" id="cq-go">Escribe tu primera consulta</a>');
        document.getElementById('cq-go')?.addEventListener('click', (ev) => { ev.preventDefault(); const b = document.querySelector('[data-open=consulta]'); b.closest('.cq-card').scrollIntoView({ block: 'start' }); openForm(b, true); });
      }).catch(() => say('<b>Aún no podemos confirmar el pago</b>Si te han cobrado, te llegará el correo en unos minutos. Si no, escríbenos a contacto@hera-gine.com.'));
    }
  }
</script>`;

const html = shell({
  title: 'Con tu profesional: acompañamiento y consultas · Hera',
  desc: 'Atención personalizada con tu ginecólogo, matrona o pediatra: acompañamiento de 3 meses (49 €; Plus 149 €) o una sola vez: consulta por escrito 5 €, llamada 25 €, videollamada 55 € y asesoría de lactancia 99 €.',
  path: '/consultas/',
  ld: { '@context': 'https://schema.org', '@type': 'Service', name: 'Consultas con profesionales de Hera', provider: { '@type': 'Organization', name: 'Hera', url: 'https://hera-gine.com' },
    offers: [
      { '@type': 'Offer', name: 'Una consulta por escrito', price: '5', priceCurrency: 'EUR' },
      { '@type': 'Offer', name: 'Acompañamiento por etapa (3 meses)', price: '49', priceCurrency: 'EUR' },
      { '@type': 'Offer', name: 'Acompañamiento Plus (3 meses)', price: '149', priceCurrency: 'EUR' },
      { '@type': 'Offer', name: 'Videollamada de 30 minutos', price: '55', priceCurrency: 'EUR' },
      { '@type': 'Offer', name: 'Llamada de 15 minutos', price: '25', priceCurrency: 'EUR' },
      { '@type': 'Offer', name: 'Asesoría de lactancia (1 h 30)', price: '99', priceCurrency: 'EUR' },
    ] },
  body,
});
fs.mkdirSync(new URL('consultas/', ROOT), { recursive: true });
fs.writeFileSync(new URL('consultas/index.html', ROOT), html);
console.log('consultas/index.html', html.length, BEACON ? 'ok' : '');
