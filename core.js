/* Theo: núcleo (notas, voz, alarme, datas) */
var $=function(i){return document.getElementById(i)};
function lsGet(k){try{return localStorage.getItem(k)||""}catch(e){return ""}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
var notes=[],pref={};
try{notes=JSON.parse(lsGet("th.notes")||lsGet("anotou-notes")||"[]")||[];pref=JSON.parse(lsGet("th.pref")||"{}")||{}}catch(e){}
function save(){lsSet("th.notes",JSON.stringify(notes));lsSet("th.pref",JSON.stringify(pref))}

/* voz */
var voices=[],MALE=/felipe|antonio|daniel|ricardo|reed|ronaldo|jorge|male|masculin/i;
function rank(v){var n=v.name.toLowerCase(),s=0;if(MALE.test(n))s+=10;if(/premium|enhanced|aprimorad|natural|neural|online/.test(n))s+=5;if(/pt[-_]br/i.test(v.lang))s+=4;if(/google/.test(n))s+=1;return s}
function loadVoices(){try{voices=speechSynthesis.getVoices().filter(function(v){return /^pt/i.test(v.lang)}).sort(function(a,b){return rank(b)-rank(a)})}catch(e){voices=[]}
var sel=$("voice");if(sel){sel.innerHTML="";voices.forEach(function(v){var o=document.createElement("option");o.value=v.name;o.textContent=v.name.replace(/Microsoft |Google /,"");sel.appendChild(o)})}
if(!pref.voice||!voices.some(function(v){return v.name===pref.voice}))pref.voice=voices[0]?voices[0].name:"";if(sel&&pref.voice)sel.value=pref.voice}
var unl=false,ac=null;
function unlock(){if(unl)return;unl=true;try{ac=new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}try{var u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u)}catch(e){}}
document.addEventListener("pointerdown",unlock);
function speak(t){try{speechSynthesis.cancel();speechSynthesis.resume();var v=voices.filter(function(x){return x.name===pref.voice})[0];
var u=new SpeechSynthesisUtterance(String(t).slice(0,900));u.lang="pt-BR";if(v)u.voice=v;u.rate=1.05;u.pitch=pref.tone||0.55;speechSynthesis.speak(u)}catch(e){}}

/* alarme */
var ringT=null,speakT=null,bf=0,wl=null;
function beep(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume();var o=ac.createOscillator(),g=ac.createGain();o.type="square";o.frequency.value=(bf++%2)?988:784;g.gain.value=0.25;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+0.18)}catch(e){}}
function stopRing(){clearInterval(ringT);clearInterval(speakT);ringT=speakT=null;$("alarm").style.display="none";try{navigator.vibrate(0)}catch(e){}try{speechSynthesis.cancel()}catch(e){}}
function keepAwake(){try{var pend=notes.some(function(n){return n.due&&!n.fired});
if(pend&&!wl&&navigator.wakeLock&&document.visibilityState==="visible"){navigator.wakeLock.request("screen").then(function(l){wl=l;l.addEventListener("release",function(){wl=null})}).catch(function(){})}
else if(!pend&&wl){wl.release();wl=null}}catch(e){}}
function fire(n){stopRing();var a=$("alarm");a.innerHTML="";var b=document.createElement("b");b.textContent="⏰ "+n.t;a.appendChild(b);
var s1=document.createElement("button");s1.textContent="Parar";s1.onclick=stopRing;
var s2=document.createElement("button");s2.textContent="Soneca 5 min";s2.onclick=function(){stopRing();notes.unshift({t:n.t,d:Date.now(),due:Date.now()+300000,fired:false});save();if(typeof renderNotes==="function")renderNotes();keepAwake()};
a.appendChild(s1);a.appendChild(s2);a.style.display="flex";
var k=0;ringT=setInterval(function(){k++;beep();try{navigator.vibrate([300,150,300])}catch(e){}if(k>240)stopRing()},700);
speak("Hora do despertador. "+n.t);speakT=setInterval(function(){speak("Atenção. "+n.t)},9000);
try{if(Notification.permission==="granted"){var o=new Notification("Theo",{body:n.t,tag:"n"+n.d});o.onclick=function(){window.focus();o.close()}}}catch(e){}}
function tick(){keepAwake();var now=Date.now(),ch=false;notes.forEach(function(n){if(n.due&&!n.fired&&n.due<=now){n.fired=true;ch=true;fire(n)}});if(ch){save();if(typeof renderNotes==="function")renderNotes()}}
setInterval(tick,15000);document.addEventListener("visibilitychange",tick);

/* datas */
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
function niceTitle(t){var s=" "+t+" ";
s=s.replace(/(^|\s)(?:(?:no|na|em|pro|pra|para o|para a|para)\s+)?(?:dia\s+\d{1,2}(?:\s+de\s+[a-zç]+)?(?:\s+de\s+\d{4})?|\d{1,2}\s+de\s+[a-zç]+(?:\s+de\s+\d{4})?)(?=\s|$|[,.])/i," ");
s=s.replace(/(^|\s)(depois de amanhã|amanhã)(?=\s|$|[,.])/i," ");
s=s.replace(/(^|\s)(?:às?|as)\s+\d{1,2}(?:[:h]\d{2})?\s*(?:h|hs|horas?)?(?:\s+da\s+(?:manhã|tarde|noite|madrugada))?(?=\s|$|[,.])/i," ");
s=s.replace(/\s+/g," ").replace(/^[\s,.:;-]+|[\s,.:;-]+$/g,"");
s=s.replace(/^(?:(?:que|eu tenho|eu vou ter|eu quero que você|tenho|vou ter|eu)\s+)+/i,"").replace(/^(?:um|uma)\s+/i,"");
if(s.length<3)s=t;return s.charAt(0).toUpperCase()+s.slice(1)}
function addNote(t){var due=parseDue(t),title=niceTitle(t);
var allDay=!!due&&!/despertador|alarme/i.test(t)&&!/(?:(?:^|\s)(?:às?|as)\s+\d|\d\s*(?:h|hs|horas?)(?:\d{2})?(?=\s|$|[,.])|\d:\d\d)/i.test(t);
var n={t:title,d:Date.now(),due:due,fired:false,allDay:allDay};notes.unshift(n);save();if(typeof renderNotes==="function")renderNotes();keepAwake();return n}
function fmtWhen(n){var dt=new Date(n.due);return dt.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+(n.allDay?"":" às "+dt.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}))}

/* calendário do iPhone (arquivo .ics) */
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
try{var u=URL.createObjectURL(new Blob([data],{type:"text/calendar"})),a=document.createElement("a");a.href=u;a.download="theo.ics";document.body.appendChild(a);a.click();a.remove()}catch(e){}}
window.TH_CORE=1;
