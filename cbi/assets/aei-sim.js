import { histogram, scatter, wheel } from './innterconecta-step-charts.js?v=20261210-25';
const fmt=v=>v.toLocaleString("es-ES",{maximumFractionDigits:2});
const money = n => n.toLocaleString("es-ES",{style:"currency",currency:"EUR",maximumFractionDigits:0});
const common = {"Liderazgo digital":10,"Transición ecológica":10};
const strategy = {"Planes estratégicos":5,"Política industrial e I+D+i":5,"Prioridades y retos":10,...common};
const quality = {"Memoria técnica":10,"Memoria económica":10};
const criteria = [
  {"Estructura y gestión":15,"Dedicación":15,"Experiencia":10,"Recursos materiales":10,"Memoria económica":15,"Competitividad y autonomía":15,...common},
  {...quality,"Indicadores de viabilidad":20,"Competitividad y autonomía":15,...strategy},
  {...quality,"Competitividad y autonomía":20,...strategy,"Propiedad industrial e intelectual":5,"Impacto económico, social y ambiental":5}
];

function simulate(pool,n,budget,score,aid) {
  // Resample complete pairs so aid and scores remain correlated.
  let seed=2026, wins=0, sample;
  const ranks=[], seats=[], cuts=[];
  for(let trial=0;trial<350;trial++){
    let rank=1, spent=0;
    const rows=[];
    for(let i=0;i<n;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const row=pool[Math.floor(seed/4294967296*pool.length)];
      rows.push(row);
      if(row.score>=score){
        rank++;
        if(row.score>=50) spent+=row.aid;
      }
    }
    if(!trial) sample=rows.slice();
    rows.sort((a,b)=>b.score-a.score);
    let used=0, count=0;
    for(const row of rows){
      if(row.score<50 || used+row.aid>budget) break;
      used+=row.aid;
      count++;
    }
    seats.push(count);
    if(count) cuts.push(rows[count-1].score);
    ranks.push(rank);
    if(score>=50 && spent+aid<=budget) wins++;
  }
  ranks.sort((a,b)=>a-b);
  const median=values=>{
    values.sort((a,b)=>a-b);
    return values.length ? (values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2 : null;
  };
  return {sample,seats:median(seats),cut:median(cuts),rate:Math.round(wins/350*100),rank:Math.round((ranks[174]+ranks[175])/2),lo:ranks[35],hi:ranks[314]};
}

function distribution(sample,score,aid,budget){
  const bins=Array.from({length:20},()=>({count:0,sum:0,funded:0}));
  const index=v=>Math.min(19,Math.floor(v/5));
  let spent=0,cut=null;
  const ranked=[...sample].sort((a,b)=>b.score-a.score);
  for(const r of ranked){
    const bin=bins[index(r.score)];
    bin.count++;
    bin.sum+=r.aid;
    if(r.score>=50 && (spent+=r.aid)<=budget){
      bin.funded++;
      cut=r.score;
    }
  }
  const nearest=ranked.filter(r=>r.score>=score).slice(-4).concat([{score,aid,own:true}],ranked.filter(r=>r.score<score).slice(0,4));
  const position=ranked.filter(r=>r.score>=score).length+1;
  return `<section class="card hist"><h2>Detalle de la primera muestra</h2>
  <p class="small muted">Mínimo de 50 puntos · Corte provisional de 2026 de 64 puntos · Corte de esta muestra ${cut===null?"sin financiación":fmt(cut)}</p>
  <div class="table-scroll">
  <details open><summary>Solicitudes por tramo</summary><table class="step-table"><thead><tr><th>Puntos</th><th>Solicitudes</th><th>Con crédito</th><th>Ayuda estimada</th></tr></thead><tbody>
  ${bins.map((b,i)=>b.count||i===index(score)?`<tr class="${i===index(score)?"mine":""}"><td>${i*5}–${i===19?"100":"&lt;"+(i+1)*5}</td><td>${b.count}</td><td>${b.funded}</td><td>${money(b.sum)}</td></tr>`:"").reverse().join("")}</tbody></table></details>
  <details open><summary>Solicitudes cercanas a tu posición</summary><table class="step-table"><thead><tr><th>Puesto</th><th>Solicitud</th><th>Nota</th><th>Ayuda</th></tr></thead><tbody>
  ${nearest.map((r,i)=>`<tr class="${r.own?"mine":""}"><td>${position+i-nearest.findIndex(x=>x.own)}</td><td>${r.own?"Nuestro proyecto":"Simulada"}</td><td>${fmt(r.score)}</td><td>${money(r.aid)}</td></tr>`).join("")}</tbody></table></details></div></section>`;
}

export function mount(host,applications){
  const pool=applications.filter(r=>r.puntuacion && +r.solicitado_eur>0)
    .map(r=>({score:+r.puntuacion,aid:+r.subvencion_columna_fuente_eur||+r.solicitado_eur}));
  if(!pool.length) throw Error("Faltan solicitudes puntuadas de 2026.");
  const root=host.attachShadow({mode:"open"});
  const $=id=>root.getElementById(id);
  const field=(id,label,v,max,min=0)=>`<label>${label}<input type="number" id="${id}" required min="${min}" max="${max}" value="${v}"></label>`;
  root.innerHTML=`<link rel="stylesheet" href="../assets/paid-aragon-dashboard.css">
  <link rel="stylesheet" href="../assets/innterconecta-step.css?v=20261210-25">
  <style>
  :host{--navy:#001426;--line:#e5eaf0;--muted:#687483;--blue:#286aa6;--green:#39846a;color:#142033;font:14px "Avenir Next",Avenir,sans-serif}
  .input-tabs{grid-template-columns:repeat(3,1fr)}
  .sim-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:24px}
  .sim-heading h1{margin:0}
  .pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .step-budget-control input[type=number]{grid-column:2;width:112px;text-align:right;font-size:12px;font-weight:650;padding:4px 5px}
  .step-budget-control input[type=range]{grid-column:1/-1}
  .quick{display:flex;flex-wrap:wrap;gap:3px;margin:6px 0}
  .quick button{flex:1;padding:5px 3px;font-size:11px}
  #conditions>div{display:flex;align-items:center;justify-content:space-between;font-size:12px;gap:8px;margin:8px 0}
  #conditions{margin:12px 0 18px}
  .estimate{display:flex;justify-content:space-between;margin:9px 0 15px;font-size:12px}
  .step-choices button[aria-pressed=true]{background:#e4e9ee}
  .step-score-part{display:block}
  #project .pair label{min-width:0}
  .request-main input[type=checkbox]{width:15px;height:15px;margin:0}
  #partners fieldset{margin:12px 0;padding:12px 0 0;border-top:1px solid var(--line)}
  .entity{display:flex;align-items:center;gap:10px;font-size:12px}
  .entity select{flex:1;min-width:0;width:auto;padding:6px}
  .entity button{font-size:11px;padding:5px 8px}
  .hist tr.mine{background:#e8f4ee;color:#225846;font-weight:650}
  .hist summary{cursor:pointer;padding:12px 0}
  .hist table{font-size:12px;white-space:nowrap}
  .hist td:not(:first-child),.hist th:not(:first-child){text-align:right}
  #results,.hist,.table-scroll{min-width:0}
  .table-scroll{overflow:auto}
  #forecast-results{grid-template-columns:repeat(2,minmax(0,1fr))}
  #forecast-results article{min-width:0}
  .step-score-part output{float:right}
  .step-score-part input{width:100%}
  @media(max-width:560px){#forecast-results article{padding:10px}#forecast-results strong{font-size:21px}.pair{grid-template-columns:1fr}}
  </style>
  <div class="sim-heading"><h1>Simulador de solicitud AEI 2026</h1><div class="source-actions"><a class="source-button" target="_blank" rel="noopener" href="https://www.infosubvenciones.es/bdnstrans/api/convocatorias/documentos?idDocumento=1462565">Convocatoria ↗</a><a class="source-button" target="_blank" rel="noopener" href="https://www.boe.es/buscar/doc.php?id=BOE-A-2025-16476">Bases ↗</a></div></div>
  <div class="request-layout"><div class="request-main">
  <div class="input-tabs">${["Proyecto y presupuesto","Elegibilidad y criterios","Escenario"].map((t,i)=>`<button aria-selected="${i===0}">${t}</button>`).join("")}</div>
  <section class="card" id="project"><h2>Proyecto y participantes</h2>
  <div class="pair"><label>Línea de actuación<select id="line"><option>1 · Funcionamiento</option><option>2 · Viabilidad técnica</option><option selected>3 · I+D+i</option></select></label>
  <label id="rd">Actividad<select id="type"><option>Investigación industrial</option><option>Desarrollo experimental</option><option>Innovación en procesos u organización</option></select></label>
  </div><div id="conditions"><label id="diff"><input type="checkbox" id="spread"> Amplia difusión de resultados</label>
  <label><input type="checkbox" id="startup"> Participa una empresa emergente certificada</label></div>
  <div id="ageBox"><label>Antigüedad de la AEI<select id="age"><option value="0">Menos de un año</option><option>1</option><option selected>2</option><option>3</option><option>4</option></select></label></div>
  <div class="step-info-line"><h2>Presupuesto por participante</h2></div><div class="estimate"><span id="costTotal"></span><strong id="aidTotal"></strong></div><div id="partners"></div><button class="source-button" id="add">+ Añadir participante</button>
  <p class="small muted">Se presupone inscripción vigente, vinculación de los socios y cumplimiento documental. Inicio posterior a la solicitud y ejecución de hasta 12 meses desde el día siguiente a la publicación del extracto.</p></section>
  <section class="card" hidden><h2>Autoevaluación</h2><div id="sliders"></div><p id="bonus"></p></section>
  <section class="card" hidden><h2>Escenario de competencia</h2>${field("n","Solicitudes competidoras puntuadas",pool.length,1000,1)}${field("budget","Dotación disponible (€)",9000000,100000000,1)}
  <p>La propuesta provisional de 2026 contiene ${applications.length} expedientes. Se toman ${pool.length} con nota e importe y se excluyen los demás. El corte observado fue de 64 puntos.</p>
  <button class="source-button" id="download">Descargar población estimada (CSV)</button></section>
  </div><aside class="assessment-side" id="results" aria-live="polite"></aside></div>`;
  const tabs=root.querySelectorAll(".input-tabs button");
  tabs.forEach((b,i)=>b.onclick=()=>{
    tabs.forEach((t,j)=>t.setAttribute("aria-selected",i===j));
    root.querySelectorAll(".request-main section").forEach((s,j)=>s.hidden=i!==j);
  });
  function quick(input,values,max,step,label){
    const box=document.createElement("div");
    box.className="step-choices quick";
    const slider=document.createElement("input");
    slider.type="range";slider.min=step;slider.step=step;slider.max=max;
    slider.setAttribute("aria-label",label);
    slider.value=input.value;
    slider.oninput=()=>{input.value=slider.value};
    input.oninput=()=>{slider.value=input.value};
    const control=document.createElement("div");
    control.className="step-budget-control";
    const parent=input.parentElement;
    parent.after(control);
    control.append(parent,slider);
    if(input.closest("fieldset") || input.id==="n" || input.id==="budget"){
      parent.replaceWith(Object.assign(document.createElement("span"),{textContent:parent.textContent.trim()}),input);
      input.setAttribute("aria-label",label);
    }
    const fill=()=>{
      slider.style.setProperty("--step-score-fill",100*(+slider.value-step)/(max-step)+"%");
      [...box.children].forEach((b,i)=>b.setAttribute("aria-pressed",values[i]===+input.value));
    };
    slider.addEventListener("input",fill);
    input.addEventListener("input",fill);
    fill();
    for(const v of values){
      const b=document.createElement("button");
      b.textContent=v>=1e6?v/1e6+" M€":v>=1000?v/1000+" k€":v;
      b.onclick=()=>{input.value=slider.value=v;fill();update()};
      box.append(b);
    }
    control.after(box);fill();
  }
  quick($("n"),[100,pool.length,200,250,350],1000,1,"Competidoras");
  quick($("budget"),[5000000,7000000,9000000,12000000,15000000],30000000,100000,"Crédito disponible");
  for(const id of ["spread","startup"]){
    const input=$(id),parent=input.parentElement;
    const row=document.createElement("div");
    row.id=parent.id;
    parent.removeAttribute("id");
    parent.replaceWith(row);
    const label=parent.textContent.trim();
    row.innerHTML=`<span>${label}</span><div class="step-choices" role="group" aria-label="${label}"><button aria-pressed="false">Sí</button><button aria-pressed="true">No</button></div>`;
    input.hidden=true;
    row.append(input);
    const choices=row.querySelectorAll("button");
    choices.forEach((button,i)=>button.onclick=()=>{
      input.checked=i===0;
      choices.forEach((b,j)=>b.setAttribute("aria-pressed",i===j));
      update();
    });
  }
  const line=()=>$("line").selectedIndex;
  function add(cost=50000){
    const first=!$("partners").children.length;
    const el=document.createElement("fieldset");
    el.innerHTML=`<div class="entity"><strong>${first?"Solicitante":"Participante"}</strong><select aria-label="Tipo de entidad" ${first||line()!==2?"disabled":""}><option>AEI</option><option ${!first&&line()===2?"selected":""}>Pequeña</option><option>Mediana</option><option>Grande</option></select>${first?"":'<button type="button">Quitar</button>'}</div><label>Presupuesto elegible (€)<input type="number" required min="1" max="100000000" value="${cost}"></label>`;
    if(!first) el.querySelector("button").onclick=()=>{el.remove();update()};
    $("partners").append(el);
    quick(el.querySelector("input"),[20000,40000,80000,120000,200000],500000,5000,"Coste del participante");
  }
  $("add").onclick=()=>{add();update()};
  function reset(){
    const l=line();
    $("conditions").hidden=$("rd").hidden=l!==2;
    $("ageBox").hidden=l!==0;
    $("add").hidden=l===0;
    $("partners").replaceChildren();
    (l===2?[40000,120000,120000]:[120000]).forEach(cost=>add(cost));
    $("sliders").innerHTML=Object.entries(criteria[l]).map(([name,max])=>`<label class="step-score-part">${name}<output></output><input type="range" min="0" max="${max}" step="0.5" value="${max*.7}"></label>`).join("");
  }
  let timer;
  function update(){
    clearTimeout(timer);
    const l=line(), type=$("type").selectedIndex;
    $("diff").hidden=type===2;
    const people=Array.from($("partners").children,e=>({kind:e.querySelector("select").selectedIndex,cost:+e.querySelector("input").value}));
    const total=people.reduce((s,p)=>s+p.cost,0);
    const clusters=people.filter(p=>!p.kind).length;
    const smes=people.filter(p=>[1,2].includes(p.kind)).length;
    const extra=clusters>=2||smes>=3;
    const cap=[70000,clusters>=2?70000:50000,(type===2?150000:200000)+(extra?50000:0)][l];
    const raw=people.reduce((s,{kind,cost})=>{
      const pct=l!==2?50:type===2?(kind===3?15:50):Math.min(type?60:80,(type?25:50)+[0,20,10,0][kind]+($("spread").checked?15:0));
      return s+cost*pct/100;
    },0);
    const aid=Math.min(cap,raw);
    let score=(clusters>=2?5:0)+(l===2&&$("startup").checked?5:0);
    $("bonus").textContent=l?`Coordinación · ${score} puntos automáticos por participación de dos o más AEI${l===2?" y de empresas emergentes certificadas":""}.`:"";
    for(const input of $("sliders").querySelectorAll("input")){
      score+=+input.value;
      input.previousElementSibling.textContent=fmt(+input.value)+" / "+input.max;
    }
    const error=root.querySelector("#partners :invalid,#n:invalid,#budget:invalid")?"Revisa los costes y el escenario. Usa importes enteros positivos dentro de los límites.":
      !l&&!$("age").validity.valid?"La AEI debe tener entre 0 y 4 años.":
      l===2&&smes<2?"Se requieren al menos dos pymes además de la AEI.":
      l&&people.some(p=>100*p.cost<total*(l===2&&!p.kind?4:10))?"Participación mínima del 10 % por entidad, salvo las AEI de línea 3 (4 %).":
      l===2&&type===2&&people.some(p=>p.kind===3)&&people.reduce((s,p)=>s+([1,2].includes(p.kind)?p.cost:0),0)<total*.3?"Las pymes deben asumir al menos el 30 % del coste al colaborar con grandes empresas en innovación de procesos u organización.":
      l===2&&people.reduce((s,p)=>s+(p.kind===3?p.cost:0),0)>total/2?"Las grandes empresas no pueden superar el 50 % del presupuesto.":"";
    $("costTotal").textContent="Coste · "+money(total);
    $("aidTotal").textContent=error?"Ayuda pendiente":"Ayuda · "+money(aid);
    $("download").disabled=!!error;
    const results=$("results");
    if(error){
      results.innerHTML=`<section class="card"><h2>Revisa la solicitud</h2><p role="alert">${error}</p></section>`;
      return;
    }
    const n=+$("n").value;
    const {sample,rank,rate,lo,hi,seats,cut}=simulate(pool,n,+$("budget").value,score,aid);
    const scores=sample.map(r=>r.score);
    const average=scores.reduce((a,b)=>a+b,0)/n;
    const cutoff=cut===null?"—":fmt(cut);
    results.innerHTML=`<div id="forecast-results" class="summary-grid" role="status"></div>
          <div class="competition-overview">
            <section class="card competition-card">
              <div class="heading"><h2>Distribución de puntuaciones</h2><span class="small muted" id="score-population"></span></div>
              <div id="forecast-distribution" class="competition-chart"></div>
              <div class="competition-metrics">
                <div><strong id="own-score">—</strong><span>Nuestro proyecto</span></div>
                <div><strong id="mean-score">—</strong><span>Media estimada</span></div>
                <div><strong id="cut-score">—</strong><span>Corte simulado 2026</span></div>
              </div>
            </section>
          </div>
          <div class="competition-secondary step-secondary">
            <section class="card scoring-guide">
              <div class="panel-heading"><h2>Esquema de puntuación</h2></div>
              <div id="step-score-wheel" class="score-weight-circle"></div>
              <p class="small muted" id="step-weight-detail" role="status">Pulsa un segmento para consultar el criterio.</p>
            </section>
            <section class="card scatter-simulation">
              <div class="heading"><h2>Ayuda y puntuación</h2></div>
              <div id="forecast-scatter" class="competition-chart"></div>
              <p class="chart-legend"><span class="legend-point"></span> estimada <span class="legend-point own"></span> Nuestro proyecto </p>
            </section>
          </div>
          <div class="simulation-summary">
            <section class="card probability-card"><div class="probability-ring" id="step-prob-ring"><strong id="step-prob">—</strong></div><div><h2>Probabilidad de aprobación simulada</h2><p class="small muted" id="step-prob-note">Completa los requisitos, la puntuación y la ayuda solicitada.</p></div></section>
            <section class="card step-rank-card">
              <p class="small muted">Posición en la muestra</p>
              <div class="step-rank-summary">
                <strong class="rank-value" id="step-rank" aria-label="Puesto mediano simulado">—</strong>
                <span class="step-rank-range" id="step-rank-range"></span>
              </div>
              <div id="step-rank-scale" class="step-rank-scale" role="img" hidden>
                <span class="step-rank-track" aria-hidden="true"></span>
              </div>
            </section>
          </div>

    <section class="card assessment-card">
    <h2>Evaluación de la solicitud</h2>
    <div class="result-metric"><small>PUNTUACIÓN AUTOEVALUADA</small><strong>${fmt(score)} / 100</strong><p>${score<50?"No alcanza el mínimo de 50 puntos.":"Supera o iguala el mínimo de 50 puntos."}</p><div class="meter"><i style="width:${score}%"></i></div></div>
    <div class="result-metric"><small>SUBVENCIÓN MÁXIMA TEÓRICA</small><strong>${money(aid)}</strong><p>Presupuesto elegible de ${money(total)} · Límite de ${money(cap)}</p></div></section>
    ${distribution(sample,score,aid,+$("budget").value)}
    <details class="card"><summary>Cómo se calcula la ayuda y la posición</summary><p>Por intensidad corresponden ${money(raw)}, con un tope de ${money(cap)}. Se simula la petición máxima. En procesos se presupone colaboración efectiva y una participación mínima de las pymes del 30 %. Se asume que las AEI participantes son pymes a efectos de los límites de participación.</p>
    <p>Las dos tarjetas muestran medianas de 350 escenarios antes de añadir la solicitud. El corte se calcula entre escenarios con al menos un proyecto financiado. Se extraen con reemplazo pares de nota e importe de la propuesta provisional de 2026. Se usa la ayuda evaluada cuando consta y, en su defecto, la solicitada. El gráfico y el CSV muestran la primera muestra. La semilla fija permite comparar cambios.</p>
    <p>Se descuenta del crédito la ayuda de todas las solicitudes con nota igual o superior a la propia, suponiendo que se presentaron antes. La banda muestra los percentiles 10 y 90. La simulación mide competencia presupuestaria y presupone que se cumplen los restantes requisitos.</p></details>`;
    $("forecast-results").innerHTML=`<article><span>Proyectos financiables · mediana</span><strong>${fmt(seats)}</strong></article><article><span>Nota de corte · mediana</span><strong>${cutoff}</strong></article>`;
    $("own-score").textContent=fmt(score);
    $("mean-score").textContent=fmt(average);
    $("cut-score").textContent=cutoff;
    $("score-population").textContent=n+" solicitudes simuladas";
    histogram($("forecast-distribution"),scores,[
      {value:score,label:"Nuestro proyecto",color:"navy"},
      {value:cut,label:"Corte simulado",color:"orange",cut:true}
    ],{PAIP:true});
    const chart=$("forecast-distribution").querySelector("svg");
    for(const [v,label] of [[50,"Mínimo"],[64,"Corte provisional 2026"],[average,"Media"]]){
      const x=25+9.5*v;
      chart.insertAdjacentHTML("afterbegin",`<path d="M${x} 27V239" stroke="#68849b" stroke-dasharray="4 5"><title>${label} · ${fmt(v)}</title></path>`);
    }
    $("forecast-distribution").insertAdjacentHTML("afterend",'<p class="small muted">Mínimo de 50 puntos · Corte provisional AEI 2026 de 64 puntos</p>');
    scatter($("forecast-scatter"),[...sample.map((r,i)=>({...r,name:"Simulada "+(i+1)})),{score,aid,name:"Nuestro proyecto",color:"green"}]);
    const groups=[
      [["Estructura y dedicación",30],["Personal y recursos",20],["Memoria y competitividad",30],["Transición digital y ecológica",20]],
      [["Memorias e indicadores",40],["Competitividad",15],["Estrategia y prioridades",20],["Transición y cooperación",25]],
      [["Memorias y competitividad",40],["Estrategia y prioridades",20],["Transición digital y ecológica",20],["Coordinación, propiedad e impacto",20]]
    ];
    wheel($("step-score-wheel"),$("step-weight-detail"),groups[l]);
    $("step-prob").textContent=rate+" %";
    $("step-prob-ring").style.setProperty("--step-probability",rate+"%");
    $("step-prob-note").textContent=score<50?"Por debajo del mínimo de 50 puntos.":"Frecuencia de financiación en 350 escenarios.";
    $("step-rank").textContent=rank+" de "+(n+1);
    $("step-rank-range").textContent="80 % central · "+lo+"–"+hi;
    const scale=$("step-rank-scale");
    scale.hidden=false;
    scale.setAttribute("aria-label","Puesto mediano "+rank+", intervalo de "+lo+" a "+hi);
    for(const [key,v] of Object.entries({start:lo,end:hi,position:rank}))scale.style.setProperty("--rank-"+key,100*(v-1)/n+"%");
    $("download").onclick=()=>{
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob(["id,puntuacion,ayuda_estimada_eur\n"+sample.map((p,i)=>[i+1,p.score,p.aid].join(",")).join("\n")],{type:"text/csv"}));
      a.download="AEI-2026-poblacion-estimada.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
  }
  root.addEventListener("input",e=>{if(e.target===$("line")) reset();if(e.target.type==="range"){clearTimeout(timer);timer=setTimeout(update,100)}else update()});
  reset();update();
}
