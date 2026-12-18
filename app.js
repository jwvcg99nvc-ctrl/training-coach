const modal=document.getElementById('modal');
const settings=document.getElementById('settingsBtn');
const close=document.getElementById('closeModal');
const demo=document.getElementById('demoBtn');
const start=document.getElementById('startBtn');

settings.onclick=()=>modal.classList.remove('hidden');
close.onclick=()=>modal.classList.add('hidden');
modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.add('hidden')});
demo.onclick=()=>{localStorage.removeItem('icu_api_key');document.getElementById('connectionText').textContent='演示数据模式';document.getElementById('syncStatus').textContent='未连接';modal.classList.add('hidden')};
start.onclick=()=>{start.textContent='训练已开始 ✓';start.disabled=true;setTimeout(()=>{start.textContent='开始训练';start.disabled=false},2500)};
document.querySelectorAll('.tab').forEach(btn=>btn.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));btn.classList.add('active')});

const garminRow=document.getElementById('garminRow');
const intervalsRow=document.getElementById('intervalsRow');
const detailTitle=document.getElementById('detailTitle');
const detailBody=document.getElementById('detailBody');
const syncStatus=document.getElementById('syncStatus');
const connectGarminBtn=document.getElementById('connectGarminBtn');
const connectIntervalsBtn=document.getElementById('connectIntervalsBtn');

function openData(title,body){detailTitle.textContent=title;detailBody.innerHTML=body;modal.classList.remove('hidden');}

function openConnection(provider){
  const isGarmin=provider==='Garmin';
  detailTitle.textContent=isGarmin?'连接 Garmin':'连接 Intervals.icu';
  detailBody.innerHTML=isGarmin
    ? '<div class="connect-panel"><strong>连接 Garmin</strong><p>请输入 Garmin Personal API Key。只保存在本机浏览器，不写入 GitHub。</p><input id="garminKeyInput" class="api-input" type="password" placeholder="粘贴 Garmin Personal API Key" autocomplete="off"><button id="saveGarminBtn" class="primary-btn full" type="button">连接并同步 Garmin</button></div>'
    : '<div class="connect-panel"><strong>连接 Intervals.icu</strong><p>请输入 Intervals.icu API Key。只保存在本机浏览器，不写入 GitHub。</p><input id="icuKeyInput" class="api-input" type="password" placeholder="粘贴 Intervals.icu API Key" autocomplete="off"><button id="saveIcuBtn" class="primary-btn full" type="button">连接并同步 Intervals.icu</button></div>';
  modal.classList.remove('hidden');
  const input=document.getElementById(isGarmin?'garminKeyInput':'icuKeyInput');
  input.value=localStorage.getItem(isGarmin?'garmin_api_key':'icu_api_key')||'';
  document.getElementById(isGarmin?'saveGarminBtn':'saveIcuBtn').onclick=isGarmin?connectGarmin:connectIntervals;
  setTimeout(()=>input.focus(),100);
}
function showGarminConnect(){openConnection('Garmin');}
function connectionGuide(provider){openConnection(provider==='Garmin'?'Garmin':'Intervals.icu');}
function connectIntervals(){const input=document.getElementById('icuKeyInput');if(!input){connectionGuide('Intervals');return;}const key=input.value.trim();if(!key){input.focus();return;}localStorage.setItem('icu_api_key',key);syncIntervals();}

async function icuFetch(path,key){
  const auth=btoa('API_KEY:'+key);
  const r=await fetch('https://intervals.icu/api/v1'+path,{headers:{Authorization:'Basic '+auth,Accept:'application/json'}});
  if(!r.ok) throw new Error('HTTP '+r.status);
  return r.json();
}
const iso=d=>d.toISOString().slice(0,10);
function pick(o,keys,def=null){for(const k of keys){if(o&&o[k]!==undefined&&o[k]!==null&&o[k]!=='')return o[k];}return def;}
function num(v){const n=Number(v);return Number.isFinite(n)?n:null;}
function daysAgo(n){const d=new Date();d.setDate(d.getDate()-n);return d;}

async function syncIntervals(){
  const key=localStorage.getItem('icu_api_key');
  if(!key){connectionGuide('Intervals');return;}
  syncStatus.textContent='同步中…';
  try{
    const oldest=iso(daysAgo(120)), newest=iso(new Date());
    const [athlete,activities,wellness]=await Promise.all([
      icuFetch('/athlete/0',key),
      icuFetch('/athlete/0/activities?oldest='+oldest+'&newest='+newest+'&limit=200',key),
      icuFetch('/athlete/0/wellness?oldest='+oldest+'&newest='+newest,key)
    ]);
    const acts=Array.isArray(activities)?activities:[];
    const ws=Array.isArray(wellness)?wellness:[];
    const recent=acts.slice().sort((a,b)=>String(pick(b,['start_date_local','start_date','date'],'')).localeCompare(String(pick(a,['start_date_local','start_date','date'],''))));
    const last7=recent.filter(a=>new Date(pick(a,['start_date_local','start_date']))>=daysAgo(7));
    const load7=last7.reduce((s,a)=>s+(num(pick(a,['tss','icu_training_load','load']))||0),0);
    const latestW=ws.slice().sort((a,b)=>String(pick(b,['id','date'])).localeCompare(String(pick(a,['id','date']))))[0]||{};
    const ftp=pick(athlete,['ftp','cycling_ftp','ftp_watts'],null);
    const efts=recent.map(a=>num(pick(a,['icu_ftp','eftp','estimated_ftp']))).filter(Boolean).slice(0,20);
    const latestFtp=ftp||efts[0]||null;
    document.getElementById('connectionText').textContent='已连接 Intervals.icu'; document.getElementById('icuConnectState').textContent='已连接 · API Key 已保存';
    syncStatus.textContent='已同步';
    document.getElementById('intervalsStatus').textContent=acts.length+' 次活动 · 最近120天';
    document.getElementById('garminStatus').textContent='通过 Intervals.icu 读取 Garmin 同步数据';
    document.getElementById('load7').textContent=Math.round(load7);
    document.getElementById('load7Note').textContent=load7>500?'偏高':load7<250?'偏低':'适中';
    const hrv=num(pick(latestW,['hrv','HRV','hrvSDNN']));
    if(hrv!==null)document.getElementById('hrvValue').textContent=Math.round(hrv)+' ms';
    const sleep=num(pick(latestW,['sleep','sleepSecs']));
    if(sleep!==null)document.getElementById('sleepValue').textContent=(sleep>1000?Math.round(sleep/3600):sleep)+'h';
    if(latestFtp){document.getElementById('ftpValue').textContent=Math.round(latestFtp)+' W';document.getElementById('ftpNote').textContent=ftp?'当前 FTP':'最近 eFTP';}
    const ctl=num(pick(latestW,['ctl','fitness'])),atl=num(pick(latestW,['atl','fatigue'])),tsb=num(pick(latestW,['tsb','form']));
    openData('Intervals.icu · 实时数据','<div class="detail-grid"><div><span>活动</span><b>'+acts.length+'</b></div><div><span>7日负荷</span><b>'+Math.round(load7)+'</b></div><div><span>CTL</span><b>'+(ctl??'—')+'</b></div><div><span>ATL</span><b>'+(atl??'—')+'</b></div><div><span>TSB</span><b>'+(tsb??'—')+'</b></div><div><span>FTP</span><b>'+(latestFtp?Math.round(latestFtp)+' W':'—')+'</b></div></div><div class="detail-section"><strong>最近活动</strong>'+recent.slice(0,5).map(a=>'<p>'+String(pick(a,['name','activity_name'],'训练'))+' · '+String(pick(a,['type','sport'],'—'))+' · '+(num(pick(a,['icu_ftp','eftp']))?Math.round(num(pick(a,['icu_ftp','eftp'])))+'W eFTP':'')+'</p>').join('')+'</div>');
  }catch(err){
    syncStatus.textContent='连接失败';
    openData('Intervals.icu · 连接失败','<div class="detail-section"><strong>无法读取数据</strong><p>'+err.message+'</p><p>请确认 API Key 正确。Intervals.icu 个人 API 使用 Basic Auth，用户名固定为 API_KEY。</p></div><button class="primary-btn full" onclick="connectionGuide(\'Intervals\')">重新输入</button>');
  }
}

async function garminToken(key){
  const r=await fetch('https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token',{
    method:'POST',headers:{Authorization:'ApiKey '+key,Accept:'*/*'}
  });
  if(!r.ok) throw new Error('Token HTTP '+r.status);
  return (await r.text()).trim();
}
async function garminFetch(path,token){
  const r=await fetch('https://personal.connectapi.garmin.com'+path,{headers:{Authorization:'Bearer '+token,Accept:'*/*'}});
  if(!r.ok) throw new Error('Garmin HTTP '+r.status);
  return r.json();
}
async function syncGarmin(){
  const key=localStorage.getItem('garmin_api_key'); if(!key){connectionGuide('Garmin');return;}
  syncStatus.textContent='Garmin 同步中…';
  try{
    let token=localStorage.getItem('garmin_access_token');
    if(!token){token=await garminToken(key);localStorage.setItem('garmin_access_token',token);}
    const d=new Date(), from=new Date(); from.setDate(d.getDate()-30);
    const ds=iso(d), fs=iso(from);
    const [activities,hrv,sleep,bb]=await Promise.all([
      garminFetch('/activitylist-service/activities/search/activities?start=0&limit=50&startDate='+fs+'&endDate='+ds,token),
      garminFetch('/hrv-service/hrv/daily/'+fs+'/'+ds,token),
      garminFetch('/sleep-service/sleep/dailySleep?date='+ds,token),
      garminFetch('/wellness-service/wellness/bodyBattery/reports/daily?startDate='+fs+'&endDate='+ds,token)
    ]);
    const acts=Array.isArray(activities)?activities:(activities?.activities||activities?.data||[]);
    const latestH=Array.isArray(hrv)?hrv.at(-1):hrv;
    const sleepObj=Array.isArray(sleep)?sleep.at(-1):sleep;
    const latestBB=Array.isArray(bb)?bb.at(-1):bb;
    const hr=num(pick(latestH,['lastNight5MinAvg','lastNightAvg','hrv']));
    const sleepSec=num(pick(sleepObj,['sleepTimeSeconds','totalSleepSeconds']));
    const body=num(pick(latestBB,['bodyBatteryValue','bodyBattery','highestBodyBattery']));
    document.getElementById('connectionText').textContent='已连接 Garmin'; document.getElementById('garminConnectState').textContent='已连接 · Personal API Key 已保存';
    document.getElementById('garminStatus').textContent=acts.length+' 次活动 · 最近30天';
    syncStatus.textContent='Garmin 已同步';
    if(hr!==null)document.getElementById('hrvValue').textContent=Math.round(hr)+' ms';
    if(sleepSec!==null)document.getElementById('sleepValue').textContent=Math.floor(sleepSec/3600)+'h '+Math.round((sleepSec%3600)/60)+'m';
    openData('Garmin · 实时数据','<div class="detail-grid"><div><span>活动</span><b>'+acts.length+'</b></div><div><span>HRV</span><b>'+(hr!==null?Math.round(hr)+' ms':'—')+'</b></div><div><span>睡眠</span><b>'+(sleepSec!==null?Math.floor(sleepSec/3600)+'h '+Math.round((sleepSec%3600)/60)+'m':'—')+'</b></div><div><span>Body Battery</span><b>'+(body!==null?Math.round(body):'—')+'</b></div></div><div class="detail-section"><strong>最近活动</strong>'+acts.slice(0,5).map(a=>'<p>'+String(pick(a,['activityName','activityType','name'],'训练'))+' · '+String(pick(a,['startTimeLocal','startTime'],'—'))+'</p>').join('')+'</div>');
  }catch(err){
    if(String(err.message).includes('HTTP 401')) localStorage.removeItem('garmin_access_token');
    syncStatus.textContent='Garmin 连接失败';
    openData('Garmin · 连接失败','<div class="detail-section"><strong>无法读取 Garmin 数据</strong><p>'+err.message+'</p><p>如果是 401，请重新输入 Personal API Key；如果是 500，可能是 Garmin 当前 Personal API 服务问题。</p></div><button class="primary-btn full" onclick="connectionGuide(\'Garmin\')">重新输入</button>');
  }
}
function connectGarmin(){
  const input=document.getElementById('garminKeyInput'); if(!input){connectionGuide('Garmin');return;}
  const key=input.value.trim(); if(!key){input.focus();return;}
  localStorage.setItem('garmin_api_key',key); localStorage.removeItem('garmin_access_token'); syncGarmin();
}
window.connectGarmin=connectGarmin; window.syncGarmin=syncGarmin; window.showGarminConnect=showGarminConnect; window.openConnection=openConnection;
if(localStorage.getItem('garmin_api_key')) setTimeout(syncGarmin,600);
window.connectIntervals=connectIntervals; window.connectionGuide=connectionGuide; window.syncIntervals=syncIntervals;
garminRow.onclick=()=>connectionGuide('Garmin');
intervalsRow.onclick=()=>connectionGuide('Intervals.icu');
connectGarminBtn.onclick=(e)=>{e.preventDefault();e.stopPropagation();showGarminConnect();};
connectIntervalsBtn.onclick=()=>openConnection('Intervals.icu');
if(localStorage.getItem('icu_api_key')) setTimeout(syncIntervals,300);
