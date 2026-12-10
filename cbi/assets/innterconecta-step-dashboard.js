import { CBI } from './cbi-supabase.js?v=20261210-10';
import { boe, sources, eligibilityHelp, scoringParts, historicalTopics } from './innterconecta-step-help.js?v=20261209-8';
import { assess, allocateRequestedAid, forecast, criteria, territories, minimumPartnerBudget, maximumPartnerBudget } from './innterconecta-step-model.js?v=20261210-23';

import { collaborationMap, histogram, scatter, wheel } from './innterconecta-step-charts.js?v=20261210-25';
import { editionParticipation, editionRules, renderRules, stepGuidance, stepCritical } from './innterconecta-step-rules.js?v=20261210-11';
import { projectDetails } from './innterconecta-step-project-details.js?v=20261209-5';

const get = (id) => document.getElementById(id);
const make = (tag, text) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  return node;
};
const num = (value) => String(value ?? '').trim() === '' ? NaN : window.CBIData.number(value);
const normal = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const fmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 });
const show = (number, formatter = fmt) => Number.isFinite(number) ? formatter.format(number) : '—';
const root = '../data/innterconecta-step/';
const state = { partners: [], rows: [], members: new Map(), annualAmounts: new Map(), results: [], page: 0, manual: [], assessment: null, estimate: null };

function cellRow(values) {
  const tr = make('tr');
  for (const value of values) {
    const td = make('td');
    td.append(value ?? '—');
    tr.append(td);
  }
  return tr;
}
function link(url, title) {
  if (!url) return make('span', '—');
  try {
    const parsed = new URL(url, location.href);
    if (parsed.protocol === 'https:' || (parsed.origin === location.origin && parsed.protocol === 'http:')) {
      const a = make('a', title);
      a.href = parsed.href;
      a.target = '_blank';
      a.rel = 'noopener';
      return a;
    }
  } catch {
    // A record can lack a source URL.
  }
  return make('span', '—');
}
function renderMetrics(node, values, definition = false) {
  node.replaceChildren(...values.map(([label, value]) => {
    const box = make(node.classList.contains('summary-grid') ? 'article' : 'div');
    const isKpi = node.classList.contains('kpis');
    if (isKpi) box.className = 'kpi';
    box.append(make(definition ? 'dt' : isKpi ? 'small' : 'span', label), make(definition ? 'dd' : 'strong', value));
    return box;
  }));
}
function bindTabs() {
  for (const list of document.querySelectorAll('[role=tablist]')) {
    const tabs = [...list.querySelectorAll(':scope > [role=tab]')];
    const activate = (tab, focus = false) => {
      for (const item of tabs) {
        item.setAttribute('aria-selected', item === tab);
        item.tabIndex = item === tab ? 0 : -1;
        get(item.getAttribute('aria-controls')).hidden = item !== tab;
      }
      if (tab.parentElement.classList.contains('tabs')) {
        const isSimulation = tab.id === 'tab-solicitud';
        document.body.dataset.view = isSimulation ? 'simulation' : 'history';
        get('page-title').textContent = isSimulation ? 'Simulador de solicitud INNTERCONECTA STEP 2026' : 'INNTERCONECTA · Data room';
      }
      if (focus) tab.focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        const targets = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
        if (!(e.key in targets)) return;
        e.preventDefault();
        activate(tabs[targets[e.key]], true);
      });
    });
  }
}
const field = (title, control) => {
  const label = make('label', title);
  label.append(control);
  return label;
};
function select(options, placeholder) {
  const input = make('select');
  input.add(new Option(placeholder, ''));
  for (const [value, label] of options) input.add(new Option(label, value));
  return input;
}
function amount() {
  const input = make('input');
  input.type = 'number';
  input.min = '0';
  input.step = '0.01';
  input.inputMode = 'decimal';
  return input;
}
const manualRequirements = [
  ['independent', 'Al menos dos empresas son autónomas entre sí'],
  ['groupShare', 'Ningún grupo vinculado o asociado supera el 70 %'],
  ['legal', 'Empresas constituidas y actividad en España'],
  ['agreement', 'Acuerdo de agrupación y representante'],
  ['timing', 'Calendario y efecto incentivador'],
  ['applications', 'Máximo de dos solicitudes por empresa'],
  ['documentation', 'Documentación y condiciones de las beneficiarias'],
];
const manualStatus = new Map();
const manualChoices = new Map();

function pressChoice(group, value) {
  for (const button of group.children) {
    button.setAttribute('aria-pressed', String(button.dataset.value === value));
  }
}

function partnerRow(index) {
  const label = 'Empresa ' + (index + 1);
  const size = select([['small', 'Pequeña'], ['medium', 'Mediana'], ['large', 'Grande']], 'Seleccionar');
  const region = select(territories.map((name) => [name, name]), 'Seleccionar');
  size.setAttribute('aria-label', 'Tipo de ' + label.toLowerCase());
  region.setAttribute('aria-label', 'CCAA de ejecución de ' + label.toLowerCase());
  const company = cellRow([label, size, region]);
  const budget = make('fieldset');
  const controls = make('div');
  controls.className = 'step-choices step-activity';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Actividad de ' + label.toLowerCase());
  const partner = { company, budget, size, region, controls, activity: '' };
  for (const [activity, caption] of [['industrial', 'Investigación industrial'], ['experimental', 'Desarrollo experimental']]) {
    const button = make('button', caption);
    button.type = 'button';
    button.dataset.value = activity;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      partner.activity = activity;
      pressChoice(controls, activity);
      updateAssessment();
    });
    controls.append(button);
  }
  const slider = make('input');
  slider.type = 'range';
  slider.min = String(minimumPartnerBudget);
  slider.max = String(maximumPartnerBudget);
  slider.step = '1000';
  slider.value = slider.min;
  slider.id = 'budget-' + index;
  slider.setAttribute('aria-label', 'Presupuesto de ' + label.toLowerCase());
  const value = make('output');
  value.setAttribute('for', slider.id);
  const amountControl = make('div');
  amountControl.className = 'step-budget-control';
  amountControl.append(make('span', 'Presupuesto elegible'), value, slider);
  const aid = make('p');
  aid.className = 'small muted partner-aid';
  budget.append(make('legend', label), controls, amountControl, aid);
  return Object.assign(partner, { slider, value, aid });
}

function renderPartners() {
  const count = Number(get('partner-count').value);
  while (state.partners.length < count) state.partners.push(partnerRow(state.partners.length));
  const active = state.partners.slice(0, count);
  get('partners').replaceChildren(...active.map((p) => p.company));
  get('partner-budgets').replaceChildren(...active.map((p) => p.budget));
}

function updateBudgetBar(slider, readout) {
  const value = slider.valueAsNumber;
  const min = Number(slider.min);
  const max = Number(slider.max);
  const fill = max > min ? 100 * (value - min) / (max - min) : 0;
  slider.parentElement.style.setProperty('--step-score-fill', fill + '%');
  readout.textContent = show(value, eur);
  slider.setAttribute('aria-valuetext', readout.textContent);
}

function partnerData() {
  const active = state.partners.slice(0, Number(get('partner-count').value));
  return active.map((p) => {
    updateBudgetBar(p.slider, p.value);
    return {
      size: p.size.value, region: p.region.value, group: '',
      industrial: p.activity === 'industrial' ? p.slider.valueAsNumber : 0,
      experimental: p.activity === 'experimental' ? p.slider.valueAsNumber : 0,
      activity: p.activity,
    };
  });
}
function helpButton(title, paragraphs, references) {
  const button = make('button', '?');
  button.type = 'button';
  button.className = 'step-help-button';
  button.setAttribute('aria-label', 'Información sobre ' + title);
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => {
    get('help-title').textContent = title;
    const refs = make('div');
    refs.className = 'step-rule-sources';
    refs.append(...references.map(([label, url]) => link(url, label)));
    get('help-content').replaceChildren(...paragraphs.map((p) => make('p', p)), refs);
    get('help-dialog').showModal();
  });
  return button;
}

function requirementHelp(key, title) {
  const [paragraphs, pages] = eligibilityHelp[key];
  if (key === 'scope') return helpButton(title, [...paragraphs, stepCritical], [...sources(pages), stepGuidance]);
  return helpButton(title, paragraphs, sources(pages));
}

function infoLine(titleNode, button) {
  const line = make('div');
  line.className = 'step-info-line';
  line.append(titleNode, button);
  return line;
}

const automaticRequirementKeys = ['scope', 'count', null, 'sme', 'regions', 'budget', 'share', 'research'];
const automaticStatuses = new Map();

function setupManualRequirements() {
  for (const [key, title] of manualRequirements) {
    const row = make('article');
    row.className = 'step-requirement';
    const actions = make('div');
    actions.className = 'step-choices';
    actions.setAttribute('role', 'group');
    actions.setAttribute('aria-label', title);
    manualChoices.set(key, actions);
    for (const [label, value] of [['Cumple', true], ['Pendiente', null]]) {
      const button = make('button', label);
      button.type = 'button';
      button.dataset.value = String(value);
      button.setAttribute('aria-pressed', String(value === null));
      button.addEventListener('click', () => {
        manualStatus.set(key, value);
        pressChoice(actions, String(value));
        updateAssessment();
      });
      actions.append(button);
    }
    row.append(infoLine(make('h3', title), requirementHelp(key, title)), actions);
    get('manual-eligibility').append(row);
  }
}
const selfEvaluation = [];

function setupSelfEvaluation() {
  get('scoring-help').append(helpButton('Cómo funciona la autoevaluación', [
    'Las barras estiman el grado de cumplimiento de cada apartado. CBI reparte el peso de cada criterio a partes iguales entre sus subapartados y suma los cuatro resultados. Este reparto es orientativo. El CDTI publica puntuaciones máximas y umbrales por criterio.',
    'Ajusta todas las barras, incluso las que puntúas a cero. La evaluación oficial se detiene si no se alcanzan 7 puntos en el primer criterio o 15 en el segundo. El mínimo global es 50 de 100.',
    'En caso de empate, se comparan las notas de los criterios 1, 2, 3 y 4, por ese orden. Si persiste, prevalece el mayor porcentaje de mujeres participantes en el proyecto.',
  ], [['BOE · art. 20.1.b', boe], ...sources([[44,'Anexo III · pp. 44–48']])]));

  criteria.forEach(([label, max, min], criterionIndex) => {
    const group = make('details');
    group.className = 'step-score-group';
    group.open = criterionIndex === 0;
    const summary = make('summary');
    const subtotal = make('strong', '— / ' + max);
    summary.append(make('span', label), subtotal);
    group.append(summary);
    if (min) group.append(make('small', 'Umbral CDTI: ' + min + ' puntos'));
    const controls = scoringParts[criterionIndex].map(([title, explanation, page], index) => {
      const row = make('div');
      row.className = 'step-score-part';
      const slider = make('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.step = '5';
      slider.value = '0';
      slider.id = 'self-score-' + criterionIndex + '-' + index;
      slider.setAttribute('aria-valuetext', 'Sin valorar');
      slider.addEventListener('input', () => { slider.dataset.rated = 'true'; });
      slider.addEventListener('change', updateAssessment);
      const caption = make('label', title);
      caption.htmlFor = slider.id;
      const reference = [['BOE · art. 20.1.b', boe], ...sources([[page,'Memoria técnica · p. ' + page]])];
      const readout = make('span', 'Sin valorar');
      const zero = make('button', 'Marcar 0');
      zero.type = 'button';
      zero.className = 'step-score-zero';
      zero.setAttribute('aria-label', 'Marcar cero en ' + title);
      zero.addEventListener('click', () => {
        slider.value = '0';
        slider.dataset.rated = 'true';
        updateAssessment();
      });
      const scale = make('div');
      scale.className = 'step-score-scale';
      scale.append(slider, readout, zero);
      row.append(infoLine(caption, helpButton(title, criterionIndex === 0 ? [explanation, stepCritical] : [explanation], criterionIndex === 0 ? [...reference, stepGuidance] : reference)), scale);
      group.append(row);
      return { slider, readout, zero };
    });
    selfEvaluation.push({ controls, subtotal, max });
    get('criteria').append(group);
  });
}

function collectScores() {
  return selfEvaluation.map(({ controls, subtotal, max }) => {
    for (const { slider, readout, zero } of controls) {
      const value = slider.valueAsNumber;
      const rated = slider.dataset.rated === 'true';
      slider.parentElement.style.setProperty('--step-score-fill', value + '%');
      readout.textContent = rated ? value + ' %' : 'Sin valorar';
      slider.setAttribute('aria-valuetext', readout.textContent);
      zero.setAttribute('aria-pressed', String(rated && value === 0));
    }
    const ready = controls.every(({ slider }) => slider.dataset.rated === 'true');
    const points = ready ? Math.round(max * controls.reduce((sum, { slider }) => sum + slider.valueAsNumber, 0) / controls.length) / 100 : NaN;
    subtotal.textContent = show(points) + ' / ' + max;
    return points;
  });
}

function updateResearchLimit(partners) {
  const research = get('research');
  research.max = String(Math.min(4000000, partners.reduce((sum, p) => sum + p.industrial + p.experimental, 0)));
  research.disabled = research.max === '0';
}

function updateAssessment() {
  const partners = partnerData();
  updateResearchLimit(partners);
  updateBudgetBar(get('research'), get('research-value'));
  const model = assess({
    partners,
    research: get('research').valueAsNumber,
    scope: get('scope').value,
    independent: manualStatus.get('independent') ?? null,
    groupShare: manualStatus.get('groupShare') ?? null,
    checked: manualRequirements.slice(1).every(([key]) => manualStatus.get(key) === true),
    scores: collectScores(),
  });
  const status = (x) => x === true ? 'Cumple' : x === false ? 'No cumple' : 'Pendiente';
  model.eligibility.forEach(([label, result], i) => {
    const key = automaticRequirementKeys[i];
    if (!key) return;
    if (!automaticStatuses.has(key)) {
      const indicator = make('span');
      automaticStatuses.set(key, indicator);
      get('eligibility').append(cellRow([infoLine(make('span', label), requirementHelp(key, label)), indicator]));
    }
    automaticStatuses.get(key).textContent = status(result);
  });
  const failed = model.eligibility.filter(([, r]) => r === false).length;
  const pending = model.eligibility.filter(([, r], i) => i !== 2 && i !== model.eligibility.length - 1 && r === null).length
    + manualRequirements.filter(([key]) => manualStatus.get(key) !== true).length;
  state.assessment = model;
  get('eligibility-title').textContent = failed ? 'Requisitos por corregir' : pending ? 'Pendiente de datos' : 'Comprobaciones superadas';
  get('eligibility-count').textContent = failed
    ? failed + ' requisitos incumplidos'
    : pending ? pending + ' requisitos pendientes' : model.regions.length + ' CCAA elegibles';
  get('assessment-score').textContent = model.score == null ? '—' : show(model.score) + ' / 100';
  get('assessment-meter').style.width = (model.score ?? 0) + '%';
  get('assessment-aid').textContent = show(model.maxAid, eur);
  get('assessment-budget').textContent = 'Presupuesto elegible: ' + show(model.total, eur);
  syncRequested();
  updateForecast();
  get('assessment-note').textContent = model.scorePass == null ? 'Autoevaluación pendiente.' : model.scorePass ? 'Umbrales alcanzados.' : 'Umbrales pendientes.';
  state.partners.slice(0, model.aid?.length || Number(get('partner-count').value)).forEach((p, i) => {
    p.aid.textContent = model.aid ? 'Ayuda máxima: ' + show(model.aid[i], eur) : '';
  });
}
function missingAidRequirement() {
  const count = Number(get('partner-count').value);
  if (state.partners.slice(0, count).some(partner => !partner.size.value || !partner.activity)) {
    return 'Indica el tipo de empresa y la actividad de cada participante.';
  }
  if (state.assessment.eligibility[3][1] === false) return 'El consorcio debe incluir al menos una pyme.';
  if (state.assessment.eligibility[6][1] === false) return 'Ninguna empresa puede superar el 70 % del presupuesto.';
  return 'Confirma la autonomía de las empresas y el límite de los grupos vinculados en Elegibilidad y criterios para habilitar la colaboración.';
}

function syncRequested() {
  const input = get('own-requested');
  const range = get('own-range');
  const hint = get('own-limit');
  const max = Math.round((state.assessment?.maxAid ?? 0) * 100) / 100;
  const available = max > 0;
  input.disabled = range.disabled = !available;
  input.max = available ? String(max) : '';
  range.max = String(max);
  const amount = input.valueAsNumber;
  range.value = String(available && Number.isFinite(amount) ? Math.min(max, Math.max(0, amount)) : 0);

  let error = '';
  if (available) {
    if (input.validity.badInput || input.validity.rangeUnderflow) error = 'Introduce un importe positivo.';
    else if (input.validity.rangeOverflow) error = 'El importe supera el máximo teórico.';
    else if (input.validity.stepMismatch) error = 'Usa hasta dos decimales.';
  }
  input.setCustomValidity(error);
  if (error) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  const message = available
    ? [error, 'Máximo teórico: ' + show(max, eur)].filter(Boolean).join(' ')
    : missingAidRequirement();
  if (hint.textContent !== message) hint.textContent = message;
  renderRequestedAid();
}

function requestedAid() {
  const input = get('own-requested');
  return !input.disabled && input.validity.valid ? input.valueAsNumber : NaN;
}

function renderRequestedAid() {
  const amount = requestedAid();
  const shares = allocateRequestedAid(amount, state.assessment?.aid);
  get('own-aid-breakdown').hidden = !shares;
  get('own-aid-companies').replaceChildren(...(shares || []).map((share, index) => {
    const row = make('tr');
    const company = make('th', 'Empresa ' + (index + 1));
    company.scope = 'row';
    row.append(company, make('td', eur.format(share)));
    return row;
  }));
  get('own-aid-total').textContent = shares ? eur.format(amount) : '';
}

function setupApplication() {
  setupSelfEvaluation();
  get('rates-help').append(requirementHelp('rates', 'Intensidades de ayuda'));
  get('research-help').append(requirementHelp('research', 'Subcontratación a organismos de investigación'));
  get('own-range').addEventListener('input', () => {
    const range = get('own-range');
    get('own-requested').value = range.valueAsNumber > 0 ? range.value : '';
  });
  get('solicitud').addEventListener('input', (event) => {
    if (event.target.closest('#escenario')) return;
    if (event.target.id === 'own-range' || event.target.id === 'own-requested') {
      syncRequested();
      updateForecast();
      return;
    }
    if (event.target.id === 'partner-count') renderPartners();
    if (event.target.id.startsWith('self-score-')) {
      collectScores();
      return;
    }
    updateAssessment();
  });
  wheel(get('step-score-wheel'),get('step-weight-detail'),criteria);
  bindCompetitors();
  setupManualRequirements();
  renderPartners();
  updateAssessment();
  get('open-current-rules').addEventListener('click', () => openRules('2026', true));
  get('open-edition-rules').addEventListener('click', () => openRules(get('year').value));
}

function openRules(year, showSources = false) {
  const entry = editionRules[year];
  if (!entry) return;
  get('rules-title').textContent = entry.title;
  renderRules(get('rules-content'), entry, showSources);
  get('rules-dialog').showModal();
}
function renderRank(forecastResult) {
  const rank = get('step-rank');
  const scale = get('step-rank-scale');
  const position = forecastResult?.ownRelativeRank;
  const hasRank = Number.isFinite(position);
  rank.textContent = hasRank ? fmt.format(forecastResult.ownRank) + '.º' : '—';
  rank.setAttribute('aria-label', hasRank ? 'Puesto mediano simulado: ' + fmt.format(forecastResult.ownRank) : 'Puesto mediano simulado pendiente');
  scale.hidden = !hasRank;
  if (hasRank) {
    const [first, last] = forecastResult.ownRankRange;
    const [start, end] = forecastResult.ownRelativeRankRange;
    const firstPlace = fmt.format(first) + '.º';
    const lastPlace = fmt.format(last) + '.º';
    get('step-rank-range').textContent = '80 % central · ' + (first === last ? firstPlace : firstPlace + '–' + lastPlace);
    const description = 'Tramo central del 80 %: del puesto ' + fmt.format(first) + ' al ' + fmt.format(last) +
      ' entre las competidoras clasificadas con al menos 50 puntos.';
    scale.style.setProperty('--rank-position', (100 * position) + '%');
    scale.style.setProperty('--rank-start', (100 * start) + '%');
    scale.style.setProperty('--rank-end', (100 * end) + '%');
    scale.setAttribute('aria-label', description);
    scale.title = description;
  } else {
    get('step-rank-range').textContent = '';
  }
}

function updateForecast() {
  const scores = state.results.map((r) => num(r.puntos)).filter(Number.isFinite);
  const grants = state.results.filter((r) => r.resultado === 'Concedido').map((r) => num(r.subvencion_concedida_eur)).filter(Number.isFinite);
  const assessment=state.assessment, wanted=requestedAid();
  const own=assessment?.scorePass && assessment.eligibility.every(([,r])=>r===true) && wanted>0
    ? {score:assessment.score,aid:wanted} : null;
  const f = forecast({credits:get('credits').valueAsNumber,demand:get('demand').valueAsNumber,scores,grants,manual:state.manual,own});
  const chance=f?.ownChance;
  get('step-prob').textContent=chance == null ? '—' : Intl.NumberFormat('es-ES',{style:'percent',maximumFractionDigits:1}).format(chance);
  get('step-prob-ring').style.setProperty('--step-probability',((chance??0)*100)+'%');
  get('step-prob-note').textContent=chance == null ? 'Pendiente de requisitos, nota e importe.' : fmt.format(f.ownFunded) + ' de ' + fmt.format(f.repetitions) + ' escenarios con financiación.';
  renderRank(f);
  state.estimate = f;
  renderForecastCharts();
  if (!f) {
    get('forecast-results').replaceChildren();
    get('forecast-context').textContent = scores.length && grants.length ? 'Introduce un crédito positivo y entre 1 y 2.000 expedientes evaluados. El total debe incluir las competidoras conocidas.' : 'No hay suficientes registros disponibles para calcular el escenario.';
    return;
  }
  renderMetrics(get('forecast-results'), [
    ['Proyectos financiables · mediana', show(f.seats[1])],
    ['Nota de corte · mediana', f.cutoff ? show(f.cutoff[1]) : 'Sin corte estimado'],
  ]);
  get('forecast-context').textContent = scores.length + ' expedientes con nota y ' + grants.length + ' concesiones STEP 2025 en la muestra. Resultados condicionados a los supuestos introducidos.';
}
let forecastTimer;
for (const id of ['credits','demand']) get(id).addEventListener('input', () => {
  clearTimeout(forecastTimer);
  forecastTimer = setTimeout(updateForecast, 120);
});

function renderForecastCharts() {
  const scores=state.results.map((r)=>num(r.puntos)).filter(Number.isFinite);
  const own=state.assessment?.score, aid=requestedAid(), cutoff=state.estimate?.cutoff?.[1];
  const mean=scores.length ? scores.reduce((a,b)=>a+b,0)/scores.length : NaN;
  get('score-population').textContent = scores.length ? scores.length + ' expedientes STEP 2025' : '';
  get('own-score').textContent=show(own);
  get('mean-score').textContent=show(mean);
  get('cut-score').textContent=show(cutoff);
  histogram(get('forecast-distribution'),scores,[
    {value:own,label:'Nuestro proyecto',color:'navy'},
    {value:cutoff,label:'Corte simulado',color:'orange',cut:true},
  ], { PAIP: true });
  const points=state.results.filter((r)=>r.resultado==='Concedido').map((r)=>({score:num(r.puntos),aid:num(r.subvencion_concedida_eur),name:r.expediente})).filter((r)=>Number.isFinite(r.score)&&Number.isFinite(r.aid));
  points.push(...state.manual.map((r)=>({...r,color:'orange'})));
  if(Number.isFinite(own)&&aid>0)points.push({score:own,aid,name:'Nuestro proyecto',color:'green'});
  scatter(get('forecast-scatter'),points);
}
function renderCompetitors() {
  const status = get('manual-error');
  get('manual-competitor-list').replaceChildren(...state.manual.map((competitor, index) => {
    const item = make('div');
    item.className = 'step-competitor';
    const remove = make('button', 'Quitar');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Quitar ' + competitor.name);
    remove.addEventListener('click', () => {
      state.manual.splice(index, 1);
      status.textContent = '';
      renderCompetitors();
      updateForecast();
      get('manual-name').focus();
    });
    item.append(make('span', competitor.name + ' · ' + show(competitor.score) + ' puntos · ' + show(competitor.aid, eur)), remove);
    return item;
  }));
}

function bindCompetitors() {
  const form = get('manual-competitor-form');
  const status = get('manual-error');
  form.addEventListener('submit',(e)=>{
    e.preventDefault();
    const name=get('manual-name').value.trim(),score=get('manual-score').valueAsNumber,aid=get('manual-aid').valueAsNumber;
    if (!name||!Number.isFinite(score)||score<0||score>100||!Number.isFinite(aid)||aid<=0) {
      status.textContent='Completa el nombre, la puntuación y la ayuda.'; return;
    }
    if (!Number.isInteger(get('demand').valueAsNumber)||state.manual.length>=get('demand').valueAsNumber) {
      status.textContent='Amplía el número de expedientes previsto.';return;
    }
    state.manual.push({name,score,aid});
    form.reset();status.textContent='Competidora añadida.';renderCompetitors();updateForecast();
  });
}

const draftFields = ['scope', 'own-requested', 'credits', 'demand'];
const scoreSliders = () => selfEvaluation.flatMap(({ controls }) => controls.map(({ slider }) => slider));

function captureSimulation() {
  return {
    version: 1,
    inputs: Object.fromEntries(draftFields.map(id => [id, get(id).value])),
    research: get('research').value,
    partners: state.partners.slice(0, Number(get('partner-count').value)).map(partner => ({
      size: partner.size.value, region: partner.region.value, activity: partner.activity, budget: partner.slider.value,
    })),
    checks: manualRequirements.filter(([key]) => manualStatus.get(key) === true).map(([key]) => key),
    scores: Object.fromEntries(scoreSliders().map(slider => [
      slider.id, slider.dataset.rated === 'true' ? slider.value : null,
    ])),
    competitors: state.manual.map(competitor => ({ ...competitor })),
  };
}

function restoreSimulation(draft) {
  const count = String(draft?.partners?.length);
  if (draft?.version !== 1 || !Array.isArray(draft.partners) ||
      ![...get('partner-count').options].some(option => option.value === count) ||
      !Array.isArray(draft.checks) || !Array.isArray(draft.competitors) || !draft.inputs || !draft.scores ||
      !draft.partners.every(partner => partner && typeof partner === 'object') ||
      !draft.competitors.every(competitor => typeof competitor?.name === 'string' &&
        Number.isFinite(competitor.score) && competitor.score >= 0 && competitor.score <= 100 &&
        Number.isFinite(competitor.aid) && competitor.aid > 0)) {
    throw new Error('Simulación incompatible');
  }

  get('partner-count').value = count;
  state.partners.length = 0;
  renderPartners();
  draft.partners.forEach((saved, index) => {
    const partner = state.partners[index];
    partner.size.value = saved.size;
    partner.region.value = saved.region;
    partner.slider.value = saved.budget;
    partner.activity = ['industrial', 'experimental'].includes(saved.activity) ? saved.activity : '';
    pressChoice(partner.controls, partner.activity);
  });
  for (const id of draftFields) get(id).value = draft.inputs[id] ?? '';
  for (const [key, controls] of manualChoices) {
    const value = draft.checks.includes(key) ? true : null;
    manualStatus.set(key, value);
    pressChoice(controls, String(value));
  }
  for (const slider of scoreSliders()) {
    const score = draft.scores[slider.id];
    slider.value = score ?? '0';
    slider.dataset.rated = String(score != null);
  }
  state.manual = draft.competitors;
  get('manual-competitor-form').reset();
  get('manual-error').textContent = '';
  renderCompetitors();
  updateResearchLimit(partnerData());
  get('research').value = draft.research ?? '0';
  updateAssessment();
}

function bindSimulationDraft(callId) {
  const save = get('draft-save');
  const loadDraft = get('draft-load');
  const status = get('draft-status');
  const path = '/rest/v1/step_simulation_drafts';
  save.disabled = loadDraft.disabled = false;
  async function run(operation, failure) {
    save.disabled = loadDraft.disabled = true;
    status.textContent = '';
    try {
      const session = await CBI.getSession();
      if (!session?.user?.id) {
        status.textContent = 'Inicia sesión.';
        return;
      }
      await operation(session, session.user.id);
    } catch {
      status.textContent = failure;
    } finally {
      save.disabled = loadDraft.disabled = false;
    }
  }

  save.addEventListener('click', () => {
    const payload = captureSimulation();
    run(async (session, owner) => {
      const rows = await CBI.request(path + '?on_conflict=owner_user_id,call_id&select=call_id', {
        method: 'POST', session,
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: { owner_user_id: owner, call_id: callId, payload },
      });
      if (!rows?.length) throw new Error('Guardado sin confirmar');
      status.textContent = 'Guardada.';
    }, 'Error al guardar.');
  });
  loadDraft.addEventListener('click', () => {
    run(async (session, owner) => {
      const filter = new URLSearchParams({
        select: 'payload', owner_user_id: 'eq.' + owner, call_id: 'eq.' + callId, limit: '1',
      });
      const [saved] = await CBI.request(path + '?' + filter, { session });
      if (saved) restoreSimulation(saved.payload);
      status.textContent = saved ? 'Cargada.' : 'Sin simulación guardada.';
    }, 'Error al cargar.');
  });
}

function tally(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  return [...counts];
}
function bars(id, entries, formatter = fmt) {
  const max = Math.max(1,...entries.map(([, count]) => count));
  get(id).replaceChildren(...(entries.length ? entries.map(([label,count]) => {
    const item=make('div');item.className='bar-row';
    const track=make('div');track.className='bar-track';
    const fill=make('i');fill.style.width=(100*count/max)+'%';track.append(fill);
    item.append(make('span',label),track,make('strong',formatter.format(count)));
    return item;
  }) : [make('p','Sin datos para la selección.')]));
}
const publishedRegions = (r) => (r.ccaa_consorcio_cdti || '').split('|').map((x) => x.trim()).filter(Boolean);
const caseRegions = (r) => publishedRegions(r).length ? publishedRegions(r).join(', ') : r.ccaa_convocatoria ? r.ccaa_convocatoria + ' (ámbito)' : '—';
const caseText = (r) => r.expediente || r.acronimo || r.id_proyecto;
const topicLabels = { rail: 'Mantenimiento ferroviario', uav: 'Drones UAV' };
const cdtiTopics = {
  'Mantenimiento ferroviario': ['rail'],
  'Drones y aviación autónoma': ['uav'],
  'Ambos ámbitos': ['rail', 'uav'],
};
const historyTopics = (row) => Object.keys(topicLabels).filter(
  topic => historicalTopics[topic].has(row.id_proyecto) || historicalTopics[topic].has(row.expediente),
);
const matchesTopic = (topics, selected) => !selected ||
  (selected === 'both' ? Object.keys(topicLabels).every(topic => topics.includes(topic)) : topics.includes(selected));

function appendTopics(container, topics) {
  if (!topics.length) return;
  const tags = make('div');
  tags.className = 'step-topic-tags';
  for (const topic of topics) {
    const tag = make('span', topicLabels[topic]);
    tag.className = 'step-topic-tag';
    tags.append(tag);
  }
  container.append(tags);
}

function selectedRows() {
  const filter = Object.fromEntries(['program','year','history-topic','region','outcome','search','order'].map((id) => [id,get(id).value]));
  const q = normal(filter.search).trim();
  const byYear = (a,b) => Number(b.anio_convocatoria) - Number(a.anio_convocatoria) || String(a.id_proyecto).localeCompare(b.id_proyecto);
  const order = {year:byYear,points:(a,b) => (num(b.puntos) || -1) - (num(a.puntos) || -1) || byYear(a,b),aid:(a,b) => (num(b.subvencion_eur) || -1) - (num(a.subvencion_eur) || -1) || byYear(a,b)};
  return state.rows.filter((r) =>
    (!filter.program || r.programa === filter.program) &&
    (!filter.year || r.anio_convocatoria === filter.year) &&
    matchesTopic(historyTopics(r), filter['history-topic']) &&
    (!filter.region || [...publishedRegions(r),r.ccaa_convocatoria].includes(filter.region)) &&
    (!filter.outcome || r.resultado === filter.outcome) &&
    (!q || normal([caseText(r),r.referencia_sede,r.titulo,r.representante,r.participantes_datos_abiertos,...(state.members.get(r.id_proyecto) || []).map((m) => m.entidad)].join(' ')).includes(q))
  ).sort(order[filter.order]);
}
const outcomeSeries = [
  ['Concedido', 'Concedidos', 'granted', '#39846a'],
  ['Desestimado', 'Desestimados', 'denied', '#637fbe'],
  ['Desistido', 'Desistidos', 'withdrawn', '#c8813c'],
  ['Excluido', 'Excluidos', 'excluded', '#8756a2'],
  ['Solo en propuesta', 'Solo en propuesta', 'proposal-only', '#8293a2'],
];
const scoresOf = rows => rows.map(row => num(row.puntos)).filter(Number.isFinite);
const meanScore = scores => scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : NaN;
const percent = (count, total) => fmt.format(100 * count / total) + ' %';

function outcomeBreakdown(rows) {
  return outcomeSeries.map(([key, label, style, color]) => {
    const cases = rows.filter(row => row.resultado === key);
    return { label, style, color, count: cases.length, scores: scoresOf(cases) };
  }).filter(group => group.count);
}

function outcomeLabel(group, total) {
  const item = make('span');
  const key = make('i');
  key.className = 'step-key ' + group.style;
  key.setAttribute('aria-hidden', 'true');
  item.append(key, group.label + ' ' + fmt.format(group.count) + ' · ' + percent(group.count, total));
  return item;
}

function renderOutcomeBars(rows, groups) {
  const items = groups.map(group => {
    const row = make('div');
    row.className = 'step-outcome-row';
    const track = make('div');
    track.className = 'bar-track';
    const fill = make('i');
    fill.className = group.style;
    fill.style.width = (100 * group.count / rows.length) + '%';
    track.append(fill);
    const average = group.scores.length ? 'Media ' + fmt.format(meanScore(group.scores)) + ' pt' : 'Sin notas incorporadas';
    const heading = make('div');
    heading.className = 'step-outcome-heading';
    heading.append(outcomeLabel(group, rows.length), make('span', average));
    row.append(heading, track);
    return row;
  });
  get('by-outcome').replaceChildren(...(items.length ? items : [make('p','Sin datos para la selección.')]));
}

function renderScoreDistribution(rows, groups) {
  const scores = scoresOf(rows);
  const granted = groups.find(group => group.style === 'granted')?.scores || [];
  const scoredYears = new Set(rows.filter(row => Number.isFinite(num(row.puntos))).map(row => row.anio_convocatoria));
  const singleEdition = scoredYears.size === 1;
  const average = singleEdition ? meanScore(scores) : NaN;
  const cut = singleEdition && granted.length ? Math.min(...granted) : NaN;
  histogram(get('by-score'), scores, [
    { value: average, label: 'Nota media', color: 'navy' },
    { value: cut, label: 'Menor nota concedida', color: 'green', cut: true },
  ], { series: groups });
  const stats = get('by-score-summary');
  if (!scores.length) {
    stats.replaceChildren();
    return;
  }
  const metrics = make('div');
  metrics.className = 'step-score-references';
  if (singleEdition) metrics.append(make('strong', 'Media ' + fmt.format(average) + ' pt'));
  else metrics.append(make('small', 'La media y el corte se muestran para una sola edición con puntuaciones.'));
  if (Number.isFinite(cut)) metrics.append(make('strong', 'Menor nota concedida ' + fmt.format(cut) + ' pt'));
  const coverage = make('small', fmt.format(scores.length) + ' de ' + fmt.format(rows.length) + ' expedientes con nota incorporada');
  const legend = make('div');
  legend.className = 'step-bar-labels';
  for (const group of groups.filter(group => group.scores.length)) {
    legend.append(outcomeLabel({ ...group, count: group.scores.length }, scores.length));
  }
  stats.replaceChildren(metrics, legend, coverage);
}

function renderEditionParticipation(year, program) {
  const editions = editionParticipation.filter(edition => (
    (!year || edition.year === year) &&
    (!program || program === (edition.year < '2025' ? 'FEDER Innterconecta' : 'STEP'))
  ));
  const maxSubmitted = Math.max(...editionParticipation.map(edition => edition.submitted ?? 0));
  const chart = editions.filter(edition => Number.isFinite(edition.approved)).map(edition => {
    const row = make('div');
    row.className = 'step-volume-row';
    const heading = make('div');
    heading.className = 'step-outcome-heading';
    heading.append(
      make('strong', edition.year),
      make('span', fmt.format(edition.approved) + ' aprobados' +
        (edition.submitted ? ' de ' + fmt.format(edition.submitted) + ' solicitudes' : ' · total de solicitudes sin confirmar')),
    );
    const track = make('div');
    track.className = 'bar-track step-volume-track';
    track.setAttribute('aria-hidden', 'true');
    if (edition.submitted) {
      const submitted = make('i');
      submitted.className = 'submitted';
      submitted.style.width = (100 * edition.submitted / maxSubmitted) + '%';
      track.append(submitted);
    }
    const approved = make('i');
    approved.className = 'granted';
    approved.style.width = (100 * edition.approved / maxSubmitted) + '%';
    track.append(approved);
    row.append(heading, track);
    return row;
  });
  get('participation-chart').replaceChildren(...chart);
  get('historical-participation').hidden = !chart.length;
}

function compositionBreakdown(entries, total) {
  const groups = outcomeBreakdown(entries);
  const denied = groups.find(group => group.style === 'denied');
  const unfunded = entries.filter(row => row.resultado === 'Desestimado' &&
    /^insuficiencia de presupuesto disponible para financiar (este proyecto|su solicitud) con cargo a la presente convocatoria\.?$/.test(normal(row.motivo).trim())
  ).length;
  if (unfunded) {
    denied.count -= unfunded;
    groups.splice(groups.indexOf(denied) + 1, 0, {
      label: 'Sin financiación por presupuesto', style: 'unfunded', count: unfunded,
    });
  }
  const undocumented = total - groups.reduce((sum, group) => sum + group.count, 0);
  if (undocumented) {
    groups.push({ label: 'Sin concesión · sin desglose', style: 'undocumented', count: undocumented });
  }
  return groups.filter(group => group.count);
}

function renderComparisons(rows) {
  const editions=tally(rows.map((r)=>r.anio_convocatoria)).sort(([a],[b])=>a.localeCompare(b));
  const scored=rows.filter((r)=>Number.isFinite(num(r.puntos)));
  const table=make('table');table.className='step-table step-heat';
  const header=table.createTHead().insertRow();
  for(const label of ['Año','<50','50–59','60–69','70–79','80–89','90–100']) {
    const th=make('th',label);th.scope='col';header.append(th);
  }
  const body=table.createTBody();
  for(const [year] of editions) {
    const values=scored.filter((r)=>r.anio_convocatoria===year).map((r)=>num(r.puntos));
    if(!values.length)continue;
    const buckets=[0,0,0,0,0,0];
    values.forEach((v)=>buckets[Math.max(0,Math.min(5,Math.floor(v/10)-4))]++);
    const line=cellRow([year,...buckets.map((count)=>count?fmt.format(100*count/values.length)+' %':'—')]);
    [...line.cells].slice(1).forEach((cell,i)=>{cell.style.backgroundColor='rgba(99,140,165,'+(0.8*buckets[i]/values.length)+')';});
    body.append(line);
  }
  get('by-heat').replaceChildren(body.rows.length?table:make('p','Sin puntuaciones publicadas para la selección.'));
  const subset = ['history-topic', 'region', 'outcome', 'search'].some(id => get(id).value.trim());
  const composition = editions.map(([year, count]) => {
    const entries = rows.filter(row => row.anio_convocatoria === year);
    const submitted = editionParticipation.find(edition => edition.year === year)?.submitted;
    const total = subset ? count : Math.max(count, submitted ?? count);
    const groups = compositionBreakdown(entries, total);
    const row = make('div');
    row.className = 'step-composition-row';
    const heading = make('div');
    heading.className = 'step-outcome-heading';
    heading.append(make('strong', year), make('span', fmt.format(total) + ' expedientes'));
    const track = make('div');
    track.className = 'bar-track step-composition';
    track.setAttribute('aria-hidden', 'true');
    const labels = make('div');
    labels.className = 'step-bar-labels';
    for (const group of groups) {
      const fill = make('i');
      fill.className = group.style;
      fill.style.flexGrow = group.count;
      fill.title = group.label + ' ' + fmt.format(group.count) + ' · ' + percent(group.count, total);
      track.append(fill);
      labels.append(outcomeLabel(group, total));
    }
    const scored = scoresOf(entries);
    const grants = groups.find(group => group.style === 'granted')?.scores || [];
    const metrics = scored.length
      ? 'Media ' + fmt.format(meanScore(scored)) + ' pt · ' + (grants.length ? 'Menor nota concedida ' + fmt.format(Math.min(...grants)) + ' pt · ' : '') + scored.length + '/' + total + ' con nota'
      : 'Sin notas incorporadas';
    row.append(heading, track, labels, make('small', metrics));
    return row;
  });
  get('by-composition').replaceChildren(...(composition.length ? composition : [make('p','Sin datos para la selección.')]));
}
function collaborationByRegion(awards) {
  const pairs = awards.flatMap(row => {
    const regions = [...new Set(publishedRegions(row).map(region => region === 'Región de Murcia' ? 'Murcia' : region))].sort();
    return regions.flatMap((first, index) => regions.slice(index + 1).map(second => first + ' · ' + second));
  });
  return tally(pairs).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
}

function renderHistory() {
  const rows = selectedRows();
  get('open-edition-rules').hidden = !editionRules[get('year').value];
  const awards = rows.filter((r) => r.resultado === 'Concedido');
  const amounts = awards.map((r) => num(r.subvencion_eur)).filter(Number.isFinite);
  get('history-status').textContent = fmt.format(rows.length) + ' expedientes en la selección';
  renderMetrics(get('history-kpis'), [
    ['Concesiones',fmt.format(awards.length)],
    ['Subvención concedida',show(amounts.length ? amounts.reduce((a,b) => a+b,0) : NaN,eur)],
    ['Con CCAA del consorcio',fmt.format(rows.filter((r) => publishedRegions(r).length).length)],
    ['Con puntuación',fmt.format(rows.filter((r) => Number.isFinite(num(r.puntos))).length)],
  ]);
  const aidByYear = new Map();
  for (const r of awards) {
    const aid=num(r.subvencion_eur);
    if(Number.isFinite(aid)) aidByYear.set(r.anio_convocatoria,(aidByYear.get(r.anio_convocatoria)||0)+aid);
  }
  const compactEur=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR',notation:'compact',maximumFractionDigits:1});
  bars('by-year',[...aidByYear].sort(([a],[b])=>a.localeCompare(b)),compactEur);
  const outcomes = outcomeBreakdown(rows);
  renderOutcomeBars(rows, outcomes);
  renderScoreDistribution(rows, outcomes);
  scatter(get('by-scatter'),awards.map((r)=>({score:num(r.puntos),aid:num(r.subvencion_eur),name:caseText(r)})).filter((r)=>Number.isFinite(r.score)&&Number.isFinite(r.aid)), { wide: true });
  renderComparisons(rows);
  renderEditionParticipation(get('year').value, get('program').value);
  get('table-count').textContent=fmt.format(rows.length)+' expedientes';
  for (const button of get('edition-tabs').querySelectorAll('[data-year]')) {
    button.setAttribute('aria-pressed', !get('historical-results').hidden && button.dataset.year === get('year').value);
  }
  bars('by-region',tally(awards.flatMap(publishedRegions)).sort((a,b) => b[1]-a[1]));
  const collaboration = collaborationByRegion(awards);
  bars('by-pair', collaboration);
  collaborationMap(get('by-pair-map'), collaboration);
  const pages = Math.max(1,Math.ceil(rows.length / 20));
  state.page = Math.max(0,Math.min(pages-1,state.page));
  get('cases').replaceChildren(...rows.slice(state.page * 20, (state.page + 1) * 20).map(historicalCaseRow));
  get('pagination').hidden = pages <= 1;
  get('page').textContent = (state.page+1) + ' de ' + pages;
  get('prev').disabled = state.page === 0;
  get('next').disabled = state.page >= pages-1;
}
function historicalCaseRow(row) {
  const title = make('div');
  const code = make('strong', caseText(row));
  code.className = 'case-code';
  title.append(code, row.titulo || '—');
  appendTopics(title, historyTopics(row));
  const button = make('button', 'Ver ficha');
  button.type = 'button';
  button.setAttribute('aria-label', 'Ver ficha de ' + caseText(row));
  button.addEventListener('click', () => openCase(row));
  return cellRow([
    row.anio_convocatoria + ' · ' + row.programa, title, row.representante, caseRegions(row),
    row.resultado, show(num(row.puntos)), show(num(row.subvencion_eur), eur), button,
  ]);
}

function renderInnterconectaTopics() {
  const selected = get('innterconecta-topic').value;
  const rows = state.rows.filter(row => {
    const topics = historyTopics(row);
    return topics.length && matchesTopic(topics, selected);
  }).sort((a, b) => b.anio_convocatoria.localeCompare(a.anio_convocatoria) ||
    caseText(a).localeCompare(caseText(b), 'es'));
  get('innterconecta-topic-status').textContent = rows.length
    ? fmt.format(rows.length) + ' expedientes'
    : 'Sin expedientes con esa etiqueta.';
  get('innterconecta-topic-cases').replaceChildren(...rows.map(historicalCaseRow));
}

function openCase(r) {
  const detail = get('case-detail');
  get('case-title').textContent = caseText(r);
  const metrics = make('dl');
  metrics.className = 'step-metrics';
  renderMetrics(metrics,[
    ['Representante',r.representante || '—'],['Resultado',r.resultado],['Puntuación',show(num(r.puntos))],
    ['Presupuesto elegible',show(num(r.presupuesto_elegible_eur),eur)],['Subvención',show(num(r.subvencion_eur),eur)],
    ['CCAA',caseRegions(r)],
  ],true);
  detail.replaceChildren();
  if (r.titulo) detail.append(make('h3',r.titulo));
  appendTopics(detail, historyTopics(r));
  detail.append(metrics);
  if (r.referencia_sede) detail.append(make('p','Referencia en sede electrónica ' + r.referencia_sede));
  if (r.fecha_resolucion) detail.append(make('p','Resolución publicada el ' + r.fecha_resolucion + '.'));
  if (r.fecha_aprobacion_datos_abiertos) detail.append(make('p','Fecha de aprobación en Datos Abiertos ' + r.fecha_aprobacion_datos_abiertos));
  if (r.participantes_datos_abiertos) detail.append(make('p','Entidades en Datos Abiertos · ' + r.participantes_datos_abiertos.split(' | ').join(', ')));
  if (r.motivo) detail.append(make('p',r.motivo));
  if (r.estado_cobertura_ccaa) detail.append(make('p',r.estado_cobertura_ccaa));
  if (r.notas_cruce) detail.append(make('p',r.notas_cruce));
  const members = state.members.get(r.id_proyecto) || [];
  if (members.length) {
    detail.append(make('h3','Entidades identificadas'));
    const wrap = make('div'); wrap.className = 'table-scroll';
    const table = make('table'); table.className = 'step-table';
    const head = table.createTHead().insertRow();
    for (const label of ['Entidad','Rol','CCAA CDTI','Presupuesto','Subvención']) {
      const th = make('th',label); th.scope = 'col'; head.append(th);
    }
    table.createTBody().append(...members.map((m) => cellRow([m.entidad,m.rol,m.ccaa_cdti || '—',show(num(m.presupuesto_elegible_eur),eur),show(num(m.subvencion_eur),eur)])));
    wrap.append(table); detail.append(wrap);
  }
  const amounts = state.annualAmounts.get(r.id_proyecto) || [];
  if (amounts.length) {
    const showEntity = amounts.some(row => row.entidad);
    const showBudget = amounts.some(row => row.presupuesto_eur !== '');
    const columns = ['Periodo', ...(showEntity ? ['Entidad'] : []), ...(showBudget ? ['Presupuesto'] : []), 'Subvención'];
    const values = amounts.map(row => [
      row.periodo,
      ...(showEntity ? [row.entidad || '—'] : []),
      ...(showBudget ? [show(num(row.presupuesto_eur), eur)] : []),
      show(num(row.subvencion_eur), eur),
    ]);
    detail.append(make('h3', 'Importes por anualidad'), caseTable(columns, values));
    if (r.observacion_anualidades) detail.append(make('p', r.observacion_anualidades));
  }
  if (r.titulo) appendProjectResearch(detail, r.titulo, r.expediente, !amounts.length);
  get('case-dialog').showModal();
}
async function read(file) {
  const response = await fetch(root + file);
  if (!response.ok) throw Error('No se pudo cargar ' + file);
  return { rows: window.CBIData.parse(await response.text(), ',').records };
}
function options(id, values, reverse = false) {
  const unique = [...new Set(values.filter(Boolean))].sort((a,b) => a.localeCompare(b,'es'));
  if (reverse) unique.reverse();
  for (const value of unique) get(id).add(new Option(value,value));
}
function showEditionView(panelId) {
  get('historical-results').hidden = panelId !== 'historical-results';
  for (const id of ['tab-innterconecta-topics', 'tab-cdti']) {
    const button = get(id);
    const target = button.getAttribute('aria-controls');
    const active = target === panelId;
    button.setAttribute('aria-pressed', active);
    get(target).hidden = !active;
  }
  if (panelId !== 'historical-results') {
    for (const button of get('edition-tabs').querySelectorAll('[data-year]')) {
      button.setAttribute('aria-pressed', 'false');
    }
  }
  if (panelId === 'cdti-aprobados') loadCdti();
}

async function load() {
  const files = [
    ['proyectos.csv', 'proyectos'],
    ['socios.csv', 'entidades'],
    ['resultados_step_2025.csv?v=20261210-2', 'resultados STEP 2025'],
    ['escenario_2026.csv', 'escenario 2026'],
    ['resultados_historicos_adicionales.csv?v=20261210-1', 'resoluciones complementarias'],
    ['fichas_resoluciones.csv?v=20261210-3', 'fichas por expediente'],
    ['entidades_resoluciones.csv?v=20261210-3', 'entidades de las resoluciones'],
    ['anualidades_resoluciones.csv?v=20261210-3', 'importes por anualidad'],
  ];
  const fetched = await Promise.allSettled(files.map(([path]) => read(path)));
  const [projects, members, results, scenario, additionalResults, documentaryFacts, documentaryMembers, annualAmounts] =
    fetched.map(result => result.status === 'fulfilled' ? result.value : null);
  const awards = (projects?.rows || []).map((r) => ({...r,id_proyecto:r.id_proyecto || r.expediente}));
  state.results = results?.rows || [];
  for (const member of [...(members?.rows || []), ...(documentaryMembers?.rows || [])]) {
    if (!state.members.has(member.id_proyecto)) state.members.set(member.id_proyecto,[]);
    state.members.get(member.id_proyecto).push(member);
  }
  for (const row of annualAmounts?.rows || []) {
    if (!state.annualAmounts.has(row.id_proyecto)) state.annualAmounts.set(row.id_proyecto, []);
    state.annualAmounts.get(row.id_proyecto).push(row);
  }
  const listed = new Set(awards.map((r) => r.expediente).filter(Boolean));
  state.rows = [...awards,...state.results.filter((r) => !listed.has(r.expediente)).map((r) => ({
    ...r,id_proyecto:r.expediente,anio_convocatoria:'2025',programa:'STEP',subvencion_eur:r.subvencion_concedida_eur,
  }))];
  const seen = new Set(state.rows.flatMap(row => [row.id_proyecto, row.expediente]).filter(Boolean));
  for (const row of additionalResults?.rows || []) {
    const id = row.id_proyecto || row.expediente;
    if (!id || seen.has(id) || seen.has(row.expediente)) continue;
    state.rows.push({ ...row, id_proyecto: id });
    seen.add(id);
    if (row.expediente) seen.add(row.expediente);
  }
  const facts = new Map((documentaryFacts?.rows || []).map(row => [row.id_proyecto, row]));
  for (const row of state.rows) {
    const extra = facts.get(row.id_proyecto);
    if (!extra) continue;
    for (const field of ['titulo','representante','puntos','motivo','referencia_sede','fecha_resolucion','observacion_anualidades']) {
      if (!row[field] && extra[field]) row[field] = extra[field];
    }
  }
  const historicalYears = new Set(editionParticipation.map(edition => edition.year));
  options('program',state.rows.map((r) => r.programa));
  options('year',[...state.rows.map(row => row.anio_convocatoria), ...historicalYears],true);
  for(const option of get('year').options) {
    const label = option.value || 'Todos desde 2011';
    const button = make('button', label);
    button.type = 'button';
    button.dataset.year = option.value;
    button.setAttribute('aria-controls', 'historical-results');
    button.addEventListener('click', () => {
      showEditionView('historical-results');
      get('year').value = option.value;
      state.page = 0;
      renderHistory();
    });
    get('tab-innterconecta-topics').before(button);
  }
  options('region',state.rows.flatMap((r) => [...publishedRegions(r),r.ccaa_convocatoria]));
  options('outcome',state.rows.map((r) => r.resultado));
  for (const id of ['program','year','history-topic','region','outcome','search','order']) {
    get(id).addEventListener(id === 'search' ? 'input' : 'change',() => {state.page=0;renderHistory();});
  }
  get('prev').onclick = () => {state.page--;renderHistory();};
  get('next').onclick = () => {state.page++;renderHistory();};
  get('innterconecta-topic').addEventListener('change', renderInnterconectaTopics);
  renderInnterconectaTopics();
  const assumptions = scenario?.rows.find((r) => r.ejercicio === '2026');
  if (assumptions?.credito_eur) get('credits').value = assumptions.credito_eur;
  const scored = state.results.filter((r) => Number.isFinite(num(r.puntos))).length;
  get('demand').value = assumptions?.solicitudes_previstas || scored || '';
  updateForecast();
  renderHistory();
  const missing = fetched.flatMap((result, index) => result.status === 'rejected' ? [files[index][1]] : []);
  if (missing.length) {
    const notice = make('p','No se pudieron abrir: ' + missing.join(', ') + '.');
    notice.setAttribute('role','status');
    get('history-status').after(notice);
  }
}

let cdtiRows;
let loadingCdti = false;
let cdtiPage = 0;
const cdtiPageSize = 25;
const cdtiPartners = new Map();
const cdtiKey = (row) => JSON.stringify([row.proyecto, row.fecha, row.instrumento]);
const cdtiFilters = ['cdti-topic','cdti-year','cdti-instrument','cdti-search'];

function findProjectResearch(title, expediente) {
  const clean = normal(title).replace(/[^a-z0-9]+/g, ' ').trim();
  return projectDetails.find((project) => (expediente && project.id === expediente) || project.key === clean);
}

function caseTable(headers, rows) {
  const wrap = make('div');
  wrap.className = 'table-scroll';
  const table = make('table');
  table.className = 'step-table';
  const head = table.createTHead().insertRow();
  for (const title of headers) {
    const th = make('th', title);
    th.scope = 'col';
    head.append(th);
  }
  table.createTBody().append(...rows.map(cellRow));
  wrap.append(table);
  return wrap;
}

function appendProjectResearch(detail, title, expediente, showAnnual = true) {
  const project = findProjectResearch(title, expediente);
  if (!project) return;
  const section = make('section');
  section.className = 'step-case-section';
  section.append(make('h3', project.title), make('p', project.note));
  const facts = [...(project.facts || [])];
  if (project.id && project.id !== expediente) facts.unshift(['Expediente', project.id]);
  if (facts.length) {
    const metrics = make('dl');
    metrics.className = 'step-metrics';
    renderMetrics(metrics, facts, true);
    section.append(metrics);
  }
  if (project.annual && showAnnual) {
    section.append(make('h4', 'Presupuesto y subvención por periodo'), caseTable(
      ['Entidad', 'Presupuesto · 2025–2026', 'Subvención · 2025–2026', 'Presupuesto · 2027', 'Subvención · 2027'],
      project.annual.map(([name, ...amounts]) => [name, ...amounts.map(amount => show(amount, eur))]),
    ));
  }
  detail.append(section);
}

function cdtiCaseButton(row) {
  const button = make('button', 'Ver ficha');
  button.type = 'button';
  button.className = 'source-button';
  button.addEventListener('click', () => openCdtiCase(row));
  return button;
}

function cdtiCaseFacts(row, partners) {
  const unique = field => [...new Set(partners.map(partner => partner[field]).filter(Boolean))].join(' · ');
  return [
    ['Aprobación', row.fecha], ['Instrumento', row.instrumento], ['Tipo de ayuda', row.tipo],
    ['Presupuesto registrado', show(num(row.presupuesto), eur)], ['Aportación CDTI', show(num(row.aportacion), eur)],
    ['CCAA', row.ccaa.replaceAll(' | ', ' · ')], ['Área sectorial', unique('sector')], ['Origen de los fondos', unique('origen')],
  ];
}

function cdtiPartnerCells(partner) {
  return [
    partner.entidad,
    [partner.localidad, partner.provincia === partner.localidad ? '' : partner.provincia, partner.ccaa].filter(Boolean).join(' · '),
    { S: 'Sí', N: 'No' }[partner.pyme] || '—',
    show(num(partner.presupuesto), eur), show(num(partner.aportacion), eur),
  ];
}

const cdtiSearchText = value => normal(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function indexCdtiCase(row, topics, partners) {
  const research = findProjectResearch(row.proyecto);
  const fields = [row.proyecto, row.tema, row.beneficiarios, row.presupuesto, row.aportacion, ...topics.map(topic => topicLabels[topic])];
  fields.push(...cdtiCaseFacts(row, partners).map(([, value]) => value));
  for (const partner of partners) {
    fields.push(...cdtiPartnerCells(partner), partner.presupuesto, partner.aportacion);
  }
  if (research) {
    fields.push(research.title, research.id, research.note, ...(research.facts || []).flat());
    for (const [name, ...amounts] of research.annual || []) {
      fields.push(name, ...amounts, ...amounts.map(amount => show(amount, eur)));
    }
  }
  return cdtiSearchText(fields.join(' '));
}

function openCdtiCase(row) {
  const detail = get('case-detail');
  const partners = cdtiPartners.get(cdtiKey(row)) || [];
  const metrics = make('dl');
  metrics.className = 'step-metrics';
  renderMetrics(metrics, cdtiCaseFacts(row, partners).filter(([, value]) => value), true);
  get('case-title').textContent = row.proyecto;
  detail.replaceChildren();
  appendTopics(detail, row.topics);
  detail.append(metrics);
  if (partners.length) {
    const sector = make('section');
    sector.className = 'step-case-section';
    sector.append(make('h3', 'Beneficiarios registrados'), caseTable(
      ['Entidad', 'Localidad y CCAA registradas', 'Pyme', 'Presupuesto', 'Aportación CDTI'],
      partners.map(cdtiPartnerCells),
    ));
    detail.append(sector);
  }
  appendProjectResearch(detail, row.proyecto);
  get('case-dialog').showModal();
}

function catalogueCell(main, detail) {
  const box = make('div');
  box.append(make('strong', main || '—'));
  if (detail) box.append(make('small', detail));
  return box;
}

function renderCdti() {
  const [topic, year, instrument, search] = cdtiFilters.map(id => get(id).value);
  const query = cdtiSearchText(search).split(' ').filter(Boolean);
  const selection = cdtiRows.filter(row => matchesTopic(row.topics, topic) &&
    (!year || row.fecha.endsWith(year)) && (!instrument || row.instrumento === instrument) &&
    query.every(word => row.searchable.includes(word)),
  );
  const pages = Math.max(1, Math.ceil(selection.length / cdtiPageSize));
  cdtiPage = Math.min(cdtiPage, pages - 1);
  get('cdti-status').textContent = fmt.format(selection.length) + ' de ' + fmt.format(cdtiRows.length) + ' proyectos · 2014–2026';
  get('cdti-rows').replaceChildren(...selection.slice(cdtiPage * cdtiPageSize, (cdtiPage + 1) * cdtiPageSize).map(row => {
    const project = catalogueCell(row.proyecto);
    appendTopics(project, row.topics);
    return cellRow([
      project, row.fecha, catalogueCell(row.beneficiarios.replaceAll(' | ', ' · '), row.ccaa.replaceAll(' | ', ' · ')),
      catalogueCell(row.instrumento, row.tipo), show(num(row.presupuesto), eur), show(num(row.aportacion), eur), cdtiCaseButton(row),
    ]);
  }));
  if (!selection.length) {
    const empty = cellRow(['Sin proyectos con esos filtros.']);
    empty.firstElementChild.colSpan = 7;
    get('cdti-rows').append(empty);
  }
  get('cdti-pagination').hidden = pages <= 1;
  get('cdti-page').textContent = (cdtiPage + 1) + ' de ' + pages;
  get('cdti-prev').disabled = cdtiPage === 0;
  get('cdti-next').disabled = cdtiPage === pages - 1;
}

async function loadCdti() {
  if (loadingCdti || cdtiRows || document.body.dataset.cbiAccess !== 'granted') return;
  loadingCdti = true;
  get('cdti-status').textContent = 'Cargando proyectos aprobados…';
  try {
    const [{ rows }, { rows: partners }] = await Promise.all([
      read('cdti-movilidad.csv?v=20261209-3'),
      read('cdti-movilidad-entidades.csv?v=20261209-5'),
    ]);
    if (!rows.length || !partners.length) throw Error('Catálogo vacío');
    cdtiPartners.clear();
    for (const partner of partners) {
      const key = cdtiKey(partner);
      if (!cdtiPartners.has(key)) cdtiPartners.set(key, []);
      cdtiPartners.get(key).push(partner);
    }
    cdtiRows = rows.map(row => {
      const topics = cdtiTopics[row.tema] || [];
      return {
        ...row,
        topics,
        sortDate: row.fecha.split('/').reverse().join(''),
        searchable: indexCdtiCase(row, topics, cdtiPartners.get(cdtiKey(row)) || []),
      };
    }).sort((a,b) => b.sortDate.localeCompare(a.sortDate) || a.proyecto.localeCompare(b.proyecto,'es'));
    options('cdti-year', cdtiRows.map(row => row.fecha.slice(-4)), true);
    options('cdti-instrument', cdtiRows.map(row => row.instrumento));
    for (const id of cdtiFilters) get(id).addEventListener(id === 'cdti-search' ? 'input' : 'change', () => { cdtiPage = 0; renderCdti(); });
    get('cdti-prev').addEventListener('click', () => { cdtiPage--; renderCdti(); });
    get('cdti-next').addEventListener('click', () => { cdtiPage++; renderCdti(); });
    renderCdti();
  } catch {
    const retry = make('button', 'Reintentar');
    retry.type = 'button';
    retry.addEventListener('click', loadCdti);
    get('cdti-status').replaceChildren('No se pudo cargar el catálogo del CDTI. ', retry);
  } finally {
    loadingCdti = false;
  }
}

bindTabs();
for (const id of ['tab-innterconecta-topics', 'tab-cdti']) {
  const button = get(id);
  button.addEventListener('click', () => showEditionView(button.getAttribute('aria-controls')));
}
async function startApplication(access) {
  setupApplication();
  await load();
  const call = access?.call ?? (await CBI.requireCallAccess({ code: document.body.dataset.cbiAccessCode }))?.call;
  if (call) bindSimulationDraft(call.id);
}

if (document.body.dataset.cbiAccess === 'granted') {
  startApplication();
} else {
  document.addEventListener('cbi:access-granted', (event) => {
    startApplication(event.detail);
    if (get('tab-cdti').getAttribute('aria-pressed') === 'true') loadCdti();
  }, { once: true });
}
