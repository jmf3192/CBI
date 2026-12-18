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

const guidance={
  "Estructura y gestión":["Cómo se organiza la AEI y si los gastos encajan con su dimensión.","Incluye un organigrama, quién aprueba el gasto y cómo se coordinan los socios."],
  "Dedicación":["Si las horas de gestión y coordinación corresponden al trabajo previsto.","Desglosa las horas por persona y tarea. Relaciona cada tarea con un hito del calendario."],
  "Experiencia":["La capacidad del equipo técnico y administrativo para ejecutar las tareas asignadas.","Relaciona cada perfil con proyectos anteriores, funciones y resultados comprobables."],
  "Recursos materiales":["La adecuación de los medios disponibles a la actividad de la AEI.","Identifica equipos, instalaciones, disponibilidad y uso previsto. Justifica qué necesidad cubre cada recurso."],
  "Memoria económica":["El detalle y la coherencia del presupuesto con el plan de trabajo.","Explica cantidades y precios unitarios. Cuadra las horas y los importes de cada entidad con el formulario y los entregables."],
  "Memoria técnica":["El detalle con el que se explica qué se quiere conseguir y cómo se ejecutará la actuación.","Define el punto de partida, el método, las tareas, los responsables y un resultado verificable por fase."],
  "Indicadores de viabilidad":["Si los indicadores cuantitativos y cualitativos permiten decidir si el futuro proyecto es viable.","Indica la fuente, el valor de partida y el umbral que justificaría continuar. Por ejemplo, fija el coste unitario y el rendimiento mínimo del proceso."],
  "Competitividad y autonomía":["La contribución a la competitividad de las empresas y a su autonomía estratégica.","Cuantifica el problema y la mejora prevista. Por ejemplo, identifica una dependencia de suministro y estima cuánto se reducirá."],
  "Planes estratégicos":["La relación con los desarrollos tecnológicos previstos por las AEI participantes.","Cita el objetivo y el apartado del plan estratégico de cada AEI. Vincula cada uno con una tarea concreta."],
  "Política industrial e I+D+i":["La alineación con estrategias industriales y de investigación nacionales y europeas.","Nombra la estrategia, la prioridad aplicable y el resultado del proyecto que contribuye a ella."],
  "Prioridades y retos":["La precisión con la que se identifica y justifica el reto de la convocatoria.","Cita el reto elegido, explica qué obstáculo resuelve el proyecto e indica cómo se comprobará la mejora."],
  "Liderazgo digital":["La mejora efectiva de la digitalización para las empresas destinatarias.","Describe el proceso actual, qué cambiará y qué indicador medirá la adopción. Por ejemplo, el porcentaje de operaciones trazables."],
  "Transición ecológica":["La contribución a la neutralidad climática, el ahorro energético y el uso sostenible de recursos.","Compara la situación inicial y la prevista en kWh, toneladas de CO₂ equivalente o consumo de materiales. Explica cómo se han estimado."],
  "Propiedad industrial e intelectual":["Los acuerdos de confidencialidad y la estrategia conjunta para proteger los resultados.","Documenta qué aporta cada socio, quién será titular de los resultados y cómo se regularán la protección y la explotación."],
  "Impacto económico, social y ambiental":["La acreditación del impacto en empresas e inversiones industriales mediante normas técnicas.","Identifica la norma aplicable y la certificación o informe del organismo acreditado. Comprueba su aplicabilidad antes de asignar puntos."],
  "Participación de varias AEI":["Se suman 5 puntos cuando participan al menos dos AEI, incluida la solicitante. Con una sola se obtienen 0.","El cálculo es automático. Añade otra entidad de tipo AEI en Proyecto y presupuesto si participa en la solicitud."],
  "Empresa emergente certificada":["Se suman 5 puntos si participa al menos una empresa emergente con certificación conforme a la Orden PCM/825/2023. En otro caso se obtienen 0.","Comprueba la certificación y marca Sí en Proyecto y presupuesto. Varias empresas certificadas no acumulan puntos adicionales."]
};

// Hold the other budgets fixed. Each required share gives an inequality in x.
function costRange(people,i,line,type,cap,rates){
  const peers=people.filter((_,j)=>j!==i);
  const rest=peers.reduce((sum,p)=>sum+p.cost,0);
  const share=p=>line===0?0:line===2&&p.kind===0?4:10;
  const minPct=share(people[i]);
  let low=Math.max(1,Math.ceil(rest*minPct/(100-minPct)));
  let high=Infinity;
  for(const p of peers) high=Math.min(high,Math.floor(100*p.cost/share(p))-rest);
  if(line===2){
    const large=peers.reduce((sum,p)=>sum+(p.kind===3?p.cost:0),0);
    if(people[i].kind===3) high=Math.min(high,rest-2*large);
    else low=Math.max(low,2*large-rest);
    if(type===2 && people.some(p=>p.kind===3)){
      const sme=p=>p.kind===1||p.kind===2;
      const others=peers.reduce((sum,p)=>sum+(sme(p)?p.cost:0),0);
      if(sme(people[i])) low=Math.max(low,Math.ceil((30*rest-100*others)/70));
      else high=Math.min(high,Math.floor(100*others/30)-rest);
    }
  }
  const remaining=100*cap-people.reduce((s,p,j)=>s+(j===i?0:p.cost*rates[j]),0);
  const funding=Math.ceil(remaining/rates[i]);
  return {low,high,funding};
}

function simulate(pool,n,budget,score,aid,manual) {
  // Resample complete pairs so aid and scores remain correlated.
  let seed=2026, wins=0, sample;
  const ranks=[], seats=[], cuts=[];
  for(let trial=0;trial<350;trial++){
    let rank=1, spent=0;
    const rows=[];
    for(let i=0;i<n;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const row=manual[i]??pool[Math.floor(seed/4294967296*pool.length)];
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
  #results,.table-scroll{min-width:0}
  .table-scroll{overflow:auto}
  #forecast-results{grid-template-columns:repeat(2,minmax(0,1fr))}
  #forecast-results article{min-width:0}
  .step-score-part output{float:right}
  .step-score-part input{width:100%}
  @media(max-width:560px){#forecast-results article{padding:10px}#forecast-results strong{font-size:21px}.pair{grid-template-columns:1fr}}
  .limits,.score-head{display:flex;align-items:center;justify-content:space-between;gap:6px}
  .limits{font-size:11px;color:#516779;font-variant-numeric:tabular-nums;margin:4px 0 7px;flex-wrap:wrap}
  .limits span:last-child{text-align:right;margin-left:auto}
  .score-head{font-size:13px;font-weight:600}
  .score-head output{white-space:nowrap;margin-left:auto;color:#193a54}
  .score-row{padding:12px 0;border-bottom:1px solid var(--line)}
  .score-row input{width:100%;margin:7px 0 0}
  .score-row input::-webkit-slider-runnable-track{background:linear-gradient(to right,#647b90 var(--fill),#e5eaf0 var(--fill))}
  #help-dialog h2{margin:0 0 12px}#help-dialog p{line-height:1.55;font-size:14px}
  #help-dialog footer{display:flex;justify-content:space-between;align-items:center;gap:10px}
  #help-dialog::backdrop{background:#00142666}
  #step-weight-detail{margin:8px 0 0;font-size:12px;line-height:1.45;min-height:36px}
  #step-weight-detail.active{padding:10px 12px;border-left:3px solid var(--sector);border-radius:4px;background:#f5f8fa;color:#233649}
  #step-weight-detail>div{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
  #step-weight-detail>div:first-child{font-weight:650;margin-bottom:5px}
  #step-weight-detail b{white-space:nowrap;font-variant-numeric:tabular-nums}
  #step-score-wheel [aria-pressed=true]{stroke-width:29}
  #manual-competitor-form .step-budget-control{margin:14px 0}
  #manual-competitor-form .step-budget-control input[type=number]{grid-row:1}
  #manual-competitor-form .step-budget-control input[type=range]{grid-row:2}
  .step-competitor>div{flex:1;min-width:0;overflow-wrap:anywhere}
  .step-competitor button{font-size:11px;padding:6px}
  #manual-error:empty{display:none}
  #population-settings{margin:18px 0}
  #population-settings summary{cursor:pointer;font-weight:600;margin-bottom:12px}
  </style>
  <dialog id="help-dialog" aria-labelledby="help-title"><h2 id="help-title"></h2><div id="help-body"></div><footer><a target="_blank" rel="noopener" id="basis">Consultar las bases ↗</a><form method="dialog"><button class="source-button">Cerrar</button></form></footer></dialog>
  <div class="sim-heading"><h1>Simulador de solicitud AEI 2026</h1><div class="source-actions"><a class="source-button" target="_blank" rel="noopener" href="https://www.infosubvenciones.es/bdnstrans/api/convocatorias/documentos?idDocumento=1462565">Convocatoria ↗</a><a class="source-button" target="_blank" rel="noopener" href="https://www.boe.es/buscar/doc.php?id=BOE-A-2025-16476">Bases ↗</a></div></div>
  <div class="request-layout"><div class="request-main">
  <div class="input-tabs">${["Proyecto y presupuesto","Elegibilidad y criterios","Competidores"].map((t,i)=>`<button aria-selected="${i===0}">${t}</button>`).join("")}</div>
  <section class="card" id="project"><h2>Proyecto y participantes</h2>
  <div class="pair"><label>Línea de actuación<select id="line"><option>1 · Funcionamiento</option><option>2 · Viabilidad técnica</option><option selected>3 · I+D+i</option></select></label>
  <label id="rd">Actividad<select id="type"><option>Investigación industrial</option><option>Desarrollo experimental</option><option>Innovación en procesos u organización</option></select></label>
  </div><div id="conditions"><label id="diff"><input type="checkbox" id="spread"> Amplia difusión de resultados</label>
  <label><input type="checkbox" id="startup"> Participa una empresa emergente certificada</label></div>
  <div id="ageBox"><label>Antigüedad de la AEI<select id="age"><option value="0">Menos de un año</option><option>1</option><option selected>2</option><option>3</option><option>4</option></select></label></div>
  <div class="step-info-line"><h2>Presupuesto por participante</h2></div><div class="estimate"><span id="costTotal"></span><strong id="aidTotal"></strong></div><div id="partners"></div><details class="small muted"><summary>Cómo se calculan los límites</summary><p>Los extremos mantienen fijos los demás costes. En la línea 2 cada AEI aporta al menos el 10 %. En la línea 3 el mínimo es el 4 % para cada AEI y el 10 % para las demás entidades. Las grandes empresas juntas no pueden superar el 50 %. En innovación con grandes empresas, las pymes asumen al menos el 30 %.</p><p>Si el reparto lo permite, el selector llega hasta el coste que agota la ayuda. Puedes escribir una cifra superior. Cuando no hay mínimo económico expreso, el control empieza en 1 €.</p></details><button class="source-button" id="add">+ Añadir participante</button>
  <p class="small muted">Se presupone inscripción vigente, vinculación de los socios y cumplimiento documental. Inicio posterior a la solicitud y ejecución de hasta 12 meses desde el día siguiente a la publicación del extracto.</p></section>
  <section class="card" hidden><h2>Autoevaluación</h2><div id="sliders"></div><div id="bonus"></div><p class="small muted">La nota es orientativa. Los ejemplos ayudan a justificar la propuesta y no asignan puntos por sí solos.</p></section>
  <section class="card manual-competitors-panel" hidden>
  <h2>Competidores conocidos</h2>
  <form id="manual-competitor-form">
    <label>Nombre o referencia<input id="manual-name" maxlength="100" placeholder="Opcional" autocomplete="off"></label>
    <div class="step-budget-control"><label for="manual-score">Puntuación sobre 100</label>
      <input id="manual-score" type="number" step="0.01" min="0" max="100" required>
      <input id="score-range" aria-label="Puntuación del competidor" type="range" min="0" max="100" step="0.5"></div>
    <div class="step-budget-control"><label for="manual-aid">Ayuda solicitada (€)</label>
      <input id="manual-aid" type="number" step="0.01" min="0.01" max="250000" required>
      <input id="aid-range" aria-label="Ayuda del competidor" type="range" min="1000" max="250000" step="1000"></div>
    <button class="primary" id="save-rival" type="submit">Añadir competidor</button>
    <button type="button" id="cancel-rival" hidden>Cancelar</button>
    <p class="small" role="status" id="manual-error"></p>
  </form>
  <p class="small muted" id="rival-count" role="status"></p>
  <div id="manual-competitor-list"></div>
  <p class="small muted">Cada competidor sustituye a una solicitud estimada y conserva su nota e importe en los 350 escenarios. La lista se mantiene hasta que recargues la página.</p>
  <details id="population-settings"><summary>Ajustes de población</summary>${field("n","Solicitudes competidoras puntuadas",pool.length,1000,1)}${field("budget","Dotación disponible (€)",9000000,100000000,1)}
  <p>La propuesta provisional de 2026 contiene ${applications.length} expedientes. Se toman ${pool.length} con nota e importe y se excluyen los demás. El corte observado fue de 64 puntos.</p>
  </details><button class="source-button" id="download">Descargar población estimada (CSV)</button></section>
  </div><aside class="assessment-side" id="results" aria-live="polite"></aside></div>`;
  const tabs=root.querySelectorAll(".input-tabs button");
  tabs.forEach((b,i)=>b.onclick=()=>{
    tabs.forEach((t,j)=>t.setAttribute("aria-selected",i===j));
    root.querySelectorAll(".request-main section").forEach((s,j)=>s.hidden=i!==j);
  });
  function rangeControl(input,max,step,label){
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
    const bounds=document.createElement("div");
    bounds.className="limits";
    control.after(bounds);
    const fill=()=>slider.style.setProperty("--step-score-fill",100*(+slider.value-slider.min)/Math.max(1,slider.max-slider.min)+"%");
    slider.addEventListener("input",fill);
    input.addEventListener("input",fill);
    control.refresh=fill;
    fill();
  }
  rangeControl($("n"),1000,1,"Competidoras");
  rangeControl($("budget"),30000000,100000,"Crédito disponible");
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
  const manual=[];
  let editing=null, sequence=1;
  function populationLabel(n){
    const estimated=Math.max(0,n-manual.length);
    return manual.length+(manual.length===1?" conocido":" conocidos")+" · "+estimated+(estimated===1?" estimado":" estimados");
  }
  const form=$("manual-competitor-form");
  function syncFields(){
    for(const key of ["score","aid"]){
      const number=$("manual-"+key), slider=$(key+"-range");
      slider.value=number.value;
      slider.style.setProperty("--step-score-fill",100*(+slider.value-slider.min)/(slider.max-slider.min)+"%");
    }
  }
  form.oninput=event=>{
    event.stopPropagation();
    const id=event.target.id;
    if(id.endsWith("-range"))$("manual-"+id.split("-")[0]).value=event.target.value;
    syncFields();
    $("manual-error").textContent="";
  };
  function edit(row){
    editing=row;
    $("manual-name").value=row?.name??"";
    $("manual-score").value=row?.score??65;
    $("manual-aid").value=row?.aid??150000;
    $("save-rival").textContent=row?"Guardar cambios":"Añadir competidor";
    $("cancel-rival").hidden=!row;
    $("manual-error").textContent="";
    syncFields();
    if(row)$("manual-name").focus();
  }
  function renderRivals(){
    $("manual-competitor-list").replaceChildren(...manual.map(row=>{
      const item=document.createElement("div");
      item.className="step-competitor";
      item.innerHTML='<div><strong></strong><div class="small muted"></div></div><button>Editar</button><button>Quitar</button>';
      item.querySelector("strong").textContent=row.name;
      item.querySelector(".small").textContent=fmt(row.score)+" puntos · "+fmt(row.aid)+" €";
      const [change,remove]=item.querySelectorAll("button");
      change.onclick=()=>edit(row);
      remove.onclick=()=>{
        if(row===editing)edit(null);
        manual.splice(manual.indexOf(row),1);
        renderRivals();
      };
      return item;
    }));
    update();
  }
  $("cancel-rival").onclick=()=>edit(null);
  form.onsubmit=event=>{
    event.preventDefault();
    if(!editing && manual.length>=+$("n").value){
      $("manual-error").textContent="Has alcanzado el total previsto. Auméntalo en Ajustes de población.";
      return;
    }
    const row=editing??{id:sequence++};
    row.name=$("manual-name").value.trim()||"Competidor "+row.id;
    row.score=+$("manual-score").value;
    row.aid=+$("manual-aid").value;
    if(!editing)manual.push(row);
    edit(null);
    renderRivals();
  };
  edit(null);
  const line=()=>$("line").selectedIndex;
  function add(cost=50000){
    const first=!$("partners").children.length;
    const el=document.createElement("fieldset");
    el.innerHTML=`<div class="entity"><strong>${first?"Solicitante":"Participante"}</strong><select aria-label="Tipo de entidad" ${first||line()!==2?"disabled":""}><option>AEI</option><option ${!first&&line()===2?"selected":""}>Pequeña</option><option>Mediana</option><option>Grande</option></select>${first?"":'<button type="button">Quitar</button>'}</div><label>Presupuesto elegible (€)<input type="number" required min="1" max="100000000" value="${cost}"></label>`;
    if(!first) el.querySelector("button").onclick=()=>{el.remove();update()};
    $("partners").append(el);
    rangeControl(el.querySelector("input"),100000000,1,"Coste del participante");
  }
  $("add").onclick=()=>{add();update()};
  function scoreRow(name,max,automatic=false){
    return `<div class="score-row"><div class="score-head"><span>${name}</span><output></output><button type="button" class="step-help-button" aria-label="Detalles de ${name}" data-help="${name}" aria-haspopup="dialog">?</button></div>${automatic?"":`<input aria-label="${name}" type="range" min="0" max="${max}" step="0.5" value="${max*.7}">`}</div>`;
  }
  root.addEventListener("click",event=>{
    const name=event.target.dataset.help;
    if(!name)return;
    const [what,example]=guidance[name];
    const max=criteria[line()][name];
    const current=event.target.previousElementSibling.textContent;
    $("help-title").textContent=name;
    $("help-body").innerHTML=`<p><b>${current} puntos</b> · ${max?"Autoevaluación de 0 a "+max:"Cálculo automático"}</p><h3>Qué se valora</h3><p>${what}</p><h3>${max?"Cómo justificarlo":"Cómo se calcula"}</h3><p>${example}</p><p class="small muted">Orden ITU/868/2025 · Artículo ${20+line()} · Línea ${line()+1}</p>`;
    $("basis").href="https://www.boe.es/buscar/doc.php?id=BOE-A-2025-16476";
    $("help-dialog").showModal();
  });
  function reset(){
    const l=line();
    $("conditions").hidden=$("rd").hidden=l!==2;
    $("ageBox").hidden=l!==0;
    $("add").hidden=l===0;
    $("partners").replaceChildren();
    (l===2?[40000,120000,120000]:[l===1?100000:120000]).forEach(cost=>add(cost));
    $("sliders").innerHTML=Object.entries(criteria[l]).map(([name,max])=>scoreRow(name,max)).join("");
    $("bonus").innerHTML=(l?scoreRow("Participación de varias AEI",5,true):"")+(l===2?scoreRow("Empresa emergente certificada",5,true):"");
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
    const rates=people.map(({kind})=>l!==2?50:type===2?(kind===3?15:50):Math.min(type?60:80,(type?25:50)+[0,20,10,0][kind]+($("spread").checked?15:0)));
    const raw=people.reduce((s,p,i)=>s+p.cost*rates[i]/100,0);
    [...$("partners").children].forEach((el,i)=>{
      const {low,high,funding}=costRange(people,i,l,type,cap,rates);
      const slider=el.querySelector("input[type=range]");
      const labels=el.querySelector(".limits");
      const cost=people[i].cost;
      const limit=Math.min(high,Math.max(low,funding,cost));
      slider.disabled=high<low;
      slider.min=low;
      slider.max=Math.max(low,limit);
      slider.value=cost;
      slider.setAttribute("aria-label","Presupuesto del participante "+(i+1));
      slider.setAttribute("aria-valuetext",money(+slider.value));
      el.querySelector(".step-budget-control").refresh();
      labels.innerHTML=high<low?"Sin reparto viable. Ajusta los demás importes.":`<span>Mín. ${money(low)}</span><span>${limit===high?"Máx.":limit===funding?"Máx. útil":"Máx. selector"} ${money(limit)}</span>`;
      if(high>limit&&Number.isFinite(high))labels.insertAdjacentHTML("beforeend",`<small style="width:100%">Máximo por reparto · ${money(high)}</small>`);
      if(high>=low&&limit>funding)labels.insertAdjacentHTML("beforeend",`<small>${funding<=low?"La ayuda ya alcanza el tope con el mínimo.":"La ayuda deja de crecer a partir de "+money(funding)+"."}</small>`);
    });
    const aid=Math.min(cap,raw);
    let score=(clusters>=2?5:0)+(l===2&&$("startup").checked?5:0);
    $("bonus").querySelectorAll("output").forEach((out,i)=>out.textContent=((i?$("startup").checked:clusters>=2)?5:0)+" / 5");
    for(const input of $("sliders").querySelectorAll("input")){
      score+=+input.value;
      input.style.setProperty("--fill",100*input.value/input.max+"%");
      input.parentElement.querySelector("output").textContent=fmt(+input.value)+" / "+input.max;
    }
    const totalRivals=+$("n").value;
    $("rival-count").textContent=populationLabel(totalRivals);
    const error=manual.length>totalRivals?"El total de solicitudes debe incluir a todos los competidores conocidos.":
      root.querySelector("#partners :invalid,#n:invalid,#budget:invalid")?"Revisa los costes y el escenario. Usa importes enteros positivos dentro de los límites.":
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
    const {sample,rank,rate,lo,hi,seats,cut}=simulate(pool,n,+$("budget").value,score,aid,manual);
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
              <div class="small muted" id="step-weight-detail" role="status">Pasa el cursor o toca un sector para ver sus puntos.</div>
            </section>
            <section class="card scatter-simulation">
              <div class="heading"><h2>Ayuda y puntuación</h2></div>
              <div id="forecast-scatter" class="competition-chart"></div>
              <p class="chart-legend"><span class="legend-point"></span> Estimados ${manual.length?'<span class="legend-point manual"></span> Conocidos':""} <span class="legend-point own"></span> Nuestro proyecto </p>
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
    <details class="card"><summary>Cómo se calcula la ayuda y la posición</summary><p>Por intensidad corresponden ${money(raw)}, con un tope de ${money(cap)}. Se simula la petición máxima. En procesos se presupone colaboración efectiva y una participación mínima de las pymes del 30 %. Se asume que las AEI participantes son pymes a efectos de los límites de participación.</p>
    <p>Las dos tarjetas muestran medianas de 350 escenarios antes de añadir la solicitud. El corte se calcula entre escenarios con al menos un proyecto financiado. Se extraen con reemplazo pares de nota e importe de la propuesta provisional de 2026. Se usa la ayuda evaluada cuando consta y, en su defecto, la solicitada. El gráfico y el CSV muestran la primera muestra. La semilla fija permite comparar cambios.</p>
    <p>Se descuenta del crédito la ayuda de todas las solicitudes con nota igual o superior a la propia, suponiendo que se presentaron antes. La banda muestra los percentiles 10 y 90. La simulación mide competencia presupuestaria y presupone que se cumplen los restantes requisitos.</p></details>`;
    $("forecast-results").innerHTML=`<article><span>Proyectos financiables · mediana</span><strong>${fmt(seats)}</strong></article><article><span>Nota de corte · mediana</span><strong>${cutoff}</strong></article>`;
    $("own-score").textContent=fmt(score);
    $("mean-score").textContent=fmt(average);
    $("cut-score").textContent=cutoff;
    $("score-population").textContent=manual.length?populationLabel(n):n+(n===1?" solicitud simulada":" solicitudes simuladas");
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
    scatter($("forecast-scatter"),[...sample.slice(manual.length).map((r,i)=>({...r,name:"Simulada "+(i+1)})),...manual.map(r=>({...r,color:"orange"})),{score,aid,name:"Nuestro proyecto",color:"green"}]);
    const groups=[
      [["Estructura y dedicación",30],["Personal y recursos",20],["Memoria y competitividad",30],["Transición digital y ecológica",20]],
      [["Memorias e indicadores",40],["Competitividad",15],["Estrategia y prioridades",20],["Transición y cooperación",25]],
      [["Memorias y competitividad",40],["Estrategia y prioridades",20],["Transición digital y ecológica",20],["Coordinación, propiedad e impacto",20]]
    ];
    const ring=$("step-score-wheel"), detail=$("step-weight-detail");
    const hint=detail.textContent;
    wheel(ring,detail,groups[l]);
    const items=[...root.querySelectorAll(".score-row")].map(row=>{
      const name=row.querySelector("[data-help]").dataset.help;
      const value=row.querySelector("input");
      return {name,points:value?+value.value:parseInt(row.querySelector("output").textContent,10),max:criteria[l][name]??5};
    });
    const slices=[...ring.querySelectorAll("circle[role=button]")];
    let start=0;
    slices.forEach((arc,index)=>{
      const [title,max]=groups[l][index];
      // The form lists criteria in the same order as the four wheel groups.
      const rows=[];
      let weight=0;
      while(weight<max && start<items.length){
        const item=items[start++];
        rows.push(item);
        weight+=item.max;
      }
      const points=rows.reduce((sum,r)=>sum+r.points,0);
      arc.setAttribute("aria-label",title+" · "+fmt(points)+" de "+max+" puntos");
      const show=()=>{
        slices.forEach(piece=>piece.setAttribute("aria-pressed",String(piece===arc)));
        detail.classList.add("active");
        detail.style.setProperty("--sector",arc.getAttribute("stroke"));
        detail.innerHTML=[{name:title,points,max},...rows].map(r=>
          `<div><span>${r.name}</span><b>${fmt(r.points)} / ${r.max}</b></div>`).join("");
      };
      arc.addEventListener("pointerenter",show);
      arc.addEventListener("focus",show);
      arc.addEventListener("click",show);
      arc.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" ")show()});
    });
    function clearSector(){
      slices.forEach(piece=>piece.setAttribute("aria-pressed","false"));
      detail.classList.remove("active");
      detail.textContent=hint;
    }
    ring.addEventListener("pointerleave",event=>{
      if(event.pointerType==="mouse"&&!ring.contains(root.activeElement))clearSector();
    });
    ring.addEventListener("focusout",event=>{if(!ring.contains(event.relatedTarget))clearSector()});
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
      a.href=URL.createObjectURL(new Blob(["id,puntuacion,ayuda_estimada_eur,origen\n"+sample.map((p,i)=>[i+1,p.score,p.aid,p.id?"conocido":"estimado"].join(",")).join("\n")],{type:"text/csv"}));
      a.download="AEI-2026-poblacion-estimada.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
  }
  root.addEventListener("input",e=>{if(e.target===$("line")) reset();if(e.target.type==="range"){clearTimeout(timer);timer=setTimeout(update,100)}else update()});
  reset();update();
}
