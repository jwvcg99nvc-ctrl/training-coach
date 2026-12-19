const modal=document.getElementById('modal');
const settings=document.getElementById('settingsBtn');
const close=document.getElementById('closeModal');
const demo=document.getElementById('demoBtn');
const start=document.getElementById('startBtn');
const refreshBtn=document.getElementById('refreshBtn');
const versionBtn=document.getElementById('versionBtn');
const APP_VERSION='v2026.12.19-14';
const API_BASE='/api';

settings.onclick=()=>modal.classList.remove('hidden');
versionBtn.onclick=()=>openData('Training Coach · 版本信息','<div class="detail-section"><div class="detail-grid"><div><span>当前版本</span><b>'+APP_VERSION+'</b></div><div><span>发布日期</span><b>2026-12-19</b></div></div><p>本版本新增：今日训练完成度、ICU 今日课程同步、今日训练效果分析，以及阶段训练进步分析。</p></div>');
refreshBtn.onclick=async()=>{refreshBtn.disabled=true;refreshBtn.textContent='↻ 同步中';try{const tasks=[];if(localStorage.getItem('icu_api_key'))tasks.push(syncIntervals());if(localStorage.getItem('garmin_api_key'))tasks.push(syncGarmin());if(!tasks.length)syncStatus.textContent='未连接';else await Promise.allSettled(tasks);}finally{refreshBtn.disabled=false;refreshBtn.textContent='↻ 刷新';}};
close.onclick=()=>modal.classList.add('hidden');
modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.add('hidden')});
demo.onclick=()=>{localStorage.removeItem('icu_api_key');document.getElementById('connectionText').textContent='演示数据模式';document.getElementById('syncStatus').textContent='未连接';modal.classList.add('hidden')};
start.onclick=()=>{localStorage.setItem('today_training_started',new Date().toISOString());document.getElementById('todayCourseState').textContent='进行中';document.getElementById('todayProgressText').textContent='训练已开始 · 完成度会按 ICU 今日计划自动计算';start.textContent='训练已开始 ✓';start.disabled=true;setTimeout(()=>{start.textContent='开始训练';start.disabled=false},2500)};
document.querySelectorAll('.tab').forEach(btn=>btn.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));btn.classList.add('active')});

const garminRow=document.getElementById('garminRow');
const intervalsRow=document.getElementById('intervalsRow');
const detailTitle=document.getElementById('detailTitle');
const detailBody=document.getElementById('detailBody');
const syncStatus=document.getElementById('syncStatus');
const connectGarminBtn=document.getElementById('connectGarminBtn');
const connectIntervalsBtn=document.getElementById('connectIntervalsBtn');

function openData(title,body){detailTitle.textContent=title;detailBody.innerHTML=body;modal.classList.remove('hidden');}

function escapeHtml(s){return String(s).replace(/[&<>\"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[m]));}

function openConnection(provider){
  const isGarmin=provider==='Garmin';
  detailTitle.textContent=isGarmin?'连接 Garmin':'连接 Intervals.icu';
  detailBody.innerHTML=isGarmin
    ? '<div class="connect-panel"><strong>连接 Garmin</strong><p>先直接测试 Garmin Personal API。Key 只保存在本机浏览器，不写入 GitHub。</p><input id="garminKeyInput" class="api-input" type="password" placeholder="粘贴 Garmin Personal API Key" autocomplete="off"><button id="saveGarminBtn" class="primary-btn full" type="button">连接并诊断 Garmin</button></div>'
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
  const data=await r.json().catch(()=>null);
  if(!r.ok) throw new Error(data?.error||'HTTP '+r.status);
  return data;
}
const iso=d=>d.toISOString().slice(0,10);
function pick(o,keys,def=null){for(const k of keys){if(o&&o[k]!==undefined&&o[k]!==null&&o[k]!=='')return o[k];}return def;}
function localDateKey(d){const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');}
function updateTodayPlan(events){
  const key=localDateKey(new Date());
  const ev=(Array.isArray(events)?events:[]).find(e=>String(pick(e,['start_date_local','start_date','date'],'')).slice(0,10)===key && String(pick(e,['category','type'],'')).toUpperCase().includes('WORKOUT')) || (Array.isArray(events)?events:[]).find(e=>String(pick(e,['start_date_local','start_date','date'],'')).slice(0,10)===key);
  if(!ev) return null;
  const title=String(pick(ev,['name','activity_name'],'今日训练'));
  const type=String(pick(ev,['type','sport'],'Ride'));
  const moving=num(pick(ev,['moving_time','duration','duration_seconds']));
  const mins=moving ? Math.round((moving>100000?moving/1000:moving)/60) : null;
  const desc=String(pick(ev,['description','notes'],'')).replace(/<[^>]*>/g,' ').replace(/\\s+/g,' ').trim();
  const titleEl=document.getElementById('todayCourseTitle'), metaEl=document.getElementById('todayCourseMeta'), kicker=document.querySelector('.today-course-kicker');
  if(titleEl) titleEl.textContent=title;
  if(metaEl) metaEl.textContent=(mins?mins+' 分钟':'按计划执行')+' · '+type+(desc?' · '+desc:'');
  if(kicker) kicker.textContent='TODAY · ICU 计划';
  return {event:ev,targetSeconds:moving?(moving>100000?moving/1000:moving):45*60};
}
function updateTodayProgress(acts,targetSeconds=45*60){
  const today=new Date(); const y=today.getFullYear(), m=today.getMonth(), d=today.getDate();
  const rides=(Array.isArray(acts)?acts:[]).filter(a=>{
    const dt=new Date(pick(a,['start_date_local','start_date','date']));
    const type=String(pick(a,['type','sport','activity_type'],'')).toLowerCase();
    return dt.getFullYear()===y&&dt.getMonth()===m&&dt.getDate()===d && /ride|cycling|bike|骑行|自行车/.test(type);
  });
  const secs=rides.reduce((s,a)=>s+(num(pick(a,['moving_time','moving_time_sec','duration','elapsed_time']))||0),0);
  const seconds=secs>100000?secs/1000:secs;
  const pct=Math.min(100,Math.round(seconds/targetSeconds*100));
  const completion=Math.max(0,pct);
  const done=document.getElementById('todayCompletion'), bar=document.getElementById('todayProgressBar'), text=document.getElementById('todayProgressText'), state=document.getElementById('todayCourseState');
  if(done) done.textContent=completion+'%';
  if(bar) bar.style.width=completion+'%';
  if(!rides.length){
    if(text) text.textContent='尚未记录今天的骑行';
    if(state) state.textContent='待完成';
    return;
  }
  if(completion>=100){
    if(text) text.textContent='今天课程已完成 ✓';
    if(state) state.textContent='已完成';
  }else{
    if(text) text.textContent='已完成约 '+completion+'% · 继续完成今日 Z2';
    if(state) state.textContent='进行中';
  }
}
function num(v){const n=Number(v);return Number.isFinite(n)?n:null;}
function activitySeconds(a){const v=num(pick(a,['moving_time','moving_time_sec','duration','elapsed_time']));return v?((v>100000)?v/1000:v):0;}
function activityWatts(a){return num(pick(a,['average_watts','avg_power','average_power','power']));}
function activityHr(a){return num(pick(a,['average_heartrate','avg_hr','average_hr','heart_rate']));}
function isRide(a){const type=String(pick(a,['type','sport','activity_type'],'')).toLowerCase();return /ride|cycling|bike|骑行|自行车/.test(type);}
function analyzeTraining(){ 
  const key=localStorage.getItem('icu_api_key'); 
  if(!key){openData('训练分析','<div class="detail-section"><strong>请先连接 Intervals.icu</strong><p>连接后我会直接读取你的训练、功率、心率、负荷和 eFTP 数据进行分析。</p></div><button class="primary-btn full" onclick="connectionGuide(\'Intervals.icu\')">连接 Intervals.icu</button>');return;}
  const btn=document.getElementById('analyzeTrainingBtn'); if(btn){btn.disabled=true;btn.textContent='分析中…';}
  syncStatus.textContent='训练分析中…';
  Promise.all([
    icuFetch('/athlete/0',key),
    icuFetch('/athlete/0/activities?oldest='+iso(daysAgo(120))+'&newest='+iso(new Date())+'&limit=200',key),
    icuFetch('/athlete/0/wellness?oldest='+iso(daysAgo(120))+'&newest='+iso(new Date()),key),
    icuFetch('/athlete/0/events?oldest='+iso(daysAgo(7))+'&newest='+iso(new Date(new Date().setDate(new Date().getDate()+1))),key)
  ]).then(([athlete,activities,wellness,events])=>{
    const acts=(Array.isArray(activities)?activities:[]).filter(isRide).sort((a,b)=>new Date(pick(b,['start_date_local','start_date','date']))-new Date(pick(a,['start_date_local','start_date','date'])));
    const today=localDateKey(new Date());
    const todayActs=acts.filter(a=>localDateKey(pick(a,['start_date_local','start_date','date']))===today);
    const todayPlan=updateTodayPlan(events);
    const target=todayPlan?.targetSeconds||3600;
    const done=todayActs.reduce((s,a)=>s+activitySeconds(a),0);
    const pct=Math.min(100,Math.round(done/target*100));
    const planName=todayPlan?.event?.name||'今日计划';
    const planDesc=String(pick(todayPlan?.event||{},['description','notes'],'')).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
    const planType=String(pick(todayPlan?.event||{},['type','sport'],'骑行'));
    let effect=''; 
    if(/recovery|恢复|easy|rest/i.test(planName+' '+planDesc)) effect='主要作用是促进恢复、增加低强度血流和维持训练连续性，尽量减少额外疲劳。';
    else if(/interval|threshold|sweet|tempo|ftp|间歇|阈值|甜点|节奏|z4|z5/i.test(planName+' '+planDesc)) effect='主要作用是刺激阈值/高强度能力，提高持续输出能力与功率耐受；完成质量比单纯堆时长更重要。';
    else effect='主要作用是建立有氧耐力、提高低强度运动经济性，并在较低疲劳成本下积累训练量。';
    const recent30=acts.filter(a=>new Date(pick(a,['start_date_local','start_date','date']))>=daysAgo(30));
    const prev30=acts.filter(a=>{const d=new Date(pick(a,['start_date_local','start_date','date']));return d<daysAgo(30)&&d>=daysAgo(60);});
    const load=xs=>xs.reduce((s,a)=>s+(num(pick(a,['tss','icu_training_load','load']))||0),0);
    const hours=xs=>xs.reduce((s,a)=>s+activitySeconds(a),0)/3600;
    const avgPower=xs=>{const v=xs.map(activityWatts).filter(x=>x!==null);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null;};
    const efts=acts.map(a=>num(pick(a,['icu_ftp','eftp','estimated_ftp']))).filter(x=>x!==null);
    const recentFtp=efts.length?Math.round(efts.slice(0,5).reduce((a,b)=>a+b,0)/Math.min(5,efts.length)):null;
    const olderFtp=efts.length>5?Math.round(efts.slice(-5).reduce((a,b)=>a+b,0)/Math.min(5,efts.length-5)):null;
    const deltaLoad=load(recent30)-load(prev30), deltaHours=hours(recent30)-hours(prev30), deltaPower=avgPower(recent30)!==null&&avgPower(prev30)!==null?avgPower(recent30)-avgPower(prev30):null, deltaFtp=recentFtp!==null&&olderFtp!==null?recentFtp-olderFtp:null;
    const trend=deltaFtp!==null?(deltaFtp>3?'eFTP 呈上升趋势，说明持续输出能力在进步。':deltaFtp<-3?'eFTP 有所回落，近期可能需要关注疲劳、恢复或训练执行质量。':'eFTP 基本稳定，当前更像是在巩固能力。'):(deltaPower!==null&&deltaPower>3?'近期平均功率有改善，训练执行出现积极信号。':'目前数据不足以可靠判断 FTP 趋势，但可以继续积累可比较的训练数据。');
    const ctl=num(pick((Array.isArray(wellness)?wellness:[]).sort((a,b)=>String(pick(b,['id','date'])).localeCompare(String(pick(a,['id','date']))))[0]||{},['ctl','fitness']));
    const atl=num(pick((Array.isArray(wellness)?wellness:[]).sort((a,b)=>String(pick(b,['id','date'])).localeCompare(String(pick(a,['id','date']))))[0]||{},['atl','fatigue']));
    const recovery=ctl!==null&&atl!==null?(ctl-atl>10?'当前训练状态偏积极，恢复余量相对充足。':ctl-atl<-10?'当前疲劳明显高于长期状态，建议避免连续堆高强度。':'训练负荷与长期状态相对平衡。'):'恢复指标数据不足，建议结合 HRV、睡眠和主观疲劳判断。';
    const score=Math.max(0,Math.min(100,Math.round(70+(deltaFtp||0)*2+(deltaPower||0)*0.5-(deltaLoad>150?8:0))));
    syncStatus.textContent='分析完成';
    openData('训练效果分析','<div class="garmin-head"><div class="garmin-score">'+score+'</div><div><strong>阶段训练表现</strong><small>基于最近30天 vs 前30天</small></div></div><div class="detail-grid"><div><span>近30天训练</span><b>'+recent30.length+' 次</b></div><div><span>训练时长</span><b>'+hours(recent30).toFixed(1)+' h</b></div><div><span>负荷变化</span><b>'+(deltaLoad>=0?'+':'')+Math.round(deltaLoad)+'</b></div><div><span>eFTP变化</span><b>'+(deltaFtp===null?'—':(deltaFtp>=0?'+':'')+deltaFtp+' W')+'</b></div></div><div class="detail-section"><strong>今天这堂课能达到什么效果</strong><p><b>'+escapeHtml(planName)+'</b> · '+escapeHtml(planType)+' · 当前完成度 '+pct+'%</p><p>'+escapeHtml(effect)+'</p>'+(planDesc?'<p>ICU 计划：'+escapeHtml(planDesc)+'</p>':'')+'</div><div class="detail-section"><strong>这段时间有没有进步</strong><p>'+escapeHtml(trend)+'</p><p>近30天训练量 '+hours(recent30).toFixed(1)+' 小时，较前30天 '+(deltaHours>=0?'+':'')+deltaHours.toFixed(1)+' 小时；训练负荷 '+Math.round(load(recent30))+'，较前30天 '+(deltaLoad>=0?'+':'')+Math.round(deltaLoad)+'。</p><p>'+escapeHtml(recovery)+'</p></div><div class="detail-section"><strong>教练结论</strong><p>不要只看单次功率。平台会综合训练量、负荷、eFTP/功率趋势以及恢复状态判断是否真正进步。连续 4–6 周的数据会比单周结果更可靠。</p></div>');
  }).catch(err=>{syncStatus.textContent='分析失败';openData('训练分析失败','<div class="detail-section"><strong>无法完成分析</strong><p>'+escapeHtml(err.message||err)+'</p></div>');})
  .finally(()=>{if(btn){btn.disabled=false;btn.textContent='分析这段时间的训练';}});
}
window.analyzeTraining=analyzeTraining;
function daysAgo(n){const d=new Date();d.setDate(d.getDate()-n);return d;}

async function syncIntervals(){
  const key=localStorage.getItem('icu_api_key');
  if(!key){connectionGuide('Intervals');return;}
  syncStatus.textContent='同步中…';
  try{
    const oldest=iso(daysAgo(120)), newest=iso(new Date());
    const [athlete,activities,wellness,events]=await Promise.all([
      icuFetch('/athlete/0',key),
      icuFetch('/athlete/0/activities?oldest='+oldest+'&newest='+newest+'&limit=200',key),
      icuFetch('/athlete/0/wellness?oldest='+oldest+'&newest='+newest,key),
      icuFetch('/athlete/0/events?oldest='+iso(daysAgo(1))+'&newest='+iso(new Date(new Date().setDate(new Date().getDate()+1))),key)
    ]);
    const acts=Array.isArray(activities)?activities:[];
    const ws=Array.isArray(wellness)?wellness:[];
    const recent=acts.slice().sort((a,b)=>String(pick(b,['start_date_local','start_date','date'],'')).localeCompare(String(pick(a,['start_date_local','start_date','date'],''))));
    const todayPlan=updateTodayPlan(events);
    updateTodayProgress(recent,todayPlan?.targetSeconds||45*60);
    const last7=recent.filter(a=>new Date(pick(a,['start_date_local','start_date']))>=daysAgo(7));
    const load7=last7.reduce((s,a)=>s+(num(pick(a,['tss','icu_training_load','load']))||0),0);
    const latestW=ws.slice().sort((a,b)=>String(pick(b,['id','date'])).localeCompare(String(pick(a,['id','date']))))[0]||{};
    const ftp=pick(athlete,['ftp','cycling_ftp','ftp_watts'],null);
    const efts=recent.map(a=>num(pick(a,['icu_ftp','eftp','estimated_ftp']))).filter(Boolean).slice(0,20);
    const latestFtp=ftp||efts[0]||null;
    document.getElementById('connectionText').textContent='已连接 Intervals.icu'; document.getElementById('icuConnectState').textContent='已连接 · API Key 已保存';
    syncStatus.textContent='已同步';
    document.getElementById('intervalsStatus').textContent=acts.length+' 次活动 · 最近120天'+(todayPlan?' · 今日计划已同步':'');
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

async function syncGarminViaIntervals(){
  const key=localStorage.getItem('icu_api_key');
  if(!key) throw new Error('Garmin 直连被浏览器拦截，且未连接 Intervals.icu，无法使用备用同步通道');
  const oldest=iso(daysAgo(120)), newest=iso(new Date());
  const [activities,wellness]=await Promise.all([
    icuFetch('/athlete/0/activities?oldest='+oldest+'&newest='+newest+'&limit=200',key),
    icuFetch('/athlete/0/wellness?oldest='+oldest+'&newest='+newest,key)
  ]);
  const acts=Array.isArray(activities)?activities:[];
  const ws=Array.isArray(wellness)?wellness:[];
  const latestW=ws.slice().sort((a,b)=>String(pick(b,['id','date'])).localeCompare(String(pick(a,['id','date']))))[0]||{};
  const hrv=num(pick(latestW,['hrv','HRV','hrvSDNN']));
  const sleep=num(pick(latestW,['sleep','sleepSecs','sleep_seconds']));
  document.getElementById('connectionText').textContent='Garmin 数据可用（来自 Intervals.icu）';
  document.getElementById('garminConnectState').textContent='数据来源 · Intervals.icu（不是 Garmin 直连）';
  document.getElementById('garminStatus').textContent=acts.length+' 次活动 · 最近120天';
  syncStatus.textContent='Garmin 数据已同步';
  if(hrv!==null)document.getElementById('hrvValue').textContent=Math.round(hrv)+' ms';
  if(sleep!==null)document.getElementById('sleepValue').textContent=(sleep>1000?Math.round(sleep/3600):sleep)+'h';
  openData('Garmin · 备用数据通道（Intervals.icu）','<div class="detail-grid"><div><span>活动</span><b>'+acts.length+'</b></div><div><span>HRV</span><b>'+(hrv!==null?Math.round(hrv)+' ms':'—')+'</b></div><div><span>睡眠</span><b>'+(sleep!==null?(sleep>1000?Math.round(sleep/3600):sleep)+'h':'—')+'</b></div><div><span>来源</span><b>Intervals.icu</b></div></div><div class="detail-section"><strong>最近活动</strong>'+acts.slice(0,5).map(a=>'<p>'+String(pick(a,['name','activity_name'],'训练'))+' · '+String(pick(a,['type','sport'],'—'))+'</p>').join('')+'</div>');
}

async function garminToken(key){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
    const r=await fetch('https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token',{
      method:'POST',
      headers:{Authorization:'ApiKey '+key,Accept:'*/*'},
      signal:controller.signal
    });
    const raw=await r.text();
    if(!r.ok) throw new Error('Token HTTP '+r.status+(raw?' · '+raw.slice(0,180):''));
    const token=raw.trim().replace(/^"|"$/g,'');
    if(!token) throw new Error('Garmin 返回空 Token');
    return token;
  }catch(err){
    if(err.name==='AbortError') throw new Error('Garmin Token 请求超时');
    if(err instanceof TypeError) throw new Error('浏览器无法直接访问 Garmin Personal API（CORS/网络限制）');
    throw err;
  }finally{clearTimeout(timer);}
}
async function garminFetch(path,token){
  const r=await fetch('https://personal.connectapi.garmin.com'+path,{headers:{Authorization:'Bearer '+token,Accept:'*/*'}});
  const raw=await r.text();
  if(!r.ok) throw new Error('Garmin HTTP '+r.status+(raw?' · '+raw.slice(0,180):''));
  try{return JSON.parse(raw);}catch{return raw;}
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

async function syncGarmin(){
  const key=localStorage.getItem('garmin_api_key');
  if(!key){connectionGuide('Garmin');return;}
  syncStatus.textContent='Garmin 诊断中…';
  try{
    const token=await garminToken(key);
    localStorage.setItem('garmin_access_token',token);
    const data=await garminFetch('/wellness-service/wellness/daily',token);
    document.getElementById('connectionText').textContent='已连接 Garmin';
    document.getElementById('garminConnectState').textContent='已连接 · Personal API';
    document.getElementById('garminStatus').textContent='Garmin API 认证成功';
    syncStatus.textContent='Garmin 已连接';
    openData('Garmin · 连接成功','<div class="detail-section"><strong>Garmin Personal API 已认证</strong><p>Key 有效，Token 获取成功，数据接口也已返回。</p></div>');
    return data;
  }catch(err){
    const msg=String(err&&err.message||err);
    syncStatus.textContent='Garmin 直连失败';
    if(localStorage.getItem('icu_api_key')){
      try{ await syncGarminViaIntervals(); return; }
      catch(fallbackErr){
        openData('Garmin · 连接诊断','<div class="detail-section"><strong>Garmin 直连失败</strong><p>'+escapeHtml(msg)+'</p></div><div class="detail-section"><strong>Intervals.icu 备用通道也失败</strong><p>'+escapeHtml(fallbackErr.message||fallbackErr)+'</p></div>');
        return;
      }
    }
    openData('Garmin · 连接诊断','<div class="detail-section"><strong>Garmin 直连失败</strong><p>'+escapeHtml(msg)+'</p><p>当前平台部署在 GitHub Pages，浏览器不能可靠绕过 Garmin Personal API 的 CORS 限制。请先连接 Intervals.icu，平台可从 Intervals.icu 读取已经同步的 Garmin 训练数据。</p></div><button class="primary-btn full" onclick="connectionGuide(\\'Intervals.icu\\')">连接 Intervals.icu</button>');
  }
}
// v2026.12.19-14: Fix missing syncGarmin handler so the Garmin connect/diagnose button always responds and reports CORS/401/token failures.

// v2026.12.19-12: bind connection buttons with explicit listeners and expose handlers for mobile Safari.
function bindConnectionButtons(){
  const g=document.getElementById('garminRow'), i=document.getElementById('intervalsRow'), gb=document.getElementById('connectGarminBtn'), ib=document.getElementById('connectIntervalsBtn');
  if(g) g.addEventListener('click',()=>openConnection('Garmin'));
  if(i) i.addEventListener('click',()=>openConnection('Intervals.icu'));
  if(gb) gb.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openConnection('Garmin');});
  if(ib) ib.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openConnection('Intervals.icu');});
  window.openConnection=openConnection;
  window.showGarminConnect=showGarminConnect;
  window.connectGarmin=connectGarmin;
  window.connectIntervals=connectIntervals;
}
bindConnectionButtons();
