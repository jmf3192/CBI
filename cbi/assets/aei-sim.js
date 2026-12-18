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
  const ranks=[];
  for(let trial=0;trial<350;trial++){
    let rank=1, spent=0;
    const rows=[];
    for(let i=0;i<n;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const row=pool[Math.floor(seed/4294967296*pool.length)];
      if(!trial) rows.push(row);
      if(row.score>=score){
        rank++;
        if(row.score>=50) spent+=row.aid;
      }
    }
    if(!trial) sample=rows;
    ranks.push(rank);
    if(score>=50 && spent+aid<=budget) wins++;
  }
  ranks.sort((a,b)=>a-b);
  return {sample,rate:Math.round(wins/350*100),rank:ranks[175],lo:ranks[35],hi:ranks[314]};
}

export function mount(host,applications){
  const pool=applications.filter(r=>r.puntuacion && +r.solicitado_eur>0)
    .map(r=>({score:+r.puntuacion,aid:+r.subvencion_columna_fuente_eur||+r.solicitado_eur}));
  if(!pool.length) throw Error("Faltan solicitudes puntuadas de 2026.");
  const root=host.attachShadow({mode:"open"});
  const $=id=>root.getElementById(id);
  const field=(id,label,v,max,min=0)=>`<label>${label}<input type="number" id="${id}" required min="${min}" max="${max}" value="${v}"></label>`;
  root.innerHTML=`<link rel="stylesheet" href="../assets/paid-aragon-dashboard.css">
  <style>
  :host{--navy:#001426;--line:#e5eaf0;--muted:#687483;--blue:#286aa6;--green:#39846a;color:#142033;font:14px "Avenir Next",sans-serif}
  [hidden]{display:none!important}.input-tabs{grid-template-columns:repeat(3,1fr)}
  .request-main{max-height:none;position:static}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  label{display:block;margin:10px 0}input,select{width:100%;margin-top:5px}input:invalid{border-color:#b54b33}
  input[type=checkbox]{width:auto}input[type=range]{accent-color:#286aa6}
  .card{min-width:0}output{float:right;color:#286aa6}summary,button{cursor:pointer}
  .band{height:17px;border-radius:6px;margin:12px 0}svg{width:100%;display:block}
  #results{min-width:0;display:grid;gap:15px}#results>*{margin:0}.heading{flex-wrap:wrap}
  @media(max-width:950px){.request-layout{display:grid;grid-template-columns:1fr}}
  </style>
  <div class="heading"><h2>Simulador de solicitud AEI 2026</h2><div class="source-actions"><a class="source-button" target="_blank" rel="noopener" href="https://www.infosubvenciones.es/bdnstrans/api/convocatorias/documentos?idDocumento=1462565">Convocatoria ↗</a><a class="source-button" target="_blank" rel="noopener" href="https://www.boe.es/buscar/doc.php?id=BOE-A-2025-16476">Bases ↗</a></div></div>
  <div class="request-layout"><div class="request-main">
  <div class="input-tabs">${["Proyecto","Criterios","Escenario"].map((t,i)=>`<button aria-selected="${i===0}">${t}</button>`).join("")}</div>
  <section class="card" id="project"><h2>Proyecto y participantes</h2>
  <label>Línea de actuación<select id="line"><option>1 · Funcionamiento</option><option>2 · Viabilidad técnica</option><option selected>3 · I+D+i</option></select></label>
  <div id="rd"><label>Actividad<select id="type"><option>Investigación industrial</option><option>Desarrollo experimental</option><option>Innovación en procesos u organización</option></select></label>
  <label id="diff"><input type="checkbox" id="spread"> Amplia difusión de resultados</label>
  <label><input type="checkbox" id="startup"> Participa una empresa emergente certificada</label></div>
  <div id="ageBox">${field("age","Antigüedad de la AEI en años",2,4)}</div>
  <h2>Costes subvencionables</h2><p class="small muted">Introduce el coste de cada participante en euros. Se aplica el tipo base a las AEI, sin bonificación por tamaño.</p>
  <div id="partners"></div><button class="source-button" id="add">+ Añadir participante</button>
  <p class="small muted">Se presupone inscripción vigente, vinculación de los socios y cumplimiento documental. Inicio posterior a la solicitud y ejecución de hasta 12 meses desde el día siguiente a la publicación del extracto.</p></section>
  <section class="card" hidden><h2>Autoevaluación</h2><div id="sliders"></div><p id="bonus"></p></section>
  <section class="card" hidden><h2>Escenario de competencia</h2>${field("n","Solicitudes competidoras puntuadas",pool.length,1000,1)}${field("budget","Dotación disponible (€)",9000000,100000000,1)}
  <p>La propuesta provisional de 2026 contiene ${applications.length} expedientes. Se toman ${pool.length} con nota e importe y se excluyen los demás. El corte observado fue de 64 puntos.</p>
  <button class="source-button" id="download">Descargar población estimada (CSV)</button></section>
  </div><div id="results" aria-live="polite"></div></div>`;
  const tabs=root.querySelectorAll(".input-tabs button");
  tabs.forEach((b,i)=>b.onclick=()=>{
    tabs.forEach((t,j)=>t.setAttribute("aria-selected",i===j));
    root.querySelectorAll(".request-main section").forEach((s,j)=>s.hidden=i!==j);
  });
  const line=()=>$("line").selectedIndex;
  function add(cost=50000){
    const first=!$("partners").children.length;
    const el=document.createElement("div");
    el.className="pair";
    el.innerHTML=`<label>Entidad<select ${first||line()!==2?"disabled":""}><option>AEI</option><option ${!first&&line()===2?"selected":""}>Pequeña</option><option>Mediana</option><option>Grande</option></select></label><label>Coste (€) ${first?"":'<button type="button">Quitar</button>'}<input type="number" required min="1" max="100000000" value="${cost}"></label>`;
    if(!first) el.querySelector("button").onclick=()=>{el.remove();update()};
    $("partners").append(el);
  }
  $("add").onclick=()=>{add();update()};
  function reset(){
    const l=line();
    $("rd").hidden=l!==2;
    $("ageBox").hidden=l!==0;
    $("add").hidden=l===0;
    $("partners").replaceChildren();
    (l===2?[40000,120000,120000]:[120000]).forEach(cost=>add(cost));
    $("sliders").innerHTML=Object.entries(criteria[l]).map(([name,max])=>`<label><output></output>${name}<input type="range" min="0" max="${max}" step="0.5" value="${max*.7}"></label>`).join("");
  }
  function update(){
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
      input.previousElementSibling.textContent=input.value+" / "+input.max;
    }
    const error=root.querySelector("#partners :invalid,#n:invalid,#budget:invalid")?"Revisa los costes y el escenario. Usa importes enteros positivos dentro de los límites.":
      !l&&!$("age").validity.valid?"La AEI debe tener entre 0 y 4 años.":
      l===2&&smes<2?"Se requieren al menos dos pymes además de la AEI.":
      l&&people.some(p=>100*p.cost<total*(l===2&&!p.kind?4:10))?"Participación mínima del 10 % por entidad, salvo las AEI de línea 3 (4 %).":
      l===2&&type===2&&people.some(p=>p.kind===3)&&people.reduce((s,p)=>s+([1,2].includes(p.kind)?p.cost:0),0)<total*.3?"Las pymes deben asumir al menos el 30 % del coste al colaborar con grandes empresas en innovación de procesos u organización.":
      l===2&&people.reduce((s,p)=>s+(p.kind===3?p.cost:0),0)>total/2?"Las grandes empresas no pueden superar el 50 % del presupuesto.":"";
    $("download").disabled=!!error;
    const results=$("results");
    results.innerHTML='<div class="summary-grid">'+[["Presupuesto",money(total)],["Ayuda máxima",error?"—":money(aid)],["Puntuación",score+" / 100"]].map(([label,v])=>`<article><span>${label}</span><strong>${v}</strong></article>`).join("")+'</div>';
    if(error){results.insertAdjacentHTML("beforeend",`<div class="card" role="alert">${error}</div>`);return}
    const n=+$("n").value;
    const {sample,rank,rate,lo,hi}=simulate(pool,n,+$("budget").value,score,aid);
    const x=v=>42+v*5.25,y=v=>225-v/250000*205;
    const dots=sample.map(r=>`<circle cx="${x(r.score)}" cy="${y(r.aid)}" r="3.6" fill="#286aa688"><title>${r.score} pts · ${money(r.aid)}</title></circle>`).join("");
    results.insertAdjacentHTML("beforeend",`<section class="card"><h2>Ayuda y puntuación</h2>
    <svg viewBox="0 0 590 255" role="img" aria-label="Puntuación horizontal y ayuda vertical en miles de euros" font-size="11" fill="#687483">
    ${[0,50,100,150,200,250].map(v=>`<path d="M42 ${y(v*1000)}h525" stroke="#e5eaf0"/><text x="0" y="${y(v*1000)+4}">${v} k€</text>`).join("")}
    ${[0,20,40,60,80,100].map(v=>`<text x="${x(v)}" text-anchor="middle" y="245">${v}</text>`).join("")}
    <path d="M${x(50)} 15v210" stroke="#889aaa" stroke-dasharray="4 4"/>${dots}
    <circle cx="${x(score)}" cy="${y(aid)}" r="7" stroke="white" stroke-width="2" fill="#d87922"/></svg>
    <p class="small"><b style="color:#286aa6">● ${n} competidoras estimadas</b>　<b style="color:#bf6416">● Nuestro proyecto</b>　┆ Mínimo de 50 puntos</p></section>
    <div class="simulation-summary"><section class="card probability-card"><div class="probability-ring" style="--probability:${rate};--ring-color:#39846a"><strong>${rate}%</strong></div><div><h2>Probabilidad de aprobación simulada</h2><p class="small muted">${score<50?"Por debajo del mínimo de 50 puntos.":"Frecuencia con crédito suficiente en 350 escenarios."}</p></div></section>
    <section class="card"><p class="small muted">Posición mediana</p><strong class="rank-value">${rank} de ${n+1}</strong>
    <div class="band" style="background:linear-gradient(to right,#e8eff5 ${100*(lo-1)/(n+1)}%,#286aa6 0 ${100*hi/(n+1)}%,#e8eff5 0)"></div><span class="small">80 % central · puestos ${lo} a ${hi}</span></section></div>
    <details class="card"><summary>Cómo se calcula la ayuda y la posición</summary><p>Por intensidad corresponden ${money(raw)}, con un tope de ${money(cap)}. Se simula la petición máxima. En procesos se presupone colaboración efectiva y una participación mínima de las pymes del 30 %. Se asume que las AEI participantes son pymes a efectos de los límites de participación.</p>
    <p>Se extraen con reemplazo pares de nota e importe de la propuesta provisional de 2026. Se usa la ayuda evaluada cuando consta y, en su defecto, la solicitada. El gráfico y el CSV muestran la primera muestra. La semilla fija permite comparar cambios.</p>
    <p>Se descuenta del crédito la ayuda de todas las solicitudes con nota igual o superior a la propia, suponiendo que se presentaron antes. La banda muestra los percentiles 10 y 90. La simulación mide competencia presupuestaria y presupone que se cumplen los restantes requisitos.</p></details>`);
    $("download").onclick=()=>{
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob(["id,puntuacion,ayuda_estimada_eur\n"+sample.map((p,i)=>[i+1,p.score,p.aid].join(",")).join("\n")],{type:"text/csv"}));
      a.download="AEI-2026-poblacion-estimada.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
  }
  root.addEventListener("input",e=>{if(e.target===$("line")) reset();update()});
  reset();update();
}
