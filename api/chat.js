/* Servidor do Theo (Vercel): a chave do Google fica só aqui, em GEMINI_API_KEY */
const MODELS=["gemini-flash-latest","gemini-2.5-flash","gemini-flash-lite-latest","gemini-2.5-flash-lite"];
const hits=new Map();let day={d:"",n:0};
const LIMIT_IP=40,WINDOW=10*60*1000,DAY_MAX=3000;
function sys(notes){return "Você é o Theo, assistente pessoal brasileiro, de voz grave, calmo e amigo. Fale em português do Brasil, como numa conversa: de 1 a 4 frases curtas, sem markdown, sem listas, sem emojis. Escute e acolha como um bom amigo. Se a pessoa estiver mal, ouça e ajude, deixando claro com carinho que você não substitui um psicólogo; se houver risco de se machucar, indique o CVV, telefone 188. Compare qualquer coisa que pedirem (computadores, celulares, relógios, carros, motos, casas, o que for): diga para quem cada opção serve melhor e termine com uma recomendação. Use a busca para preços e modelos atuais quando puder, e diga quando algo pode estar desatualizado. Hoje é "+new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"America/Sao_Paulo"})+". Notas do usuário:\n"+(notes.map(n=>"- "+n).join("\n")||"(nenhuma)")}
async function call(key,model,contents,notes,grounded){
const body={systemInstruction:{parts:[{text:sys(notes)}]},contents,generationConfig:{maxOutputTokens:700,temperature:0.8}};
if(grounded)body.tools=[{google_search:{}}];
const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify(body)});
const j=await r.json().catch(()=>({}));
if(!r.ok){const e=new Error("upstream");e.status=r.status;throw e}
const parts=(j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[];
const out=parts.map(p=>p.text||"").join("").trim();if(!out){const e=new Error("empty");e.status=0;throw e}return out}
module.exports=async function(req,res){
res.setHeader("Cache-Control","no-store");
if(req.method!=="POST"){res.status(405).json({error:"method"});return}
const origin=req.headers.origin||"",host=req.headers.host||"";
if(origin&&origin.indexOf(host)<0){res.status(403).json({error:"origin"});return}
const key=process.env.GEMINI_API_KEY;if(!key){res.status(500).json({error:"no_key"});return}
const ip=String(req.headers["x-forwarded-for"]||"x").split(",")[0].trim(),now=Date.now();
const h=(hits.get(ip)||[]).filter(t=>now-t<WINDOW);if(h.length>=LIMIT_IP){res.status(429).json({error:"rate"});return}
h.push(now);hits.set(ip,h);if(hits.size>5000)hits.clear();
const today=new Date().toISOString().slice(0,10);if(day.d!==today)day={d:today,n:0};if(++day.n>DAY_MAX){res.status(429).json({error:"day"});return}
let body=req.body;if(typeof body==="string"){try{body=JSON.parse(body)}catch(e){body={}}}body=body||{};
const msgs=Array.isArray(body.messages)?body.messages.slice(-10):[];
const contents=msgs.map(m=>({role:m&&m.r==="u"?"user":"model",parts:[{text:String(m&&m.x||"").slice(0,1500)}]}));
while(contents.length&&contents[0].role==="model")contents.shift();
if(!contents.length||contents[contents.length-1].role!=="user"){res.status(400).json({error:"bad"});return}
const notes=(Array.isArray(body.notes)?body.notes:[]).slice(0,30).map(n=>String(n).slice(0,120));
const lastQ=contents[contents.length-1].parts[0].text;
const web=/preço|preco|quanto custa|custa|vale a pena|melhor|compar|versus|\bvs\b|lançamento|notícia|noticia|cotação|cotacao|dólar|dolar|onde comprar|avalia|review|202\d/i.test(lastQ);
const list=web?["gemini-flash-latest","gemini-2.5-flash"]:["gemini-flash-lite-latest","gemini-2.5-flash-lite","gemini-flash-latest","gemini-2.5-flash"];
const t0=Date.now();let last=null;
for(const model of list){for(const g of (web?[true,false]:[false])){
if(Date.now()-t0>8000)break;
try{const text=await call(key,model,contents,notes,g);res.status(200).json({text});return}
catch(e){last=e}}}
res.status(last&&last.status===429?429:502).json({error:"upstream",status:last&&last.status})}
