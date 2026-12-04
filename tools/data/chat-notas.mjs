// Notas de las profesionales para el chat de la web (4 dic). Salen de respuestas reales que han dado ellas, escritas en general
// y sin datos de ninguna persona. El chat las usa como si fueran una guía más (tools/build-guias.mjs → chat-index.js).
// Para añadir una: copia el formato; «quien» es la profesional que la validó.
export const NOTAS = [
  {
    slug: 'nota-vomitos-gases-lactante', quien: 'Lucía, pediatra (4 dic)', pro: 'pediatra', group: 'Bebé',
    title: 'Gases, molestias de tripa y algún vómito en un bebé de pocos meses',
    text: 'En los primeros meses es frecuente que el bebé tenga gases, molestias de tripa, eructos con algo de leche y algún vómito suelto, también amarillento: el sistema digestivo está madurando y suelen ser cólicos o molestias pasajeras. Si el bebé está bien entre medias, no suele ser motivo de urgencias. '
      + 'Si los síntomas llevan poco tiempo, no conviene cambiar la leche de fórmula de momento: lo normal es que se resuelvan pronto. Para los cólicos se puede probar un probiótico (L. reuteri), que se compra sin receta y puede mejorar algo los síntomas, aunque no los hace desaparecer del todo. '
      + 'Señales de alarma para que lo valoren en persona: vómitos frecuentes y abundantes, irritabilidad marcada que no consigues calmar, decaimiento, fiebre o diarrea intensa. Lo que hay que hacer depende también de la edad del bebé: con menos de 3 meses y fiebre, siempre a urgencias.',
    qa: [['¿Hay que cambiar la leche de fórmula si tiene gases o vomita?', 'Si los síntomas llevan poco tiempo, mejor no cambiarla de momento; coméntalo con su pediatra si siguen.'], ['¿Un vómito amarillo es grave?', 'Un vómito suelto, también amarillento, suele ser leche y jugos digestivos; lo importante es cómo está el bebé y si aparecen señales de alarma.']],
  },
];
