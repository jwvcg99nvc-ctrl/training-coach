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