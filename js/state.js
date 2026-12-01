/* =========================================================
   state.js — สถานะแอป ข้อมูลตัวอย่าง และตัวช่วยพื้นฐาน
   ========================================================= */

const KEY='badm_v4';

/* สถานะเริ่มต้น (ยังไม่ได้เริ่มจัดคิว) */
function empty(){
  return {phase:'setup',players:[],courts:[{p:[],t:0},{p:[],t:0},{p:[],t:0}],A:[],B:[],id:1};
}

/* ข้อมูลตัวอย่างสำหรับทดลองดูหน้าจอ */
function sample(){
  const n=Date.now(),m=60000;
  const names=['เจมส์','ปลา','นิว','มายด์','เบส','พิม','โต้ง','ฟิล์ม','แจ๊ค','กุ้ง','หมิว','ภพ','ออม','ก้อง','น้ำ','โฟล์ค','เฟิร์น','ติ๊ก','มาร์ค','ข้าว','บัง','จอย','เอ','ปุ้ย'];
  const wt=[12,12,10,10,7,7,5,5,3,2,1,.5];
  const pr={};for(let i=1;i<=20;i+=2){pr[i]=i+1;pr[i+1]=i}
  const players=names.map((name,i)=>({id:i+1,name,st:i<12?'p':'w',since:i<12?n:n-wt[i-12]*m,games:i<12?1+(i%2):1+(i%3),waited:0,pair:pr[i+1]||null,cs:i<12?1:0}));
  const s=empty();
  s.phase='play';
  s.players=players;
  s.courts=[{p:[1,2,3,4],t:n-10*m},{p:[5,6,7,8],t:n-5*m},{p:[9,10,11,12],t:n-2*m}];
  s.id=25;
  return s;
}

/* ===== โหลด / บันทึกข้อมูล ===== */
let S=sample();
try{const r=localStorage.getItem(KEY);if(r)S=JSON.parse(r)}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};

/* ค่าตั้งค่าราคาและกฎการเล่น (เก็บไว้ใน S.cfg) */
const cfg=()=>{const c=S.cfg||(S.cfg={court:1200,sp:45,qty:12});if(c.sets==null)c.sets=2;if(c.mode==null)c.mode='winner';return c};

/* จำนวนเซตที่บังคับให้ออกจากสนาม (ตั้งค่าได้ · ค่าเริ่มต้น 2 เซต) */
const lim=()=>cfg().sets||2;

/* หมวดการเล่น: 'cap' = เล่นครบ N เซตแล้วออกทุกคู่ · 'winner' = ชนะแล้วอยู่ต่อเรื่อยๆ */
const mode=()=>cfg().mode||'winner';

/* ===== ตัวช่วยแปลงค่า ===== */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fm=n=>(Math.round(n*10)/10).toLocaleString('th-TH');
const fmt=ms=>{const s=Math.max(0,Math.floor(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};

/* ===== ตัวช่วยผู้เล่น ===== */
const P=id=>S.players.find(p=>p.id===id);
const nm=id=>esc(P(id)?.name||'?');
const waiting=()=>S.players.filter(p=>p.st==='w').sort((a,b)=>a.since-b.since);
const sel=()=>S.A.concat(S.B);
