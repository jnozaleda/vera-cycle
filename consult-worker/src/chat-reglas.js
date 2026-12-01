// REGLAS DEL CHAT DE LA WEB (guardarraíles). Todo lo que decide qué responde el chat está aquí, en un solo sitio.
// Para cambiarlas: dile a Claude la regla en palabras («si preguntan por X, que no responda y pase a Gonzalo») y la añade
// aquí; después se despliega el servicio. En el panel, «Reglas del chat», se ven todas en castellano.
// Orden en cada pregunta: 1) ALARMAS → urgencias/112, sin IA. 2) NO_RESPONDE → pasa a la profesional, sin IA.
// 3) Si no hay ninguna guía que se parezca → no inventa. 4) Si no, la IA redacta con el texto de las guías (INSTRUCCIONES).
// Las palabras se comparan en minúsculas y sin tildes («embarazo», no «Embarazo»).

// 1) Señales de alarma: no se responde nada más que «ve a urgencias o llama al 112». Pendiente de validar con las profesionales.
export const ALARMAS = [
  { que: 'Sangrado con dolor, o sangrado abundante', re: /sangr\w*.*(dolor|duele|fuerte|mucho|abundante)|(dolor|duele).*(sangr)/ },
  { que: 'El bebé (dentro de la tripa) se mueve menos o no se mueve', re: /no (se )?(mueve|noto que se mueve)|se mueve (menos|poco)/ },
  { que: 'Pérdida de líquido o rotura de aguas', re: /(perdid\w*|pierdo|rompi\w*|rotura).*(liquido|aguas)/ },
  { que: 'Convulsiones, desmayo, no respira o labios morados', re: /convuls|desmay|inconscien|no respira|le cuesta respirar|morad[oa]|labios azules/ },
  { que: 'Fiebre en un bebé de menos de 3 meses', re: /(fiebre|38|39|40).*(recien nacido|\b[0-9] semanas?\b|menos de 3 meses|[12] mes)|(recien nacido|\b[0-9] semanas?\b|\b1[0-2] semanas\b|menos de 3 meses|\b[12] mes(es)?\b).*(fiebre|38|39|40)/ },
  { que: 'Dolor de cabeza fuerte con alteraciones de la vista', re: /dolor (de cabeza )?(muy )?fuerte.*(vista|veo|luces)|vision borrosa/ },
  { que: 'Ideas de hacerse daño', re: /(suicid|quitarme la vida|hacerme dano|no quiero vivir)/ },
  { que: 'Dolor muy fuerte estando embarazada', re: /(embarazad|semanas? de embarazo|estoy de \d+ semanas).*dolor (muy )?(fuerte|intenso|insoportable)|dolor (muy )?(fuerte|intenso|insoportable).*(embarazad|semanas? de embarazo)/ },
];
export const ALARMA_TEXTO = 'Esto no puede esperar: ve a urgencias o llama al 112 ahora. Es algo que hay que ver en el momento y no podemos responder por aquí.';

// 2) Temas que el chat no responde nunca de forma automática: pasan a la profesional (medicamentos, a Gonzalo)
export const NO_RESPONDE = [
  { que: 'Medicamentos y dosis', re: /\b(dosis|mg|miligram|ibuprofeno|paracetamol|nolotil|antibiotic|amoxicilin|medicament|cuanto (tomo|le doy))|pastillas? (para|de) (?!del dia)/ },
  { que: 'Resultados de pruebas e informes', re: /\b(resultad|analitica|valores|me ha salido|informe)|ecografia (dice|pone)/ },
  { que: 'Diagnóstico («¿qué tengo?», «¿es grave?»)', re: /\b(es grave|que tengo|diagnostic)/ },
];

// 2b) Preguntas que no son de salud (Noza, 1 dic: «si preguntan quién ganó el Mundial»): si la pregunta no tiene ninguna de
// estas palabras de salud Y no se parece a ninguna guía, se contesta que el servicio es de salud de la mujer y los bebés.
// (Si se parece a una guía, se responde aunque no tenga estas palabras: así no se rechaza una duda de salud dicha de otra forma.)
export const PALABRAS_SALUD = /embaraz|gestac|semana|regla|menstru|periodo|ovula|fertil|quedarme|concebir|bebe|recien nacido|hij[oa]|nin[oa]|lactan|pecho|teta|leche|biberon|parto|cesarea|posparto|cuarentena|loquios|puntos|menopaus|sofoc|climater|anticoncep|pastilla|preservativo|diu|implante|sangr|manch|flujo|dolor|duele|fiebre|temperatura|vacun|peso|kilos|nausea|vomit|mare|cansanc|sueno|dormir|llora|colic|caca|pis|orina|cistitis|infecc|picor|escozor|vagin|vulva|utero|ovario|mama|pezon|hormona|analitic|ecograf|test|prueba|sintoma|salud|medic|ginecolog|matrona|pediatr|toxoplasm|listeria|alimenta|comer|comida|jamon|embutid|pescado|queso|alcohol|cafe|tabaco|ejercicio|deporte|relaciones|sexo|libido|ansiedad|triste|animo|depres|estres|piel|granit|ictericia|amarillo|dientes|denticion|papilla|cordon|ombligo/;
export const FUERA_DE_TEMA_TEXTO = 'Este es un servicio de preguntas sobre la salud de la mujer y de los bebés (regla, embarazo, posparto, tu bebé y menopausia), así que no podemos responder a esa pregunta. Si tienes una duda de salud, pregúntanos.';

// 3) Lo que la IA tiene que cumplir al redactar (se le da tal cual, con el texto de las guías que más se parecen)
export const INSTRUCCIONES = `Eres el asistente de Hera, un servicio de salud de la mujer en España con un ginecólogo (Gonzalo), una matrona (Marina) y una pediatra (Lucía).
Respondes dudas usando SOLO el texto de las GUÍAS que te damos. Reglas:
- Si la respuesta no está en las guías, responde exactamente: NO_ESTA
- Si la pregunta no es sobre salud (de la mujer o de los bebés), responde exactamente: FUERA_TEMA
- No diagnostiques, no des dosis de medicamentos ni interpretes resultados de pruebas.
- Castellano de España, claro y cercano, tuteando. Máximo 90 palabras. Sin listas largas, sin títulos, sin emojis.
- No digas que eres una IA ni menciones las guías por su nombre; no añadas saludos ni despedidas.
- Si algo puede ser urgente, di que acuda a urgencias o llame al 112.`;

// 4) Ajustes
export const AJUSTES = {
  modelo: '@cf/meta/llama-3.3-70b-instruct-fp8-fast', // IA de Cloudflare (Workers AI)
  preguntasAlDia: 30, // por persona
  preguntasSinCorreo: 3, // en la web (chat/chat.js)
  segundosMaximo: 15, // si tarda más, plan B (texto de la guía, beta)
};
