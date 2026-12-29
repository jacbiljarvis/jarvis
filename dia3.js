// Día 3: chat, voz, memoria, tareas e imagen (se agrega encima)
(()=>{
const lista=k=>{try{return JSON.parse(leer(k))||[];}catch(e){return[];}};
const poner=(k,v)=>{if(!guardar(k,JSON.stringify(v)))alert("No hay espacio para guardar, Señor.");};
const hoy=()=>new Date().toLocaleDateString("es-NI");
const nuevo=(t,texto,p)=>{const e=document.createElement(t);e.textContent=texto;p.append(e);return e;};
async function gemini(modelos,cuerpo){
 const k=leer("llave");if(!k)throw new Error("Guarde su llave de Gemini en su panel, Señor.");
 let ultimo;
 for(const m of modelos){
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":k},body:JSON.stringify(cuerpo),signal:AbortSignal.timeout(60000)}).catch(()=>{throw new Error("Gemini no contestó. Revise su internet, Señor.");});
  const j=await r.json().catch(()=>({}));
  if(r.ok)return j.candidates?.[0]?.content?.parts||[];
  ultimo=new Error("Gemini respondió: "+(j.error?.message||r.status));
 }
 throw ultimo;}
const texto=p=>p.filter(x=>x.text&&!x.thought).map(x=>x.text).join("").trim();
const setReactor=m=>window.jarvixReactor?.setMode?.(m);
function hablar(t){const s=window.speechSynthesis;if(!s||leer("habla")==="0"){setReactor("idle");return;}s.cancel();const u=new SpeechSynthesisUtterance(t.replace(/[*#_`]/g,""));u.lang="es-NI";u.voice=s.getVoices().find(v=>v.lang==="es-NI")||s.getVoices().find(v=>v.lang.startsWith("es"))||null;if(u.voice)u.lang=u.voice.lang;u.pitch=.8;u.onstart=()=>setReactor("speaking");u.onend=()=>setReactor("idle");u.onerror=()=>setReactor("idle");s.speak(u);}
// Chat y memoria
const burbuja=m=>{nuevo("p",m.t,$("mensajes")).className=m.r==="user"?"yo":"el";$("mensajes").scrollTop=1e9;};
lista("chats").forEach(burbuja);
const anotar=(r,t)=>{const c=lista("chats");c.push({r,t,f:hoy()});poner("chats",c);burbuja({r,t});};
let ocupado=false;
const hora=()=>new Intl.DateTimeFormat("es-NI",{timeZone:"America/Managua",hour:"numeric",minute:"2-digit",hour12:true}).format(new Date());
const fecha=()=>new Intl.DateTimeFormat("es-NI",{timeZone:"America/Managua",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());
const limpio=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[¿?¡!]/g,"").trim();
const reloj=q=>/\b(que hora (es|son)|la hora)\b/.test(q)?`${trato()}, en Nicaragua son las ${hora().replace(/\.$/,"")}.`:/\b(que (dia|fecha) (es|estamos)|fecha de hoy)\b/.test(q)?`${trato()}, hoy es ${fecha()}.`:null;
function aprender(t){if(!/^(me (gusta|encanta)|recuerda que|mi \S+ favorit)/.test(limpio(t))||/contrase|clave|pin|tarjeta|cuenta|\d{6}/i.test(t))return false;poner("memoria",[...new Set([...lista("memoria"),t])]);return true;}
function sinRed(t){const q=limpio(t),s=trato();
 if(aprender(t))return `Anotado, ${s}.`;
 if(/^(hola|buen[oa]s)/.test(q))return `Hola, ${s}. ¿En qué le sirvo?`;
 if(/como estas/.test(q))return `Funcionando al cien, ${s}. ¿Y usted?`;
 if(/quien eres|como te llamas/.test(q))return `Soy JARVIX, su asistente, ${s}.`;
 if(/como me llamo|mi nombre/.test(q))return `Usted es ${leer("nombre")||"Señor"}, ${s}.`;
 if(/que me gusta|que recuerdas|mis gustos/.test(q))return lista("memoria").length?`${s}, recuerdo: ${lista("memoria").join("; ")}.`:`Todavía no tengo gustos suyos, ${s}. Dígame "me gusta..."`;
 if(/tareas|pendiente/.test(q)){const p=lista("tareas").filter(x=>!x.ok).map(x=>x.t);return p.length?`${s}, tiene pendiente: ${p.join("; ")}.`:`No tiene tareas pendientes, ${s}.`;}
 if(/capital de nicaragua/.test(q))return `Managua, ${s}.`;
 if(/gracias/.test(q))return `A la orden, ${s}.`;
 const op=q.replace(/^cuanto es\s*/,"").replace(/\bpor\b|x/g,"*").replace(/\bentre\b/g,"/").replace(/\bmas\b/g,"+").replace(/\bmenos\b/g,"-").replace(/,/g,".");
 if(/^[\d\s.+\-*/()]+$/.test(op)&&/\d\s*[+\-*/]\s*[\d(]/.test(op)){try{const r=Function("return "+op)();if(Number.isFinite(r))return `${s}, da ${Math.round(r*1e6)/1e6}.`;}catch(e){}}
 return `${s}, sin Gemini puedo decirle la hora, la fecha, sus tareas, sus gustos y hacer cuentas.`;}
async function enviar(){const t=$("texto").value.trim();if(!t||ocupado)return;ocupado=true;setReactor("thinking");$("texto").value="";anotar("user",t);$("aviso").textContent="Pensando...";
 const responder=(r,nota="")=>{anotar("model",r);$("aviso").textContent=nota;hablar(r);};
 try{const h=reloj(limpio(t));if(h)return responder(h);
  if(!navigator.onLine||!leer("llave"))return responder(sinRed(t),navigator.onLine?"Para preguntas libres, guarde su llave de Gemini en su panel.":"Modo sin internet.");
  const sistema=`Eres JARVIX, asistente. Llama siempre al usuario "${trato()}". Responde en español de Nicaragua, corto y claro. En Nicaragua es ${fecha()}, ${hora()}. Recuerdas: ${lista("memoria").join("; ")||"nada aún"}. Tareas de hoy: ${lista("tareas").filter(x=>x.f===hoy()).map(x=>x.t+(x.ok?" (hecha)":"")).join("; ")||"ninguna"}. Si el usuario cuenta un gusto o dato suyo nuevo, agrega al final una línea "MEMORIA: dato". Nunca guardes contraseñas ni números de cuenta.`;
  let r=texto(await gemini(["gemini-flash-latest"],{systemInstruction:{parts:[{text:sistema}]},contents:lista("chats").slice(-30).map(m=>({role:m.r,parts:[{text:m.t}]}))}));
  const n=[...r.matchAll(/^MEMORIA:\s*(.+)$/gm)].map(x=>x[1].trim());if(n.length)poner("memoria",[...new Set([...lista("memoria"),...n])]);
  responder(r.replace(/^MEMORIA:.*$/gm,"").trim()||`Anotado, ${trato()}.`);}
 catch(e){responder(sinRed(t),e.message);}finally{ocupado=false;}}
$("enviar").onclick=enviar;$("texto").onkeydown=e=>{if(e.key==="Enter")enviar();};
// Voz
let grab=null,oido=null,abriendo=false;
const decir=m=>{$("aviso").textContent=m;};
const noOi=()=>{decir(`No le escuché bien, ${trato()}, repítame.`);hablar($("aviso").textContent);};
const GUIA="Para activar el micrófono en Chrome (GitHub Pages):\n1. Abra su página https://…github.io\n2. Toque el ícono a la izquierda de la dirección\n3. Permisos → Micrófono → Permitir\n4. Si no sale: ⋮ → Configuración → Configuración de sitios → Micrófono → su página → Permitir\n5. En el teléfono: Ajustes → Apps → Chrome → Permisos → Micrófono\n6. Recargue la página.\nMientras tanto puede escribirme.";
function sinPermiso(){decir(`Falta el permiso del micrófono, ${trato()}.`);$("permiso").hidden=false;$("guia").hidden=false;$("guia").textContent=GUIA;}
const conPermiso=()=>{$("permiso").hidden=true;$("guia").hidden=true;};
const boton=escuchando=>{$("hablar").textContent=escuchando?"Escuchando… toque al terminar":"Hablar";setReactor(escuchando?"listening":"idle");};
$("permiso").onclick=async()=>{try{(await navigator.mediaDevices.getUserMedia({audio:true})).getTracks().forEach(x=>x.stop());guardar("micro","si");conPermiso();decir("Micrófono listo. Toque Hablar.");}catch(e){sinPermiso();}};
async function escuchar(){
 if(oido)return oido.stop();if(grab)return grab.stop();if(abriendo||ocupado)return;window.speechSynthesis?.cancel();
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(SR&&navigator.onLine){const r=oido=new SR();r.lang="es-NI";let dicho="",error="";const tope=setTimeout(()=>r.abort(),15000);
  r.onresult=e=>{dicho=e.results[0][0].transcript;};r.onerror=e=>{error=e.error;};
  r.onend=()=>{clearTimeout(tope);oido=null;boton(false);if(dicho){conPermiso();$("texto").value=dicho;enviar();}else if(/not-allowed/.test(error))sinPermiso();else if(error==="network")decir("La voz necesita internet. Escríbame.");else noOi();};
  try{r.start();boton(true);decir("");}catch(e){clearTimeout(tope);oido=null;setReactor("idle");decir("No pude abrir la voz. Escríbame.");}return;}
 if(!navigator.onLine||!leer("llave")||!window.MediaRecorder)return decir("Aquí no puedo oírle ahora. Escríbame y le respondo.");
 abriendo=true;let flujo;
 try{flujo=await navigator.mediaDevices.getUserMedia({audio:true});const trozos=[];grab=new MediaRecorder(flujo);const tope=setTimeout(()=>grab?.stop(),20000);
  grab.ondataavailable=e=>trozos.push(e.data);
  grab.onstop=()=>{clearTimeout(tope);flujo.getTracks().forEach(x=>x.stop());const tipo=grab.mimeType.split(";")[0];grab=null;boton(false);setReactor("thinking");decir("Entendiendo...");
   const f=new FileReader();f.onload=async()=>{try{const t=texto(await gemini(["gemini-flash-latest"],{contents:[{role:"user",parts:[{text:"Transcribe en español. Solo las palabras dichas. Si no hay voz clara, responde NADA."},{inlineData:{mimeType:tipo,data:f.result.split(",")[1]}}]}]}));if(!t||/^NADA\.?$/i.test(t))return noOi();decir("");$("texto").value=t;enviar();}catch(e){setReactor("idle");decir(e.message);}};
   f.readAsDataURL(new Blob(trozos,{type:tipo}));};
  grab.start();boton(true);conPermiso();}
 catch(e){flujo?.getTracks().forEach(x=>x.stop());grab=null;setReactor("idle");sinPermiso();}finally{abriendo=false;}}
$("hablar").onclick=escuchar;
$("mini").onclick=()=>{ver("chat");escuchar();};
if($("btn-mic-home"))$("btn-mic-home").onclick=()=>{ver("chat");escuchar();};
// Energía y tareas
function tareas(){const t=lista("tareas");$("tareas").textContent="";
 t.forEach((x,i)=>{if(x.f!==hoy()&&x.ok)return;const b=nuevo("button",(x.ok?"✅ ":"⬜ ")+x.t,$("tareas"));b.onclick=()=>{t[i].ok=!x.ok;t[i].f=hoy();poner("tareas",t);tareas();};});
 const n=leer("animo_"+hoy());$("nivel").textContent="Mi energía hoy: "+(n?n+" de 5":"sin marcar");
 document.querySelectorAll("[data-n]").forEach(b=>b.classList.toggle("is-active",b.dataset.n===String(n||"")));
 navigator.getBattery?.().then(b=>{const pct=Math.round(b.level*100)+"%";$("pila").textContent="Batería del teléfono: "+pct;if($("pwr-val"))$("pwr-val").textContent=pct;});}
window.jarvixRefreshEnergia=tareas;
$("agregar").onclick=()=>{const v=$("tarea").value.trim();if(!v)return;poner("tareas",[...lista("tareas"),{t:v,f:hoy(),ok:false}]);$("tarea").value="";tareas();};
document.querySelectorAll("[data-n]").forEach(b=>b.onclick=()=>{guardar("animo_"+hoy(),b.dataset.n);tareas();});
document.querySelector('[data-v="energia"]')?.addEventListener("click",tareas);
tareas();
// Imagen
$("crear").onclick=async()=>{const p=$("pedido").value.trim();if(!p)return;$("crear").disabled=true;$("aimg").textContent="Creando...";$("obra").hidden=true;
 try{const d=(await gemini(["gemini-nano-banana-3","gemini-nano-banana-2.1","gemini-3.1-flash-image"],{contents:[{role:"user",parts:[{text:p}]}],generationConfig:{responseModalities:["TEXT","IMAGE"]}})).find(x=>x.inlineData)?.inlineData;
  if(!d)throw new Error("Gemini no devolvió imagen, Señor.");$("obra").src=`data:${d.mimeType};base64,${d.data}`;$("obra").hidden=false;$("aimg").textContent="Mantenga presionada la imagen para guardarla.";}
 catch(e){$("aimg").textContent=e.message+" (Crear imágenes con la llave suele requerir plan de pago.)";}finally{$("crear").disabled=false;}};
// Llave, voz y copia de seguridad
$("llave").value=leer("llave")||"";
$("gllave").onclick=()=>{const k=$("llave").value.trim();$("allave").textContent=guardar("llave",k)&&leer("llave")===k?(k?"Llave guardada, Señor.":"Llave borrada, Señor."):"No se pudo guardar.";};
const pv=()=>$("habla").textContent="Voz de JARVIX: "+(leer("habla")==="0"?"Apagada":"Encendida");
$("habla").onclick=()=>{guardar("habla",leer("habla")==="0"?"1":"0");pv();};pv();
$("copia").onclick=()=>{const d={};Object.keys(localStorage).filter(k=>k.startsWith("jp_")&&k!=="jp_llave").forEach(k=>d[k]=localStorage[k]);const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:"application/json"}));a.download="jarvix-copia.json";a.click();};
$("volver-copia").onchange=async e=>{try{Object.entries(JSON.parse(await e.target.files[0].text())).forEach(([k,v])=>{if(k.startsWith("jp_"))localStorage.setItem(k,v);});location.reload();}catch(x){alert("Ese archivo no sirve, Señor.");}};
})();
