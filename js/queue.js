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
  const p={id:S.id++,name,st:'w',since:Date.now(),games:0,waited:0,pair:null,cs:0};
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
  S.players.forEach(p=>{p.since=n;p.cs=0});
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

/* ===== กฎจำนวนเซตและหมวดการเล่น ===== */
function setSets(v){cfg().sets=Math.min(9,Math.max(1,+v||2));save();render()}
function setMode(v){cfg().mode=v==='cap'?'cap':'winner';save();render()}
/* ทีมของผู้เล่นในสนาม: 0 = ทีม A (ช่อง 0,1) · 1 = ทีม B (ช่อง 2,3) */
const sideOf=(c,id)=>c.p.indexOf(id)<2?0:1;
/* true = เล่นครบโควตาเซตแล้วและหมวดการเล่นบังคับ → ออกทันที เลือกอยู่ต่อไม่ได้
   · หมวด 'cap'    : ทุกคู่รวมทีมชนะ ครบ N เซต = ออก
   · หมวด 'winner' : ทีมชนะเลือกเล่นต่อได้เรื่อยๆ ทีมอื่นครบ N เซต = ออก */
function locked(c,id){
  const p=P(id);if(!p)return false;
  if((p.cs||0)+1<lim())return false;
  return mode()==='cap'||c.w!==sideOf(c,id);
}

function assign(ci){
  const c=S.courts[ci],d=need(c),n=Date.now();
  if(!d||!sel().length)return;
  /* จัดกลุ่มคนที่เลือก (คู่ที่จับไว้ไม่ถูกแยกจากกัน · กลุ่มใหญ่ก่อน) */
  const groups=[],seen=new Set();
  sel().forEach(id=>{
    if(seen.has(id))return;
    seen.add(id);
    const p=P(id),qid=p.pair&&sel().includes(p.pair)?p.pair:null;
    if(qid){seen.add(qid);groups.push([id,qid])}else groups.push([id]);
  });
  groups.sort((a,b)=>b.length-a.length);
  const ids=[];
  groups.forEach(g=>{if(ids.length+g.length<=d)ids.push(...g)});           /* เติมด้วยกลุ่มที่พอลงได้ */
  groups.forEach(g=>g.forEach(id=>{if(ids.length<d&&!ids.includes(id))ids.push(id)})); /* ยังขาด → เติมทีละคน */
  const used=new Set(ids);
  ids.forEach(id=>{const p=P(id);if(!p)return;p.waited+=n-p.since;p.st='p';p.cs=0});
  for(let i=0;i<4&&ids.length;i++)if(!c.p[i])c.p[i]=ids.shift(); // เติมเฉพาะช่องว่าง
  c.fin=false;c.out=[];c.w=null;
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

/* กด "จบเกม" → เข้าโหมดเลือกทีมชนะ และว่าใครออก ใครเล่นต่อ */
function done(ci){
  const c=S.courts[ci];
  if(filled(c)!==4)return;
  c.fin=true;
  c.w=null;
  c.out=c.p.slice(); // เริ่มต้น: ทุกคนออก (เหมือนเดิม)
  save();render();
}
/* เลือกทีมชนะ: คู่ชนะเลือกเล่นต่อได้เรื่อยๆ · ทีมอื่นออก (ครบโควตา = ออกทันที) */
function win(ci,s){
  const c=S.courts[ci];
  c.w=c.w===s?null:s;
  c.out=c.w==null?c.p.slice():c.p.filter(id=>id&&c.w!==sideOf(c,id));
  save();render();
}
function tog(ci,id){
  const c=S.courts[ci];
  if(locked(c,id))return; // ครบโควตาเซตแล้ว → ออกทันที เลือกอยู่ต่อไม่ได้
  const o=c.out||[],k=o.indexOf(id);
  if(k<0)o.push(id);else o.splice(k,1);
  save();render();
}
function allOut(ci){S.courts[ci].out=S.courts[ci].p.slice();save();render()}
function noneOut(ci){const c=S.courts[ci];c.out=c.p.filter(id=>id&&locked(c,id));save();render()}

/* ยืนยัน: คนที่เลือก = ออกจากสนามกลับคิว · คนที่ไม่เลือก = ค้างเล่นต่อรอบหน้า
   บังคับเพิ่ม: ครบโควตาเซตและไม่ใช่ทีมชนะ = ออกเสมอ */
function finDone(ci){
  const c=S.courts[ci],n=Date.now(),out=new Set(c.out||[]);
  c.p.forEach(id=>{if(id&&locked(c,id))out.add(id)});
  c.p.forEach(id=>{
    if(!id)return;
    const p=P(id);if(!p)return;
    p.games++;p.cs=(p.cs||0)+1;
    if(out.has(id)){p.st='w';p.since=n;p.cs=0} // ออก = กลับคิว เริ่มนับเซตใหม่
    else p.st='p';
  });
  c.p=c.p.map(id=>out.has(id)?null:id);
  c.fin=false;c.out=[];c.w=null;
  c.t=filled(c)===4?n:0;
  save();render();
}

/* ===== คู่ประจำ ===== */
function link(a,b){P(a).pair=b;P(b).pair=a;save();render()}
function unlink(id){const p=P(id),q=P(p.pair);p.pair=null;if(q)q.pair=null;save();render()}

/* ===== จับคู่ก่อนเริ่มเล่น: แตะผู้เล่น 2 คนที่ยังไม่มีคู่ ===== */
let pk=null;
function pick(id){
  if(pk==null)pk=id;
  else if(pk===id)pk=null;
  else{
    const a=P(pk),b=P(id);
    if(a&&b&&!a.pair&&!b.pair){a.pair=b.id;b.pair=a.id;save()}
    pk=null;
  }
  render();
}

/* ===== เพิ่ม / ลบ สนาม ===== */
function addCourt(){S.courts.push({p:[],t:0});save();render()}
function delCourt(i){
  if(S.courts.length<2||filled(S.courts[i]))return;
  if(confirm('ลบสนาม '+(i+1)+'?')){S.courts.splice(i,1);save();render()}
}

/* ===== ล้างข้อมูลทั้งหมด ===== */
function reset(){if(confirm('ล้างข้อมูลทั้งหมด?')){S=empty();save();render()}}
