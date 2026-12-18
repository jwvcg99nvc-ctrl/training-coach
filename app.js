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
