// Iconos de etapas compartidos: selector «¿En qué etapa estás?» de la portada, lista «Para cada etapa»
// y /etapas/. Noza, 30 nov: «Esos son los iconos que me gustan, y quiero que repliques en el resto de
// partes de la web donde hablamos de etapas». Una sola fuente para que sean idénticos byte a byte.
// Los cuatro primeros son los del selector de la portada, copiados sin cambiar ni un trazo.
const ic = (paths) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths}"/></svg>`;

export const ICONOS = {
  embarazo: ic('M12 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM9 21v-5l-1-4a4 4 0 0 1 4-4c2.5 0 4.5 2 4.5 4.5S14.5 17 12.5 17H12v4'),
  bebe: ic('M12 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM9.5 8.5h.01M14.5 8.5h.01M10 11c.6.6 1.3.9 2 .9s1.4-.3 2-.9M6 20c1.2-2.5 3.4-4 6-4s4.8 1.5 6 4'),
  menopausia: ic('M12 3v3M12 18v3M4.2 7.5l2.6 1.5M17.2 15l2.6 1.5M4.2 16.5l2.6-1.5M17.2 9l2.6-1.5M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'),
  fertilidad: ic('M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10zM9.5 11.5h.01M14.5 11.5h.01M10 14c.6.6 1.3.9 2 .9s1.4-.3 2-.9'),
  // Estos tres no están en el selector: mismo trazo, dibujo propio
  ciclo: ic('M7 3v4M17 3v4M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 10h18M12 14v4M10 16h4'),
  guias: ic('M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5'),
  pediatria: ic('M12 3.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 21v-5.5L6 12.5M16 21v-5.5l2-3M8.5 11.5h7l.5 4h-8z'),
  ninos: ic('M12 3.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 21v-5.5L6 12.5M16 21v-5.5l2-3M8.5 11.5h7l.5 4h-8z'),
  calculadoras: ic('M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 7h8M8 12h2M14 12h2M8 16h2M14 16h2'),
};

// Opciones del selector de la portada (textos y orden exactos, Noza no los cambió)
export const SELECTOR = [
  { slug: 'embarazo', name: 'Embarazo', sub: 'Semana a semana' },
  { slug: 'bebe', name: 'Bebé', sub: 'El primer año' },
  { slug: 'menopausia', name: 'Menopausia', sub: '8 semanas, 8 temas' },
  { slug: 'fertilidad', name: 'Buscando embarazo', sub: '8 semanas, 8 temas' },
  { slug: 'ninos', name: 'Niños', sub: 'De 1 a 14 años' },
];

export const ETAPAS = [
  { slug: 'ciclo', href: '/ciclo/', name: 'Regla y ciclo', sub: 'Fases, retrasos y dolor' },
  { slug: 'fertilidad', href: '/fertilidad/', name: 'Buscando embarazo', sub: 'Días fértiles y primeros pasos' },
  { slug: 'embarazo', href: '/embarazo/', name: 'Embarazo', sub: 'Semana a semana' },
  { slug: 'bebe', href: '/bebe/', name: 'Posparto y bebé', sub: 'Mes a mes' },
  { slug: 'pediatria', href: '/pediatria/', name: 'Niños', sub: 'Pregunta a la pediatra, hasta los 14 años' },
  { slug: 'menopausia', href: '/menopausia/', name: 'Menopausia', sub: 'Síntomas y cuestionario' },
];

export const HERRAMIENTAS = [
  { slug: 'guias', href: '/guias/', name: 'Guías', sub: 'Regla, lactancia, sueño, menopausia y más' },
  { slug: 'calculadoras', href: '/calculadoras/', name: 'Calculadoras', sub: 'Ovulación, fecha de parto y peso' },
];
