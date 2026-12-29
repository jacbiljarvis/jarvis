const $=id=>document.getElementById(id);
const leer=k=>{try{return localStorage.getItem("jp_"+k);}catch(e){return null;}};
const guardar=(k,v)=>{try{localStorage.setItem("jp_"+k,v);return true;}catch(e){return false;}};
const ver=id=>{document.querySelectorAll("section").forEach(s=>s.hidden=s.id!==id);if($("saludo"))$("saludo").textContent="A su servicio, "+trato();document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("is-active",b.dataset.v===id));if(id==="energia"){estado();window.jarvixRefreshEnergia?.();}if(id==="calendario")pintarCalendario();if(id==="inicio"){actualizarPwr();window.jarvixReactor?.refresh?.();}const nom=leer("nombre");if($("quien"))$("quien").textContent=nom||"Señor";if($("perfil-nombre"))$("perfil-nombre").textContent=nom||"Mi panel";caras();};
function trato(){const n=(leer("nombre")||"").replace(/^señor\s*/i,"").trim();return n?"Señor "+n.split(" ")[0]:"Señor";}
function actualizarPwr(){const el=$("pwr-val");if(!el)return;navigator.getBattery?.().then(b=>{el.textContent=Math.round(b.level*100)+"%";}).catch(()=>{});}
function estado(){$("estado").textContent="Internet: "+(navigator.onLine?"conectado":"sin conexión")+" · Idioma: Español (Nicaragua)";($("permisos-slot")||$("energia")).append($("lista"));}
const PERMISOS=[["micro","Micrófono",async()=>{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop());}],
["avisos","Notificaciones",async()=>{if(await Notification.requestPermission()!=="granted")throw 0;}],
["lugar","Ubicación",()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(()=>ok(),no,{timeout:15000}))]];
PERMISOS.forEach(([id,nombre,pedir])=>{const b=document.createElement("button");
 const pintar=()=>b.textContent=nombre+": "+({si:"permitido",no:"no permitido"}[leer(id)]||"tocar para permitir");
 b.onclick=async()=>{b.textContent=nombre+": esperando...";try{await pedir();guardar(id,"si");}catch(e){guardar(id,"no");}pintar();};
 pintar();$("lista").append(b);});
$("entrar").onclick=()=>{const n=$("nombre").value.trim();if(!n)return $("nombre").focus();guardar("nombre",n);guardar("idioma","es-NI");ver("permisos");};
$("listo").onclick=()=>{guardar("listo","1");ver("inicio");};
$("mini").onclick=()=>$("nota").textContent="La voz llega en otro día, Señor.";
document.querySelectorAll("nav button,[data-v]").forEach(b=>{if(b.dataset.v)b.onclick=()=>ver(b.dataset.v);});
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>ver(b.dataset.go));
document.querySelectorAll(".volver").forEach(b=>b.onclick=()=>ver("inicio"));
if($("btn-wave-top"))$("btn-wave-top").onclick=()=>{const r=window.jarvixReactor;if(!r)return;r.setMode(r.getMode()==="idle"?"listening":"idle");r.pulse();};
actualizarPwr();
// Día 2
function caras(){document.querySelectorAll(".cara").forEach(c=>{const f=leer("foto");c.style.backgroundImage=f?`url(${f})`:"";c.textContent=f?"":(leer("nombre")||"S")[0].toUpperCase();});}
$("foto").onchange=e=>{const a=e.target.files[0];if(!a)return;const i=new Image();i.onload=()=>{const c=document.createElement("canvas"),l=Math.min(i.width,i.height);c.width=c.height=256;c.getContext("2d").drawImage(i,(i.width-l)/2,(i.height-l)/2,l,l,0,0,256,256);if(!guardar("foto",c.toDataURL("image/jpeg",.85)))alert("No se pudo guardar la foto, Señor.");URL.revokeObjectURL(i.src);caras();};i.src=URL.createObjectURL(a);};
$("perfil").onclick=()=>ver("ajustes");
const AJ={claro:["Modo","Oscuro","Claro","0"],letra:["Letra","Pequeña","Grande","0"],vibra:["Vibración","Apagada","Encendida","1"],sonido:["Sonido de inicio","Apagado","Encendido","1"]};
const activo=k=>(leer(k)??AJ[k][3])==="1";
function aplicar(){document.body.classList.toggle("claro",activo("claro"));document.documentElement.classList.toggle("letra",activo("letra"));
 document.querySelectorAll("[data-a]").forEach(b=>{const[t,no,si]=AJ[b.dataset.a];b.textContent=t+": "+(activo(b.dataset.a)?si:no);});}
document.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{guardar(b.dataset.a,activo(b.dataset.a)?"0":"1");aplicar();});
aplicar();
document.addEventListener("click",e=>{if(e.target.closest("button,label")&&activo("vibra"))navigator.vibrate?.(15);});
function sonar(){if(!activo("sonido"))return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C();
 const tocar=()=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(880,t+.8);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+1);o.connect(g).connect(c.destination);o.start(t);o.stop(t+1);};
 if(c.state==="running")tocar();else addEventListener("pointerdown",()=>c.resume().then(tocar),{once:true});}
sonar();
// Calendario minimalista (persistencia en jp_eventos)
const claveFecha=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const leerEventos=()=>{try{return JSON.parse(leer("eventos"))||[];}catch(e){return[];}};
const guardarEventos=ev=>guardar("eventos",JSON.stringify(ev));
let calMes=new Date();calMes.setDate(1);
let calSel=claveFecha(new Date());
function pintarCalendario(){
 const grid=$("cal-grid");if(!grid)return;
 const hoyClave=claveFecha(new Date());
 const eventos=leerEventos();
 const conEvento=new Set(eventos.map(e=>e.d));
 const y=calMes.getFullYear(),m=calMes.getMonth();
 $("cal-titulo").textContent=new Intl.DateTimeFormat("es-NI",{month:"long",year:"numeric"}).format(calMes);
 grid.textContent="";
 const primero=new Date(y,m,1);
 const offset=(primero.getDay()+6)%7;
 const diasMes=new Date(y,m+1,0).getDate();
 const diasPrev=new Date(y,m,0).getDate();
 const crearCelda=(fecha,fuera)=>{
  const k=claveFecha(fecha);
  const b=document.createElement("button");
  b.type="button";
  b.className="cal-day"+(fuera?" is-out":"")+(k===hoyClave?" is-today":"")+(k===calSel?" is-selected":"")+(conEvento.has(k)?" has-dot":"");
  b.textContent=String(fecha.getDate());
  b.onclick=()=>{calSel=k;if(fuera)calMes=new Date(fecha.getFullYear(),fecha.getMonth(),1);pintarCalendario();};
  grid.append(b);
 };
 for(let i=offset-1;i>=0;i--)crearCelda(new Date(y,m-1,diasPrev-i),true);
 for(let d=1;d<=diasMes;d++)crearCelda(new Date(y,m,d),false);
 const resto=(7-((offset+diasMes)%7))%7;
 for(let d=1;d<=resto;d++)crearCelda(new Date(y,m+1,d),true);
 const [sy,sm,sd]=calSel.split("-").map(Number);
 const selDate=new Date(sy,sm-1,sd);
 $("cal-sel-titulo").textContent=calSel===hoyClave?"Hoy · "+new Intl.DateTimeFormat("es-NI",{day:"numeric",month:"long"}).format(selDate):new Intl.DateTimeFormat("es-NI",{weekday:"long",day:"numeric",month:"long"}).format(selDate);
 const lista=$("cal-lista");lista.textContent="";
 const delDia=eventos.map((e,idx)=>({...e,idx})).filter(e=>e.d===calSel).sort((a,b)=>(a.h||"99:99").localeCompare(b.h||"99:99"));
 if(!delDia.length){const msg=document.createElement("p");msg.className="suave";msg.textContent="Sin eventos para este día.";lista.append(msg);return;}
 delDia.forEach(ev=>{
  const row=document.createElement("div");row.className="ev-item";
  const meta=document.createElement("div");meta.className="ev-item-meta";
  const tit=document.createElement("span");tit.textContent=ev.t;meta.append(tit);
  if(ev.h){const hr=document.createElement("small");hr.textContent=ev.h;meta.append(hr);}
  const del=document.createElement("button");del.type="button";del.className="ev-del";del.textContent="Quitar";
  del.onclick=()=>{const all=leerEventos();all.splice(ev.idx,1);guardarEventos(all);pintarCalendario();};
  row.append(meta,del);lista.append(row);
 });
}
if($("cal-prev"))$("cal-prev").onclick=()=>{calMes.setMonth(calMes.getMonth()-1);pintarCalendario();};
if($("cal-next"))$("cal-next").onclick=()=>{calMes.setMonth(calMes.getMonth()+1);pintarCalendario();};
if($("ev-agregar"))$("ev-agregar").onclick=()=>{
 const t=$("ev-titulo").value.trim();if(!t)return $("ev-titulo").focus();
 const all=leerEventos();all.push({d:calSel,t,h:$("ev-hora").value||""});
 guardarEventos(all);$("ev-titulo").value="";$("ev-hora").value="";pintarCalendario();
};
if($("ev-titulo"))$("ev-titulo").onkeydown=e=>{if(e.key==="Enter")$("ev-agregar").click();};
const v=a=>({a:0,k:a}),m=(a,b)=>({a:1,k:[[0,a],[30,b],[60,a]].map(([t,s])=>({t,s,o:{x:[.4],y:[0]},i:{x:[.6],y:[1]}}))});
if(window.lottie&&$("latido"))lottie.loadAnimation({container:$("latido"),renderer:"svg",loop:true,autoplay:true,animationData:{v:"5.7.0",fr:30,ip:0,op:60,w:300,h:300,layers:[{ty:4,ind:1,ip:0,op:60,st:0,ks:{o:m([15],[80]),p:v([150,150,0]),s:m([92,92,100],[100,100,100])},shapes:[{ty:"gr",it:[{ty:"el",p:v([0,0]),s:v([280,280])},{ty:"st",c:v([0,.9,1,1]),o:v(100),w:v(5)},{ty:"tr",p:v([0,0]),a:v([0,0]),s:v([100,100]),r:v(0),o:v(100)}]}]}]}});
if(window.lottie&&$("anim")){$("anim").textContent="";lottie.loadAnimation({container:$("anim"),renderer:"svg",loop:false,autoplay:true,animationData:ENCENDIDO});}
setTimeout(()=>{$("carga").hidden=true;ver(!leer("nombre")?"bienvenida":leer("listo")?"inicio":"permisos");},1450);
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("service-worker.js");
