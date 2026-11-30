// Iconos y nombres de etapas compartidos por la portada (index.html) y /etapas/ (tools/build-etapas.mjs).
// Noza, 30 nov: «Quiero que los iconos de etapas coincidan con los de la portada». Una sola fuente evita
// que una página se quede con un dibujo distinto. Son iconos de línea, sin emojis ni rellenos.
const ic = (paths) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const ICONOS = {
  ciclo: ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/><circle cx="12" cy="15" r="1.5"/>'),
  fertilidad: ic('<path d="M20 8.5c0 4.5-8 10-8 10s-8-5.5-8-10a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8Z"/>'),
  embarazo: ic('<circle cx="12" cy="5" r="2.5"/><path d="M12 8v6M12 9c-2.5 0-4 2-4 4.5V20M12 14c3 0 5 2 5 6"/>'),
  bebe: ic('<circle cx="9" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 9h13l-1 6H7M9 9V6a3 3 0 0 1 6 0v3"/>'),
  menopausia: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>'),
  guias: ic('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>'),
  calculadoras: ic('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>'),
};

export const ETAPAS = [
  { slug: 'ciclo', href: '/ciclo/', name: 'Regla y ciclo', sub: 'Fases, retrasos y dolor' },
  { slug: 'fertilidad', href: '/fertilidad/', name: 'Buscando embarazo', sub: 'Días fértiles y primeros pasos' },
  { slug: 'embarazo', href: '/embarazo/', name: 'Embarazo', sub: 'Semana a semana' },
  { slug: 'bebe', href: '/bebe/', name: 'Posparto y bebé', sub: 'Mes a mes' },
  { slug: 'menopausia', href: '/menopausia/', name: 'Menopausia', sub: 'Síntomas y cuestionario' },
];

export const HERRAMIENTAS = [
  { slug: 'guias', href: '/guias/', name: 'Guías', sub: 'Regla, lactancia, sueño, menopausia y más' },
  { slug: 'calculadoras', href: '/calculadoras/', name: 'Calculadoras', sub: 'Ovulación, fecha de parto y peso' },
];
