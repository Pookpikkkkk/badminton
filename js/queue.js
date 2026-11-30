/* =========================================================
   queue.js — ระบบคิวผู้เล่น การจัดทีม และการจัดสนาม
   ========================================================= */

/* รวมคนที่มาเป็นคู่ให้เป็นหน่วยเดียว (ใช้ตอนสุ่มอัตโนมัติ) */
function units(){
  const w=waiting(),seen=new Set(),u=[];
  w.forEach(p=>{
    if(seen.has(p.id))return;
    seen.add(p.id);
    const q=p.pair&&w.find(x=>x.id===p.pair);
    if(q){seen.add(q.id);u.push([p,q])}
    else u.push([p]);
  });
  return u;
}

/* ===== เพิ่ม / ลบ รายชื่อ ===== */
function mk(name){
  const p={id:S.id++,name,st:'w',since:Date.now(),games:0,waited:0,pair:null};
  S.players.push(p);
  return p;
}
function add(a,b){
  a=a.trim();b=b.trim();
  if(!a&&!b)return;
  const x=mk(a||b);
  if(a&&b){const y=mk(b);x.pair=y.id;y.pair=x.id}
  save();render();
}
function del(id){
  const p=P(id);
  if(p&&p.pair){const q=P(p.pair);if(q)q.pair=null}
  S.players=S.players.filter(p=>p.id!==id);
  S.A=S.A.filter(x=>x!==id);
  S.B=S.B.filter(x=>x!==id);
  save();render();
}
function start(){
  const n=Date.now();
  S.players.forEach(p=>p.since=n);
  S.phase='play';
  save();render();
}

/* ===== เลือกคนเข้าทีม A/B ===== */
function tryAdd(ids){
  const k=ids.length;
  if(S.A.length+k<=2){S.A.push(...ids);return true}
  if(S.B.length+k<=2){S.B.push(...ids);return true}
  return false;
}
function clk(id){
  const p=P(id),q=p.pair&&P(p.pair);
  const ids=q&&q.st==='w'?[p.id,q.id]:[p.id];
  if(ids.some(i=>sel().includes(i))){
    S.A=S.A.filter(x=>!ids.includes(x));
    S.B=S.B.filter(x=>!ids.includes(x));
  }else tryAdd(ids);
  save();render();
}

/* ===== ส่งเข้าสนาม / จบเกม ===== */
/* จำนวนช่องที่ว่างในสนาม (สนามมี 4 ช่อง อาจมีคนค้างอยู่บางช่อง) */
function filled(c){return c.p.filter(Boolean).length}
function need(c){return 4-filled(c)}

function assign(ci){
  const c=S.courts[ci],d=need(c),n=Date.now();
  if(sel().length<d)return;
  const ids=sel().slice(0,d),used=new Set(ids);
  ids.forEach(id=>{const p=P(id);p.waited+=n-p.since;p.st='p'});
  for(let i=0;i<4&&ids.length;i++)if(!c.p[i])c.p[i]=ids.shift(); // เติมเฉพาะช่องว่าง
  c.fin=false;c.out=[];
  c.t=filled(c)===4?n:0;
  S.A=S.A.filter(x=>!used.has(x));
  S.B=S.B.filter(x=>!used.has(x));
  save();render();
}
function auto(ci){
  const d=need(S.courts[ci]);
  S.A=[];S.B=[];
  units().forEach(u=>{if(sel().length+u.length<=d)tryAdd(u.map(p=>p.id))});
  assign(ci);
}

/* กด "จบเกม" → เข้าโหมดเลือกว่าใครออก ใครเล่นต่อ */
function done(ci){
  const c=S.courts[ci];
  if(filled(c)!==4)return;
  c.fin=true;
  c.out=c.p.slice(); // เริ่มต้น: ทุกคนออก (เหมือนเดิม)
  save();render();
}
function tog(ci,id){
  const o=S.courts[ci].out,k=o.indexOf(id);
  if(k<0)o.push(id);else o.splice(k,1);
  save();render();
}
function allOut(ci){S.courts[ci].out=S.courts[ci].p.slice();save();render()}
function noneOut(ci){S.courts[ci].out=[];save();render()}

/* ยืนยัน: คนที่เลือก = ออกจากสนามกลับคิว · คนที่ไม่เลือก = ค้างเล่นต่อรอบหน้า */
function finDone(ci){
  const c=S.courts[ci],n=Date.now(),out=c.out||[];
  c.p.forEach(id=>{
    if(!id)return;
    const p=P(id);if(!p)return;
    p.games++;
    if(out.includes(id)){p.st='w';p.since=n}
    else p.st='p';
  });
  c.p=c.p.map(id=>out.includes(id)?null:id);
  c.fin=false;c.out=[];
  c.t=filled(c)===4?n:0;
  save();render();
}

/* ===== คู่ประจำ ===== */
function link(a,b){P(a).pair=b;P(b).pair=a;save();render()}
function unlink(id){const p=P(id),q=P(p.pair);p.pair=null;if(q)q.pair=null;save();render()}

/* ===== เพิ่ม / ลบ สนาม ===== */
function addCourt(){S.courts.push({p:[],t:0});save();render()}
function delCourt(i){
  if(S.courts.length<2||filled(S.courts[i]))return;
  if(confirm('ลบสนาม '+(i+1)+'?')){S.courts.splice(i,1);save();render()}
}

/* ===== ล้างข้อมูลทั้งหมด ===== */
function reset(){if(confirm('ล้างข้อมูลทั้งหมด?')){S=empty();save();render()}}
