import { criteria } from './innterconecta-step-model.js?v=20261126-3';

const earlyMonitoring = ['CDTI · informe de monitorización, tabla 2', 'https://www.cdti.es/sites/default/files/2023-05/33769_83832019115053.cleaned_compressed.pdf#page=15'];

export const editionParticipation = [
  {
    year: '2011', submitted: 196, approved: 57,
    regions: [['Andalucía', 105, 31], ['Galicia', 91, 26]],
    note: 'El informe de monitorización recoge 57 aprobados. La publicación inicial recogía 58. Las 139 solicitudes restantes carecen de desglose por resultado.',
    sources: [
      ['CDTI · solicitudes de 2011', 'https://www.cdti.es/sites/default/files/2023-05/7921_4104102012123517_compressed.pdf#page=15'],
      earlyMonitoring,
    ],
  },
  {
    year: '2013', submitted: 251, approved: 132,
    regions: [['Andalucía', 100, 41], ['Extremadura', 32, 12], ['Galicia', 119, 79]],
    note: 'Las 119 solicitudes restantes carecen de desglose por resultado.',
    sources: [
      ['CDTI · solicitudes de 2013', 'https://www.cdti.es/sites/default/files/2023-05/9_40007_225225201412403_compressed.pdf#page=7'],
      earlyMonitoring,
      ['Agencia IDEA · Andalucía', 'https://www.famp.es/export/sites/famp/.galleries/documentos-europa2020/DOC-1.3.pdf#page=92'],
      ['Eurocarne · datos CDTI de Extremadura', 'https://eurocarne.com/noticias/codigo/26311'],
      ['Estudio con datos del CDTI · Galicia', 'https://dialnet.unirioja.es/descarga/articulo/7990246.pdf#page=6'],
    ],
  },
  {
    year: '2015', submitted: 400, approved: 131,
    note: '780,28 M€ solicitados y 1.033 empresas distintas. Las 131 concesiones incluyen 125 del BOE y seis de Datos Abiertos CDTI. Las 269 solicitudes restantes carecen de desglose por resultado.',
    sources: [
      ['CDTI · ficha de la convocatoria', 'https://www.cdti.es/ayudas/feder-innterconecta-2015'],
      ['CDTI · propuestas presentadas', 'https://www.cdti.es/sites/default/files/2023-05/propuestas_presentadas_2015.pdf#page=1'],
      ['CDTI · proyectos aprobados', 'https://www.cdti.es/sites/default/files/2023-10/informe_de_monitorizacion_interconecta_2015.pdf#page=11'],
      ['Hacienda · importe de las concesiones posteriores', 'https://www.dgfc.sepg.hacienda.gob.es/sitios/dgfc/es-ES/ipr/fcp1420/gs/feder/cs/Documents/Informe_Ejecucion_POCINT_anualidades_2014-2015.pdf#page=87'],
    ],
  },
  {
    year: '2016', submitted: 295, approved: 64,
    note: '480,72 M€ solicitados y 762 empresas distintas. La resolución identifica las 295 solicitudes, incluidas 221 denegadas y 10 desistidas.',
    sources: [
      ['CDTI · ficha de la convocatoria', 'https://www.cdti.es/ayudas/feder-innterconecta-2016'],
      ['CDTI · propuestas presentadas', 'https://www.cdti.es/sites/default/files/2023-05/Propuestas%20presentadas%202016.pdf#page=1'],
      ['CDTI · resolución definitiva', 'https://www.cdti.es/sites/default/files/2023-05/2016_Resoluci%C3%B3n%20definitiva%20ITC%202016.pdf'],
      ['CDTI · informe anual', 'https://www.cdti.es/sites/default/files/2023-05/10_41041_162162201891844_compressed.pdf#page=22'],
    ],
  },
  {
    year: '2018', submitted: 187, approved: 67,
    note: 'Solicitudes según una fuente sectorial. Las concesiones y desestimaciones proceden de las resoluciones del CDTI.',
    estimated: true,
    sources: [
      ['AROSA I+D · solicitudes', 'https://arosaicdotcom.wordpress.com/2018/10/23/evaluacion-cdti-convocatoria-feder-interconecta-2018/'],
      ['CDTI · ficha y resoluciones', 'https://www.cdti.es/ayudas/feder-innterconecta-2018'],
      ['CDTI · listado de desestimados del 28/12/2018', 'https://www.cdti.es/sites/default/files/2023-05/2018_resolucion_definitiva_desestimados.pdf'],
    ],
  },
  {
    year: '2025', submitted: 318, approved: 100,
    note: 'La resolución de junio recoge 267 expedientes. El CDTI publicó además resoluciones de desistimiento y exclusión.',
    sources: [
      ['CDTI · 318 solicitudes', 'https://www.cdti.es/sites/default/files/2026-03/resolucion_de_modificacion_de_convocatoria_y_ampliacion_de_presupuesto.pdf#page=1'],
      ['CDTI · 100 proyectos aprobados', 'https://www.cdti.es/noticias/cdti-innovacion-feder-resolucion-innterconecta-step-2025-147-millones'],
      ['CDTI · resoluciones de la edición', 'https://www.cdti.es/ayudas/innterconecta-step-2025'],
    ],
  },
  {
    year: '2026',
    note: 'Plazo de solicitud hasta el 23 de diciembre de 2026 a las 12:00. Totales pendientes de publicación.',
    sources: [['CDTI · convocatoria 2026', 'https://www.cdti.es/ayudas/innterconecta-step-2026']],
  },
];

const oldScores = [
  ['Encaje con los objetivos del programa', 5],
  ['Valoración del consorcio', 15],
  ['Excelencia científico-técnica y viabilidad', 25],
  ['Capacidad económico-financiera', 10],
  ['Mercado potencial', 15],
  ['Impacto socioeconómico', 20],
  ['Internacionalización', 10],
];
const impactSource = ['CDTI · evaluación de impacto de 2011 y 2013', 'https://www.cdti.es/sites/default/files/2023-05/33769_83832019115053.cleaned_compressed.pdf#page=10'];
const historicalImpact = ['Evaluación posterior', 'El CDTI estudió 179 proyectos de las primeras convocatorias de 2011 y 2013 en conjunto. El informe recoge 922 puestos de I+D creados y 224 nuevos contratos comerciales para el conjunto estudiado.'];
export const stepGuidance = ['Comisión Europea · orientación sobre STEP, apartado 3', 'https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX%3A52024XC03209'];
export const stepCritical = 'La tecnología debe aportar un elemento innovador, emergente o de vanguardia con potencial económico significativo para la UE, o contribuir a reducir o prevenir sus dependencias estratégicas.';

const oldBase = ['Orden CIN/1729/2011 · art. 14', 'https://www.boe.es/eli/es/o/2011/06/09/cin1729'];
const oldThemes = 'Admitía cualquier temática de alto nivel tecnológico, valor añadido y creación de empleo cualificado. Las convocatorias destacaban estas áreas por comunidad.';
const andalusia = ['Energía y cambio climático', 'Biotecnología y salud', 'Sector aeroespacial', 'Sociedad de la información', 'Metalmecánica', 'Agroindustria'];
const galicia = ['Agroalimentación y recursos marinos', 'Tecnología biosanitaria', 'TIC', 'Tecnologías de producción', 'Materiales y nanotecnología', 'Energía', 'Construcción', 'Medioambiente', 'Transporte sostenible'];
const extremadura = ['Energía', 'Tecnologías del agua', 'Construcción y obra pública sostenible', 'Biotecnología y salud', 'TIC', 'Metalmecánica', 'Agroindustria', 'Valorización de materiales naturales'];
const oldEdition = {
  scores: oldScores,
  evaluation: 'Hasta 100 puntos. Obtener cero en el criterio de encaje excluía el proyecto.',
  thematicNote: oldThemes,
};

const federScores = [
  ['Excelencia técnica, innovación y solidez económica', 30],
  ['Capacidad técnica y económica del consorcio', 15],
  ['Proyección internacional', 20],
  ['Explotación de resultados y mercado', 20],
  ['Impacto socioeconómico', 15],
];
const socialChallenges = ['Salud, demografía y bienestar', 'Alimentación, agricultura sostenible, recursos naturales y mar', 'Energía limpia y eficiente', 'Transporte sostenible e inteligente', 'Clima, recursos y materias primas', 'Innovación y cambio social', 'Economía y sociedad digital', 'Seguridad, protección y defensa'];
const federEdition = {
  scores: federScores,
  evaluation: 'Cinco bloques que suman 100 puntos. El mayor peso corresponde a la excelencia del proyecto.',
  thematicNote: 'La propuesta debía encajar en uno de los ocho retos sociales.',
  themes: [['Retos sociales', socialChallenges]],
};

const stepEdition = {
  scores: criteria,
  evaluation: 'Mínimo global de 50/100. La evaluación se detiene si la propuesta no alcanza los umbrales del primer o del segundo criterio.',
  thematicNote: 'El proyecto debe encajar en al menos uno de los tres ámbitos STEP. Estos ejemplos resumen el anexo tecnológico.',
  facts: [['Condición STEP', stepCritical]],
  themes: [
    ['Digital y tecnología profunda', ['Semiconductores', 'Inteligencia artificial', 'Computación cuántica', 'Conectividad y navegación', 'Detección avanzada']],
    ['Tecnologías limpias y eficientes en recursos', ['Energías renovables', 'Hidrógeno', 'Almacenamiento de energía', 'Materiales avanzados y reciclaje', 'Eficiencia energética']],
    ['Biotecnología', ['Aplicaciones biotecnológicas', 'Medicamentos esenciales de la UE y sus componentes']],
  ],
};

export const editionRules = {
  '2011': {
    ...oldEdition,
    facts: [historicalImpact],
    title: 'FEDER INNTERCONECTA 2011',
    themes: [['Andalucía', andalusia], ['Galicia', galicia]],
    sources: [
      oldBase,
      impactSource,
      ['Convocatoria de Andalucía · art. 1', 'https://www.cdti.es/sites/default/files/2023-05/convocatoria_innterconecta_andalucia.pdf'],
      ['Convocatoria de Galicia · art. 1', 'https://www.cdti.es/sites/default/files/2023-05/convocatoria_innterconecta_galicia.pdf'],
    ],
  },
  '2013': {
    ...oldEdition,
    facts: [historicalImpact],
    title: 'FEDER INNTERCONECTA 2013',
    themes: [['Andalucía', andalusia], ['Extremadura', extremadura], ['Galicia', galicia]],
    sources: [
      oldBase,
      impactSource,
      ['Convocatoria de Andalucía', 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2013-2010'],
      ['Convocatoria de Extremadura', 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2013-2011'],
      ['Convocatoria de Galicia', 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2013-2012'],
    ],
  },
  '2015': {
    ...federEdition,
    title: 'FEDER INNTERCONECTA 2015',
    facts: [['Cobertura en CBI', '125 expedientes con concesión recogidos en el histórico de esta edición, por 113,61 M€ de subvención registrada.']],
    sources: [['Concesiones publicadas', 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2016-1230'], ['Convocatoria · arts. 2 y 11', 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2015-4493']],
  },
  '2016': {
    ...federEdition,
    title: 'FEDER INNTERCONECTA 2016',
    facts: [['Cobertura en CBI', '64 expedientes con concesión recogidos en el histórico de esta edición, por 49,91 M€ de subvención registrada.']],
    sources: [['Concesiones publicadas', 'https://www.cdti.es/sites/default/files/2023-05/2016_Resoluci%C3%B3n%20definitiva%20ITC%202016.pdf'], 
      ['CDTI · retos sociales', 'https://www.cdti.es/ayudas/feder-innterconecta-2016'],
      ['BOE · extracto de la convocatoria', 'https://www.boe.es/diario_boe/txt.php?id=BOE-B-2016-17479'],
      ['AZTI · detalle de ponderaciones', 'https://www.azti.es/wp-content/uploads/2016/05/Resumen-FEDER-Innterconecta-2016.pdf'],
    ],
  },
  '2018': {
    ...federEdition,
    title: 'FEDER INTERCONECTA 2018',
    facts: [['Cobertura en CBI', '67 expedientes con concesión recogidos en el histórico de esta edición, por 48,59 M€ de subvención registrada.']],
    sources: [['Concesiones publicadas', 'https://www.cdti.es/sites/default/files/2023-05/2018_resolucion_definitiva_aprobadas.pdf'], ['Resolución complementaria de 2018', 'https://www.cdti.es/sites/default/files/2023-05/2018_resolucion_definitiva_2019_02_11.pdf'], ['Convocatoria · arts. 2 y 11', 'https://www.cdti.es/sites/default/files/2023-05/2018_convocatoria_feder_interconecta_2018_0.pdf']],
  },
  '2025': {
    ...stepEdition,
    title: 'INNTERCONECTA STEP 2025',
    facts: [
      ...stepEdition.facts,
      ['Dotación y resolución', 'Dotación inicial de 90 M€, ampliada a 150 M€. El CDTI publicó 146,9 M€ en subvenciones para 100 proyectos, con 231,5 M€ de presupuesto.'],
      ['Participación', '388 entidades, entre ellas 251 pymes (64,7 %). La subcontratación a organismos de investigación representó el 14,8 % del presupuesto.'],
      ['Distribución territorial y temática', 'La subvención se concentró en Andalucía (34 %), Galicia (22 %) y Comunidad Valenciana (20 %). El CDTI informó que el 65,3 % de la ayuda correspondió a tecnologías digitales.'],
    ],
    sources: [
      ['Orden CNU/161/2025 · art. 20.1.b', 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-3176'],
      stepGuidance,
      ['BOE · ampliación de la dotación', 'https://www.boe.es/buscar/doc.php?id=BOE-B-2026-7607'],
      ['CDTI · resultados de la resolución de 2025', 'https://www.cdti.es/noticias/cdti-innovacion-feder-resolucion-innterconecta-step-2025-147-millones'],
      ['Convocatoria · art. 13 y anexo I', 'https://www.cdti.es/sites/default/files/2025-04/convocatoria_cdti-step_2025_v10_firmada_web.pdf'],
    ],
  },
  '2026': {
    ...stepEdition,
    title: 'INNTERCONECTA STEP 2026',
    facts: [
      ...stepEdition.facts,
      ['Dotación y plazo', '150 M€. Presentación del 17 de noviembre al 23 de diciembre de 2026 a las 12:00, hora peninsular.'],
      ['Alternativa si falta presupuesto · art. 24', 'El CDTI puede ofrecer una ayuda parcialmente reembolsable a proyectos evaluados favorablemente con al menos 50 puntos que queden fuera por falta de presupuesto. Se mantienen los miembros, el representante y las fechas. El presupuesto financiable puede ajustarse, el CDTI hace una evaluación financiera y puede exigir garantías. El equivalente de subvención bruta no puede superar el de la ayuda solicitada.'],
      ['Validación ambiental · art. 15', 'El representante presenta una autoevaluación DNSH del proyecto y un único dictamen positivo de una entidad acreditada por ENAC. Si el dictamen no se obtiene a tiempo, debe aportarse el justificante de haberlo solicitado conforme al artículo 15.'],
    ],
    thematicNote: stepEdition.thematicNote + ' La convocatoria reserva al menos 10 M€ para proyectos STEP sobre patologías con mayor impacto en las mujeres, conforme al anexo II.',
    sources: [
      ['Orden CNU/331/2026 · art. 20.1.b', 'https://www.boe.es/eli/es/o/2026/04/08/cnu331'],
      stepGuidance,
      ['BOE · extracto de la convocatoria 2026', 'https://www.boe.es/diario_boe/txt.php?id=BOE-B-2026-37016'],
      ['Convocatoria · validación DNSH, p. 23', 'https://www.cdti.es/sites/default/files/2026-11/1.convocatoria_cdti-step_2026_v08_vade_fdotr.pdf#page=23'],
      ['Convocatoria · art. 24', 'https://www.cdti.es/sites/default/files/2026-11/1.convocatoria_cdti-step_2026_v08_vade_fdotr.pdf#page=36'],
      ['Convocatoria · art. 13 y anexos I y II', 'https://www.cdti.es/sites/default/files/2026-11/1.convocatoria_cdti-step_2026_v08_vade_fdotr.pdf'],
    ],
  },
};

function node(tag, label, className) {
  const element = document.createElement(tag);
  if (label) element.textContent = label;
  if (className) element.className = className;
  return element;
}

export function renderRules(target, rules) {
  const grid = node('div', '', 'step-rule-grid');
  const scores = node('section', '', 'step-rule-scores');
  const criteriaList = node('ol');
  for (const [label, max, min] of rules.scores) {
    const item = node('li');
    const meter = node('meter');
    meter.max = 100;
    meter.value = max;
    meter.setAttribute('aria-hidden', 'true');
    const weight = max + ' pt' + (min ? ' · mín. ' + min : '');
    item.append(node('span', label), node('strong', weight), meter);
    criteriaList.append(item);
  }
  scores.append(node('h3', 'Criterios de evaluación'), node('p', rules.evaluation, 'small muted'), criteriaList);
  const themes = node('section', '', 'step-rule-themes');
  themes.append(node('h3', 'Temáticas prioritarias'), node('p', rules.thematicNote, 'small muted'));
  for (const [title, labels] of rules.themes) {
    const list = node('ul');
    list.append(...labels.map((label) => node('li', label)));
    themes.append(node('h4', title), list);
  }
  grid.append(scores, themes);
  const sources = node('div', '', 'step-rule-sources');
  for (const [label, url] of rules.sources) {
    const anchor = node('a', label);
    anchor.href = url;
    sources.append(anchor);
  }
  const facts = node('dl', '', 'step-metrics');
  for (const [label, value] of rules.facts || []) {
    const item = node('div');
    item.append(node('dt', label), node('dd', value));
    facts.append(item);
  }
  target.replaceChildren(grid);
  if (facts.children.length) {
    const context = node('section', '', 'step-case-section');
    context.append(node('h3', 'Datos de la convocatoria'), facts);
    target.append(context);
  }
  target.append(node('h3', 'Fuentes'), sources);
}
