/* Theo: IA, comandos e voz */
/* IA: servidor do site (sem chave para o usuário) ou chave própria do dono */
var GURL="https://generativelanguage.googleapis.com/v1beta/",MODELS=["gemini-flash-latest","gemini-2.5-flash","gemini-flash-lite-latest","gemini-2.5-flash-lite"];
function cleanKey(k){k=String(k||"");var m=k.match(/AQ\.[A-Za-z0-9_\-\.]{20,}|AIza[A-Za-z0-9_\-]{30,}/);return m?m[0]:k.replace(/\s+/g,"").replace(/^["']|["']$/g,"")}
async function aiServer(){var turns=chat.slice(-10).map(function(m){return {r:m.r,x:m.x}});
var r;try{r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:turns,notes:notes.slice(0,30).map(function(n){return n.t})})})}catch(e){return null}
if(r.status===404||r.status===405)return null;var j={};try{j=await r.json()}catch(e){}
if(r.ok&&j.text)return j.text;throw {status:r.status}}
function sysText(){var ctx=notes.slice(0,30).map(function(x){return "- "+x.t}).join("\n")||"(nenhuma)";
return "Você é o Theo, assistente pessoal brasileiro, de voz grave, calmo e amigo. Fale em português do Brasil, como numa conversa: de 1 a 4 frases curtas, sem markdown, sem listas, sem emojis. Escute e acolha como um bom amigo. Se a pessoa estiver mal, ouça e ajude, deixando claro com carinho que você não substitui um psicólogo; se houver risco de se machucar, indique o CVV, telefone 188. Compare qualquer coisa que pedirem (computadores, celulares, relógios, carros, motos, casas, o que for): diga para quem cada opção serve melhor e termine com uma recomendação. Use a busca para preços e modelos atuais quando puder, e diga quando algo pode estar desatualizado. Hoje é "+new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+". Notas do usuário:\n"+ctx}
async function gem(key,model,contents,grounded){var body={systemInstruction:{parts:[{text:sysText()}]},contents:contents,generationConfig:{maxOutputTokens:700,temperature:0.8}};if(grounded)body.tools=[{google_search:{}}];
var r=await fetch(GURL+"models/"+model+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify(body)});
var j={};try{j=await r.json()}catch(e){}if(!r.ok)throw {status:r.status,msg:(j.error&&j.error.message)||""};
var p=(j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[];var out=p.map(function(x){return x.text||""}).join("").trim();if(!out)throw {status:0};return out}
function needsWeb(q){return /preço|preco|quanto custa|custa|vale a pena|melhor|compar|versus|\bvs\b|lançamento|notícia|noticia|cotação|cotacao|dólar|dolar|onde comprar|avalia|review|202\d/i.test(q||"")}
async function aiPersonal(){var key=cleanKey(pref.key);if(!key)throw {nokey:1};
var contents=chat.slice(-10).map(function(m){return {role:m.r==="u"?"user":"model",parts:[{text:m.x}]}});while(contents.length&&contents[0].role==="model")contents.shift();
var web=needsWeb(chat.length?chat[chat.length-1].x:"");var list=web?["gemini-flash-latest","gemini-2.5-flash"]:["gemini-flash-lite-latest","gemini-2.5-flash-lite","gemini-flash-latest","gemini-2.5-flash"];
var last;for(var i=0;i<list.length;i++){var gs=web?[true,false]:[false];for(var k=0;k<gs.length;k++){try{return await gem(key,list[i],contents,gs[k])}catch(e){last=e;var s=e&&e.status;if(s===401||s===403||(s===400&&/api key/i.test(e.msg||"")))throw e}}}throw last}
function errText(e){var s=e&&e.status;if(e&&e.nokey)return "A IA ainda não está ligada neste endereço. Quem administra o site precisa configurar a chave no servidor.";
if(s===429||s===503)return "Tem muita gente usando agora. Espere um minuto e tente de novo.";if(s===401||s===403)return "A chave de IA não foi aceita. Quem administra o site precisa conferir a chave.";
return "Não consegui falar com a IA agora. Tente de novo em instantes."}
var WEATHER=/\b(clima|temperatura|previsão do tempo|vai chover|como está o tempo)\b|(?:^|\s)tempo (?:em|de|na|no|para|pra)\s/i;
async function ask(q){if(WEATHER.test(q)&&!/compar/i.test(q)){return weather(q)}
typingOn();var out;try{out=await aiServer();if(out===null)out=await aiPersonal()}catch(e){typingOff();botSay(errText(e));return}typingOff();botSay(out)}

/* contas na hora, sem IA */
function num(s){return parseFloat(String(s).replace(/\.(?=\d{3}(\D|$))/g,"").replace(",","."))}
function fmtN(n){return Number.isInteger(n)?n.toLocaleString("pt-BR"):(Math.round(n*1e6)/1e6).toLocaleString("pt-BR",{maximumFractionDigits:6})}
function calc(t){var s=t.toLowerCase().replace(/\?/g,"").trim(),m=s.match(/(\d+(?:[.,]\d+)*)\s*%\s*de\s*(\d+(?:[.,]\d+)*)/);
if(m)return fmtN(num(m[1]))+"% de "+fmtN(num(m[2]))+" é "+fmtN(num(m[1])*num(m[2])/100);
m=s.match(/^(?:quanto\s+(?:é|e|dá|da|fica|vale)\s+|calcula(?:r)?\s+|conta\s+)?(\d+(?:[.,]\d+)*)\s*(vezes|x|×|\*|mais|\+|menos|−|-|dividido por|dividido|÷|\/|elevado a|\^)\s*(\d+(?:[.,]\d+)*)$/);
if(!m)return null;var a=num(m[1]),b=num(m[3]),op=m[2],r,w;
if(/vezes|^x$|×|\*/.test(op)){r=a*b;w="vezes"}else if(/mais|\+/.test(op)){r=a+b;w="mais"}else if(/menos|−|-/.test(op)){r=a-b;w="menos"}
else if(/dividido|÷|\//.test(op)){if(b===0)return "Não dá para dividir por zero.";r=a/b;w="dividido por"}else{r=Math.pow(a,b);w="elevado a"}
return fmtN(a)+" "+w+" "+fmtN(b)+" é "+fmtN(r)}

/* comandos */
var WK="(?:^|[\\s,.!?])(?:theo|teo|téo|memo|anotô|anotou)(?=$|[\\s,.!?:])";
var VERBS=/^(?:por favor[, ]*)?(?:eu quero que você |quero que você |você pode |pode )?(?:me )?(?:marca|marque|marcar|agenda|agende|agendar|coloca|coloque|bota|bote|registra|registre)(?: aí| isso| no calendário| na agenda| no meu calendário)?(?: pra mim)?(?: que| de)?(?![a-zà-ÿ])[,:]?\s*/i;
var NOTE=/^(?:por favor[, ]*)?(?:eu quero que você |quero que você )?(?:me )?(?:anota|anote|lembra|lembre|guarda|guarde|salva|salve)(?: aí| isso)?(?: pra mim)?(?: que| de)?(?![a-zà-ÿ])[,:]?\s*([\s\S]*)$/i;
function noteMsg(t){var n=addNote(t);if(!n.due){botSay("Ok, memória atualizada.");return}
botSay("Ok, memória atualizada. Marquei: "+n.t+", "+fmtWhen(n)+". Toque no botão de calendário para colocar no seu iPhone, com alerta um dia antes e na hora.",n)}
function handle(raw,needWake){var t=String(raw||"").trim();if(!t)return;var has=new RegExp(WK,"i").test(t);if(needWake&&!has)return;
userSay(t);if(has)t=t.replace(new RegExp("^.*?"+WK+"[,:! ]*","i"),"").trim();
if(!t){botSay("Oi! Pode falar.");return}
if(VERBS.test(t))t=t.replace(VERBS,"anota que ");
if(/^(apaga|limpa|esquece) (tudo|todas)/i.test(t)){notes=[];save();renderNotes();botSay("Ok, memória limpa.");return}
if(/^(limpa|apaga) (a )?conversa/i.test(t)){chat=[];persist();box.innerHTML="";welcome();return}
if(/(minhas notas|o que eu anotei|meus compromissos|minha agenda|minhas anotações)/i.test(t)&&!NOTE.test(t)){var l=notes.slice(0,8).map(function(n){return "• "+n.t+(n.due?" ("+fmtWhen(n)+")":"")}).join("\n");botSay(l?"Suas notas mais recentes:\n"+l:"Você ainda não tem notas.");return}
if(/despertador|alarme|me (acorda|desperta)/i.test(t)){var du=parseDue(t);if(!du){botSay("Claro! Para que horário? Diga, por exemplo, despertador amanhã às 18 horas.");return}
var n={t:"Despertador",d:Date.now(),due:du,fired:false,allDay:false};notes.unshift(n);save();renderNotes();keepAwake();
botSay("Anotei o despertador para "+fmtWhen(n)+". Deixe o Theo aberto com a tela ligada que eu toco alto, vibro e falo. Para tocar também com o celular bloqueado, toque no botão de calendário.",n);return}
var cc=calc(t);if(cc){botSay(cc);return}
var m=t.match(NOTE);
if(!m){if(!WEATHER.test(t)&&parseDue(t)&&!/\?\s*$/.test(t)&&!/^(que|qual|quando|como|o que|quanto|onde)\b/i.test(t)){noteMsg(t);return}ask(t);return}
t=m[1].trim();if(!t){botSay("O que você quer que eu anote?");return}noteMsg(t)}
function send(v){var t=(v!=null?v:txt.value);txt.value="";txt.style.height="auto";handle(t,false)}

/* voz de entrada */
var SR=window.SpeechRecognition||window.webkitSpeechRecognition,rec=null,hands=false,loop=null;
$("mic").onclick=function(){unlock();if(!SR){toast("Use o Safari para falar com o Theo");return}
if(rec){rec.stop();return}
try{var r=new SR();rec=r;r.lang="pt-BR";r.interimResults=true;r.continuous=false;var fin="",cur="";
r.onstart=function(){$("mic").classList.add("rec")};
r.onresult=function(e){cur="";for(var i=0;i<e.results.length;i++){cur+=e.results[i][0].transcript;if(e.results[i].isFinal)fin=cur}txt.value=cur};
r.onerror=function(e){toast("Não consegui ouvir ("+(e.error||"erro")+"). Permita o microfone no Safari.")};
r.onend=function(){$("mic").classList.remove("rec");rec=null;var t=(fin||cur||"").trim();if(t)send(t)};
r.start()}catch(e){rec=null;toast("Não consegui ligar o microfone")}};
function listen(){if(!hands||!SR)return;try{loop=new SR();loop.lang="pt-BR";loop.continuous=true;loop.interimResults=false;
loop.onresult=function(e){for(var i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)handle(e.results[i][0].transcript,true)};
loop.onerror=function(e){if(e.error==="not-allowed"||e.error==="service-not-allowed"){hands=false;earUI();toast("Permita o microfone no Safari")}};
loop.onend=function(){loop=null;if(hands)setTimeout(listen,400)};loop.start()}catch(e){}}
function earUI(){$("ear").textContent="👂 Ouvir sempre: "+(hands?"ligado":"desligado")}

/* painéis e configurações */
function openSheet(id){$(id).classList.add("open");$("scrim").classList.add("open")}
function closeSheets(){var s=document.querySelectorAll(".sheet");for(var i=0;i<s.length;i++)s[i].classList.remove("open");$("scrim").classList.remove("open")}
$("scrim").onclick=closeSheets;$("notesBtn").onclick=function(){renderNotes();openSheet("sheetNotes")};$("setBtn").onclick=function(){openSheet("sheetSet")};
function spUI(){$("vtog").textContent=pref.speak?"🔊":"🔇";$("vtog").classList.toggle("on",!!pref.speak);$("vtog").setAttribute("aria-pressed",pref.speak?"true":"false")}
$("vtog").onclick=function(){unlock();pref.speak=!pref.speak;save();spUI();toast(pref.speak?"Vou responder também em voz":"Respostas só em texto");if(pref.speak)speak("Pronto, vou responder em voz também.")};
$("voice").onchange=function(){pref.voice=this.value;save();speak("Oi, esta é a minha voz.")};
$("tone").value=pref.tone||0.55;$("tone").oninput=function(){pref.tone=+this.value;save()};$("tone").onchange=function(){speak("Assim está bom para você?")};
$("tvoice").onclick=function(){unlock();speak("Oi, eu sou o Theo. Estou te ouvindo.")};
$("talarm").onclick=function(){unlock();closeSheets();fire({t:"Teste do despertador",d:Date.now()})};
function bellUI(){var p=window.Notification?Notification.permission:"unsupported";$("bell").textContent=p==="granted"?"🔔 Avisos ligados":p==="unsupported"?"🔔 Avisos: instale na tela inicial":"🔔 Ativar avisos"}
$("bell").onclick=function(){try{Notification.requestPermission().then(bellUI)}catch(e){}};
$("ear").onclick=function(){unlock();if(!SR){toast("Use o Safari");return}hands=!hands;earUI();if(hands){closeSheets();toast("Estou ouvindo. Diga Theo e fale.");listen()}else{try{loop&&loop.stop()}catch(e){}}};
$("keybtn").onclick=function(){var k=prompt("Só para o dono do site: cole a sua chave do Google AI Studio (fica só neste aparelho). Deixe em branco para remover:","");if(k===null)return;pref.key=cleanKey(k);save();toast(pref.key?"Chave salva neste aparelho":"Chave removida")};
$("clr").onclick=function(){chat=[];persist();box.innerHTML="";welcome();closeSheets()};
txt.addEventListener("input",function(){txt.style.height="auto";txt.style.height=Math.min(txt.scrollHeight,120)+"px"});
txt.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}});
$("send").onclick=function(){send()};

/* início */
try{loadVoices();speechSynthesis.onvoiceschanged=loadVoices}catch(e){}
if(chat.length)chat.forEach(drawMsg);else welcome();
renderNotes();spUI();earUI();bellUI();tick();keepAwake();
if(/CriOS|FxiOS|EdgiOS|GSA\//.test(navigator.userAgent))toast("Para usar o microfone, abra no Safari");
window.TH_CHAT=1;
