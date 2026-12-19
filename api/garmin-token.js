export default async function handler(req,res){
  if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
  try{
    const {key}=req.body||{};
    if(!key) return res.status(400).json({error:'Missing Garmin API key'});
    const r=await fetch('https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token',{
      method:'POST',
      headers:{Authorization:'ApiKey '+key,Accept:'*/*'}
    });
    const raw=await r.text();
    if(!r.ok) return res.status(r.status).json({error:raw.slice(0,300)||'Garmin token request failed'});
    const token=raw.trim();
    if(!token) return res.status(502).json({error:'Garmin returned an empty token'});
    return res.status(200).json({token});
  }catch(e){ return res.status(502).json({error:e?.message||'Garmin proxy error'}); }
}