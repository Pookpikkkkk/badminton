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
function assign(ci){
  const ids=sel(),n=Date.now();
  if(ids.length!==4)return;
  ids.forEach(id=>{const p=P(id);p.waited+=n-p.since;p.st='p'});
  S.courts[ci]={p:ids,t:n};
  S.A=[];S.B=[];
  save();render();
}
function auto(ci){
  S.A=[];S.B=[];
  units().forEach(u=>{if(sel().length<4)tryAdd(u.map(p=>p.id))});
  assign(ci);
}
function done(ci){
  const n=Date.now();
  S.courts[ci].p.forEach(id=>{const p=P(id);if(p){p.st='w';p.since=n;p.games++}});
  S.courts[ci]={p:[],t:0};
  save();render();
}

/* ===== คู่ประจำ ===== */
function link(a,b){P(a).pair=b;P(b).pair=a;save();render()}
function unlink(id){const p=P(id),q=P(p.pair);p.pair=null;if(q)q.pair=null;save();render()}

/* ===== เพิ่ม / ลบ สนาม ===== */
function addCourt(){S.courts.push({p:[],t:0});save();render()}
function delCourt(i){
  if(S.courts.length<2||S.courts[i].p.length)return;
  if(confirm('ลบสนาม '+(i+1)+'?')){S.courts.splice(i,1);save();render()}
}

/* ===== ล้างข้อมูลทั้งหมด ===== */
function reset(){if(confirm('ล้างข้อมูลทั้งหมด?')){S=empty();save();render()}}
