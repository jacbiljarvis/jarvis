/* Inglés dentro de cada lección de Programación, en el mismo orden. palabras(en=pronunciación=significado;) | código comentado en inglés | frase=significado */
window.JARVIS_INGLES = `variable=VÉ-ria-bol=variable;value=VÁL-iu=valor;store=stor=guardar|let price = 100; // store the price|A variable stores a value.=Una variable guarda un valor.
string=strin=cadena de texto;quote=kuóut=comilla;length=lenz=largo|let name = "Ana"; // a text string|This string has three letters.=Esta cadena tiene tres letras.
number=NÁM-ber=número;add=ad=sumar;divide=di-VÁID=dividir|let total = 2 + 3; // add two numbers|Multiply before you add.=Multiplique antes de sumar.
equal=Í-kual=igual;true=tru=verdadero;false=fols=falso|const ok = age >= 18; // compare the age|Both conditions are true.=Las dos condiciones son verdaderas.
if=if=si;else=els=si no;condition=con-DÍ-shon=condición|if (stock === 0) { alert(); } // no stock left|If it rains, we stay.=Si llueve, nos quedamos.
loop=lup=bucle;count=káunt=contar;each=ich=cada|for (let i = 1; i <= 5; i++) {} // count to five|The loop runs five times.=El bucle corre cinco veces.
while=uáil=mientras;break=breik=romper, salir;until=an-TÍL=hasta que|while (n > 0) { n--; } // count down|Repeat until it is done.=Repita hasta que esté hecho.
function=FÁNK-shon=función;return=ri-TÉRN=devolver;call=kol=llamar|function double(x) { return x * 2; } // returns twice x|Call the function again.=Llame la función otra vez.
array=a-RÉI=arreglo;push=push=empujar, agregar;item=ÁI-tem=elemento|list.push("coffee"); // add one item|The first item is zero.=El primer elemento es el cero.
object=ÓB-yekt=objeto;property=PRÓ-per-ti=propiedad;key=ki=clave|const user = { name: "Ana" }; // a user object|The object has a name.=El objeto tiene un nombre.
page=péich=página;click=klik=clic;event=i-VÉNT=evento|button.onclick = save; // save on click|Click the button to save.=Toque el botón para guardar.
tag=tag=etiqueta;heading=JÉ-din=título;link=link=enlace|<h1>My store</h1> <!-- main heading -->|Close every tag.=Cierre cada etiqueta.
style=stáil=estilo;color=KÁ-lor=color;border=BÓR-der=borde|p { color: white; } /* white text */|Change the background color.=Cambie el color de fondo.
form=form=formulario;input=ÍN-put=entrada;required=ri-KUÁI-erd=obligatorio|if (!name) return; // name is required|Please fill in the form.=Por favor llene el formulario.
save=séiv=guardar;load=lóud=cargar;storage=STÓ-rich=almacenamiento|localStorage.setItem("name", "Ana"); // save it|Your data is saved.=Sus datos están guardados.
error=É-ror=error;try=trái=intentar;catch=kach=atrapar|try { load(); } catch (e) { show(e); } // handle errors|Something went wrong.=Algo salió mal.
bug=bag=falla;fix=fiks=arreglar;line=láin=línea|console.log(total); // check the value|I fixed the bug.=Arreglé la falla.
find=fáind=encontrar;filter=FÍL-ter=filtrar;sort=sort=ordenar|prices.sort((a, b) => a - b); // low to high|Sort the list by price.=Ordene la lista por precio.
date=déit=fecha;day=déi=día;month=manz=mes|const today = new Date(); // current date|What day is it today?=¿Qué día es hoy?
wait=uéit=esperar;promise=PRÓ-mis=promesa;later=LÉI-ter=más tarde|await sleep(1000); // wait one second|Please wait a moment.=Por favor espere un momento.
request=ri-KUÉST=pedido;response=ris-PÓNS=respuesta;server=SÉR-ver=servidor|const res = await fetch(url); // send a request|The server is not responding.=El servidor no responde.
row=róu=fila;column=KÓ-lom=columna;gap=gap=espacio|.row { display: flex; gap: 8px; } /* a row with space */|Put them in one row.=Póngalos en una fila.
access=ÁK-ses=acceso;label=LÉI-bol=etiqueta;screen=skrin=pantalla|<button aria-label="Delete">X</button> <!-- name the button -->|Everyone can use it.=Todos pueden usarla.
class=klas=clase;new=niu=nuevo;extend=iks-TÉND=extender|class Vip extends Client {} // a special client|Create a new object.=Cree un objeto nuevo.
import=im-PÓRT=importar;export=eks-PÓRT=exportar;file=fáil=archivo|export const rate = 36.5; // share this value|Open the file.=Abra el archivo.
commit=ko-MÍT=confirmar cambios;push=push=subir;branch=branch=rama|git commit -m "Fix amounts"  # describe the change|Push your changes.=Suba sus cambios.
password=PAS-uerd=contraseña;safe=séif=seguro;permission=per-MÍ-shon=permiso|el.textContent = name; // safe for user text|Never share your password.=Nunca comparta su contraseña.
test=test=prueba;expect=iks-PÉKT=esperar un resultado;pass=pas=pasar|assert.strictEqual(sum(1, 1), 2); // expect two|All tests passed.=Todas las pruebas pasaron.
plan=plan=plan;task=task=tarea;goal=góul=meta|// TODO: add the save button|Start with a small task.=Empiece con una tarea pequeña.
expense=iks-PÉNS=gasto;total=TÓU-tal=total;budget=BÁ-yet=presupuesto|const total = list.reduce((s, x) => s + x.amount, 0); // add all expenses|This is my final project.=Este es mi proyecto final.`.split('\n').map((l) => { const [p, codigo, f] = l.split('|'); return { palabras: p.split(';').map((w) => w.split('=')), codigo, frase: f.split('=') }; });
