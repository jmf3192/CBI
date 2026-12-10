export const territories = ['Andalucía', 'Baleares', 'Canarias', 'Castilla-La Mancha', 'Castilla y León', 'Comunidad Valenciana', 'Extremadura', 'Galicia', 'Murcia'];
export const criteria = [
  ['Tecnología STEP e innovación', 15, 7],
  ['Calidad, ejecución y explotación', 30, 15],
  ['Capacidad del consorcio', 35, 0],
  ['Impacto socioeconómico y ambiental', 20, 0],
];
const rates = { small: [0.80, 0.60], medium: [0.75, 0.50], large: [0.65, 0.40] };

export const minimumPartnerBudget = 175000;
export const maximumPartnerBudget = 4000000 * 0.7;

export function assess({ partners, research, scope, independent, checked, scores, groupShare = true }) {
  const validAmount = (value) => Number.isFinite(value) && value >= 0;
  const sum = (values) => values.reduce((a, b) => a + b, 0);
  const costed = partners.every((p) => p.activity !== '' && validAmount(p.industrial) && validAmount(p.experimental));
  const costs = partners.map((p) => costed ? p.industrial + p.experimental : 0);
  const total = sum(costs);
  const groups = new Map();
  partners.forEach((p, i) => {
    const group = p.group.trim().toLocaleLowerCase('es');
    const key = group ? 'grupo:' + group : 'empresa:' + i;
    groups.set(key, (groups.get(key) || 0) + costs[i]);
  });
  const shares = [...groups.values()];
  const regions = new Set(partners.map((p) => p.region).filter((r) => territories.includes(r)));
  const sizing = partners.every((p) => Object.hasOwn(rates, p.size));
  const eligibility = [
    ['Ámbito tecnológico STEP', scope ? true : null],
    ['Consorcio de 2 a 6 empresas', partners.length >= 2 && partners.length <= 6],
    ['Al menos dos empresas autónomas y grupos de vinculación revisados', independent],
    ['Al menos una pyme', sizing ? partners.some((p) => p.size !== 'large') : null],
    ['Al menos dos CCAA elegibles y una por empresa', partners.every((p) => territories.includes(p.region)) ? regions.size >= 2 : null],
    ['Presupuesto total entre 1 y 4 M€ y mínimo de 175.000 € por empresa', costed ? total >= 1e6 && total <= 4e6 && costs.every((a) => a >= minimumPartnerBudget) : null],
    ['Participación máxima del 70 % por empresa', costed && total > 0 ? shares.every((a) => 10 * a <= 7 * total) : null],
    ['Subcontratación de investigación de al menos el 10 %', total > 0 && validAmount(research) ? 10 * research >= total && research <= total : null],
    ['Resto de condiciones y documentación revisadas', checked ? true : null],
  ];
  const aid = costed && sizing && groupShare === true && eligibility[2][1] === true && eligibility[3][1] === true && eligibility[6][1] === true
    ? partners.map((p) => p.industrial * rates[p.size][0] + p.experimental * rates[p.size][1]) : null;
  const scored = scores.length === criteria.length && scores.every((v, i) => validAmount(v) && v <= criteria[i][1]);
  const score = scored ? sum(scores) : null;
  const scorePass = scored ? score >= 50 && scores.every((v, i) => v >= criteria[i][2]) : null;
  return { eligibility, total: costed ? total : null, aid, maxAid: aid ? sum(aid) : null, score, scorePass, regions: [...regions] };
}

export function allocateRequestedAid(amount, maximums) {
  if (!Number.isFinite(amount) || !maximums?.length ||
      maximums.some(value => !Number.isFinite(value) || value < 0)) return null;

  const requested = BigInt(Math.round(amount * 100));
  const limits = maximums.map(value => BigInt(Math.round(value * 100)));
  const total = limits.reduce((sum, limit) => sum + limit, 0n);
  if (requested <= 0n || requested > total) return null;

  const shares = limits.map(limit => {
    const weighted = requested * limit;
    return { cents: weighted / total, remainder: Number(weighted % total) };
  });
  const unallocated = requested - shares.reduce((sum, share) => sum + share.cents, 0n);
  // Assign any rounding cents to the companies with the largest fractional shares.
  const roundingOrder = [...shares].sort((a, b) => b.remainder - a.remainder);
  for (const share of roundingOrder.slice(0, Number(unallocated))) share.cents += 1n;
  return shares.map(share => Number(share.cents) / 100);
}

function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Calibrated against the illustrative 62- and 90-point reference scenarios.
const scoreUncertaintyScale = 5.15;

export function forecast({ credits, demand, scores, grants, manual = [], own = null, repetitions = 350 }) {
  if (!(Number.isFinite(credits) && credits > 0 && Number.isInteger(demand) && demand >= 1 && demand <= 2000)) return null;
  if (!scores.length || !grants.length || scores.some((x) => !Number.isFinite(x) || x < 0 || x > 100) || grants.some((x) => !Number.isFinite(x) || x <= 0)) return null;
  if (manual.length > demand || manual.some(({score, aid}) => !Number.isFinite(score) || score < 0 || score > 100 || !Number.isFinite(aid) || aid <= 0)) return null;
  const scenarioRandom = random(2027);
  const counts = [], cutoffs = [], ranks = [], relativeRanks = [];
  const ownValid = own && Number.isFinite(own.score) && own.score >= 50 && own.score <= 100 && Number.isFinite(own.aid) && own.aid > 0;
  let ownFunded = 0;
  let allFunded = 0;
  for (let trial = 0; trial < repetitions; trial++) {
    // Separate each population's seed so changing demand reuses the same draws.
    const rnd = random(Math.floor(scenarioRandom() * 4294967296));
    const demandFactor = 0.75 + 0.5 * scenarioRandom();
    const scoreDraw = scenarioRandom() + 0.5 / 4294967296;
    const scoreChange = scoreUncertaintyScale * Math.log(scoreDraw / (1 - scoreDraw));
    const ownTie = scenarioRandom();
    const competitorCount = Math.max(manual.length, 1, Math.min(2000, Math.round(demand * demandFactor)));
    const pick = (items) => items[Math.floor(rnd() * items.length)];
    const ranking = manual.map(row => ({ ...row, tie: rnd() }));
    for (let i = manual.length; i < competitorCount; i++) {
      ranking.push({ score: pick(scores), aid: pick(grants), tie: rnd() });
    }

    const ownScore = ownValid ? Math.min(100, own.score + scoreChange) : null;
    if (ownScore !== null && ownScore >= 50) {
      ranking.push({ score: ownScore, aid: own.aid, own: true, tie: ownTie });
    }
    const eligible = ranking.filter(row => row.score >= 50)
      .sort((a, b) => b.score - a.score || a.tie - b.tie);
    if (ownScore !== null && ownScore >= 50) {
      const index = eligible.findIndex(row => row.own);
      ranks.push(index + 1);
      relativeRanks.push(index / Math.max(1, eligible.length - 1));
    }
    let available = credits, count = 0;
    for (const entry of eligible) {
      if (entry.aid > available) {
        if (count) cutoffs.push(eligible[count - 1].score);
        break;
      }
      available -= entry.aid;
      if(entry.own)ownFunded++;
      count++;
    }
    if (count === eligible.length) allFunded++;
    counts.push(count);
  }
  const quantile = (values, p) => values[Math.round((values.length - 1) * p)];
  const centralRange = values => values.length ? [quantile(values, 0.1), quantile(values, 0.9)] : null;
  ranks.sort((a,b) => a-b);
  relativeRanks.sort((a, b) => a - b);
  counts.sort((a,b) => a-b);
  cutoffs.sort((a,b) => a-b);
  return {
    seats: [0.1, 0.5, 0.9].map((p) => quantile(counts, p)),
    cutoff: cutoffs.length ? [0.1, 0.5, 0.9].map((p) => quantile(cutoffs, p)) : null,
    allFunded: allFunded / repetitions,
    ownChance: ownValid ? ownFunded / repetitions : null,
    ownFunded: ownValid ? ownFunded : null,
    ownRank: ranks.length ? quantile(ranks,0.5) : null,
    ownRelativeRank: relativeRanks.length ? quantile(relativeRanks, 0.5) : null,
    ownRankRange: centralRange(ranks),
    ownRelativeRankRange: centralRange(relativeRanks),
    repetitions,
  };
}

