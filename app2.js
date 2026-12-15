/* conversa */
var WK="(?:^|[\\s,.!?])(?:memo|anotô|anotou|anoto)(?=$|[\\s,.!?:])",hist=[];
/* clima */
var WC={0:"céu limpo",1:"quase sem nuvens",2:"poucas nuvens",3:"nublado",45:"neblina",48:"neblina",51:"garoa fraca",53:"garoa",55:"garoa forte",56:"garoa gelada",57:"garoa gelada",61:"chuva fraca",63:"chuva",65:"chuva forte",66:"chuva gelada",67:"chuva gelada",71:"neve fraca",73:"neve",75:"neve forte",77:"flocos de neve",80:"pancadas de chuva fracas",81:"pancadas de chuva",82:"pancadas de chuva fortes",85:"neve em pancadas",86:"neve em pancadas",95:"tempestade",96:"tempestade com granizo",99:"tempestade com granizo"};
async function weather(q){var m=q.match(/\b(?:em|de|para|pra|no|na|nos|nas|do|da)\s+([A-Za-zÀ-ÿ' .-]+?)(?:\s*(?:hoje|amanhã|agora|\?|,|$))/i);
var city=m&&m[1].replace(/^(o |a )/i,"").trim();if(!city||/^(clima|tempo|hoje|amanhã)$/i.test(city)){say("De qual cidade você quer saber o clima?");return}
reply.textContent="Buscando o clima…";
try{var g=await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=pt&name="+encodeURIComponent(city))).json();
if(!g.results||!g.results.length){say("Não encontrei a cidade "+city+". Tente falar só o nome dela.");return}
var c=g.results[0];var w=await (await fetch("https://api.open-meteo.com/v1/forecast?latitude="+c.latitude+"&longitude="+c.longitude+"&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2")).json();
var tom=/amanhã/i.test(q),i=tom?1:0,place=c.name+(c.admin1&&c.admin1!==c.name?", "+c.admin1:"")+(c.country?", "+c.country:"");
if(tom){say("Amanhã em "+place+": máxima de "+Math.round(w.daily.temperature_2m_max[1])+" graus, mínima de "+Math.round(w.daily.temperature_2m_min[1])+", e "+(w.daily.precipitation_probability_max[1]||0)+"% de chance de chuva.")}
else{say("Agora em "+place+" faz "+Math.round(w.current.temperature_2m)+" graus, com "+(WC[w.current.weather_code]||"tempo variável")+". Sensação de "+Math.round(w.current.apparent_temperature)+". Hoje a máxima é "+Math.round(w.daily.temperature_2m_max[0])+", a mínima "+Math.round(w.daily.temperature_2m_min[0])+", e "+(w.daily.precipitation_probability_max[0]||0)+"% de chance de chuva.")}}
catch(e){say("Não consegui buscar o clima agora. Verifique a internet e tente de novo.")}}
async function ask(q){if(/clima|temperatura|chover|chuva|previsão|\btempo\b/i.test(q)){weather(q);return}
say("Ainda não sei conversar sobre isso. Eu guardo notas, aviso na hora, marco despertador e digo o clima de qualquer cidade. Por exemplo: clima em Salvador.")}

/* comandos */
function handle(raw,needWake){var t=(raw||"").trim();if(!t)return;var has=new RegExp(WK,"i").test(t);if(needWake&&!has)return;
if(has)t=t.replace(new RegExp("^.*?"+WK+"[,:! ]*","i"),"").trim();
if(!t){say("Oi! Pode falar.");return}
if(/^(apaga|limpa|esquece) (tudo|todas)/i.test(t)){notes=[];save();render();say("Ok, memória limpa.");return}
if(/despertador|alarme|me (acorda|desperta)/i.test(t)){var du=parseDue(t);if(du){var a=t.charAt(0).toUpperCase()+t.slice(1);notes.unshift({t:"Despertador: "+a,d:Date.now(),due:du,fired:false});save();render();say("Anotei o despertador para "+new Date(du).toLocaleString("pt-BR",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"})+". Deixe o Anotô aberto com a tela ligada que eu toco alto, vibro e falo. Para tocar também com o celular bloqueado, toque no calendário da nota.");keepAwake();return}say("Claro! Para que horário? Diga, por exemplo, despertador amanhã às 18 horas.");return}
var m=t.match(/^(?:por favor[, ]*)?(?:eu quero que você |quero que você )?(?:me )?(?:anota|anote|lembra|lembre|guarda|guarde|salva|salve)(?: aí| isso)?(?: pra mim)?(?: que| de)?[,:]?\s*(.*)$/i);
if(!m){if(!/clima|temperatura|chover|chuva|previsão|\btempo\b/i.test(t)&&parseDue(t)&&!/\?\s*$/.test(t)&&!/^(que|qual|quando|como|o que|quanto|onde)\b/i.test(t)){addNote(t);return}ask(t);return}
t=m[1].trim();if(!t){say("O que você quer que eu anote?");return}
addNote(t)}
function go(){handle(txt.value,false);txt.value=""}
$("send").onclick=go;txt.addEventListener("keydown",function(e){if(e.key==="Enter")go()});

/* voz de entrada */
var unl=false;function unlock(){if(unl)return;unl=true;try{ac=new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}try{var u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u)}catch(e){}}
document.addEventListener("pointerdown",unlock);
$("pitch").value=pref.tom3||0.6;$("pitch").oninput=function(){pref.tom3=+this.value;save()};$("pitch").onchange=function(){say("Assim está bom para você?")};
$("test").onclick=function(){unlock();say("Oi, eu sou o Anotô. Estou te ouvindo.")};
var SR=window.SpeechRecognition||window.webkitSpeechRecognition,rec=null,hands=false,one=null,dict=null,dOn=false,dBuf="",dMode="one";
function setEar(){$("ear").textContent="👂 Modo chamar: "+(hands?"ligado":"desligado");$("ear").classList.toggle("on",hands)}
try{claude.use("dictation").then(function(d){dict=d;if(!d)return;
d.onPartial(function(p){if(dMode==="one")txt.value=p.text});
d.onFinal(function(f){if(dMode==="ear")handle(f.text,true);else dBuf+=" "+f.text});
d.onState(function(s){dOn=s.state==="listening";$("mic").classList.toggle("on",dOn&&dMode==="one");
if(!dOn){if(dMode==="one"&&dBuf.trim()){var b=dBuf;dBuf="";txt.value="";handle(b,false)}if(dMode==="ear"&&hands){hands=false;setEar()}}})}).catch(function(){})}catch(e){}
function micErr(){say("Não consegui usar o microfone. Toque no campo de texto e use o microfone do teclado do celular, depois toque em Enviar.")}
$("mic").onclick=function(){unlock();
if(dict){if(dOn){dict.stop();return}dMode="one";dBuf="";dict.start().catch(micErr);return}
if(!SR){say("Este navegador não permite voz aqui. Escreva a nota.");return}
try{if(one){one.stop();return}one=new SR();one.lang="pt-BR";one.onstart=function(){$("mic").classList.add("on")};one.onend=function(){$("mic").classList.remove("on");one=null};
one.onerror=micErr;one.onresult=function(e){handle(e.results[0][0].transcript,false)};one.start()}catch(e){one=null;micErr()}};
function listen(){if(!hands||!SR)return;try{rec=new SR();rec.lang="pt-BR";rec.continuous=true;rec.interimResults=false;
rec.onresult=function(e){for(var i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)handle(e.results[i][0].transcript,true)};
rec.onerror=function(e){if(e.error==="not-allowed"||e.error==="service-not-allowed"){hands=false;setEar();micErr()}};
rec.onend=function(){rec=null;if(hands)setTimeout(listen,400)};rec.start()}catch(e){}}
$("ear").onclick=function(){unlock();hands=!hands;setEar();
if(dict){if(hands){dMode="ear";reply.textContent="Estou ouvindo. Diga Anotô ou Memo e fale.";dict.start().catch(function(){hands=false;setEar();micErr()})}else{dict.stop()}return}
if(!SR){hands=false;setEar();say("Este navegador não permite voz aqui.");return}
if(hands){listen();reply.textContent="Estou ouvindo. Diga Anotô ou Memo e fale."}else{try{rec&&rec.stop()}catch(e){}}};
render();tick();keepAwake();
window.ANOTO_OK=1;
