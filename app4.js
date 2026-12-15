/* clima melhorado: cidades, estados e países */
var CAP={"brasil":"Brasília","chile":"Santiago","argentina":"Buenos Aires","uruguai":"Montevidéu","paraguai":"Assunção","bolivia":"La Paz","peru":"Lima","colombia":"Bogotá","venezuela":"Caracas","equador":"Quito","mexico":"Cidade do México","estados unidos":"Washington","eua":"Washington","canada":"Ottawa","portugal":"Lisboa","espanha":"Madri","franca":"Paris","italia":"Roma","alemanha":"Berlim","inglaterra":"Londres","reino unido":"Londres","japao":"Tóquio","china":"Pequim","india":"Nova Délhi","australia":"Camberra","angola":"Luanda","mocambique":"Maputo","egito":"Cairo","russia":"Moscou","coreia do sul":"Seul","turquia":"Ancara","holanda":"Amsterdã","suica":"Berna","cuba":"Havana","grecia":"Atenas"};
function norm(s){return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()}
function placeFrom(q){var s=q.replace(/[?!.]/g," ");
s=s.replace(/^.*?\b(?:clima|temperatura|previsão do tempo|previsão|tempo|vai chover|chover|chuva)\b/i,"");
s=s.replace(/(^|\s)(hoje|amanhã|agora|por favor|neste momento|nesse momento|aí|aqui|está|fazendo|faz|como|qual|quanto)(?=\s|$)/gi," ");
s=s.replace(/^\s*(?:(?:em|de|para|pra|no|na|nos|nas|do|da|dos|das)\s+)+/i,"");
return s.replace(/\s+/g," ").trim()}
async function geo(name){var r=await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=8&language=pt&name="+encodeURIComponent(name))).json();return r.results||[]}
async function weather(q){var place=placeFrom(q);if(!place){say("De qual cidade ou país você quer saber o clima?");return}
var parts=place.split(",").map(function(x){return x.trim()}).filter(Boolean),name=parts[0],hint=parts[1]?norm(parts[1]):"",cap="";
if(CAP[norm(name)]){cap=name;name=CAP[norm(name)]}
reply.textContent="Buscando o clima…";
try{var res=await geo(name);if(!res.length&&norm(name)!==name.toLowerCase())res=await geo(norm(name));
if(!res.length){say("Não encontrei "+name+". Tente falar o nome da cidade, por exemplo: clima em Salvador.");return}
var c=res[0];if(hint){var h=res.filter(function(x){return norm(x.admin1||"").indexOf(hint)>-1||norm(x.country||"").indexOf(hint)>-1});if(h.length)c=h[0]}
var w=await (await fetch("https://api.open-meteo.com/v1/forecast?latitude="+c.latitude+"&longitude="+c.longitude+"&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2")).json();
var tom=/amanhã/i.test(q),nm=c.name+(c.admin1&&c.admin1!==c.name?", "+c.admin1:"")+(c.country?", "+c.country:"");
var intro=cap?"Pegando a capital, "+c.name+". ":"";
if(tom){say(intro+"Amanhã em "+nm+": máxima de "+Math.round(w.daily.temperature_2m_max[1])+" graus, mínima de "+Math.round(w.daily.temperature_2m_min[1])+", e "+(w.daily.precipitation_probability_max[1]||0)+"% de chance de chuva.")}
else{say(intro+"Agora em "+nm+" faz "+Math.round(w.current.temperature_2m)+" graus, com "+(WC[w.current.weather_code]||"tempo variável")+". Sensação de "+Math.round(w.current.apparent_temperature)+". Hoje a máxima é "+Math.round(w.daily.temperature_2m_max[0])+", a mínima "+Math.round(w.daily.temperature_2m_min[0])+", e "+(w.daily.precipitation_probability_max[0]||0)+"% de chance de chuva.")}}
catch(e){say("Não consegui buscar o clima agora. Verifique a internet e tente de novo.")}}
var _ask=ask;ask=async function(q){if(/clima|temperatura|previs[aã]o do tempo|chover|chuva|tempo (em|de|na|no|para|pra)\b/i.test(q)&&!/compar/i.test(q)){weather(q);return}return _ask(q)};

/* agenda: marcar compromissos com data */
var VERBS=/^(?:por favor[, ]*)?(?:eu quero que você |quero que você |você pode |pode )?(?:me )?(?:marca|marque|marcar|agenda|agende|agendar|coloca|coloque|bota|bote|registra|registre)(?: aí| isso| no calendário| na agenda| no meu calendário)?(?: pra mim)?(?: que| de)?(?![a-zà-ÿ])[,:]?\s*/i;
var FIXDE=/^((?:por favor[, ]*)?(?:eu quero que você |quero que você )?(?:me )?(?:anota|anote|lembra|lembre|guarda|guarde|salva|salve)(?: aí| isso)?(?: pra mim)?)\s+(?=de[a-zà-ÿ])/i;
var _handle=handle;
handle=function(raw,needWake){var t=String(raw||"");var m=t.match(new RegExp("^(.*?"+WK+"[,:! ]*)?([\\s\\S]*)$","i"));var pre=(m&&m[1])||"",rest=(m&&m[2])||t;
if(VERBS.test(rest))rest=rest.replace(VERBS,"anota que ");else rest=rest.replace(FIXDE,"$1 que ");return _handle(pre+rest,needWake)};
function niceTitle(t){var s=" "+t+" ";
s=s.replace(/(^|\s)(?:(?:no|na|em|pro|pra|para o|para a|para)\s+)?(?:dia\s+\d{1,2}(?:\s+de\s+[a-zç]+)?(?:\s+de\s+\d{4})?|\d{1,2}\s+de\s+[a-zç]+(?:\s+de\s+\d{4})?)(?=\s|$|[,.])/i," ");
s=s.replace(/(^|\s)(depois de amanhã|amanhã)(?=\s|$|[,.])/i," ");
s=s.replace(/(^|\s)(?:às?|as)\s+\d{1,2}(?:[:h]\d{2})?\s*(?:h|hs|horas?)?(?:\s+da\s+(?:manhã|tarde|noite|madrugada))?(?=\s|$|[,.])/i," ");
s=s.replace(/\s+/g," ").replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,"");
s=s.replace(/^(?:(?:que|eu tenho|eu vou ter|eu quero que você|tenho|vou ter|eu)\s+)+/i,"").replace(/^(?:um|uma)\s+/i,"");
if(s.length<3)s=t;return s.charAt(0).toUpperCase()+s.slice(1)}
function pad2(n){return(n<10?"0":"")+n}
function ymd(d){return d.getFullYear()+pad2(d.getMonth()+1)+pad2(d.getDate())}
function ics(x){var f=function(ts){return new Date(ts).toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"")};
var head="BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Theo//PT\r\nBEGIN:VEVENT\r\nUID:"+x.d+"@theo\r\nDTSTAMP:"+f(Date.now())+"\r\n";
var summ="SUMMARY:"+String(x.t).replace(/[,;\n]/g," ")+"\r\n";var when,al;
if(x.allDay){var d1=new Date(x.due),d2=new Date(x.due);d2.setDate(d2.getDate()+1);when="DTSTART;VALUE=DATE:"+ymd(d1)+"\r\nDTEND;VALUE=DATE:"+ymd(d2)+"\r\n";
al="BEGIN:VALARM\r\nTRIGGER:-PT15H\r\nACTION:DISPLAY\r\nDESCRIPTION:Amanhã\r\nEND:VALARM\r\nBEGIN:VALARM\r\nTRIGGER:PT9H\r\nACTION:DISPLAY\r\nDESCRIPTION:Hoje\r\nEND:VALARM\r\n"}
else{when="DTSTART:"+f(x.due)+"\r\nDTEND:"+f(x.due+3600000)+"\r\n";
al="BEGIN:VALARM\r\nTRIGGER:-P1D\r\nACTION:DISPLAY\r\nDESCRIPTION:Amanhã\r\nEND:VALARM\r\nBEGIN:VALARM\r\nTRIGGER:-PT1H\r\nACTION:DISPLAY\r\nDESCRIPTION:Em 1 hora\r\nEND:VALARM\r\nBEGIN:VALARM\r\nTRIGGER:PT0S\r\nACTION:DISPLAY\r\nDESCRIPTION:Agora\r\nEND:VALARM\r\n"}
var data=head+summ+when+al+"END:VEVENT\r\nEND:VCALENDAR\r\n";
try{var u=URL.createObjectURL(new Blob([data],{type:"text/calendar"})),a=document.createElement("a");a.href=u;a.download="theo.ics";document.body.appendChild(a);a.click();a.remove()}catch(e){say("Não consegui criar o lembrete do calendário.")}}
function showCal(n){var b=$("calbtn");if(!b){b=document.createElement("button");b.id="calbtn";b.className="chip on";b.style.marginTop="6px";b.style.marginRight="8px";reply.parentNode.insertBefore(b,$("again"))}
b.textContent="📅 Colocar no calendário: "+String(n.t).slice(0,22);b.style.display="inline-block";b.onclick=function(){unlock();ics(n)}}
function addNote(t){var due=parseDue(t),title=niceTitle(t);
var allDay=!!due&&!/despertador|alarme/i.test(t)&&!/(?:(?:^|\s)(?:às?|as)\s+\d|\d\s*(?:h|hs|horas?)(?:\d{2})?(?=\s|$|[,.])|\d:\d\d)/i.test(t);
var n={t:title,d:Date.now(),due:due,fired:false,allDay:allDay};notes.unshift(n);save();render();
if(!due){say("Ok, memória atualizada.");return}
var dt=new Date(due),dia=dt.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric"}),hora=dt.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
showCal(n);keepAwake();
say("Ok, memória atualizada. Marquei: "+title+", "+dia+(allDay?"":" às "+hora)+". Toque no botão de calendário aqui embaixo para colocar no seu iPhone, com alerta um dia antes e na hora.")}
window.ANOTO_D=1;
