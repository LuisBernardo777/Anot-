/* Theo: conversa, comandos, clima, IA e voz */
var chat=[];try{chat=JSON.parse(lsGet("th.chat")||"[]")||[]}catch(e){}
var box=$("chat"),txt=$("txt"),typing=null;
function persist(){lsSet("th.chat",JSON.stringify(chat.slice(-40)))}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function toast(t){var x=$("toast");x.textContent=t;x.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(function(){x.style.display="none"},2600)}
function drawMsg(m){var w=box.querySelector(".welcome");if(w)w.remove();var d=el("div","msg "+m.r);
if(m.r==="u"){d.textContent=m.x}else{d.appendChild(el("div","body",m.x));var a=el("div","acts");
var h=el("button","act","🔊 Ouvir");h.onclick=function(){unlock();speak(m.x)};a.appendChild(h);
if(m.cal){var c=el("button","act on","📅 Colocar no calendário");c.onclick=function(){unlock();ics(m.cal)};a.appendChild(c)}
d.appendChild(a)}
box.appendChild(d);box.scrollTop=box.scrollHeight}
function userSay(t){var m={r:"u",x:t};chat.push(m);persist();drawMsg(m)}
function botSay(t,cal){t=String(t);var m={r:"t",x:t};if(cal)m.cal=cal;chat.push(m);persist();drawMsg(m);if(pref.speak)speak(t)}
function typingOn(){if(typing)return;typing=el("div","msg t");typing.appendChild(el("div","body","Pensando…"));box.appendChild(typing);box.scrollTop=box.scrollHeight}
function typingOff(){if(typing){typing.remove();typing=null}}
function welcome(){var w=el("div","welcome");w.appendChild(el("h2",null,"Oi, eu sou o Theo."));
w.appendChild(el("p",null,"Fale ou escreva. Eu guardo suas notas, marco compromissos, aviso na hora, dou o clima e converso com você."));
var cs=el("div","chips");["Clima em Salvador","Marca amanhã às 15h reunião com o João","Compara o iPhone 15 com o Galaxy S24","Preciso desabafar um pouco"].forEach(function(s){var b=el("button","chip",s);b.onclick=function(){send(s)};cs.appendChild(b)});
w.appendChild(cs);box.appendChild(w)}

/* notas */
function renderNotes(){var l=$("notesList");if(!l)return;l.innerHTML="";if(!notes.length){l.appendChild(el("p","empty","Nenhuma nota ainda."));return}
notes.forEach(function(n,i){var r=el("div","note"),w=el("div");w.appendChild(el("p",null,n.t));
w.appendChild(el("small",null,n.due?(n.fired?"✔ Avisado: ":"⏰ ")+fmtWhen(n):new Date(n.d).toLocaleDateString("pt-BR")));r.appendChild(w);
var b=el("div");if(n.due){var c=el("button","act","📅");c.onclick=function(){unlock();ics(n)};b.appendChild(c)}
var x=el("button","act","×");x.setAttribute("aria-label","Apagar");x.onclick=function(){notes.splice(i,1);save();renderNotes()};b.appendChild(x);r.appendChild(b);l.appendChild(r)})}

/* clima */
var WC={0:"céu limpo",1:"quase sem nuvens",2:"poucas nuvens",3:"nublado",45:"neblina",48:"neblina",51:"garoa fraca",53:"garoa",55:"garoa forte",61:"chuva fraca",63:"chuva",65:"chuva forte",71:"neve fraca",73:"neve",75:"neve forte",80:"pancadas de chuva fracas",81:"pancadas de chuva",82:"pancadas de chuva fortes",95:"tempestade",96:"tempestade com granizo",99:"tempestade com granizo"};
var CAP={"brasil":"Brasília","chile":"Santiago","argentina":"Buenos Aires","uruguai":"Montevidéu","paraguai":"Assunção","bolivia":"La Paz","peru":"Lima","colombia":"Bogotá","venezuela":"Caracas","equador":"Quito","mexico":"Cidade do México","estados unidos":"Washington","eua":"Washington","canada":"Ottawa","portugal":"Lisboa","espanha":"Madri","franca":"Paris","italia":"Roma","alemanha":"Berlim","inglaterra":"Londres","reino unido":"Londres","japao":"Tóquio","china":"Pequim","india":"Nova Délhi","australia":"Camberra","angola":"Luanda","mocambique":"Maputo","egito":"Cairo","russia":"Moscou","holanda":"Amsterdã","suica":"Berna","cuba":"Havana","grecia":"Atenas"};
function norm(s){return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()}
function placeFrom(q){var s=q.replace(/[?!.]/g," ");s=s.replace(/^.*?\b(?:clima|temperatura|previsão do tempo|previsão|tempo|vai chover|chover|chuva)\b/i,"");
s=s.replace(/(^|\s)(hoje|amanhã|agora|por favor|neste momento|nesse momento|aí|aqui|está|fazendo|faz|como|qual|quanto)(?=\s|$)/gi," ");
s=s.replace(/^\s*(?:(?:em|de|para|pra|no|na|nos|nas|do|da|dos|das)\s+)+/i,"");return s.replace(/\s+/g," ").trim()}
async function geo(name){var r=await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=8&language=pt&name="+encodeURIComponent(name))).json();return r.results||[]}
async function weather(q){var place=placeFrom(q);if(!place){botSay("De qual cidade ou país você quer saber o clima?");return}
var parts=place.split(",").map(function(x){return x.trim()}).filter(Boolean),name=parts[0],hint=parts[1]?norm(parts[1]):"",cap="";
if(CAP[norm(name)]){cap=name;name=CAP[norm(name)]}
typingOn();
try{var res=await geo(name);if(!res.length&&norm(name)!==name.toLowerCase())res=await geo(norm(name));
if(!res.length){typingOff();botSay("Não encontrei "+name+". Tente o nome da cidade, por exemplo: clima em Salvador.");return}
var c=res[0];if(hint){var h=res.filter(function(x){return norm(x.admin1||"").indexOf(hint)>-1||norm(x.country||"").indexOf(hint)>-1});if(h.length)c=h[0]}
var w=await (await fetch("https://api.open-meteo.com/v1/forecast?latitude="+c.latitude+"&longitude="+c.longitude+"&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2")).json();
var tom=/amanhã/i.test(q),nm=c.name+(c.admin1&&c.admin1!==c.name?", "+c.admin1:"")+(c.country?", "+c.country:""),intro=cap?"Pegando a capital, "+c.name+". ":"",i=tom?1:0;
var rain=(w.daily.precipitation_probability_max[i]||0)+"% de chance de chuva.";
typingOff();
if(tom)botSay(intro+"Amanhã em "+nm+": máxima de "+Math.round(w.daily.temperature_2m_max[1])+" graus, mínima de "+Math.round(w.daily.temperature_2m_min[1])+", e "+rain);
else botSay(intro+"Agora em "+nm+" faz "+Math.round(w.current.temperature_2m)+" graus, com "+(WC[w.current.weather_code]||"tempo variável")+". Sensação de "+Math.round(w.current.apparent_temperature)+". Hoje a máxima é "+Math.round(w.daily.temperature_2m_max[0])+", a mínima "+Math.round(w.daily.temperature_2m_min[0])+", e "+rain)}
catch(e){typingOff();botSay("Não consegui buscar o clima agora. Verifique a internet e tente de novo.")}}
window.TH_C1=1;
