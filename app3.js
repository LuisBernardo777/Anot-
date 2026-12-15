/* Theo: nome, voz, conversa com IA */
document.title="Theo";
var $q=function(s){return document.querySelector(s)};
function lsGet(k){try{return localStorage.getItem(k)||""}catch(e){return ""}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
WK="(?:^|[\\s,.!?])(?:theo|teo|téo|memo|anotô|anotou)(?=$|[\\s,.!?:])";
$q("h1").textContent="Theo";
$q(".sub").textContent="Fale comigo: eu guardo suas notas, aviso na hora, dou o clima e converso com você.";
txt.placeholder="Theo, anota que tenho que ir pra casa às 9h";
$q(".hint").textContent="Exemplos: “Theo, anota que tenho que ir pra casa às 9h”, “Theo, amanhã despertador às 18 horas”, “Theo, clima em Salvador”, “Theo, compara o iPhone 15 com o Galaxy S24”. Para conversar, toque em 🔑 Ligar IA. O alarme toca com o Theo aberto e a tela ligada.";
function speak(t){try{speechSynthesis.cancel();speechSynthesis.resume();var v=voices.filter(function(x){return x.name===pref.voice})[0];
var u=new SpeechSynthesisUtterance(String(t).slice(0,900));u.lang="pt-BR";if(v)u.voice=v;u.rate=1.08;u.pitch=pref.tom4||0.5;speechSynthesis.speak(u)}catch(e){}}
function say(t){t=String(t).replace(/Anotô/g,"Theo");last=t;reply.textContent=t;$("again").style.display="inline-block";speak(t)}
$("pitch").value=pref.tom4||0.5;$("pitch").oninput=function(){pref.tom4=+this.value;save()};$("pitch").onchange=function(){say("Assim está bom para você?")};
$("test").onclick=function(){unlock();say("Oi, eu sou o Theo. Estou te ouvindo.")};
function micErr(e){var r=e&&(e.error||e.message)||"";say("Não consegui usar o microfone"+(r?" ("+r+")":"")+". Abra o site no Safari e permita o microfone e o reconhecimento de voz. Se não der, use o microfone do teclado.")}
if(/CriOS|FxiOS|EdgiOS|GSA\//.test(navigator.userAgent)){reply.textContent="Para falar comigo pelo microfone, abra este site no Safari."}

/* chave da IA */
var kb=document.createElement("button");kb.className="chip";kb.id="keyBtn";$q(".tools").appendChild(kb);
function cleanKey(k){k=String(k||"");var m=k.match(/AQ\.[A-Za-z0-9_\-\.]{20,}|AIza[A-Za-z0-9_\-]{30,}/);return m?m[0]:k.replace(/\s+/g,"").replace(/^["']|["']$/g,"")}
function keyState(){var k=lsGet("theo-key");kb.textContent=k?"🔑 IA ligada":"🔑 Ligar IA";kb.classList.toggle("on",!!k)}
kb.onclick=function(){unlock();var cur=lsGet("theo-key");var k=prompt(cur?"Sua chave já está salva. Cole outra para trocar, ou deixe em branco para remover:":"Cole aqui a sua chave gratuita do Google AI Studio:","");if(k===null)return;k=cleanKey(k);lsSet("theo-key",k);lsSet("theo-model","");keyState();if(k)say("Chave salva ("+k.slice(0,4)+"…"+k.slice(-3)+", "+k.length+" caracteres). Agora pergunte qualquer coisa.")};
keyState();

/* conversa */
var GURL="https://generativelanguage.googleapis.com/v1beta/";
async function pickModel(key,force){var m=lsGet("theo-model");if(m&&!force)return m;if(!force)return "gemini-flash-latest";
var j=await (await fetch(GURL+"models?pageSize=200",{headers:{"x-goog-api-key":key}})).json();
var all=(j.models||[]).filter(function(x){return (x.supportedGenerationMethods||[]).indexOf("generateContent")>-1&&/flash/i.test(x.name)&&!/lite|image|tts|live|audio|embed|thinking|exp|vision|robotics|computer|native/i.test(x.name)});
var st=all.filter(function(x){return !/preview|latest/i.test(x.name)});var c=(st.length?st:all).map(function(x){return x.name.replace("models/","")});
c.sort(function(a,b){var na=+(a.match(/gemini-(\d+(?:\.\d+)?)/)||[0,0])[1],nb=+(b.match(/gemini-(\d+(?:\.\d+)?)/)||[0,0])[1];return nb-na});
if(!c.length)throw {status:404,msg:"nenhum modelo"};lsSet("theo-model",c[0]);return c[0]}
function sysText(){var ctx=notes.slice(0,30).map(function(x){return "- "+x.t}).join("\n")||"(nenhuma)";
return "Você é o Theo, assistente pessoal brasileiro, de voz grave, calmo e amigo. Fale em português do Brasil, como numa ligação: de 1 a 4 frases curtas, sem markdown, sem listas, sem emojis. Escute e acolha como um bom amigo. Se a pessoa estiver mal, ouça e ajude, deixando claro com carinho que você não substitui um psicólogo; se houver risco de se machucar, indique o CVV, telefone 188. Compare qualquer coisa que pedirem (computadores, celulares, relógios, carros, motos, casas, o que for): diga para quem cada opção serve melhor e termine com uma recomendação. Use a busca para preços e modelos atuais quando puder, e diga quando algo pode estar desatualizado. Hoje é "+new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+". Notas do usuário:\n"+ctx}
async function gem(key,model,contents,grounded){var body={systemInstruction:{parts:[{text:sysText()}]},contents:contents,generationConfig:{maxOutputTokens:700,temperature:0.8}};
if(grounded)body.tools=[{google_search:{}}];
var r=await fetch(GURL+"models/"+model+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify(body)});
if(r.status===400||r.status===401||r.status===403){try{var r2=await fetch(GURL+"models/"+model+":generateContent?key="+encodeURIComponent(key),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});if(r2.ok)r=r2}catch(e2){}}
var j={};try{j=await r.json()}catch(e){}
if(!r.ok)throw {status:r.status,msg:(j.error&&j.error.message)||""};
var p=(j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[];
var out=p.map(function(x){return x.text||""}).join("").trim();if(!out)throw {status:0,msg:"vazio"};return out}
async function ask(q){
if(/\b(clima|temperatura|previsão do tempo|vai chover|como está o tempo)\b/i.test(q)&&!/compar/i.test(q)){weather(q);return}
var key=cleanKey(lsGet("theo-key"));if(!key){say("Para eu conversar de verdade, toque em Ligar IA, lá em cima, e cole a sua chave gratuita do Google AI Studio.");return}
reply.textContent="Pensando…";
var contents=hist.slice(-10).concat([{role:"user",parts:[{text:q}]}]);var text="";
try{var model=await pickModel(key);
try{text=await gem(key,model,contents,true)}catch(e1){if(e1.status===404){lsSet("theo-model","");model=await pickModel(key,true)}text=await gem(key,model,contents,false)}
hist.push({role:"user",parts:[{text:q}]});hist.push({role:"model",parts:[{text:text}]});if(hist.length>20)hist.splice(0,2);say(text)}
catch(e){var s=e&&e.status,d=String((e&&(e.msg||e.message))||"").slice(0,140);
if(s===401||s===403||(s===400&&/api key|API_KEY/i.test(d)))say("A chave não foi aceita (erro "+s+"). Toque em Ligar IA e cole uma chave nova. "+d);
else if(s===429)say("Cheguei no limite gratuito por agora. Espere um minuto e tente de novo.");
else say("Não consegui falar com a IA"+(s?" (erro "+s+")":"")+". "+d)}}
window.ANOTO_C=1;
