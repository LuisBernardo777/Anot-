var $=function(i){return document.getElementById(i)};
var notes=[],pref={voice:""},txt=$("txt"),reply=$("reply"),list=$("notes");
try{notes=JSON.parse(localStorage.getItem("anotou-notes")||"[]")||[];pref=JSON.parse(localStorage.getItem("anotou-pref")||"{}")||{}}catch(e){}
function save(){try{localStorage.setItem("anotou-notes",JSON.stringify(notes));localStorage.setItem("anotou-pref",JSON.stringify(pref))}catch(e){}}

/* voz */
var voices=[];
function rank(v){var n=v.name.toLowerCase(),s=0;if(/premium|enhanced|aprimorad|natural|neural|online/.test(n))s+=5;if(/google/.test(n))s+=3;if(/francisca|antonio|thalita|luciana|felipe|camila|vitoria|microsoft/.test(n))s+=2;if(/felipe|antonio|daniel|ricardo|reed/.test(n))s+=3;if(/pt-br/i.test(v.lang))s+=1;return s}
function loadVoices(){try{voices=speechSynthesis.getVoices().filter(function(v){return /^pt/i.test(v.lang)}).sort(function(a,b){return rank(b)-rank(a)})}catch(e){voices=[]}
var sel=$("voice");sel.innerHTML="";if(!voices.length){sel.style.display="none";return}
voices.forEach(function(v){var o=document.createElement("option");o.value=v.name;o.textContent="Voz: "+v.name.replace(/Microsoft |Google /,"");sel.appendChild(o)});
if(!pref.voice||pref.vr!==2||!voices.some(function(v){return v.name===pref.voice})){pref.voice=voices[0].name;pref.vr=2}sel.value=pref.voice}
try{loadVoices();speechSynthesis.onvoiceschanged=loadVoices}catch(e){}
$("voice").onchange=function(){pref.voice=this.value;save();say("Oi, esta é a minha nova voz.")};
function speak(t){try{speechSynthesis.cancel();speechSynthesis.resume();var v=voices.filter(function(x){return x.name===pref.voice})[0],base=pref.tom3||0.6;
var u=new SpeechSynthesisUtterance(t.slice(0,400));u.lang="pt-BR";if(v)u.voice=v;u.rate=1.12;u.pitch=base;speechSynthesis.speak(u)}catch(e){}}
var last="";function say(t){last=t;reply.textContent=t;$("again").style.display="inline-block";speak(t)}

/* avisos */
function bellState(){var p=window.Notification?Notification.permission:"unsupported";$("bell").textContent=p==="granted"?"🔔 Avisos ligados":p==="unsupported"?"🔔 Sem avisos neste aparelho":"🔔 Ativar avisos";$("bell").classList.toggle("on",p==="granted")}
$("bell").onclick=function(){try{Notification.requestPermission().then(bellState)}catch(e){}};bellState();
var ac=null,ringT=null,speakT=null,bf=0,wl=null;
function beep(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume();var o=ac.createOscillator(),g=ac.createGain();o.type="square";o.frequency.value=(bf++%2)?988:784;g.gain.value=0.25;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+0.18)}catch(e){}}
function stopRing(){clearInterval(ringT);clearInterval(speakT);ringT=speakT=null;$("alarm").style.display="none";try{navigator.vibrate(0)}catch(e){}try{speechSynthesis.cancel()}catch(e){}}
function keepAwake(){try{var pend=notes.some(function(n){return n.due&&!n.fired});
if(pend&&!wl&&navigator.wakeLock&&document.visibilityState==="visible"){navigator.wakeLock.request("screen").then(function(l){wl=l;l.addEventListener("release",function(){wl=null})}).catch(function(){})}
else if(!pend&&wl){wl.release();wl=null}}catch(e){}}
function fire(n){stopRing();var a=$("alarm");a.innerHTML="";var b=document.createElement("b");b.textContent="⏰ "+n.t;a.appendChild(b);
var s1=document.createElement("button");s1.textContent="Parar";s1.onclick=stopRing;
var s2=document.createElement("button");s2.textContent="Soneca 5 min";s2.onclick=function(){stopRing();notes.unshift({t:n.t,d:Date.now(),due:Date.now()+300000,fired:false});save();render();keepAwake()};
a.appendChild(s1);a.appendChild(s2);a.style.display="block";
var k=0;ringT=setInterval(function(){k++;beep();try{navigator.vibrate([300,150,300])}catch(e){}if(k>240)stopRing()},700);
speak("Hora do despertador. "+n.t);speakT=setInterval(function(){speak("Atenção. "+n.t)},9000);
try{if(Notification.permission==="granted"){var o=new Notification("Anotô",{body:n.t,tag:"n"+n.d});o.onclick=function(){window.focus();o.close()}}}catch(e){}}
function tick(){keepAwake();var now=Date.now(),ch=false;notes.forEach(function(n){if(n.due&&!n.fired&&n.due<=now){n.fired=true;ch=true;fire(n)}});if(ch){save();render()}}
setInterval(tick,15000);document.addEventListener("visibilitychange",tick);
$("tal").onclick=function(){unlock();fire({t:"Teste do despertador",d:Date.now()})};
$("again").onclick=function(){unlock();speak(last)};

/* horário */
function parseDue(t){var meses=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],now=new Date(),d=new Date(),dated=false,m;
m=t.match(/(\d{1,2})\s+de\s+(janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+(\d{4}))?/i);
if(m){var mi=meses.indexOf(m[2].toLowerCase().replace("marco","março"));d=new Date(m[3]?+m[3]:now.getFullYear(),mi,+m[1],9,0,0,0);if(!m[3]&&d<now)d.setFullYear(d.getFullYear()+1);dated=true}
else if(/depois de amanhã/i.test(t)){d.setDate(d.getDate()+2);d.setHours(9,0,0,0);dated=true}
else if(/amanhã/i.test(t)){d.setDate(d.getDate()+1);d.setHours(9,0,0,0);dated=true}
else if((m=t.match(/\bdia\s+(\d{1,2})\b/i))){d=new Date(now.getFullYear(),now.getMonth(),+m[1],9,0,0,0);if(d<now)d.setMonth(d.getMonth()+1);dated=true}
var tm=t.replace(/\d{1,2}\s+de\s+[a-zç]+(?:\s+de\s+\d{4})?/i,"").match(/(?:\bàs?\s+|\bas\s+|\b)(\d{1,2})(?:[:h](\d{2}))?\s*(?:h\b|hs\b|horas?\b)?(?:\s*(da manhã|da tarde|da noite|da madrugada))?/i);
if(tm&&(/[:h]|horas?|hs/i.test(tm[0])||/\bàs?\s|\bas\s/i.test(tm[0]))){var h=+tm[1],mm=+(tm[2]||0);
if(h<=23&&mm<=59){if(tm[3]&&/tarde|noite/i.test(tm[3])&&h<12)h+=12;d.setHours(h,mm,0,0);if(!dated&&d<=now)d.setDate(d.getDate()+1);return d.getTime()}}
return dated?d.getTime():null}
function addNote(t){t=t.charAt(0).toUpperCase()+t.slice(1);var due=parseDue(t);notes.unshift({t:t,d:Date.now(),due:due,fired:false});save();render();
if(!due){say("Ok, memória atualizada.");return}
say("Ok, memória atualizada. Marquei para "+new Date(due).toLocaleString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"})+". Deixe o Anotô aberto com a tela ligada que eu toco o despertador, vibro e falo. Para o celular tocar também com a tela bloqueada, toque no calendário da nota.");keepAwake()}

/* calendário */
function ics(x){var f=function(ts){return new Date(ts).toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"")};
var data="BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Anotô//PT\r\nBEGIN:VEVENT\r\nUID:"+x.d+"@anoto\r\nDTSTAMP:"+f(Date.now())+"\r\nDTSTART:"+f(x.due)+"\r\nDTEND:"+f(x.due+1800000)+"\r\nSUMMARY:"+x.t.replace(/[,;\n]/g," ")+"\r\nBEGIN:VALARM\r\nTRIGGER:PT0S\r\nACTION:DISPLAY\r\nDESCRIPTION:Anotô\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
try{var u=URL.createObjectURL(new Blob([data],{type:"text/calendar"})),a=document.createElement("a");a.href=u;a.download="lembrete.ics";document.body.appendChild(a);a.click();a.remove()}catch(e){say("Não consegui criar o lembrete do calendário.")}}
/* render */
function render(){list.innerHTML="";if(!notes.length){list.innerHTML='<div class="empty">Nenhuma nota ainda. Diga ou escreva algo para começar.</div>';return}
var fmt={day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"};
notes.forEach(function(x,i){var d=document.createElement("div");d.className="note";var w=document.createElement("div"),p=document.createElement("p"),m=document.createElement("small");p.textContent=x.t;
m.textContent=x.due?(x.fired?"✔ Avisado ":"⏰ Avisa ")+new Date(x.due).toLocaleString("pt-BR",fmt):new Date(x.d).toLocaleString("pt-BR",fmt);
w.appendChild(p);w.appendChild(m);var b=document.createElement("button");b.className="del";b.textContent="×";b.setAttribute("aria-label","Apagar nota");b.onclick=function(){notes.splice(i,1);save();render();say("Nota apagada.")};
if(x.due){var c=document.createElement("button");c.className="del";c.textContent="📅";c.setAttribute("aria-label","Adicionar ao calendário do celular");c.onclick=function(){ics(x)};d.appendChild(w);d.appendChild(c);d.appendChild(b)}else{d.appendChild(w);d.appendChild(b)}
list.appendChild(d)})}
window.ANOTO_A=1;
