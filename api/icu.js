export default async function handler(req,res){
  if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
  try{
    const {path,key}=req.body||{};
    if(!key||typeof path!=='string') return res.status(400).json({error:'Missing path or API key'});
    if(!/^\\/athlete\\/0\\/(activities|wellness)/.test(path) && path!=='/athlete/0')
      return res.status(400).json({error:'Unsupported Intervals.icu path'});
    const auth=Buffer.from('API_KEY:'+key).toString('base64');
    const r=await fetch('https://intervals.icu/api/v1'+path,{headers:{Authorization:'Basic '+auth,Accept:'application/json'}});
    const text=await r.text();
    res.status(r.status);
    res.setHeader('Content-Type',r.headers.get('content-type')||'application/json');
    return res.send(text);
  }catch(e){return res.status(502).json({error:e?.message||'Intervals.icu proxy error'});}
}