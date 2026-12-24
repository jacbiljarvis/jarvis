/* Ventana 2 · Herramientas del día a día (todo local, localStorage) */
(function(){
var G=document.getElementById('vida-grid');if(!G)return;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function ld(k,d){try{var v=JSON.parse(localStorage.getItem('jv_vd_'+k));return v==null?d:v}catch(e){return d}}
function sv(k,v){try{localStorage.setItem('jv_vd_'+k,JSON.stringify(v))}catch(e){}}
function card(title,wide){var c=el('article','holo-card vd-card'+(wide?' wide':''));c.appendChild(el('h3','',title));G.appendChild(c);return c}
function row(c){var r=el('div','vd-row');c.appendChild(r);return r}
function inp(r,ph,type,val){var i=el('input');i.placeholder=ph;i.type=type||'text';if(type==='number')i.inputMode='decimal';if(val!=null)i.value=val;r.appendChild(i);return i}
function btn(r,txt,fn){var b=el('button','',txt);b.type='button';b.onclick=fn;r.appendChild(b);return b}
function out(c){var o=el('div','vd-out');c.appendChild(o);return o}
function n(i){return parseFloat(String(i.value).replace(',','.'))}
function f(x,d){return isFinite(x)?x.toLocaleString('es-NI',{maximumFractionDigits:d==null?2:d}):'—'}
function dl(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function beep(){try{var a=new(window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator();o.connect(a.destination);o.frequency.value=880;o.start();setTimeout(function(){o.stop();a.close()},600);navigator.vibrate&&navigator.vibrate([300,100,300])}catch(e){}}
function ban(m){var b=el('div','',m);b.style.cssText='position:fixed;top:12px;left:12px;right:12px;z-index:99999;background:#06202b;color:#7df9ff;border:2px solid #7df9ff;border-radius:12px;padding:14px;font:700 16px Rajdhani,sans-serif;text-align:center';b.onclick=function(){b.remove()};document.body.appendChild(b);setTimeout(function(){b.remove()},15000)}
/* lista editable genérica */
function lista(c,key,ph,check){var items=ld(key,[]),box=el('div'),r=row(c),i=inp(r,ph);
 function draw(){box.innerHTML='';items.forEach(function(it,k){var li=el('div','vd-li');
  if(check){var cb=el('input');cb.type='checkbox';cb.style.flex='0 0 auto';cb.checked=!!it.d;cb.onchange=function(){it.d=cb.checked;it.f=cb.checked?Date.now():0;sv(key,items);draw()};li.appendChild(cb)}
  li.appendChild(el('span',it.d?'d':'',it.t));var x=btn(li,'✕',function(){items.splice(k,1);sv(key,items);draw()});box.appendChild(li)})}
 function add(){var t=i.value.trim();if(!t)return;items.unshift({t:t,d:0,c:Date.now()});i.value='';sv(key,items);draw()}
 btn(r,'AGREGAR',add);i.onkeydown=function(e){if(e.key==='Enter')add()};c.appendChild(box);
 if(check)btn(row(c),'Quitar marcados',function(){items=items.filter(function(x){return!x.d});sv(key,items);draw()});draw()}

/* 1 Compras */
lista(card('🛒 Lista de compras'),'compras','Ej: arroz, leche…',1);
/* 2 Pendientes */
lista(card('✅ Pendientes'),'pend','Algo por hacer…',1);
/* 3 Notas */
lista(card('📝 Notas rápidas'),'notas','Escriba una nota…',0);
/* 4 Dividir cuenta */
(function(){var c=card('🍽️ Dividir cuenta'),r=row(c),t=inp(r,'Total','number'),p=inp(r,'Propina % (10)','number'),g=inp(r,'Personas (2)','number'),o=out(c);
 function go(){var T=n(t),P=isFinite(n(p))?n(p):10,N=Math.max(1,Math.round(n(g))||2),tot=T*(1+P/100);o.textContent=isFinite(T)?'Total '+f(tot)+' · Cada uno '+f(tot/N):''}
 btn(row(c),'CALCULAR',go)})();
/* 5 Descuento */
(function(){var c=card('🏷️ Descuento / porcentaje'),r=row(c),a=inp(r,'Precio','number'),b=inp(r,'% descuento','number'),o=out(c);
 btn(row(c),'CALCULAR',function(){var P=n(a),D=n(b);o.textContent=isFinite(P)&&isFinite(D)?'Paga '+f(P*(1-D/100))+' · Ahorra '+f(P*D/100):''})})();
/* 7 Unidades */
(function(){var c=card('📏 Convertidor de unidades'),r=row(c),a=inp(r,'Valor','number'),s=el('select'),o=out(c);
 var U={'km → millas':function(x){return x*0.621371},'millas → km':function(x){return x/0.621371},'kg → libras':function(x){return x*2.20462},'libras → kg':function(x){return x/2.20462},'°C → °F':function(x){return x*9/5+32},'°F → °C':function(x){return(x-32)*5/9},'litros → galones':function(x){return x*0.264172},'galones → litros':function(x){return x/0.264172},'metros → pies':function(x){return x*3.28084},'pies → metros':function(x){return x/3.28084},'pulgadas → cm':function(x){return x*2.54},'cm → pulgadas':function(x){return x/2.54}};
 Object.keys(U).forEach(function(k){var op=el('option','',k);s.appendChild(op)});r.appendChild(s);
 btn(row(c),'CONVERTIR',function(){var v=n(a);o.textContent=isFinite(v)?f(U[s.value](v),3):''})})();
/* 8 Temporizador / cronómetro */
(function(){var c=card('⏱️ Temporizador y cronómetro'),d=el('div','vd-big','00:00');c.appendChild(d);var r=row(c),m=inp(r,'Minutos','number',5),iv=null,t0=0,end=0;
 function fmt(s){s=Math.max(0,Math.round(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
 function stop(){clearInterval(iv);iv=null}
 var r2=row(c);
 btn(r2,'Iniciar temporizador',function(){stop();var M=n(m);if(!(M>0))return;end=Date.now()+M*60000;iv=setInterval(function(){var left=(end-Date.now())/1000;d.textContent=fmt(left);if(left<=0){stop();d.textContent='¡LISTO!';beep()}},250)});
 btn(r2,'CRONÓMETRO',function(){stop();t0=Date.now();iv=setInterval(function(){d.textContent=fmt((Date.now()-t0)/1000)},250)});
 btn(r2,'PARAR',function(){stop()})})();
/* 9 Contraseña */
(function(){var c=card('🔐 Generador de contraseñas'),r=row(c),l=inp(r,'Largo','number',14),o=out(c);
 btn(row(c),'GENERAR',function(){var L=Math.min(64,Math.max(6,n(l)||14)),cs='abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*',a=new Uint32Array(L);crypto.getRandomValues(a);o.textContent=Array.prototype.map.call(a,function(x){return cs[x%cs.length]}).join('')});
 btn(row(c),'COPIAR',function(){var tx=o.textContent;if(!tx)return;function fb(){var a=document.createElement('textarea');a.value=tx;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ban('Copiada')}catch(e){ban('No se pudo copiar')}a.remove()}try{navigator.clipboard.writeText(tx).then(function(){ban('Copiada')},fb)}catch(e){fb()}})})();
/* 10 Fechas */
(function(){var c=card('📅 Días entre fechas / edad'),r=row(c),a=inp(r,'Desde','date'),b=inp(r,'Hasta (vacío = hoy)','date'),o=out(c);
 btn(row(c),'CALCULAR',function(){if(!a.value)return;var A=new Date(a.value),B=b.value?new Date(b.value):new Date(),d=Math.round((B-A)/864e5),y=B.getFullYear()-A.getFullYear();if(B.getMonth()<A.getMonth()||(B.getMonth()==A.getMonth()&&B.getDate()<A.getDate()))y--;o.textContent=Math.abs(d)+' días · ≈ '+f(Math.abs(d)/7,1)+' semanas · '+Math.abs(y)+' años'})})();
/* 11 IMC */
(function(){var c=card('⚖️ IMC (peso y estatura)'),r=row(c),w=inp(r,'Peso kg','number'),h=inp(r,'Estatura cm','number'),o=out(c);
 btn(row(c),'CALCULAR',function(){var W=n(w),H=n(h)/100;if(!(W>0&&H>0))return;var i=W/(H*H);o.textContent='IMC '+f(i,1)+' · '+(i<18.5?'bajo peso':i<25?'peso normal':i<30?'sobrepeso':'obesidad')+' (orientativo, no es diagnóstico)'})})();
/* 12 Hábitos */
(function(){var c=card('🔥 Hábitos diarios'),H=ld('hab',[]),box=el('div'),r=row(c),i=inp(r,'Nuevo hábito (ej: leer)');
 function hoy(){return dl(new Date())}
 function racha(h){var k=0,d=new Date();if(h.days.indexOf(hoy())<0)d.setDate(d.getDate()-1);while(h.days.indexOf(dl(d))>=0){k++;d.setDate(d.getDate()-1)}return k}
 function draw(){box.innerHTML='';H.forEach(function(h,k){var li=el('div','vd-li'),on=h.days.indexOf(hoy())>=0;li.appendChild(el('span',on?'d':'',h.t+' · racha '+racha(h)+' 🔥'));btn(li,on?'DESHACER':'HECHO',function(){if(on)h.days=h.days.filter(function(x){return x!==hoy()});else h.days.push(hoy());sv('hab',H);draw()});btn(li,'✕',function(){H.splice(k,1);sv('hab',H);draw()});box.appendChild(li)})}
 btn(r,'AGREGAR',function(){var t=i.value.trim();if(!t)return;H.push({t:t,days:[]});i.value='';sv('hab',H);draw()});c.appendChild(box);draw()})();
/* 13 Horario de hoy (con alarma) */
(function(){var c=card('🕒 Mi horario de hoy',1),L=ld('hor',[]),box=el('div'),sum=out(c),r=row(c),h=inp(r,'Hora','time'),t=inp(r,'Qué toca (ej: ir al banco)'),s=el('select');
 ['Solo hoy','Todos los días'].forEach(function(x){s.appendChild(el('option','',x))});r.appendChild(s);
 function day(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
 function mins(x){var p=x.split(':');return +p[0]*60+ +p[1]}
 function nowM(){var d=new Date();return d.getHours()*60+d.getMinutes()}
 function vis(){return L.filter(function(i){return i.rep||i.d===day()}).sort(function(a,b){return mins(a.h)-mins(b.h)})}
 function draw(){L=L.filter(function(i){return i.rep||i.d===day()});box.innerHTML='';var V=vis(),dn=0,nx=null;
  V.forEach(function(i){var ok=i.ok===day();if(ok)dn++;else if(!nx&&mins(i.h)>=nowM())nx=i;var li=el('div','vd-li'),cb=el('input');cb.type='checkbox';cb.style.flex='0 0 auto';cb.checked=ok;
   cb.onchange=function(){i.ok=cb.checked?day():'';sv('hor',L);draw()};li.appendChild(cb);li.appendChild(el('span',ok?'d':'',i.h+'  '+i.t+(i.rep?' ↻':'')));
   btn(li,'✕',function(){L.splice(L.indexOf(i),1);sv('hor',L);draw()});box.appendChild(li)});
  sum.textContent=V.length?('Hechas '+dn+' de '+V.length+(nx?' · Sigue: '+nx.t+' a las '+nx.h+' (en '+(mins(nx.h)-nowM())+' min)':'')):'Agregue su primera actividad'}
 btn(r,'AGREGAR',function(){if(!h.value||!t.value.trim())return;L.push({h:h.value,t:t.value.trim(),d:day(),rep:s.selectedIndex===1,ok:''});t.value='';sv('hor',L);draw()});
 c.appendChild(box);draw();
 setInterval(function(){var d=day(),m=nowM(),hit=false;L.forEach(function(i){if((i.rep||i.d===d)&&i.ok!==d&&i.al!==d&&mins(i.h)===m){i.al=d;hit=true;ban('⏰ '+i.h+' · '+i.t);beep()}});if(hit)sv('hor',L);draw()},20000)})();
/* 14 Prioridades del día */
(function(){var c=card('🎯 Mis 3 prioridades de hoy'),D=function(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()},P=ld('pri',{d:'',v:[]}),o=out(c);
 if(P.d!==D())P={d:D(),v:[{t:'',k:0},{t:'',k:0},{t:'',k:0}]};
 function show(){var n=P.v.filter(function(x){return x.k}).length;o.textContent=n+' de 3 cumplidas'+(n===3?' 🏆':'')}
 P.v.forEach(function(x,k){var r=row(c),cb=el('input');cb.type='checkbox';cb.style.flex='0 0 auto';cb.checked=!!x.k;var i=inp(r,'Prioridad '+(k+1),'text',x.t);r.insertBefore(cb,i);
  cb.onchange=function(){x.k=cb.checked?1:0;sv('pri',P);show()};i.oninput=function(){x.t=i.value;sv('pri',P)}});sv('pri',P);show()})();
/* 15 Para mañana */
lista(card('🌙 Para mañana'),'manana','Lo que no quiero olvidar mañana…',1);
/* 16 Gastos del día */
(function(){var c=card('💸 Gastos del día (personal)'),E=ld('gas',[]),box=el('div'),r=row(c),t=inp(r,'En qué gastó'),m=inp(r,'Monto','number'),tot=out(c);
 function hoy(){return dl(new Date())}
 function draw(){box.innerHTML='';var s=0;E.forEach(function(e,k){if(e.d!==hoy())return;s+=e.m;var li=el('div','vd-li');li.appendChild(el('span','',e.t+' · '+f(e.m)));btn(li,'✕',function(){E.splice(k,1);sv('gas',E);draw()});box.appendChild(li)});tot.textContent='Hoy: '+f(s)}
 btn(r,'AGREGAR',function(){var M=n(m);if(!(M>0))return;E.push({t:t.value.trim()||'Gasto',m:M,d:hoy()});t.value='';m.value='';sv('gas',E);draw()});c.appendChild(box);draw()})();
})();
