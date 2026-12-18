const modal=document.getElementById('modal');
const settings=document.getElementById('settingsBtn');
const close=document.getElementById('closeModal');
const demo=document.getElementById('demoBtn');
const start=document.getElementById('startBtn');

settings.onclick=()=>modal.classList.remove('hidden');
close.onclick=()=>modal.classList.add('hidden');
modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.add('hidden')});
demo.onclick=()=>{document.getElementById('connectionText').textContent='演示数据已启用';modal.classList.add('hidden')};
start.onclick=()=>{start.textContent='训练已开始 ✓';start.disabled=true;setTimeout(()=>{start.textContent='开始训练';start.disabled=false},2500)};
document.querySelectorAll('.tab').forEach(btn=>btn.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));btn.classList.add('active')});

const garminRow=document.getElementById('garminRow'); const intervalsRow=document.getElementById('intervalsRow'); const detailTitle=document.getElementById('detailTitle'); const detailBody=document.getElementById('detailBody');
function openData(title,body){detailTitle.textContent=title;detailBody.innerHTML=body;modal.classList.remove('hidden');}
garminRow.onclick=()=>openData('Garmin · 今日数据','<div class="garmin-head"><div class="garmin-score">82</div><div><strong>训练准备度</strong><small>今日建议：轻松有氧</small></div></div><div class="detail-grid"><div><span>静息心率</span><b>52 bpm</b></div><div><span>HRV</span><b>68 ms</b></div><div><span>睡眠</span><b>7h 42m</b></div><div><span>Body Battery</span><b>78</b></div></div><div class="detail-section"><strong>最近活动</strong><p>跑步 · 52 分钟 · 8.4 km · 平均心率 142</p><p>骑行 · 1h 18m · 平均功率 186 W</p></div>');
intervalsRow.onclick=()=>openData('Intervals.icu · 训练负荷','<div class="detail-grid"><div><span>CTL</span><b>54</b></div><div><span>ATL</span><b>61</b></div><div><span>TSB</span><b>-7</b></div><div><span>7日负荷</span><b>412</b></div></div><div class="detail-section"><strong>状态</strong><p>当前训练负荷适中，建议今天以 Z2 为主，避免连续高强度。</p></div>');

const syncStatus=document.getElementById('syncStatus');
const connectGarminBtn=document.getElementById('connectGarminBtn');
const connectIntervalsBtn=document.getElementById('connectIntervalsBtn');

function connectionGuide(provider){
  const isGarmin=provider==='Garmin';
  openData(provider+' · 连接说明',
    '<div class="garmin-head"><div class="garmin-score">'+(isGarmin?'G':'i')+'</div><div><strong>准备连接 '+provider+'</strong><small>当前网页是 GitHub Pages，不能把 API Key 放进前端。</small></div></div>'+
    '<div class="detail-section"><strong>下一步</strong><p>需要一个安全的数据接口保存你的授权信息，再把训练数据同步到 Training Coach。</p><p>我会让平台只显示脱敏后的训练数据，不在网页源码里暴露 Key。</p></div>'+
    '<button class="primary-btn full" onclick="window.location.reload()">我知道了</button>');
}
connectGarminBtn.onclick=()=>connectionGuide('Garmin');
connectIntervalsBtn.onclick=()=>connectionGuide('Intervals.icu');
