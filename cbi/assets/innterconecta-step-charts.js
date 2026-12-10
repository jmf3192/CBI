import { collaborationOutlines, collaborationRegions } from './innterconecta-step-collaboration-map.js?v=20261210-24';

const ns = 'http://www.w3.org/2000/svg';
const palette = { blue:'#638ca5', navy:'#193a54', green:'#39846a', orange:'#c8813c', gray:'#a8bac9' };
const n = new Intl.NumberFormat('es-ES', {maximumFractionDigits:1});
function element(name, attrs, text) {
  const node = document.createElementNS(ns,name);
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  if (text != null) node.textContent = text;
  return node;
}
function chart(target, label, width, height) {
  const svg = element('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':label,class:'step-chart'});
  target.replaceChildren(svg);
  return svg;
}
function empty(target) {
  const p = document.createElement('p');
  p.className = 'small muted'; p.textContent = 'Sin datos para la selección.';
  target.replaceChildren(p);
}
export function collaborationMap(target, entries) {
  const links = entries.flatMap(([label, count]) => {
    const [from, to] = label.split(' · ').map(region => collaborationRegions.get(region));
    return from && to ? [{ from, to, label, count }] : [];
  });
  if (!links.length) {
    empty(target);
    return;
  }

  const svg = chart(target, 'Mapa de colaboración entre comunidades autónomas', 540, 500);
  svg.classList.add('step-collaboration-map');
  svg.setAttribute('aria-describedby', 'step-collaboration-map-source');
  svg.append(element('desc', { id: 'step-collaboration-map-source' },
    'Cartografía del Instituto Geográfico Nacional, distribuida por geoBoundaries y simplificada para este mapa. Licencia CC BY 4.0. https://www.geoboundaries.org/api/current/gbOpen/ESP/ADM1/'));
  svg.append(element('rect', { x: 23, y: 404, width: 162, height: 89, rx: 5, class: 'step-collaboration-inset' }));
  for (const d of collaborationOutlines) svg.append(element('path', { d, class: 'step-collaboration-shape' }));

  const max = Math.max(...links.map(link => link.count));
  for (const { from, to, label, count } of links) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const x = (from.x + to.x) / 2 - dy * .18;
    const y = (from.y + to.y) / 2 + dx * .18;
    const path = element('path', {
      d: 'M ' + from.x + ' ' + from.y + ' Q ' + x + ' ' + y + ' ' + to.x + ' ' + to.y,
      class: 'step-collaboration-link', 'stroke-width': 1.25 + 7 * count / max,
    });
    path.append(element('title', {}, label + ': ' + n.format(count) + (count === 1 ? ' proyecto' : ' proyectos')));
    svg.append(path);
  }

  const regions = new Set(links.flatMap(link => [link.from, link.to]));
  for (const { x, y, label } of regions) {
    svg.append(
      element('circle', { cx: x, cy: y, r: 4.5, class: 'step-collaboration-node' }),
      element('text', { x: x + 7, y: y - 7, class: 'step-collaboration-label' }, label),
    );
  }
}

export function histogram(target, scores, marks = [], { PAIP = false, series = [] } = {}) {
  if (!scores.length) return empty(target);
  const width=PAIP?1000:640,height=PAIP?280:236,x0=PAIP?25:40,y0=PAIP?239:198,plot=width-x0-25;
  const ceiling=PAIP?27:26, chartHeight=y0-ceiling;
  const step=5, bins=Array.from({length:100/step},()=>0);
  for (const score of scores) bins[Math.max(0,Math.min(bins.length-1,Math.floor(score/step)))]++;
  const max=Math.max(...bins,1);
  const svg=chart(target,'Histograma de puntuaciones de 0 a 100',width,height);
  const cut = marks.find((mark) => mark.cut && Number.isFinite(mark.value));
  if (PAIP && cut) {
    const x = x0 + plot * cut.value / 100;
    svg.append(element('rect', {x,y:ceiling,width:width-25-x,height:chartHeight,fill:'#e6f4ef'}));
  }
  for(let i=0;!PAIP&&i<=4;i++) {
    const y=y0-43*i;
    svg.append(element('line',{x1:x0,x2:width-15,y1:y,y2:y,class:'guide'}),element('text',{x:x0-6,y:y+4,'text-anchor':'end'},n.format(max*i/4)));
  }
  const layers = series.length ? series.map(({ label, color, scores }) => {
    const counts = Array.from({length: bins.length}, () => 0);
    for (const score of scores) counts[Math.max(0, Math.min(bins.length - 1, Math.floor(score / step)))]++;
    return { label, color, counts };
  }) : [{ color: PAIP ? '#c7d9e5' : palette.blue, counts: bins }];
  bins.forEach((count,i) => {
    let bottom = y0;
    const dx = x0 + i * plot / bins.length;
    const binWidth = plot / bins.length;
    for (const layer of layers) {
      const value = layer.counts[i];
      if (!value) continue;
      const h = value / max * chartHeight * (PAIP ? 0.76 : 1);
      const rect = element('rect', { x: dx + 2, y: bottom - h, width: binWidth - 4, height: h, fill: layer.color });
      if (!series.length) rect.setAttribute('rx', '2');
      const interval = (i * step) + '–' + ((i + 1) * step) + ' puntos';
      rect.append(element('title', {}, interval + ': ' + (layer.label ? layer.label + ' ' : '') + value));
      svg.append(rect);
      bottom -= h;
    }
    if (series.length && count) {
      svg.append(element('text', { x: dx + binWidth / 2, y: bottom - 5, 'text-anchor': 'middle' }, n.format(count)));
    }
  });
  for(let i=0;i<=100;i+=PAIP?20:10) svg.append(element('text',{x:x0+plot*i/100,y:y0+23,'text-anchor':'middle'},i));
  marks.filter((m)=>Number.isFinite(m.value)).forEach(({value,label,color,cut})=>{
    const x=x0+plot*value/100;
    const ink = PAIP ? (cut ? '#986b10' : '#001426') : palette[color];
    const line=element('line',{x1:x,x2:x,y1:PAIP?ceiling:18,y2:y0,stroke:ink,class:PAIP?'step-solid-reference':cut?'reference step-cut-reference':'reference'});
    line.append(element('title',{},label+': '+n.format(value)));
    svg.append(line);
    if (PAIP) {
      const tagWidth = 150;
      const tagX = Math.max(x0, Math.min(x - tagWidth / 2, width - 25 - tagWidth));
      const tagY = ceiling + (cut ? 4 : 33);
      svg.append(element('rect',{x:tagX,y:tagY,width:tagWidth,height:22,rx:3,fill:ink}));
      svg.append(element('text',{x:tagX+tagWidth/2,y:tagY+15,'text-anchor':'middle',class:'step-chart-tag'},label+': '+n.format(value)));
    }
  });
}
function axisDomain(values, minSpan, floor, ceiling = Infinity) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = Math.max(minSpan / 2, (high - low) * 0.06);
  return [Math.max(floor, low - pad), Math.min(ceiling, high + pad)];
}

export function scatter(target, entries, { wide = false } = {}) {
  const points = entries.filter(({ score, aid }) => Number.isFinite(score) && score >= 0 && score <= 100 && Number.isFinite(aid) && aid >= 0);
  if (!points.length) return empty(target);
  const width = wide ? 850 : 410;
  const height = 245;
  const left = 60, right = width - 18, top = 14, bottom = 205;
  const [minScore, maxScore] = axisDomain(points.map(({ score }) => score), 6, 0, 100);
  const [minAid, maxAid] = axisDomain(points.map(({ aid }) => aid), 100000, 0);
  const x = value => left + (right - left) * (value - minScore) / (maxScore - minScore);
  const y = value => bottom - (bottom - top) * (value - minAid) / (maxAid - minAid);
  const svg = chart(target, 'Relación entre puntuación y ayuda en euros. Ejes ajustados a los datos.', width, height);
  svg.classList.add('step-scatter-svg');
  const aidFormat = maxAid <= 500000 ? value => n.format(value / 1000) + ' mil €' : value => n.format(value / 1e6) + ' M€';
  for (let i = 0; i <= 4; i++) {
    const aid = minAid + (maxAid - minAid) * i / 4;
    const dy = y(aid);
    svg.append(element('line', {x1:left,x2:right,y1:dy,y2:dy,class:'guide'}),
      element('text', {x:left-6,y:dy+4,'text-anchor':'end'}, aidFormat(aid)));
  }
  for (let i = 0; i <= 5; i++) {
    const score = minScore + (maxScore - minScore) * i / 5;
    const dx = x(score);
    svg.append(element('line', {x1:dx,x2:dx,y1:top,y2:bottom,class:'guide'}),
      element('text',{x:dx,y:bottom+17,'text-anchor':'middle'}, n.format(score)));
  }
  for (const {score,aid,name,color='blue'} of points) {
    const dot = element('circle', {cx:x(score),cy:y(aid),r:color==='blue'?3:4.7,fill:palette[color],opacity:color==='blue'?0.65:1});
    dot.append(element('title', {}, name+' · '+n.format(score)+' puntos · '+n.format(aid)+' €'));
    svg.append(dot);
  }
  svg.append(element('text', {x:(left+right)/2,y:height-4,'text-anchor':'middle'}, 'Puntuación'));
}
export function wheel(target, detail, criteria) {
  const colors=['#7197ab','#637fbe','#39846a','#c8813c'];
  const svg=chart(target,'Peso de los criterios de evaluación',250,250);
  svg.setAttribute('role','group');
  let offset=0;
  criteria.forEach(([label,points],i) => {
    const value=offset; offset+=points;
    const arc=element('circle',{cx:125,cy:125,r:80,fill:'none',stroke:colors[i],
      'stroke-width':24,pathLength:100,'stroke-dasharray':(points-0.7)+' '+(100-points+0.7),
      'stroke-dashoffset':-value,transform:'rotate(-90 125 125)',role:'button',tabindex:0,'aria-label':label+' · '+points+' puntos'});
    const show=()=>{detail.textContent=label+' · '+points+' puntos de 100.';};
    arc.addEventListener('click',show);
    arc.addEventListener('keydown',(e)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}});
    svg.append(arc);
  });
  svg.append(element('text',{x:125,y:132,'text-anchor':'middle',style:'font-size:32px;fill:#001e34'},'100'),element('text',{x:125,y:153,'text-anchor':'middle'},'puntos'));
}

