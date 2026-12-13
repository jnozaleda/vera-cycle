// Genera el primer lote de publicaciones de Instagram de Hera (carruseles 1080x1350) en ./hera-instagram de la carpeta desde la que se ejecuta.
// Uso (fuera del repo, para no publicarlo en la web): cd /tmp && node /ruta/vera-cycle/tools/instagram/lote-1.cjs
// Necesita Playwright. Textos sacados de guías y correos validados por las profesionales (13 dic).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const R = path.resolve(__dirname, '../..'); // raíz del repositorio
const b64 = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64');
const SYM = b64(R + '/app/brand/hera-symbol.svg', 'image/svg+xml');
const LOGO = b64(R + '/app/brand/hera-logo-compact.svg', 'image/svg+xml');
const LOGOV = b64(R + '/app/brand/hera-logo.svg', 'image/svg+xml');
const PH = { gonzalo: b64(R + '/portada/equipo/gonzalo-grande.jpg', 'image/jpeg'), marina: b64(R + '/portada/equipo/marina-grande.jpg', 'image/jpeg'), lucia: b64(R + '/portada/equipo/lucia-grande.jpg', 'image/jpeg') };
const PAL = {
  embarazo: { bg: '#DDE9E0', ink: '#2F4B3B', acc: '#3F6B55', soft: '#F3F7F3' },
  bebe: { bg: '#E5E0F1', ink: '#3B3466', acc: '#5A4C9B', soft: '#F5F3FA' },
  meno: { bg: '#F2E1C7', ink: '#5A3A1C', acc: '#95582A', soft: '#FBF5EC' },
  hera: { bg: '#F8F6F1', ink: '#2F3631', acc: '#45574C', soft: '#FFFFFF' },
};
const FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Inter:wght@400;500;600&display=block">';
const css = (p) => `*{box-sizing:border-box}body{margin:0;width:1080px;height:1350px;background:${p.bg};color:${p.ink};font-family:Inter,sans-serif;position:relative;overflow:hidden}
.pad{position:absolute;inset:0;padding:96px 92px;display:flex;flex-direction:column}.top + *{margin-top:auto!important}
.top{display:flex;align-items:center;gap:14px;font:600 26px Inter;letter-spacing:.14em;text-transform:uppercase;color:${p.acc}}.top img{width:54px}
h1{font:500 104px/1.02 Newsreader,serif;letter-spacing:-.015em;margin:auto 0 0;color:${p.ink};text-wrap:balance}
h2{font:500 72px/1.08 Newsreader,serif;margin:56px 0 40px;color:${p.ink};text-wrap:balance}
p.lead{font-size:42px;line-height:1.4;margin:0 0 30px;color:${p.ink}}
.sub{font-size:36px;line-height:1.4;margin:34px 0 0;opacity:.85}
ul{list-style:none;padding:0;margin:0;display:grid;gap:26px}li{display:grid;grid-template-columns:44px 1fr;gap:18px;font-size:40px;line-height:1.35}
li:before{content:'';width:22px;height:22px;border-radius:50%;background:${p.acc};margin-top:16px}
.card{background:${p.soft};border-radius:36px;padding:44px 48px}
.row{display:grid;grid-template-columns:340px 1fr;gap:26px;align-items:start;padding:30px 0;border-bottom:2px solid ${p.bg}}.row:last-child{border:0}.row b{font:500 40px/1.1 Newsreader,serif;color:${p.acc}}.row span{font-size:36px;line-height:1.35}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;font:500 26px Inter;color:${p.acc};letter-spacing:.06em}
.pg{font:500 26px Inter;opacity:.7}
.warn{background:${p.soft};border-left:10px solid ${p.acc};border-radius:20px;padding:34px 40px;font-size:36px;line-height:1.4}
.doc{display:flex;gap:28px;align-items:center;margin-top:44px}.doc img{width:150px;height:150px;border-radius:50%;object-fit:cover;object-position:center 25%}.doc b{display:block;font:500 46px Newsreader,serif}.doc span{font-size:30px;opacity:.8}
.cta{background:${p.acc};color:#fff;border-radius:999px;padding:30px 46px;font:600 38px Inter;align-self:flex-start;margin-top:40px}
.big{font:500 170px/1 Newsreader,serif;color:${p.acc}}
.bub{max-width:80%;border-radius:36px;padding:28px 36px;font-size:36px;line-height:1.35}.u{align-self:flex-end;background:#45574C;color:#fff;border-bottom-right-radius:10px}.a{background:#fff;border-bottom-left-radius:10px}`;
const head = (p, label) => `<div class="top"><img src="${SYM}">${label}</div>`;
const foot = (i, n, txt = 'Desliza →') => `<div class="foot"><span>${i === n ? 'hera-gine.com' : txt}</span><span class="pg">${i}/${n}</span></div>`;
const cta = (p, pro, who, role) => (i, n) => `<div class="pad">${head(p, 'Hera')}<h2>¿Tienes otra duda?</h2><p class="lead">Pregúntala en hera-gine.com y te respondemos al momento, gratis. Si lo necesitas, ${who} ve tu caso por escrito.</p><div class="doc"><img src="${PH[pro]}"><div><b>${who}</b><span>${role}</span></div></div><div class="cta">Enlace en la bio</div>${foot(i, n)}</div>`;

const POSTS = [
  { slug: '00-presentacion', pal: 'hera', label: 'Hera', slides: [
    (i, n) => `<div class="pad" style="align-items:center;text-align:center"><div style="margin:auto 0 0"><img src="${LOGOV}" style="width:520px;display:block;margin:0 auto"></div><p class="lead" style="font-size:46px;margin:56px 0 0;color:#45574C">Tu ginecólogo, tu matrona<br>y tu pediatra. Por escrito.</p><div class="foot" style="width:100%"><span>Desliza →</span><span class="pg">${i}/${n}</span></div></div>`,
    (i, n) => `<div class="pad">${head(PAL.hera, 'Qué es Hera')}<h2>Un servicio de salud para ti y para tus hijos</h2><p class="lead">Con tres profesionales de verdad, que te contestan por escrito:</p><div style="display:grid;gap:26px;margin-top:10px">${[['gonzalo', 'Gonzalo', 'Ginecólogo'], ['marina', 'Marina', 'Matrona'], ['lucia', 'Lucía', 'Pediatra de 0 a 14 años']].map(([k, nm, r]) => `<div style="display:flex;gap:26px;align-items:center"><img src="${PH[k]}" style="width:120px;height:120px;border-radius:50%;object-fit:cover;object-position:center 25%"><div><b style="display:block;font:500 46px Newsreader,serif">${nm}</b><span style="font-size:32px;opacity:.8">${r}</span></div></div>`).join('')}</div>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.hera, 'Qué hace Hera')}<p style="font:500 120px/1 Newsreader,serif;color:#45574C;margin:0 0 6px">1</p><h2 style="margin-top:0">Resuelve tu duda al momento</h2><p class="lead">Escríbela en hera-gine.com y te respondemos al momento con las guías de nuestras profesionales.</p><p class="lead"><b>Gratis y sin registro.</b></p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.hera, 'Qué hace Hera')}<p style="font:500 120px/1 Newsreader,serif;color:#45574C;margin:0 0 6px">2</p><h2 style="margin-top:0">Tu profesional ve tu caso</h2><p class="lead">Si lo necesitas, Gonzalo, Marina o Lucía te contestan por escrito en menos de 24 h.</p><p class="lead">Enviarla es gratis; si hace falta una respuesta más completa, 5 €.</p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.hera, 'Qué hace Hera')}<p style="font:500 120px/1 Newsreader,serif;color:#45574C;margin:0 0 6px">3</p><h2 style="margin-top:0">Te acompañamos cada semana, gratis</h2><p class="lead">Un correo a la semana con lo que toca en tu etapa:</p><ul><li>Embarazo, semana a semana.</li><li>Buscando embarazo.</li><li>Tu bebé, el primer año.</li><li>Niños de 1 a 14 años.</li><li>Menopausia.</li></ul>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.hera, 'Hera')}<h2>Empieza hoy</h2><p class="lead">Pregunta tu duda o apúntate a los correos de tu etapa en hera-gine.com.</p><div class="cta">Enlace en la bio</div><div class="foot"><img src="${LOGO}" style="height:60px"><span class="pg">${i}/${n}</span></div></div>`,
  ], caption: `Esto es Hera: tu ginecólogo, tu matrona y tu pediatra, por escrito.

Gonzalo es ginecólogo, Marina es matrona y Lucía es pediatra de 0 a 14 años. Con Hera:

1. Pregunta tu duda en hera-gine.com y te respondemos al momento, gratis y sin registro.
2. Si lo necesitas, tu profesional ve tu caso y te contesta por escrito en menos de 24 h. Enviarla es gratis; si hace falta una respuesta más completa, 5 €.
3. Apúntate gratis a un correo a la semana con lo que toca en tu etapa: embarazo, buscando embarazo, tu bebé, niños de 1 a 14 años o menopausia.

Enlace en la bio.

#saludfemenina #ginecologo #matrona #pediatra #embarazo #maternidad #crianza #menopausia` },
  { slug: '01-jamon-embarazo', pal: 'embarazo', label: 'Embarazo', slides: [
    (i, n) => `<div class="pad">${head(PAL.embarazo, 'Embarazo')}<h1>¿Puedo comer jamón estando embarazada?</h1><p class="sub">Depende de una sola cosa.</p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.embarazo, 'Embarazo')}<h2>Depende de si eres inmune a la toxoplasmosis</h2><p class="lead">Te lo dice la primera analítica del embarazo.</p><div class="card"><div class="row"><b>Si eres inmune</b><span>Sin problema: puedes tomarlo.</span></div><div class="row"><b>Si no lo eres</b><span>Evita los curados crudos: jamón, chorizo, salchichón, lomo.</span></div></div>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.embarazo, 'Embarazo')}<h2>Lo que sí puedes tomar</h2><ul><li>Jamón de york y pechuga de pavo (son cocidos).</li><li>Curados cocinados: en lentejas, un cocido o una pizza.</li><li>Croquetas de jamón, bien hechas y calientes por dentro.</li></ul>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.embarazo, 'Embarazo')}<h2>¿Y si lo congelo?</h2><div class="warn">Congelar los curados reduce el riesgo de toxoplasmosis, pero <b>no elimina la listeria</b>. Si no eres inmune, mejor evitarlos crudos.</div>${foot(i, n)}</div>`,
    cta(PAL.embarazo, 'marina', 'Marina', 'Matrona'),
  ], caption: `¿Jamón en el embarazo? Depende de una sola cosa: si eres inmune a la toxoplasmosis.

Si lo eres, sin problema. Si no, evita los curados crudos (jamón, chorizo, salchichón, lomo). El jamón de york, el pavo y los curados cocinados sí se pueden tomar. Ojo: congelarlos no elimina la listeria.

¿Tienes otra duda? Pregúntala en hera-gine.com (enlace en la bio) y te respondemos al momento, gratis. Si lo necesitas, Marina o Gonzalo ven tu caso por escrito.

Información general: no sustituye la consulta con tu profesional.

#embarazo #embarazada #matrona #toxoplasmosis #alimentacionembarazo #primerembarazo #maternidad` },
  { slug: '02-fiebre-bebe', pal: 'bebe', label: 'Tu bebé', slides: [
    (i, n) => `<div class="pad">${head(PAL.bebe, 'Tu bebé')}<h1>Mi bebé tiene fiebre: ¿qué hago?</h1><p class="sub">Lo primero, su edad.</p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.bebe, 'Tu bebé')}<div class="big">38 °C</div><h2 style="margin-top:20px">A partir de aquí es fiebre</h2><p class="lead">Mídela con un termómetro digital en la axila.</p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.bebe, 'Tu bebé')}<h2>Según su edad</h2><div class="card"><div class="row"><b>Menos de 3 meses</b><span>Siempre a urgencias, aunque parezca estar bien.</span></div><div class="row"><b>3 a 6 meses</b><span>Consulta con su pediatra ese mismo día.</span></div><div class="row"><b>Más de 6 meses</b><span>Mira cómo está: si juega y come entre los picos, puedes vigilarlo en casa.</span></div></div>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.bebe, 'Tu bebé')}<h2>Consulta enseguida si…</h2><ul><li>Está muy decaído o le cuesta despertarse.</li><li>Respira con dificultad.</li><li>Le salen manchas que no desaparecen al estirar la piel.</li><li>Rechaza las tomas o la fiebre dura más de 48 horas.</li></ul>${foot(i, n)}</div>`,
    cta(PAL.bebe, 'lucia', 'Lucía', 'Pediatra de 0 a 14 años'),
  ], caption: `Mi bebé tiene fiebre, ¿qué hago? Lo primero es su edad.

Es fiebre a partir de 38 °C (en la axila, con termómetro digital).
· Menos de 3 meses: siempre a urgencias, aunque parezca estar bien.
· De 3 a 6 meses: consulta con su pediatra ese mismo día.
· Más de 6 meses: mira cómo está. Si juega y come entre los picos, puedes vigilarlo en casa.

Consulta enseguida si está muy decaído, le cuesta respirar, le salen manchas que no desaparecen al estirar la piel, rechaza las tomas o la fiebre dura más de 48 horas. Los medicamentos, solo con la dosis según su peso que te indique su pediatra; nunca aspirina.

¿Otra duda? Pregúntala en hera-gine.com (enlace en la bio). Lucía, pediatra, puede ver su caso por escrito.

Información general: no sustituye la consulta. Si es urgente, llama al 112.

#fiebre #bebe #pediatra #maternidad #crianza #recienNacido #mamaprimeriza` },
  { slug: '03-sofocos', pal: 'meno', label: 'Menopausia', slides: [
    (i, n) => `<div class="pad">${head(PAL.meno, 'Menopausia')}<h1>Sofocos: qué ayuda de verdad</h1><p class="sub">El síntoma más frecuente de la menopausia.</p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.meno, 'Menopausia')}<h2>Qué es un sofoco</h2><p class="lead">Un calor repentino en la cara y el pecho, a veces con sudor y palpitaciones, que suele durar unos minutos.</p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.meno, 'Menopausia')}<h2>Qué ayuda</h2><ul><li>Ropa por capas, un abanico cerca y algo fresco para beber.</li><li>Ejercicio con regularidad.</li><li>No fumar.</li><li>Apuntar cuándo te dan: alcohol, café, picante, calor o estrés los desencadenan.</li></ul>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.meno, 'Menopausia')}<h2>Si te quitan el sueño o el día a día</h2><p class="lead">Hay tratamientos eficaces, con y sin hormonas. Coméntalo con tu ginecólogo.</p><div class="warn">Consulta si tienes sudores muy intensos de noche con fiebre o pérdida de peso, palpitaciones fuertes, dolor en el pecho o mareo.</div>${foot(i, n)}</div>`,
    cta(PAL.meno, 'gonzalo', 'Gonzalo', 'Ginecólogo · Hospital Gregorio Marañón'),
  ], caption: `Sofocos: qué ayuda de verdad.

Son el síntoma más frecuente de la menopausia: un calor repentino en la cara y el pecho que suele durar unos minutos.

Qué ayuda: ropa por capas, un abanico cerca, algo fresco para beber, hacer ejercicio con regularidad y no fumar. Apunta cuándo te dan: el alcohol, el café, el picante, el calor y el estrés suelen desencadenarlos.

Si te quitan el sueño o el día a día, hay tratamientos eficaces, con y sin hormonas.

Pregúntale tu duda a Gonzalo, ginecólogo, en hera-gine.com (enlace en la bio). Y si quieres, te mandamos gratis 8 semanas de correos sobre la menopausia.

Información general: no sustituye la consulta con tu ginecólogo.

#menopausia #sofocos #perimenopausia #saludfemenina #ginecologo #climaterio` },
  { slug: '04-gases-colicos', pal: 'bebe', label: 'Tu bebé', slides: [
    (i, n) => `<div class="pad">${head(PAL.bebe, 'Tu bebé')}<h1>Gases, cólicos y algún vómito: ¿es normal?</h1><p class="sub">En los primeros meses, muchas veces sí.</p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.bebe, 'Tu bebé')}<h2>Su tripa está madurando</h2><p class="lead">Gases, molestias, eructos con algo de leche y algún vómito suelto (también amarillento) son frecuentes los primeros meses.</p><p class="lead">Si está bien entre medias, no suele ser motivo de urgencias.</p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.bebe, 'Tu bebé')}<h2>¿Cambio la leche?</h2><p class="lead">Si los síntomas llevan poco tiempo, mejor no cambiarla de momento: lo normal es que se resuelvan pronto.</p><p class="lead">Para los cólicos, un probiótico (L. reuteri, sin receta) puede mejorar algo los síntomas.</p>${foot(i, n)}</div>`,
    (i, n) => `<div class="pad">${head(PAL.bebe, 'Tu bebé')}<h2>Que lo vean en persona si…</h2><ul><li>Vomita a menudo y mucha cantidad.</li><li>Está muy irritable y no consigues calmarlo.</li><li>Está decaído.</li><li>Tiene fiebre o diarrea intensa.</li></ul>${foot(i, n)}</div>`,
    cta(PAL.bebe, 'lucia', 'Lucía', 'Pediatra de 0 a 14 años'),
  ], caption: `Gases, cólicos y algún vómito en un bebé de pocos meses: ¿es normal?

Muchas veces sí: su sistema digestivo está madurando. Si está bien entre medias, no suele ser motivo de urgencias. Si los síntomas llevan poco tiempo, mejor no cambiar la leche de fórmula de momento.

Que lo vean en persona si vomita a menudo y mucha cantidad, está muy irritable y no se calma, está decaído, tiene fiebre o diarrea intensa.

Lo explica Lucía, pediatra. Pregúntale tu duda en hera-gine.com (enlace en la bio).

Información general: no sustituye la consulta. Con menos de 3 meses y fiebre, siempre a urgencias.

#colicos #gasesbebe #bebe #pediatra #lactanciaartificial #maternidad #crianza` },
  { slug: '05-quienes-somos', pal: 'hera', label: 'Hera', slides: [
    (i, n) => `<div class="pad">${head(PAL.hera, 'Hera')}<h1>No es un buscador. Es tu ginecólogo, tu matrona y el pediatra de tus hijos.</h1>${foot(i, n)}</div>`,
    ...[['gonzalo', 'Gonzalo Nozaleda', 'Ginecólogo · Hospital Gregorio Marañón', 'Regla, embarazo, fertilidad y menopausia.'], ['marina', 'Marina Fernández', 'Matrona · Atención primaria', 'Embarazo, parto, posparto y lactancia.'], ['lucia', 'Lucía Carrascón', 'Pediatra de 0 a 14 años · Hospital Gregorio Marañón', 'Fiebre, sueño, alimentación, piel y desarrollo.']].map(([k, name, role, what]) => (i, n) => `<div class="pad">${head(PAL.hera, 'El equipo')}<img src="${PH[k]}" style="width:100%;height:640px;object-fit:cover;object-position:center 22%;border-radius:36px;margin-top:40px"><h2 style="margin:40px 0 10px">${name}</h2><p class="lead" style="color:#45574C;margin:0 0 14px">${role}</p><p class="lead">${what}</p>${foot(i, n)}</div>`),
    (i, n) => `<div class="pad">${head(PAL.hera, 'Hera')}<h2>Cómo funciona</h2><div class="card"><div class="row"><b>Al momento</b><span>Pregunta en la web y te respondemos con nuestras guías. Gratis.</span></div><div class="row"><b>Por escrito</b><span>Tu profesional ve tu caso en menos de 24 h.</span></div><div class="row"><b>Acompañamiento</b><span>Tus dudas sin límite durante 3 meses.</span></div></div><div class="cta">hera-gine.com · enlace en la bio</div>${foot(i, n)}</div>`,
  ], caption: `No es un buscador. Es tu ginecólogo, tu matrona y el pediatra de tus hijos.

Gonzalo Nozaleda, ginecólogo (Hospital Gregorio Marañón)
Marina Fernández, matrona (atención primaria)
Lucía Carrascón, pediatra de 0 a 14 años (Hospital Gregorio Marañón)

Pregunta tu duda en hera-gine.com y te respondemos al momento, gratis. Si lo necesitas, tu profesional ve tu caso por escrito en menos de 24 h.

#saludfemenina #ginecologo #matrona #pediatra #embarazo #maternidad #menopausia` },
  { slug: '06-pregunta-al-momento', pal: 'hera', label: 'Hera', slides: [
    () => `<div class="pad">${head(PAL.hera, 'Hera')}<h2 style="margin:70px 0 50px">¿Tienes una duda de salud?</h2><div style="display:flex;flex-direction:column;gap:22px"><div class="bub u">¿Puedo comer jamón estando embarazada?</div><div class="bub a">Depende de si eres inmune a la toxoplasmosis. Si no lo eres, evita los curados crudos; el jamón de york sí puedes tomarlo.</div></div><p class="lead" style="margin-top:56px">Pregúntala y te respondemos <b>al momento</b>. Gratis y sin registro.</p><div class="cta">hera-gine.com · enlace en la bio</div><div class="foot"><img src="${LOGO}" style="height:60px"><span>Ginecólogo · matrona · pediatra</span></div></div>`,
  ], caption: `¿Tienes una duda de salud? Pregúntala y te respondemos al momento.

Embarazo, regla, posparto, tu bebé, tus hijos hasta los 14 años o la menopausia. Gratis y sin registro, con las guías de Gonzalo, Marina y Lucía. Y si lo necesitas, te pasamos con ellos.

hera-gine.com (enlace en la bio)

Respuesta automática: no es un diagnóstico. Si es urgente, llama al 112.

#saludfemenina #embarazo #maternidad #pediatra #menopausia #matrona` },
];

(async () => {
  // se genera en la carpeta desde la que se ejecuta, fuera del repo (no se publica en la web)
  const OUT = path.join(process.cwd(), 'hera-instagram'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
  const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const post of POSTS) {
    const dir = path.join(OUT, post.slug); fs.mkdirSync(dir);
    const n = post.slides.length;
    for (let i = 0; i < n; i++) {
      await pg.setContent(`<html><head>${FONT}<style>${css(PAL[post.pal])}</style></head><body>${post.slides[i](i + 1, n)}</body></html>`);
      await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(150);
      await pg.screenshot({ path: path.join(dir, `${String(i + 1).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 92 });
    }
    fs.writeFileSync(path.join(dir, 'texto.txt'), post.caption + '\n');
  }
  await br.close(); console.log(POSTS.map((p) => `${p.slug}: ${p.slides.length}`).join('\n'));
})();
