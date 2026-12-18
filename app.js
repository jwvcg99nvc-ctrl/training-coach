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

function connectionGuide(provider){
  if(provider==='Garmin'){
    openData('Garmin · 数据来源','<div class="garmin-head"><div class="garmin-score">G</div><div><strong>Garmin 数据优先从 Intervals.icu 同步</strong><small>你已经把 Garmin 接入 Intervals.icu 的话，Training Coach 可以直接分析这些活动。</small></div></div><div class="detail-section"><strong>当前方案</strong><p>先连接 Intervals.icu，平台会读取其中的 Garmin 骑行、心率、功率和恢复数据。这样不需要把 Garmin 凭证写进网页。</p></div><button class="primary-btn full" onclick="connectIntervals()">去连接 Intervals.icu</button>');
  }else{
    const saved=localStorage.getItem('icu_api_key')||'';
    openData('Intervals.icu · 连接','<div class="detail-section"><strong>输入你的 Intervals.icu API Key</strong><p>只保存在这台 iPhone 的浏览器本地，不会提交到 GitHub。Intervals.icu 支持使用 API_KEY + API Key 的 Basic Auth。</p><input id="icuKeyInput" class="api-input" type="password" placeholder="粘贴 API Key" value="'+saved.replace(/"/g,'&quot;')+'"><button class="primary-btn full" onclick="connectIntervals()">连接并同步</button><button class="secondary-btn full" onclick="localStorage.removeItem(\'icu_api_key\');location.reload()">清除本机 Key</button></div>');
  }
}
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
    document.getElementById('connectionText').textContent='已连接 Intervals.icu';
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
window.connectIntervals=connectIntervals; window.connectionGuide=connectionGuide; window.syncIntervals=syncIntervals;
garminRow.onclick=()=>connectionGuide('Garmin');
intervalsRow.onclick=()=>connectionGuide('Intervals.icu');
connectGarminBtn.onclick=()=>connectionGuide('Garmin');
connectIntervalsBtn.onclick=()=>connectionGuide('Intervals.icu');
if(localStorage.getItem('icu_api_key')) setTimeout(syncIntervals,300);
