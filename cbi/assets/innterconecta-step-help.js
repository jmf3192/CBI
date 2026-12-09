const pdf = 'https://www.cdti.es/sites/default/files/2026-11/1.convocatoria_cdti-step_2026_v08_vade_fdotr.pdf';
export const boe = 'https://www.boe.es/boe/dias/2026/04/11/pdfs/BOE-A-2026-8122.pdf#page=5';
export const sources = pages => pages.map(([page, label]) => [label, pdf + '#page=' + page]);

export const eligibilityHelp = {
  independent: [['El consorcio debe reunir de 2 a 6 empresas y al menos dos deben ser autónomas entre sí. Revisa las vinculaciones o asociaciones entre miembros. El límite conjunto por grupo se confirma en el requisito específico. Una pyme debe formar parte del consorcio.'], [[6,'Art. 2.3.f–g · p. 6'],[9,'Art. 3.8 · pp. 9–10']]],
  groupShare: [['La suma del presupuesto de las empresas vinculadas o asociadas de un mismo grupo no puede superar el 70 % del presupuesto elegible del proyecto. Confirma la comprobación para cada grupo.'], [[9,'Art. 3.8 · pp. 9–10']]],
  legal: [['Cada empresa debe estar válidamente constituida, tener personalidad jurídica propia y desarrollar en España la actividad objeto de la ayuda. Consulta también las exclusiones aplicables a cada miembro. La agrupación carece de personalidad jurídica propia.'], [[9,'Art. 3 · pp. 9–10']]],
  agreement: [['Todas las empresas firman el acuerdo y una actúa como representante. El acuerdo recoge las actividades y el reparto del presupuesto, la confidencialidad, la titularidad y difusión de resultados, la gestión y el plan de contingencias. Su entrada en vigor es, como pronto, la fecha de presentación electrónica. Cada socio responde de sus compromisos y, en caso de incumplimiento, todos responden solidariamente hasta el límite de su ayuda.'], [[9,'Art. 3.5–7 · p. 9'],[18,'Art. 9 · p. 18']]],
  timing: [['Presentación del 17 de noviembre al 23 de diciembre de 2026 a las 12:00 peninsulares. Presenta la solicitud con el contenido mínimo antes de iniciar la actuación. La fecha de inicio prevista es el 1 de enero de 2027 y las fechas de fin son el 31 de diciembre de 2028 o el 30 de junio de 2029, salvo prórroga autorizada.'], [[6,'Art. 2.3.e · p. 6'],[16,'Arts. 8–9 · p. 16']]],
  applications: [['Ninguna empresa puede participar en más de dos solicitudes. Cuenta sus participaciones como coordinadora y como socia.'], [[9,'Art. 3.3 · p. 9']]],
  documentation: [['Cada integrante debe cumplir las condiciones de la Ley General de Subvenciones. Revisa las exclusiones por reintegros u órdenes de recuperación pendientes, empresa en crisis, sociedades mercantiles públicas y jurisdicciones no cooperativas de alto riesgo.','Prepara el formulario y la memoria técnica en castellano, el acuerdo firmado, las cuentas de 2025 y, si procede, las consolidadas o la documentación alternativa prevista. Añade declaraciones responsables y los justificantes de subcontratación que correspondan. Formulario y memoria con su contenido mínimo son esenciales para la admisión.','En la fase de propuesta definitiva pueden requerirse pruebas de titularidad real, plazos de pago e informe positivo DNSH validado por entidad acreditada por ENAC.'], [[10,'Art. 3.10 · p. 10'],[18,'Arts. 9–10 · pp. 18–19'],[22,'Art. 15 · pp. 22–23'],[44,'Anexo III · pp. 44–48'],[51,'Anexo V · p. 51']]],
  scope: [['Justifica el encaje en al menos un ámbito del anexo I y la aportación a tecnologías fundamentales en la UE. La convocatoria cubre digital, tecnologías limpias y uso eficiente de recursos, y biotecnologías. Aplica el principio DNSH y revisa las exclusiones ambientales.','La reserva de al menos 10 M€ para salud de las mujeres añade las condiciones del anexo II. Para optar a ella, declara en el formulario el encaje y la contribución a prevención, diagnóstico, tratamiento o monitorización.'], [[4,'Art. 2 · pp. 4–8'],[11,'Art. 4.2 · p. 11'],[40,'Anexo I · pp. 40–41'],[42,'Anexo II · pp. 42–43']]],
  count: [['La agrupación debe tener de 2 a 6 empresas. Al menos dos serán autónomas entre sí y al menos una será pyme. Una de ellas asume la representación.'], [[6,'Art. 2.3.f–g · p. 6']]],
  sme: [['Al menos una empresa debe tener condición de pyme según las bases. Comprueba los datos de las empresas vinculadas y asociadas al determinar el tamaño.'], [[6,'Art. 2.3.g · p. 6']]],
  regions: [['El proyecto se ejecuta en al menos dos de las nueve CCAA elegibles. Cada empresa designa una única CCAA y el personal imputado debe estar adscrito a un centro de trabajo de ese territorio y trabajar allí. Para la concesión tiene que haber crédito FEDER en todas las CCAA implicadas.'], [[4,'Art. 2.3.a · pp. 4–5'],[11,'Crédito por CCAA · p. 11'],[13,'Personal · p. 13']]],
  budget: [['El presupuesto elegible total se sitúa entre 1 y 4 M€, con un mínimo de 175.000 € por empresa. Reparte el gasto de forma equilibrada entre anualidades y justifica cada partida por empresa, actividad e hito. Los indirectos usan un tipo fijo del 15 % de los costes de personal.'], [[5,'Art. 2.3.b–c · p. 5'],[12,'Costes elegibles · pp. 12–15'],[44,'Anexo III · pp. 44–46']]],
  share: [['Ninguna empresa autónoma ni grupo vinculado o asociado puede asumir más del 70 % del presupuesto elegible. El simulador comprueba el importe de cada empresa. El tope absoluto del selector es 2,8 M€, el 70 % del presupuesto global máximo de 4 M€. El límite efectivo se aplica al total del proyecto introducido. En el cálculo de las intensidades, la colaboración efectiva tiene condiciones propias y se distingue de la subcontratación.'], [[9,'Art. 3.8 · pp. 9–10'],[12,'Intensidades · p. 12']]],
  research: [['Al menos el 10 % del presupuesto elegible del proyecto se subcontrata a organismos de investigación admitidos. Introduce aquí el importe que ya has incluido en los presupuestos de las empresas. Si hay varios organismos, suma sus importes. Justifica el tipo de organismo, su equipo y experiencia, las tareas y su relevancia para los objetivos.','El límite general de subcontratación es el 50 % por beneficiaria. Determinados ensayos de proyectos de salud tienen un límite del 70 %. Los miembros del consorcio no se subcontratan entre sí. Aplica las condiciones del artículo 7 sobre contratos, vinculaciones y autorización.'], [[5,'Art. 2.3.d · pp. 5–6'],[15,'Art. 7 · pp. 15–16'],[45,'Anexo III.2.c · p. 45']]],
  rates: [['La intensidad máxima por empresa se pondera según su presupuesto de investigación industrial y desarrollo experimental. El resultado es una estimación del máximo. La concesión depende de los costes admitidos, la evaluación y el crédito FEDER en cada territorio.'], [[11,'Arts. 4–5 · pp. 11–12']]],
};

export const scoringParts = [
  [
    ['Encaje y contribución STEP', 'Identifica la tecnología del anexo I y acredita cómo el proyecto contribuye a una tecnología fundamental de la UE, vinculando objetivos y resultados con el ámbito seleccionado.', 44],
    ['Innovación y estado de la técnica', 'Compara el estado de la técnica nacional e internacional y los trabajos previos. Describe el avance, el carácter emergente o de vanguardia y la relevancia de los retos.', 44],
    ['Viabilidad y potencial económico', 'Justifica la viabilidad tecnológica, los resultados previstos y su potencial económico. Vincula los riesgos técnicos con la evidencia de que pueden resolverse.', 45],
  ], [
    ['Memoria, objetivos y excelencia técnica', 'Presenta con claridad los objetivos generales y específicos de cada empresa, el avance científico-técnico y los retos que deben superarse.', 45],
    ['Plan de trabajo y entregables', 'Detalla cronograma, tareas, métodos, responsables, entregables y su clasificación como investigación industrial o desarrollo experimental.', 45],
    ['Organismos de investigación', 'Acredita tipología, equipo, experiencia y adecuación de las tareas de cada organismo a los objetivos y actuaciones.', 45],
    ['Coherencia del presupuesto', 'Justifica importes por empresa, actividad e hito. Desglosa amortizaciones, materiales, personal, colaboraciones y otros gastos por necesidad y dedicación.', 46],
    ['Explotación y propiedad intelectual', 'Identifica los resultados explotables o protegibles y explica el mecanismo de protección y la titularidad prevista.', 46],
    ['Participación internacional en I+D', 'Identifica programas y áreas tecnológicas internacionales en los que las empresas prevén participar a partir de los resultados.', 46],
  ], [
    ['Estrategia de los socios', 'Relaciona las tareas con las actividades, estrategia y líneas de negocio de cada empresa.', 46],
    ['Complementariedad y experiencia', 'Explica la contribución diferenciada de cada socio y aporta referencias de cooperación relevante nacional e internacional.', 47],
    ['Capacidades tecnológicas, productivas y comerciales', 'Acredita recursos, experiencia y capacidad para ejecutar, producir y comercializar, también en mercados internacionales cuando proceda.', 47],
    ['Reparto del presupuesto del consorcio', 'Vincula la asignación entre socios a sus actividades, responsabilidades y capacidad de ejecución.', 47],
  ], [
    ['Competitividad de cada empresa', 'Describe y justifica la mejora tecnológica y competitiva esperada para cada miembro.', 47],
    ['Continuidad de la investigación', 'Identifica futuras líneas y planes para continuar la I+D en tecnologías STEP.', 47],
    ['Sostenibilidad y retos sociales', 'Relaciona resultados verificables con la mejora ambiental y los ODS pertinentes.', 47],
    ['Empleo de calidad', 'Cuantifica el empleo directo e indirecto por socio, perfiles, fechas y distribución por sexo. Describe estabilidad, flexibilidad y conciliación.', 47],
    ['Perspectiva de género', 'Explica cómo se incorpora la perspectiva de género al contenido y las actuaciones de I+D.', 47],
    ['Discapacidad e inclusión social', 'Cuando proceda, identifica el impacto en personas con discapacidad o colectivos con barreras de acceso, ingresos, cualificación u otras circunstancias.', 48],
  ],
];

// Clasificación editorial basada en los títulos y, cuando existe, en la ficha técnica.
export const historicalTopics = {
  rail: new Set([
    'ITC-2013-BOE-ED849BC381B5', 'ITC-2013-BOE-47351070F483',
    'ITC-2015-BOE-7815DDEEC912', 'ITC-2015-BOE-1AE56FC46390', 'ITC-2015-BOE-9BD7A7D2D0C1',
    'ITC-20161064',
  ]),
  uav: new Set([
    'ITC-2013-BOE-9C4E779C42FC', 'ITC-2015-BOE-720FBDB3F34C', 'ITC-2015-BOE-FB8D1E7A1E77',
    'ITC-20161074', 'ITC-20161257', 'ITC-20161294',
    'ITC-20181032', 'ITC-20181130', 'ITC-20181133',
    'ITC-20251128', 'ITC-20251023', 'ITC-20251271', 'ITC-20251157',
    'ITC-20251122', 'ITC-20251134', 'ITC-20251031',
  ]),
};
