const $=s=>document.querySelector(s);
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('nav button').forEach(x=>x.setAttribute('aria-selected',x===b));
  document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));
});
const UC={A:'#5b8def',B:'#f5b942',C:'#c77dff'};

/* ---------- Spooling ---------- */
let S;
function sReset(){S={queue:[],cur:null,done:[],n:0,t:0,run:false,rate:+$('#rate').value,waits:[],dirty:true,key:0,logs:[],jam:false};
  $('#run').textContent='Run';$('#jam').textContent='Make paper jam';slog('Ready. Send jobs from the users above.');}
function slog(m){S.logs.unshift(m);S.logs=S.logs.slice(0,40);$('#log').innerHTML=S.logs.map(x=>'<div>'+x+'</div>').join('');}
// Sort the waiting queue: by arrival (FCFS) or by fewest pages (SJF)
function order(){S.queue.sort($('#sched').value==='sjf'?(a,b)=>a.pages-b.pages||a.id-b.id:(a,b)=>a.id-b.id);}
function submit(u,p){
  const spool=$('#spool').checked;
  // Without spooling, the printer takes one job at a time and the user must wait
  if(!spool&&(S.cur||S.queue.length)){slog(`User ${u} wants to print but the printer is busy. Without spooling, User ${u} has to wait.`);return;}
  const j={id:++S.n,user:u,pages:p,printed:0,at:S.t};S.queue.push(j);order();
  slog(spool?`User ${u} sent J${j.id} (${p} pages). Saved to the spool; user can keep working.`:`User ${u} sent J${j.id} straight to the printer and is blocked until it finishes.`);S.dirty=true;}
function advance(dt){
  S.t+=dt;
  if(S.jam)return; // a jammed printer does nothing
  if(!S.cur&&S.queue.length){S.cur=S.queue.shift();S.cur.start=S.t;S.waits.push(S.t-S.cur.at);
    slog(`Printer took J${S.cur.id} from the queue.`);S.dirty=true;}
  if(S.cur){S.cur.printed+=dt*S.rate;
    if(S.cur.printed>=S.cur.pages-1e-6){S.cur.printed=S.cur.pages;S.done.push(S.cur);
      slog(`J${S.cur.id} finished printing. Printer is free.`);S.cur=null;S.dirty=true;}
    else if(Math.floor(S.cur.printed)!==S.key){S.key=Math.floor(S.cur.printed);S.dirty=true;}}
}
function sRender(){
  const keep={};Object.keys(UC).forEach(u=>{const e=$('#n'+u);if(e)keep[u]=e.value;});
  $('#users').innerHTML=Object.keys(UC).map(u=>{
    const w=S.queue.filter(j=>j.user===u).length+(S.cur&&S.cur.user===u?1:0);
    const bl=!$('#spool').checked&&S.cur&&S.cur.user===u; // blocked user (spooling off)
    return `<div class="user ${bl?'blocked':''}" style="--c:${UC[u]}"><b>User ${u}</b>
    <div class="st">${bl?'BLOCKED. Waiting for the printer':w?`Working. ${w} job${w>1?'s':''} in the spool`:'Working. No jobs waiting'}</div>
    <select id="n${u}" aria-label="Pages for user ${u}">${[1,2,3,4,5,6,8,10].map(n=>`<option ${n==(keep[u]||3)?'selected':''}>${n}</option>`).join('')}</select>
    <button class="btn" data-u="${u}">Send job</button></div>`}).join('');
  document.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>submit(b.dataset.u,+$('#n'+b.dataset.u).value));
  $('#queue').innerHTML=S.queue.length?S.queue.map((j,i)=>`<div class="job" style="--c:${UC[j.user]}">J${j.id} | User ${j.user} | ${j.pages} pg${i===0?'<em>next</em>':''}</div>`).join(''):'<div class="empty">Queue is empty. Send a job to add it here.</div>';
  const c=S.cur;
  $('#printer').innerHTML=c?`<div><span class="dot ${S.jam?'err':'busy'}"></span><b>${S.jam?'Paper jam! Press Fix paper jam':'Printing J'+c.id}</b> (User ${c.user})</div>
    <div style="color:var(--mute);font-size:13px">Page ${Math.min(c.pages,Math.floor(c.printed)+1)} of ${c.pages}</div>
    <div class="bar"><i id="pb"></i></div>
    <div class="pages">${Array.from({length:c.pages},(_,i)=>`<div class="pg ${i<Math.floor(c.printed)?'d':''}"></div>`).join('')}</div>
    ${S.jam?'':`<div class="paper" style="animation-duration:${1/S.rate}s"></div>`}`
    :`<div><span class="dot ${S.jam?'err':''}"></span><b>${S.jam?'Paper jam':'Idle'}</b></div><div class="empty">Waiting for a job from the queue.</div>`;
  $('#tray').innerHTML=S.done.length?S.done.slice().reverse().map(j=>`<div class="job" style="--c:${UC[j.user]}">J${j.id} | User ${j.user} | ${j.pages} pg<em>done</em></div>`).join(''):'<div class="empty">Nothing printed yet.</div>';
  const aw=S.waits.length?(S.waits.reduce((a,b)=>a+b,0)/S.waits.length).toFixed(1):'0.0';
  $('#stats').innerHTML=[['Submitted',S.n],['Completed',S.done.length],['In queue',S.queue.length],['Avg wait (s)',aw]].map(x=>`<div class="stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join('');
  S.dirty=false;
}
$('#run').onclick=()=>{S.run=!S.run;$('#run').textContent=S.run?'Pause':'Run';};
$('#step').onclick=()=>{S.run=false;$('#run').textContent='Run';advance(1/S.rate);};
$('#reset').onclick=()=>sReset();
$('#jam').onclick=()=>{S.jam=!S.jam;$('#jam').textContent=S.jam?'Fix paper jam':'Make paper jam';
  slog(S.jam?'Paper jam! Printing stopped, but users can still send jobs to the spool.':'Jam fixed. Printing continues.');S.dirty=true;};
$('#spool').onchange=()=>{slog($('#spool').checked?'Spooling ON: users hand jobs to the queue and keep working.':'Spooling OFF: only one job at a time, users must wait.');S.dirty=true;};
$('#sched').onchange=()=>{order();slog($('#sched').value==='sjf'?'Queue order: shortest job first.':'Queue order: first come, first served.');S.dirty=true;};
$('#rate').oninput=e=>{S.rate=+e.target.value;$('#rv').textContent=e.target.value;S.dirty=true;};
$('#rand').onclick=()=>{for(let i=0;i<5;i++)submit(Object.keys(UC)[Math.floor(Math.random()*3)],1+Math.floor(Math.random()*6));};

/* ---------- Buffering ---------- */
let B;
function bReset(){const n=+$('#bsize').value;
  B={size:n,slots:Array(n).fill(null),inn:0,out:0,count:0,prod:0,cons:0,pt:0,ct:0,run:false,ps:'Ready',cs:'Ready',pw:false,cw:false,fl:null};
  $('#brun').textContent='Run';bRender();}
function produce(){
  if(B.count===B.size){B.ps='Waiting. Buffer is full';B.pw=true;return;}
  B.slots[B.inn]=++B.prod;B.fl={i:B.inn,k:'add'};B.inn=(B.inn+1)%B.size;B.count++;B.ps='Put item '+B.prod+' in buffer';B.pw=false;}
function consume(){
  if(B.count===0){B.cs='Waiting. Buffer is empty';B.cw=true;return;}
  const it=B.slots[B.out];B.slots[B.out]=null;B.fl={i:B.out,k:'rem'};B.out=(B.out+1)%B.size;B.count--;B.cons++;B.cs='Took item '+it+' and used it';B.cw=false;}
function bRender(){
  $('#slots').innerHTML=B.slots.map((v,i)=>`<div class="slot"><div class="ptr in">${i===B.inn?'IN':''}</div>
    <div class="box ${v?'f':''} ${B.fl&&B.fl.i===i?B.fl.k:''}">${v||''}</div><div class="ptr out">${i===B.out?'OUT':''}</div></div>`).join('');
  B.fl=null;
  $('#ps').textContent=B.ps;$('#ps').className='s'+(B.pw?' wait':'');
  $('#cs').textContent=B.cs;$('#cs').className='s'+(B.cw?' wait':'');
  const pc=Math.round(B.count/B.size*100);
  $('#meter').style.width=pc+'%';$('#fill').textContent=`${B.count} of ${B.size} slots full (${pc}%)`;
  $('#bstats').innerHTML=[['Produced',B.prod],['Consumed',B.cons],['In buffer',B.count],['Free slots',B.size-B.count]].map(x=>`<div class="stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join('');
}
$('#brun').onclick=()=>{B.run=!B.run;$('#brun').textContent=B.run?'Pause':'Run';};
$('#bstep').onclick=()=>{B.run=false;$('#brun').textContent='Run';produce();consume();bRender();};
$('#breset').onclick=bReset;
$('#bsize').oninput=e=>{$('#bsv').textContent=e.target.value;bReset();};
$('#bp').oninput=e=>$('#bpv').textContent=e.target.value;
$('#bc').oninput=e=>$('#bcv').textContent=e.target.value;

/* ---------- Main loop ---------- */
let last=performance.now();
function loop(now){
  const dt=Math.min((now-last)/1000,0.1);last=now;
  if(S.run){advance(dt);}
  if(S.dirty)sRender();
  const pb=$('#pb');if(pb&&S.cur)pb.style.width=(S.cur.printed/S.cur.pages*100)+'%';
  if(B.run){
    const pr=+$('#bp').value,cr=+$('#bc').value;let ch=false;
    B.pt+=dt;B.ct+=dt;
    while(B.pt>=1/pr){B.pt-=1/pr;produce();ch=true;}
    while(B.ct>=1/cr){B.ct-=1/cr;consume();ch=true;}
    if(ch)bRender();
  }
  requestAnimationFrame(loop);
}
sReset();bReset();requestAnimationFrame(loop);