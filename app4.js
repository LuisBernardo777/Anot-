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
window.ANOTO_D=1;
