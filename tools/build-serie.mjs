// Genera consult-worker/src/serie-data.js: el contenido de los correos de acompañamiento gratis (28 nov).
// Embarazo (semanas 4 a 40 y un correo final), bebé (8 correos los primeros 3 meses y uno al mes hasta el año) y menopausia
// (8 temas). Sale del mismo contenido que la web y la app, más tools/data/serie-textos.mjs.
// Uso: node tools/build-serie.mjs (después, desplegar el servicio). Todo es BORRADOR pendiente de revisión clínica.
import { writeFileSync } from 'node:fs';
import { babyCompare, babyWeek } from '../app/js/baby.js';
import { pregnancyNormal, pregnancyFaqs, postpartumNormal, postpartumBabyNormal, postpartumFaqs } from '../app/js/today.js';
import { PREGNANCY_TIMELINE } from '../app/js/pregnancy.js';
import { MONTHS } from './data/bebe-meses.mjs';
import { BEBE_EARLY, MENO, FERT, NINOS } from './data/serie-textos.mjs';

const clean = (t) => t.replace(/\s*Hay que ir en ayunas\./g, '');
const num = (n) => String(n).replace('.', ',');
const size = (b) => (b.g >= 1000 ? `${num(Math.round(b.g / 100) / 10)} kg` : b.g >= 1 ? `${b.g} g` : 'menos de 1 g');
const faq = (list, i) => (list.length ? { q: list[i % list.length].q, a: list[i % list.length].short } : null);
const PRUEBA = /ecograf|cribado|O'Sullivan/i;

// Embarazo: una entrada por semana. «toca» = lo que empieza esa semana; «tocaAll» = lo que está en marcha (para el primer correo)
const embarazo = [];
for (let w = 4; w <= 40; w++) {
  const b = babyWeek(w);
  const range = PREGNANCY_TIMELINE.filter((x) => !x.rh && w >= x.from && w <= x.to).map((x) => ({ t: x.title, p: clean(x.text), from: x.from }));
  const toca = range.filter((x) => x.from === w).map(({ t, p }) => ({ t, p }));
  const first = toca[0];
  embarazo.push({
    key: `s${w}`, w,
    subject: first ? `Semana ${w}: ${first.t.replace(/^./, (c) => c.toLowerCase()).replace(/^test/, 'el test').replace(/^ecograf/, 'la ecograf').replace(/^vacuna/, 'la vacuna').replace(/^primera/, 'tu primera')}` : `Semana ${w}: tu bebé, como ${babyCompare(w).name}`,
    title: `Semana ${w} de embarazo`, intro: clean(b.text),
    stats: [[`${num(b.cm)} cm`, b.measure.toLowerCase()], [size(b), 'peso aproximado'], [babyCompare(w).name.replace(/^un[a]? /, '').replace(/^./, (c) => c.toUpperCase()), 'de tamaño']],
    blocks: [{ h: 'Lo normal estas semanas', items: pregnancyNormal(w) }],
    toca, tocaAll: range.map(({ t, p }) => ({ t, p })),
    faq: faq(pregnancyFaqs(w, { rh: 'pos' }), w),
    offer: toca.some((x) => PRUEBA.test(x.t)) ? 'gineco' : w === 28 || w === 32 ? 'plan' : w === 35 ? 'parto' : 'matrona',
    page: `https://hera-gine.com/embarazo/semana-${w}/`,
  });
}
embarazo.push({
  key: 's41', w: 41, subject: 'Ya casi: lo que viene después del parto', title: 'La recta final',
  intro: 'Estás en las últimas semanas. Cuando nazca tu bebé, podemos seguir contigo: un correo a la semana los primeros 3 meses y luego uno al mes, con Lucía, pediatra, y Marina, matrona.',
  blocks: [{ h: 'Cuándo ir al hospital', items: ['Si rompes aguas, aunque no tengas contracciones.', 'Contracciones regulares y dolorosas cada 5 minutos durante una hora (si es tu primer parto).', 'Si sangras, tienes un dolor fuerte que no cede o notas que el bebé se mueve menos.'] }],
  offer: 'bebe', page: 'https://hera-gine.com/guias/cuando-ir-al-hospital-de-parto/',
});

// Bebé: 8 correos los primeros 3 meses (day = días desde el parto) y uno al mes de los 4 a los 12 meses
const bebe = BEBE_EARLY.map((e, i) => ({
  key: e.key, day: e.w * 7, subject: e.subject, title: e.title, intro: e.intro,
  blocks: [{ h: 'Tu bebé', items: postpartumBabyNormal(e.w) }, { h: 'Y tú', items: postpartumNormal(e.w) }],
  faq: faq(postpartumFaqs(e.w, 'baby'), i),
  offer: e.key === 'b6' ? 'plan' : e.key === 'b2' ? 'matrona' : 'pediatra',
  page: 'https://hera-gine.com/bebe/mes-1/',
}));
for (let m = 4; m <= 12; m++) {
  const d = MONTHS[m];
  bebe.push({
    key: `m${m}`, day: Math.round(m * 30.44), subject: m === 12 ? 'Su primer año' : `Tu bebé a los ${m} meses`, title: m === 12 ? 'Su primer año' : `Tu bebé a los ${m} meses`,
    intro: m === 12 ? 'Ha pasado un año. Este es el último correo de la serie: gracias por dejarnos acompañaros.' : 'Cada bebé tiene su ritmo: las edades son orientativas y con mucho margen.',
    stats: [[`${num(d.kg[0])}–${num(d.kg[1])} kg`, 'peso medio (niñas–niños)'], [`${num(d.cm[0])}–${num(d.cm[1])} cm`, 'longitud media']],
    blocks: [{ h: 'Qué hace', items: d.hace }, { h: 'Comer y dormir', items: d.come }, { h: 'Lo que toca', items: d.toca.map(([t, p]) => `${t}: ${p}`) }, { h: 'Cuándo consultar', items: d.consulta }],
    offer: m === 4 ? 'plan' : 'pediatra', page: `https://hera-gine.com/bebe/mes-${m}/`,
  });
}

// Menopausia: 8 temas; el orden lo decide el tema que elige al apuntarse
const menopausia = MENO.map((t) => ({
  key: t.key, label: t.label, subject: t.subject, title: t.title, intro: t.intro,
  blocks: [{ h: 'Qué ayuda', items: t.items }, { h: 'Cuándo consultar', items: t.consulta }],
  offer: t.key === 'tratamientos' ? 'plan' : 'gineco', page: 'https://hera-gine.com/menopausia/',
}));

// Buscando embarazo: 8 temas; el orden lo decide el tema que elige al apuntarse (como menopausia)
const fertilidad = FERT.map((t) => ({
  key: t.key, label: t.label, subject: t.subject, title: t.title, intro: t.intro,
  blocks: [{ h: 'Qué ayuda', items: t.items }, { h: 'Cuándo consultar', items: t.consulta }],
  offer: t.key === 'tiempo' || t.key === 'emocional' ? 'plan' : 'gineco', page: 'https://hera-gine.com/fertilidad/',
}));

// Niños de 1 a 14 años (BORRADOR, sin activar): 4 edades × 6 temas; recibe los de la edad que elige, uno por semana
const ninos = NINOS.map((t, i) => ({
  key: t.key, band: t.band, label: t.label, subject: t.subject, title: t.title, intro: t.intro,
  blocks: [{ h: 'Qué ayuda', items: t.items }, { h: 'Cuándo consultar', items: t.consulta }],
  offer: i % 6 === 5 ? 'plan' : 'pediatra', page: 'https://hera-gine.com/pediatria/',
}));

const out = `// GENERADO por tools/build-serie.mjs: no editar a mano. Contenido de los correos de acompañamiento gratis (BORRADOR).
export const SERIE = ${JSON.stringify({ embarazo, bebe, menopausia, fertilidad, ninos })};
`;
writeFileSync('consult-worker/src/serie-data.js', out);
console.log(`serie: ${embarazo.length} embarazo, ${bebe.length} bebé, ${menopausia.length} menopausia, ${fertilidad.length} buscando embarazo, ${ninos.length} niños`);
