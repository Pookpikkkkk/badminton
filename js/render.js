/* =========================================================
   render.js — หน้าจอและเทมเพลต HTML ทั้งหมด
   ========================================================= */

/* ===== องค์ประกอบย่อย ===== */

/* แถบเพิ่มรายชื่อ (ใส่ 2 ช่อง = มาเป็นคู่) */
const addBar=lbl=>`<div class="row"><input id="n1" placeholder="${lbl||'ชื่อผู้เล่น'}" autocomplete="off"><input id="n2" placeholder="ชื่อคู่ (ถ้ามา เป็นคู่)" autocomplete="off"><button class="p" id="addb">เพิ่ม</button></div>`;

/* ผูก event ของแถบเพิ่มรายชื่อ (โฟกัสเฉพาะหลังกดเพิ่ม ไม่โฟกัสทุก render) */
function bind(){
  const i=document.getElementById('n1');
  if(!i)return;
  const j=document.getElementById('n2');
  const go=()=>{
    add(i.value,j.value);
    document.getElementById('n1')?.focus({preventScroll:true});
  };
  document.getElementById('addb').onclick=go;
  i.onkeydown=j.onkeydown=e=>{if(e.key==='Enter')go()};
}

/* กล่องทีม A / B */
const tteam=(t,arr)=>`<div class="team ${t}"><b>ทีม ${t}</b> <span class="mu">(${arr.length}/2)</span><br>${arr.map(id=>`<span class="chip sm">${nm(id)}<button onclick="clk(${id})">✕</button></span>`).join(' ')||'<span class="mu">ยังไม่เลือก</span>'}${arr.length===2&&P(arr[0]).pair!==arr[1]?` <button class="s" onclick="link(${arr[0]},${arr[1]})">🔗 ผูกเป็นคู่ประจำ</button>`:''}</div>`;

/* แผนภาพสนามแบดมินตัน (แสดงจำนวนเซตของแต่ละคู่) */
function ct(a,b){
  const s=(id,t)=>{
    if(!id)return'<div class="sl e">ว่าง</div>';
    const n=(P(id).cs||0)+1,L=lim();
    const tag=n<=L?'เซต '+n+'/'+L:(mode()==='cap'?'เซต '+n+' · เกินโควตา':'เซต '+n+' · ชนะเล่นต่อ');
    return `<div class="sl ${t}">${nm(id)}<i>${tag}</i></div>`;
  };
  return `<div class="ctl"><span class="A">ทีม A</span></div><div class="ct"><svg viewBox="0 0 61 134" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-width=".8"><rect x=".5" y=".5" width="60" height="133"/><path d="M4.6 0V134M56.4 0V134M0 7.6H61M0 126.4H61M4.6 47.2H56.4M4.6 86.8H56.4M30.5 0V47.2M30.5 86.8V134"/></g><path d="M0 67H61" stroke="#fff" stroke-width="2" stroke-dasharray="2 1.5"/></svg><div class="g">${s(a[0],'A')}${s(a[1],'A')}${s(b[0],'B')}${s(b[1],'B')}</div></div><div class="ctl"><span class="B">ทีม B</span></div>`;
}

/* ===== หน้าจอ: ตั้งรายชื่อ ===== */
function viewSetup(){
  const done=new Set();
  const chips=S.players.map(p=>{
    if(done.has(p.id))return'';
    done.add(p.id);
    const q=p.pair&&P(p.pair);
    if(q)done.add(q.id);
    return `<span class="chip${pk===p.id?' on':''}"${q?'':` onclick="pick(${p.id})"`}>${esc(p.name)}${q?' & '+esc(q.name):''}<button onclick="event.stopPropagation();del(${p.id})${q?';del('+q.id+')':''}" aria-label="ลบ">✕</button></span>`;
  }).join('');
  return `<h1>🏸 จัดคิวแบดมินตัน</h1>
<div class="card"><h2>ใส่ชื่อผู้เล่น (${S.players.length} คน)</h2>${addBar('ชื่อผู้เล่น (หรือคนที่ 1 ของคู่)')}
<p class="mu">ใส่ 2 ช่อง = ลงชื่อเป็นคู่ จะถูกจัดลงสนามด้วยกันเสมอ · ช่องเดียว = คนเดี่ยว · กด Enter เพื่อเพิ่ม · หรือ<b> แตะชื่อ 2 คนที่ยังไม่มีคู่ เพื่อจับคู่ก่อนเริ่มเล่น</b></p>
<div class="chips">${chips||'<span class="mu">ยังไม่มีผู้เล่น</span>'}</div>
<div class="row"><button class="p" ${S.players.length<4?'disabled':''} onclick="start()">เริ่มจัดคิว →</button><span class="mu">ต้องมีอย่างน้อย 4 คน (ปกติ ~24 คน, 3 สนาม)</span></div></div>`;
}

/* ===== หน้าจอ: การ์ดสนาม ===== */
function courtCard(c,i,n){
  /* จบเกมแล้ว → เลือกทีมชนะ และคนออก / เล่นต่อ */
  if(c.fin){
    const out=c.out||[],L=lim(),M=mode();
    const outs=new Set(out);c.p.forEach(id=>id&&locked(c,id)&&outs.add(id));
    const picks=c.p.map(id=>{
      const lk=locked(c,id),inO=outs.has(id),isW=c.w===sideOf(c,id);
      const wt=M==='cap'?`อยู่ต่อได้ถึง ${L} เซต`:'เล่นต่อได้เรื่อยๆ';
      const st=lk?`ครบ ${L} เซต → ออกทันที`:(inO?'⬅ ออก':(isW?`🏆 ชนะ · ${wt}`:'อยู่ เล่นต่อ'));
      return `<span class="chip${inO?' x':''}${lk?' lk':''}${isW&&!inO?' w':''}" ${lk?'':`onclick="tog(${i},${id})"`}>${nm(id)}<small>${st}</small></span>`;
    }).join('');
    const rule=M==='cap'
      ?`ทุกคู่ครบ ${L} เซต (รวมทีมชนะ) <b>ออกทันที</b> · ออก ${outs.size}/4 คน`
      :`ทีมชนะ = เลือกเล่นต่อได้เรื่อยๆ · คู่ที่ครบ ${L} เซต (ไม่ใช่ทีมชนะ) <b>ออกทันที</b> · ออก ${outs.size}/4 คน`;
    return `<div class="card court"><h2>สนาม ${i+1} <span class="mu">จบเกม — เลือกทีมชนะ</span></h2>
${ct([c.p[0],c.p[1]],[c.p[2],c.p[3]])}
<div class="row wsel"><button class="${c.w===0?'p':''}" onclick="win(${i},0)">🏆 ทีม A ชนะ</button><button class="${c.w===1?'p':''}" onclick="win(${i},1)">🏆 ทีม B ชนะ</button></div>
<p class="mu" style="margin:0 0 8px">${rule}</p>
<div class="picks">${picks}</div>
<div class="row"><button class="s" onclick="allOut(${i})">✅ เลือกออกทั้งหมด</button><button class="s" onclick="noneOut(${i})">⏸ อยู่เล่นต่อทั้งหมด</button></div>
<button class="p full" onclick="finDone(${i})">ยืนยัน · ออก ${outs.size} คน · เล่นต่อ ${4-outs.size} คน</button></div>`;
  }

  const k=filled(c),d=4-k;
  if(k<4){
    const lbl=n>d?`ส่ง ${d} คนแรกเข้าสนาม (เลือกไว้ ${n} คน)`:`ส่งที่เลือกเข้าสนาม (${n}/${d})`;
    return `<div class="card court"><h2>สนาม ${i+1} <span class="mu">${k?`มีคนค้างอยู่ ${k}/4`:'ว่าง'}</span></h2>${ct([c.p[0],c.p[1]],[c.p[2],c.p[3]])}
<div class="row"><button class="p" ${n<d?'disabled':''} onclick="assign(${i})">${lbl}</button>
<button ${waiting().length<d?'disabled':''} onclick="auto(${i})">อัตโนมัติ (รอนานสุด)</button>
<button class="s" ${S.courts.length<2?'disabled':''} onclick="delCourt(${i})">🗑 ลบสนาม</button></div></div>`;
  }
  const m=Math.max(...c.p.filter(Boolean).map(id=>(P(id).cs||0)+1)),L=lim();
  const note=m<=L?'· เล่นครบ '+L+' เซต = ออกทันที':(mode()==='cap'?'· เกินโควตา → ต้องออกทันที':'· เกินโควตา (คู่ชนะเล่นต่อได้)');
  return `<div class="card court"><h2>สนาม ${i+1} <span class="tm" data-t="${c.t}">${fmt(Date.now()-c.t)}</span></h2>
${ct([c.p[0],c.p[1]],[c.p[2],c.p[3]])}
<p class="mu" style="margin:0 0 8px;text-align:center">กำลังเล่นเซตที่ <b>${m}</b> ${note}</p>
<button class="p full" onclick="done(${i})">จบเกม / เลือกทีมชนะและคนออกจากสนาม</button></div>`;
}

/* ===== หน้าจอ: จัดคิว ===== */

/* การ์ดเลือกหมวดการเล่น (โหลดวิธีเล่น) */
function modeCard(){
  const M=mode(),L=lim();
  return `<div class="card rules"><h2>🎮 หมวดการเล่น — เลือกวิธีเล่น</h2>
<div class="modes">
<button class="md${M==='cap'?' on':''}" onclick="setMode('cap')">🎯 เล่นครบ ${L} เซตแล้วออก<small>ทุกคู่รวมทีมชนะ · ครบโควตา = ออกทันที ไม่มีข้อยกเว้น</small></button>
<button class="md${M==='winner'?' on':''}" onclick="setMode('winner')">🏆 ชนะแล้วอยู่ต่อเรื่อยๆ<small>ทีมชนะเลือกเล่นต่อได้ไม่จำกัด · ทีมอื่นครบ ${L} เซตออก</small></button>
</div>
<div class="row"><span class="mu">🔢 กำหนดจำนวนเซตที่บังคับออก:</span>
<select onchange="setSets(this.value)">${[1,2,3,4,5].map(k=>`<option value="${k}"${k===L?' selected':''}>${k}</option>`).join('')}</select>
<span class="mu">เซต · ${M==='cap'?'ใช้กับทุกคู่':'ใช้กับทีมที่ไม่ใช่ผู้ชนะ'}</span></div></div>`;
}

/* แถบลำดับเรียกคู่เข้าสนามต่อไป */
function nextUp(u){
  if(!u.length)return'';
  const vac=S.courts.some(c=>filled(c)<4);
  return `<div class="card nx"><h2>📞 เรียกลำดับเข้าสนามต่อไป</h2>
<div class="chips" style="margin:0">${u.slice(0,4).map((g,k)=>`<span class="chip${k===0&&vac?' go':''}"><b>#${k+1}</b> ${g.map(p=>esc(p.name)).join(' & ')}${k===0?(vac?' · เรียกคู่นี้ก่อน':' · รอสนามว่าง'):''}</span>`).join('')}</div>
<p class="mu" style="margin:8px 0 0">เรียกตามลำดับรอนานสุดก่อน · คู่ที่มาเป็นคู่จะถูกเรียกด้วยกันเสมอ</p></div>`;
}

function viewPlay(){
  const u=units(),n=sel().length;
  const playing=S.players.filter(p=>p.st==='p').length;
  const vac=S.courts.some(c=>filled(c)<4);
  return `<header class="hdr"><div><h1>🏸 จัดคิวแบดมินตัน</h1>
<div class="stats"><span>🟢 กำลังเล่น ${playing}</span><span>⏳ รอคิว ${waiting().length}</span><span>👥 ทั้งหมด ${S.players.length}</span><span>🎮 ${mode()==='cap'?`เล่น ${lim()} เซตแล้วออก`:'ชนะอยู่ต่อเรื่อยๆ'}</span></div></div>
<div class="hdr-a"><button class="p" onclick="S.phase='bill';save();render()">💰 สรุปค่าใช้จ่าย</button><button onclick="S.phase='setup';save();render()">แก้ไขรายชื่อ</button><button class="dn" onclick="reset()">ล้างทั้งหมด</button></div></header>

${modeCard()}
<div class="row mb"><button class="p" onclick="addCourt()">+ เพิ่มสนาม</button><span class="mu">มี ${S.courts.length} สนาม · ลบได้เฉพาะสนามที่ว่าง</span></div>
${nextUp(u)}
<div class="courts">${S.courts.map((c,i)=>courtCard(c,i,n)).join('')}</div>

<div class="card"><h2>จัดทีมเอง</h2><div class="tray">${tteam('A',S.A)}${tteam('B',S.B)}</div>
<h2 style="margin-top:14px">คิวรอ (${waiting().length} คน) — รอนานสุดอยู่บนสุด</h2>
<p class="mu" style="margin:0 0 6px">เพิ่มคนที่มาทีหลัง:</p>${addBar('ชื่อผู้เล่นใหม่')}
<div class="q">${u.map((g,i)=>{
  const k=sel().includes(g[0].id)?(S.A.includes(g[0].id)?'A':'B'):'';
  return `<div class="pl ${k?'s':''}" onclick="clk(${g[0].id})"><span class="n">${k||i+1}</span><span><b>${g.map(p=>esc(p.name)).join(' & ')}</b>${i===0&&vac?' <b class="go">ถัดไป</b>':''}<small>รอ <span class="w1" data-t="${g[0].since}">${fmt(Date.now()-g[0].since)}</span> · เล่นแล้ว ${g.map(p=>p.games).join('/')} เกม</small>${g.length>1?` <button class="s" onclick="event.stopPropagation();unlink(${g[0].id})">แยกคู่</button>`:''}</span></div>`;
}).join('')||'<span class="mu">ไม่มีผู้เล่นรอ</span>'}</div>
<p class="mu" style="margin-bottom:0">กำลังเล่น ${playing} คน · ทั้งหมด ${S.players.length} คน</p></div>`;
}

/* ===== แสดงผลหลัก ===== */
function render(){
  const a=document.getElementById('app');
  if(S.phase==='bill'){bill();return}
  if(S.phase==='setup'){a.innerHTML=viewSetup();bind();return}
  a.innerHTML=viewPlay();
  bind();
}

/* อัปเวลาบนจอทุกวินาที */
setInterval(()=>{document.querySelectorAll('[data-t]').forEach(e=>e.textContent=fmt(Date.now()-(+e.dataset.t)))},1000);

render();
