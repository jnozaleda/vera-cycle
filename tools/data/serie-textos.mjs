// Textos propios de los correos de acompañamiento gratis (28 nov, Noza: «dale a todo, incluye las 3 etapas»).
// Lo demás sale del contenido que ya usan la web y la app (semanas, posparto, bebé mes a mes).
// BORRADOR pendiente de revisión de bebé (Lucía y Marina). Menopausia aprobada (Noza, 28 nov): se envía desde ese día.

// Bebé, primeros 3 meses: un correo por semana o cada dos. w = semanas desde el parto (el resto del cuerpo sale de today.js)
export const BEBE_EARLY = [
  { w: 0, key: 'b1', subject: 'Tu primera semana con el bebé', title: 'La primera semana: conoceros', intro: 'Los primeros días son para descansar y conoceros. Es normal sentirse feliz y desbordada a la vez, y no saber todavía qué significa cada llanto.' },
  { w: 1, key: 'b2', subject: 'Semana 2: la leche, el peso y el cansancio', title: 'Semana 2: la leche, el peso y el cansancio', intro: 'Hacia los 10 a 14 días la mayoría de los bebés recuperan el peso con el que nacieron. Que moje pañales y haga cacas amarillas es la mejor señal de que come bien.' },
  { w: 2, key: 'b3', subject: 'Semana 3: cuidarte tú también', title: 'Semana 3: cuidarte tú también', intro: 'Tu cuerpo sigue recuperándose del parto. Duerme cuando duerma el bebé si puedes, come bien y acepta la ayuda que te ofrezcan.' },
  { w: 4, key: 'b4', subject: 'Un mes: lo que ya habéis aprendido', title: 'Un mes juntos', intro: 'Ya conoces mejor sus señales: cuándo tiene hambre, cuándo sueño, cuándo quiere brazos. Cada bebé tiene su ritmo y no hace falta compararlo con otros.' },
  { w: 6, key: 'b6', subject: 'Semana 6: el llanto y tu revisión', title: 'Semana 6: el llanto y tu revisión', intro: 'Entre las 6 y las 8 semanas el llanto suele llegar a su punto más alto, y suele ir mejorando hacia los 3 o 4 meses. También es el momento de tu revisión con la matrona.' },
  { w: 8, key: 'b8', subject: 'Dos meses: sonrisas y primeras vacunas', title: 'Dos meses: sonrisas y primeras vacunas', intro: 'Llegan las primeras sonrisas de verdad, cuando le hablas. Y las primeras vacunas del calendario: tu centro de salud te dará la cita.' },
  { w: 10, key: 'b10', subject: 'Semana 10: rutinas y sueño', title: 'Semana 10: rutinas y sueño', intro: 'Todavía duerme en tramos cortos, también de noche, y es normal. Pequeñas rutinas (baño, luz tenue, la misma canción) le ayudan a distinguir el día de la noche.' },
  { w: 12, key: 'b12', subject: 'Tres meses: más despierto, más vuestro', title: 'Tres meses: más despierto', intro: 'Sostiene mejor la cabeza, se mira las manos y «conversa» contigo con sonidos. A partir de ahora te escribiremos una vez al mes.' },
];

// Menopausia: 8 semanas, un tema por semana. La primera es la que elige al apuntarse.
export const MENO = [
  {
    key: 'sofocos', label: 'Sofocos', subject: 'Sofocos y sudores: por qué pasan y qué ayuda', title: 'Sofocos y sudores',
    intro: 'Los sofocos son el síntoma más frecuente de la menopausia: un calor repentino en la cara y el pecho, a veces con sudor y palpitaciones, que suele durar unos minutos.',
    items: ['Ropa por capas, un abanico o ventilador cerca y algo fresco para beber.', 'Algunas cosas los desencadenan: alcohol, café, picante, calor y estrés. Apuntar cuándo te dan ayuda a ver cuáles son los tuyos.', 'Hacer ejercicio con regularidad y no fumar ayudan.', 'Si te quitan el sueño o te cambian el día a día, hay tratamientos eficaces, con y sin hormonas.'],
    consulta: ['Sudores muy intensos por la noche con fiebre o pérdida de peso sin explicación.', 'Palpitaciones fuertes, dolor en el pecho o sensación de mareo.'],
  },
  {
    key: 'sueno', label: 'Sueño', subject: 'Dormir mal en la menopausia', title: 'Dormir mejor',
    intro: 'Muchas mujeres duermen peor en esta etapa: cuesta conciliar el sueño, te despiertas de madrugada o los sudores te desvelan.',
    items: ['Horarios parecidos cada día, también el fin de semana.', 'Habitación fresca y oscura, y ropa de cama ligera.', 'Menos pantallas, alcohol y cenas copiosas por la noche.', 'Si los sudores nocturnos te despiertan, tratarlos suele mejorar el sueño.'],
    consulta: ['Si roncas mucho o alguien nota que dejas de respirar mientras duermes.', 'Si llevas semanas durmiendo mal y te afecta durante el día.'],
  },
  {
    key: 'regla', label: 'Regla irregular', subject: 'La regla irregular: qué es normal', title: 'La regla irregular',
    intro: 'En los años antes de la menopausia los ciclos cambian: más cortos o más largos, meses sin regla y, a veces, sangrados más abundantes. La menopausia llega cuando pasan 12 meses seguidos sin regla.',
    items: ['Apunta las fechas y cómo es el sangrado: ayuda mucho en la consulta.', 'Mientras tengas reglas, aunque sean irregulares, puedes quedarte embarazada. Si no lo buscas, sigue con tu anticoncepción y pregunta cuándo dejarla.'],
    consulta: ['Cualquier sangrado después de 12 meses sin regla: consulta siempre.', 'Sangrados muy abundantes (empapas una compresa cada hora), entre reglas o después de las relaciones.'],
  },
  {
    key: 'animo', label: 'Ánimo', subject: 'Ánimo, nervios y cabeza en la menopausia', title: 'El ánimo y la cabeza',
    intro: 'Irritabilidad, ansiedad, tristeza o la sensación de que te cuesta concentrarte son frecuentes en esta etapa. No son imaginaciones tuyas: los cambios hormonales y el mal sueño influyen.',
    items: ['Moverte cada día, aunque sea caminar, mejora el ánimo y el sueño.', 'Hablarlo con alguien de confianza ayuda.', 'Cuidar el sueño y tratar los sofocos suele notarse también en el ánimo.'],
    consulta: ['Tristeza que dura más de 2 semanas o no disfrutar de nada.', 'Si alguna vez piensas en hacerte daño, pide ayuda ese mismo día (en España, el 024).'],
  },
  {
    key: 'huesos', label: 'Huesos y corazón', subject: 'Cuidar tus huesos y tu corazón', title: 'Huesos y corazón',
    intro: 'Tras la menopausia los huesos pierden densidad más deprisa y aumenta el riesgo del corazón. Lo que haces ahora cuenta para dentro de 20 años.',
    items: ['Calcio en la comida: lácteos, legumbres, frutos secos y verduras de hoja verde.', 'Vitamina D: un rato de sol al día y pescado azul.', 'Ejercicio de fuerza dos o tres veces por semana, y caminar.', 'Revisa tensión, colesterol y azúcar, y si fumas, este es buen momento para dejarlo.'],
    consulta: ['Si te has roto un hueso con un golpe pequeño o tienes antecedentes de osteoporosis en la familia.'],
  },
  {
    key: 'intimidad', label: 'Intimidad', subject: 'Sequedad, deseo y suelo pélvico', title: 'Intimidad y suelo pélvico',
    intro: 'La sequedad vaginal, las molestias en las relaciones o tener menos deseo son muy frecuentes y casi nunca se cuentan. Tienen solución.',
    items: ['Los lubricantes ayudan en el momento; los hidratantes vaginales, usados a diario, mejoran la sequedad.', 'Hay tratamientos locales muy eficaces: pregúntalos.', 'Las pérdidas de orina o la sensación de peso tienen tratamiento con fisioterapia de suelo pélvico.'],
    consulta: ['Dolor en las relaciones que no mejora, sangrado después de ellas o picor persistente.'],
  },
  {
    key: 'tratamientos', label: 'Tratamientos', subject: 'Tratamientos: con y sin hormonas', title: 'Los tratamientos',
    intro: 'No hace falta aguantar los síntomas si te cambian la vida. Hay opciones con y sin hormonas, y la mejor depende de ti.',
    items: ['La terapia hormonal es el tratamiento más eficaz para los sofocos. Si te conviene depende de tu edad, tu salud y tus antecedentes.', 'Hay alternativas sin hormonas para los sofocos y tratamientos locales para la sequedad.', 'Es una decisión que se toma con tu ginecólogo y se revisa cada cierto tiempo.'],
    consulta: ['Si tus síntomas te afectan y quieres saber qué opciones tienes en tu caso.'],
  },
  {
    key: 'revision', label: 'Revisión', subject: 'Qué revisar y qué preguntar en tu consulta', title: 'Tu revisión',
    intro: 'Último correo de la serie. Esta etapa es un buen momento para revisar tu salud y llevar tus preguntas a la consulta.',
    items: ['Los cribados de tu comunidad: mamografía y citología o prueba del virus del papiloma, según te toque.', 'Tensión, colesterol, azúcar y, si te lo indican, densidad de los huesos.', 'Lleva apuntado: tus síntomas, desde cuándo, cómo son tus reglas y qué has probado.'],
    consulta: ['Cualquier bulto en el pecho, sangrado después de 12 meses sin regla o un síntoma nuevo que no se va.'],
  },
];

// Buscando embarazo (29 nov, Noza: «dale caña y Gonzalo revisa luego»). 8 temas, uno por semana, empezando por el que elige.
// BORRADOR: información general, pendiente de revisión de Gonzalo antes de activar los envíos (SERIES).
export const FERT = [
  {
    key: 'empezar', label: 'Antes de empezar', subject: 'Antes de buscar el embarazo: lo que conviene hacer', title: 'Antes de empezar',
    intro: 'Unos meses antes de buscar el embarazo es buen momento para preparar el cuerpo y revisar algunas cosas con tu médico.',
    items: ['Empieza a tomar ácido fólico al menos un mes antes de buscarlo y sigue durante los primeros meses del embarazo.', 'Revisa con tu médico si tienes las vacunas al día (rubéola y varicela, sobre todo) y la citología o la prueba del virus del papiloma, según te toque.', 'Si tomas alguna medicación habitual, pregunta si es compatible con el embarazo antes de dejarla o cambiarla.', 'Dejar el tabaco y el alcohol ayuda a los dos: a ti y a tu pareja.'],
    consulta: ['Si tienes una enfermedad crónica (tiroides, diabetes, epilepsia, hipertensión…) o tomas medicación a diario: conviene revisarlo antes de buscar el embarazo.'],
  },
  {
    key: 'fertiles', label: 'Días fértiles', subject: 'Tus días fértiles: cuándo es más probable', title: 'Tus días fértiles',
    intro: 'Cada ciclo hay unos 6 días en los que es posible quedarse embarazada: los 5 días antes de la ovulación y el mismo día de la ovulación.',
    items: ['La ovulación suele ser unos 14 días antes de la siguiente regla. En un ciclo de 28 días, hacia el día 14; en ciclos más largos o más cortos, cambia.', 'Tener relaciones cada uno o dos días durante esos días es lo que más ayuda. No hace falta acertar el día exacto.', 'Señales que ayudan: el flujo se vuelve más abundante, transparente y elástico, como clara de huevo. Los test de ovulación de farmacia también sirven.', 'La calculadora de ovulación de Hera te da una idea según la duración de tu ciclo.'],
    consulta: ['Si tus ciclos duran menos de 21 días o más de 35, o cambian mucho de un mes a otro: puede que no ovules todos los meses.'],
  },
  {
    key: 'tiempo', label: 'Me está costando', subject: '¿Cuánto se tarda en quedarse embarazada?', title: 'Cuánto se tarda',
    intro: 'Es muy normal no conseguirlo en los primeros meses. Incluso en parejas sin ningún problema, la probabilidad en cada ciclo es de alrededor de 1 de cada 4 o 5.',
    items: ['La mayoría de las parejas lo consigue durante el primer año de búsqueda.', 'Con la edad, sobre todo a partir de los 35, la probabilidad en cada ciclo baja y conviene no esperar tanto para consultar.', 'Apuntar la fecha de cada regla y cuánto duran tus ciclos te ayudará mucho si luego consultas.'],
    consulta: ['Si tienes menos de 35 años y llevas un año buscándolo sin conseguirlo.', 'Si tienes 35 o más y llevas seis meses.', 'Antes, si tienes más de 40 años o sabes que tienes algún problema que puede afectar.'],
  },
  {
    key: 'cuando', label: 'Cuándo consultar', subject: 'Cuándo no esperar para consultar', title: 'Cuándo no esperar',
    intro: 'A veces conviene consultar antes de que pase el tiempo habitual, porque hay algo que puede estar influyendo.',
    items: ['Reglas muy irregulares o que no vienen.', 'Dolor fuerte con la regla o con las relaciones.', 'Diagnóstico de ovario poliquístico o de endometriosis, o una operación previa en el útero, los ovarios o las trompas.', 'Dos o más abortos seguidos.', 'Tratamientos previos de cáncer, en ti o en tu pareja, o un problema conocido en tu pareja.'],
    consulta: ['Si te ves en alguno de estos casos, cuéntaselo a tu ginecólogo sin esperar al año de búsqueda.'],
  },
  {
    key: 'pruebas', label: 'Pruebas', subject: 'Qué pruebas se hacen cuando cuesta', title: 'Las pruebas',
    intro: 'Cuando cuesta, se estudia a los dos a la vez. Las primeras pruebas son sencillas y orientan mucho.',
    items: ['A ella: una analítica con hormonas (entre ellas, la que da una idea de la reserva de óvulos), una ecografía y, según el caso, una prueba para ver si las trompas están bien.', 'A él: un seminograma, un análisis del semen sencillo y que no duele.', 'Lleva apuntado: cuánto tiempo lleváis buscando, cómo son tus ciclos, si has estado embarazada antes y la medicación que tomáis.'],
    consulta: ['Si ya tienes resultados y no sabes qué significan, puedes enviárselos a Gonzalo.'],
  },
  {
    key: 'el', label: 'Él también cuenta', subject: 'Él también cuenta', title: 'Él también cuenta',
    intro: 'Las dificultades para conseguir el embarazo pueden venir de ella, de él o de los dos. Por eso se estudia a los dos desde el principio.',
    items: ['El tabaco, el alcohol, el exceso de peso y algunos suplementos para ganar músculo (anabolizantes) empeoran la calidad del semen.', 'El calor continuado en la zona también influye: saunas muy frecuentes o el portátil sobre las piernas durante horas.', 'Los espermatozoides tardan unos tres meses en formarse: lo que se cambia hoy se nota a los tres meses.'],
    consulta: ['Si él ha tenido una operación en la zona, una infección, un testículo que no bajó de pequeño o tratamientos de cáncer: conviene que lo comente pronto.'],
  },
  {
    key: 'habitos', label: 'Hábitos', subject: 'Lo que sí ayuda (y lo que no hace falta)', title: 'Lo que ayuda',
    intro: 'No hay trucos mágicos, pero algunos hábitos sí ayudan a los dos.',
    items: ['Un peso saludable: tanto el exceso como la falta de peso pueden alterar la ovulación.', 'No fumar, evitar el alcohol y tomar el café con moderación.', 'Moverse a diario, sin entrenamientos extremos.', 'No hace falta levantar las piernas ni ninguna postura especial después de las relaciones.', 'Algunos lubricantes dificultan el paso de los espermatozoides: si los usas, mejor uno pensado para buscar embarazo.'],
    consulta: ['Si te cuesta mantener un peso saludable o tienes reglas muy irregulares, tu ginecólogo puede ayudarte a ver por qué.'],
  },
  {
    key: 'emocional', label: 'Cuando cuesta', subject: 'Cuando la búsqueda se hace larga', title: 'Cuando se hace largo',
    intro: 'Último correo de la serie. Buscar un embarazo que no llega cansa, y es normal sentir ansiedad, tristeza o frustración cada vez que viene la regla.',
    items: ['Hablad en pareja de cómo os sentís y de hasta dónde queréis llegar.', 'Intentad que las relaciones no se conviertan solo en una tarea con calendario.', 'Pedir ayuda pronto no es rendirse: ahorra tiempo y quita incertidumbre.', 'Si lo necesitas, el apoyo de un psicólogo también forma parte del cuidado.'],
    consulta: ['Si la ansiedad o la tristeza no te dejan llevar tu día a día, coméntalo con tu médico.'],
  },
];
