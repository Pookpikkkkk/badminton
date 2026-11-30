/* =========================================================
   billing.js — สรุปค่าใช้จ่าย (หารเท่าทุกคน)
   ========================================================= */

/* คำนวณยอดที่แต่ละคนต้องจ่าย */
function calc(){
  const c=cfg();
  if(c.qty==null)c.qty=12;
  const n=S.players.length||1;
  const tot=c.court+c.sp*c.qty;
  const raw=tot/n;
  const each=Math.ceil(raw-1e-9);
  return {n,tot,raw,each,sum:each*S.players.length};
}

/* ตารางสรุปด้านใน */
function table(){
  const r=calc(),c=cfg();
  return `<div class="stats"><span>ค่าสนาม ฿${fm(c.court)}</span><span>ค่าลูก ฿${fm(c.sp*c.qty)} (${fm(c.qty)} ลูก)</span><span><b>รวม ฿${fm(r.tot)}</b></span><span>👥 ${S.players.length} คน</span></div>
<div class="big"><div class="lbl">หารเท่ากัน คนละ</div><div class="num">฿${fm(r.each)}</div><div class="sub">เก็บรวม ฿${fm(r.sum)}</div></div>
<div class="chips">${S.players.map(p=>`<span class="chip">${esc(p.name)}</span>`).join('')}</div>`;
}

/* อัปเดตค่าตั้งค่าราคา */
function setc(k,v){
  const c=cfg();
  c[k]=+v||0;
  save();
  document.getElementById('bt').innerHTML=table();
}

/* คัดลอกสรุปไปวาง */
function copyb(){
  const r=calc();
  const t='สรุปค่าใช้จ่ายแบดมินตัน\nค่าสนาม+ค่าลูก รวม '+fm(r.tot)+' บาท หาร '+S.players.length+' คน\nคนละ '+Math.round(r.each*100)/100+' บาท';
  try{navigator.clipboard.writeText(t).then(()=>{document.getElementById('cp').textContent='คัดลอกแล้ว ✓'})}catch(e){}
}

/* หน้าจอสรุปค่าใช้จ่าย */
function bill(){
  const c=cfg();
  if(c.qty==null)c.qty=12;
  document.getElementById('app').innerHTML=`<header class="hdr"><div><h1>💰 สรุปค่าใช้จ่าย</h1><p class="mu">หารเฉลี่ยทุกคนเท่ากัน</p></div><button onclick="S.phase='play';save();render()">← กลับไปจัดคิว</button></header>
<div class="card"><h2>ตั้งค่าราคา</h2><div class="cf"><label>ค่าสนามรวม (บาท)<input type="number" min="0" value="${c.court}" oninput="setc('court',this.value)"></label><label>ราคาลูกแบด (บาท/ลูก)<input type="number" min="0" value="${c.sp}" oninput="setc('sp',this.value)"></label><label>จำนวนลูกที่ใช้รวม<input type="number" min="0" value="${c.qty}" oninput="setc('qty',this.value)"></label></div></div>
<div class="card"><div class="row sp"><h2 style="margin:0">ยอดที่ต้องจ่าย</h2><button id="cp" onclick="copyb()">คัดลอกสรุป</button></div><div id="bt">${table()}</div></div>`;
}
