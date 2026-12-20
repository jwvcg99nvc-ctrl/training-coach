const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});

function corsHeaders(origin){
  const h=new Headers();
  h.set("access-control-allow-origin",origin||"*");
  h.set("access-control-allow-methods","GET,POST,OPTIONS");
  h.set("access-control-allow-headers","Content-Type, X-ICU-API-Key, X-Garmin-API-Key, Authorization");
  h.set("access-control-max-age","86400");
  return h;
}
function withCors(response,origin){
  const h=new Headers(response.headers);
  for(const [k,v] of corsHeaders(origin)) h.set(k,v);
  return new Response(response.body,{status:response.status,headers:h});
}

async function proxyIcu(request,env,origin){
  const key=request.headers.get("x-icu-api-key");
  if(!key) return withCors(json({error:"Missing X-ICU-API-Key"},400),origin);
  const url=new URL(request.url);
  const target="https://intervals.icu/api/v1"+url.pathname.replace(/^\/api\/icu/,"")+url.search;
  const r=await fetch(target,{method:request.method,headers:{Authorization:"Basic "+btoa("API_KEY:"+key),Accept:"application/json"}});
  const body=await r.text();
  return withCors(new Response(body,{status:r.status,headers:{"content-type":r.headers.get("content-type")||"application/json","cache-control":"no-store"}}),origin);
}

async function garminDiagnose(request,origin){
  const key=request.headers.get("x-garmin-api-key");
  if(!key) return withCors(json({error:"Missing X-Garmin-API-Key"},400),origin);
  const tokenResponse=await fetch("https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token",{
    method:"POST",
    headers:{Authorization:"ApiKey "+key,Accept:"*/*"}
  });
  const raw=await tokenResponse.text();
  if(!tokenResponse.ok) return withCors(json({error:"Garmin token HTTP "+tokenResponse.status,detail:raw.slice(0,300)},tokenResponse.status),origin);
  const token=raw.trim().replace(/^"|"$/g,"");
  if(!token) return withCors(json({error:"Garmin returned an empty token"},502),origin);
  const dataResponse=await fetch("https://personal.connectapi.garmin.com/wellness-service/wellness/daily",{
    headers:{Authorization:"Bearer "+token,Accept:"*/*"}
  });
  const dataRaw=await dataResponse.text();
  if(!dataResponse.ok) return withCors(json({error:"Garmin data HTTP "+dataResponse.status,detail:dataRaw.slice(0,300)},dataResponse.status),origin);
  let data=null; try{data=JSON.parse(dataRaw)}catch{}
  return withCors(json({ok:true,token,data}),origin);
}

export default {
  async fetch(request,env){
    const origin=request.headers.get("Origin")||"*";
    if(request.method==="OPTIONS") return withCors(new Response(null,{status:204}),origin);
    const url=new URL(request.url);
    try{
      if(url.pathname.startsWith("/api/icu/")) return await proxyIcu(request,env,origin);
      if(url.pathname==="/api/garmin/diagnose" && request.method==="POST") return await garminDiagnose(request,origin);
      return env.ASSETS.fetch(request);
    }catch(e){
      return withCors(json({error:e?.message||"Proxy error"},502),origin);
    }
  }
};
