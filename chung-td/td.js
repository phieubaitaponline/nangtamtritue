
/* ================= SCORM (tự nhận 2004 / 1.2) ================= */
var SCORM=(function(){var api=null,ver=null,on=false;
  function chk(w){try{if(w.API_1484_11)return{o:w.API_1484_11,v:'2004'};if(w.API)return{o:w.API,v:'1.2'};}catch(e){}return null;}
  function find(w,d){d=d||0;if(!w||d>10)return null;var f=chk(w);if(f)return f;try{if(w.parent&&w.parent!==w){f=find(w.parent,d+1);if(f)return f;}}catch(e){}
    if(d===0){try{if(w.opener&&w.opener!==w){f=find(w.opener,1);if(f)return f;}}catch(e){}}return null;}
  function init(){var f=find(window);if(!f)return false;api=f.o;ver=f.v;try{var r=ver==='2004'?api.Initialize(''):api.LMSInitialize('');on=(r===true||r==='true');}catch(e){}return on;}
  function get(k2004,k12){if(!on)return '';try{return ver==='2004'?api.GetValue(k2004):api.LMSGetValue(k12);}catch(e){return '';}}
  function iso(s){return 'PT'+Math.floor(s/3600)+'H'+Math.floor(s%3600/60)+'M'+(s%60)+'S';}
  function hms(s){var p=n=>(n<10?'0':'')+n;return p(Math.floor(s/3600))+':'+p(Math.floor(s%3600/60))+':'+p(s%60);}
  function report(score,max,el,note){if(!on)return false;var sc=score/max;
    try{if(ver==='2004'){api.SetValue('cmi.score.raw',String(score));api.SetValue('cmi.score.min','0');api.SetValue('cmi.score.max',String(max));
        api.SetValue('cmi.score.scaled',sc.toFixed(4));api.SetValue('cmi.session_time',iso(el));api.SetValue('cmi.completion_status','completed');
        api.SetValue('cmi.success_status',sc>=0.5?'passed':'failed');if(note)api.SetValue('cmi.comments_from_learner.0.comment',note);api.Commit('');}
      else{api.LMSSetValue('cmi.core.score.raw',String(score));api.LMSSetValue('cmi.core.score.min','0');api.LMSSetValue('cmi.core.score.max',String(max));
        api.LMSSetValue('cmi.core.session_time',hms(el));api.LMSSetValue('cmi.core.lesson_status',sc>=0.5?'passed':'failed');if(note)api.LMSSetValue('cmi.comments',note);api.LMSCommit('');}
      return true;}catch(e){return false;}}
  function finish(exit){if(!on)return;try{if(ver==='2004'){api.SetValue('cmi.exit','normal'); if(exit)api.SetValue('adl.nav.request','exitAll'); api.Commit(''); api.Terminate('');}
      else{api.LMSSetValue('cmi.core.exit',''); api.LMSCommit(''); api.LMSFinish('');}}catch(e){}on=false;}
  return{init:init,get:get,report:report,finish:finish};})();

/* ================= DỮ LIỆU: QUIZ_DATA dựng đúng theo các khối [DỮ LIỆU] của kịch bản (mã hoá base64) ================= */
const QUIZ_POOL=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(DE.d),c=>c.charCodeAt(0))));
let QUIZ_DATA=QUIZ_POOL.map(p=>p[0]), PICKS=QUIZ_POOL.map(()=>0);
const app=document.getElementById('app');
/* Nội dung phụ lấy từ kịch bản: tên dạng bài, alt ảnh (không lộ đáp án), bảng gợi ý ôn tập, xếp loại */
const TYPE_LABEL={"mcq": "Trắc nghiệm chọn 1 đáp án", "multi-select": "Chọn nhiều đáp án", "number-fill": "Điền vào ô trống", "truefalse-grid": "Chọn Đúng / Sai", "dropdown": "Chọn trong ô thả xuống", "drag-fill": "Kéo thẻ vào chỗ trống", "drag-categorise": "Kéo thẻ phân loại", "sentence-order": "Sắp xếp thứ tự", "match-lines": "Nối hai cột", "tick-grid": "Bảng tích", "pick-words": "Bấm chọn", "odd-one-out": "Tìm thẻ lạc nhóm", "image-mcq": "Chọn hình đúng", "bai-giai": "Hoàn thành bài giải"};
const ALT={};
const SKILL_TIP={"lo-gic": "Tư duy logic (Logical Thinking): đọc kĩ dữ kiện, tìm quy luật, thử giả sử.", "tinh": "Tính toán (Arithmetic): nhóm thừa số chung, ghép cặp, đếm số số hạng.", "so-hoc": "Lý thuyết số (Number Theory): dấu hiệu chia hết, chữ số, phép toán mới.", "hinh": "Hình học (Geometry): đếm có thứ tự, tránh đếm trùng.", "dem": "Tổ hợp (Combinatorics): chia trường hợp, xét trường hợp xấu nhất."};
const PART_NAME={"nhan-biet": "Nhận biết", "thong-hieu": "Thông hiểu", "van-dung": "Vận dụng"};
const NUM_NOTE="Em gõ số vào ô, viết liền hay có dấu cách giữa các lớp đều được.";
const WIDE={includes:()=>true};
const TTS={};
const N=QUIZ_DATA.length, L='ABCDEF';

/* ================= TRẠNG THÁI ================= */
let phase='intro', cur=0, view=0, S=[], t0=0, reported=false, picked=null, usedSec=0;
function blank(q){return {v:initV(q),att:0,status:null,marks:{},hint:false,plays:0,msg:''};}
function initV(q){switch(q.type){case 'bai-giai':return {xep:q.cards.map(()=>[]),o:{},dv:{}};case 'dien-hinh':return {o:{},dv:{}};case 'multi-select':return [];case 'dropdown':return q.lines?Array(q.lines.length).fill(null):null;case 'number-fill':return Array(q.boxes).fill('');case 'letter-build':return Array(q.answer.length-q.given_prefix.length).fill(null);
  case 'sentence-order':case 'rank-order':return Array(q.answer.length).fill(null);case 'drag-categorise':case 'drag-fill':case 'truefalse-grid':case 'error-fix-grid':return {};default:return null;}}
const locked=i=>S[i].status!==null;
const cardText=c=>typeof c==='string'?c:c.word;
const escRaw=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
/* token toán trong dữ liệu: ⟦f:tử|mẫu⟧ phân số · ⟦sup:x⟧ mũ · ⟦sub:x⟧ chỉ số · ⟦rad:x⟧ căn bậc hai */
function mathHTML(h){ const re=/⟦(f|sup|sub|rad|ngang):([^⟦⟧]*)⟧/; let m, g=0;
  while((m=h.match(re))&&g++<200){ let r; const b=m[2];
    if(m[1]==='f'){const k=b.indexOf('|'); r=`<span class="frac"><span class="fn">${b.slice(0,k)}</span><span class="fd">${b.slice(k+1)}</span></span>`;}
    else if(m[1]==='ngang') r=`<span class="ngang">${b}</span>`; else if(m[1]==='sup') r=`<sup>${b}</sup>`; else if(m[1]==='sub') r=`<sub>${b}</sub>`;
    else r=`<span class="sqrt">√<span class="rad">${b}</span></span>`;
    h=h.slice(0,m.index)+r+h.slice(m.index+m[0].length);} return h; }
const SUPMAP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','n':'ⁿ','m':'ᵐ','k':'ᵏ','+':'⁺','-':'⁻','−':'⁻'};
function mathText(t){ let s=String(t==null?'':t), m, g=0; const re=/⟦(f|sup|sub|rad|ngang):([^⟦⟧]*)⟧/;
  while((m=s.match(re))&&g++<200){ const b=m[2]; let r;
    if(m[1]==='f'){const k=b.indexOf('|'); r=b.slice(0,k)+'/'+b.slice(k+1);}
    else if(m[1]==='ngang') r=b; else if(m[1]==='sup') r=[...b].map(c=>SUPMAP[c]||c).join(''); else if(m[1]==='sub') r='_'+b; else r='√('+b+')';
    s=s.slice(0,m.index)+r+s.slice(m.index+m[0].length);} return s; }
const esc=s=>mathHTML(escRaw(s));        // nội dung hiển thị
const escA=s=>escRaw(mathText(s));        // giá trị thuộc tính (alt, aria-label, value)
function ul(word,part,cls){const k=word.indexOf(part);if(k<0)return esc(word);return esc(word.slice(0,k))+`<u${cls?` class="${cls}"`:''}><b>${esc(part)}</b></u>`+esc(word.slice(k+part.length));}
function cardHTML(c){return typeof c==='string'?esc(c):ul(c.word,c.underline);}
function blanks(s){return s.split(/_{2,}/);}
/* ô select hiện nguyên văn phương án, bỏ tiền tố A. B) (C) nếu dữ liệu còn ghi */
const stripKey=t=>String(t==null?'':t).replace(/^\s*\(?([A-Ha-h])\)?[.):]\s+/,'');
const ddText=o=>stripKey(o.text!=null?o.text:o.word);
const ddTextById=(q,id)=>{const o=q.options.find(x=>x.id===id);return o?ddText(o):id;};

/* ================= CHẤM ================= */
function blanksAnswer(q){return q.answer;} // mảng theo thứ tự ô trống
const normNum=x=>{ let s=mathText(x).replace(/[\s\u00a0'’]/g,'').replace(/[−–—]/g,'-').toLowerCase();
  if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s=s.replace(/\./g,'');   // 1.500.000 → dấu chấm phân cách nghìn
  s=s.replace(/\./g,',');                                               // 3.25 → 3,25
  if(/^-?\d+,\d+$/.test(s)) s=s.replace(/0+$/,'').replace(/,$/,'');      // 12,50 = 12,5
  if(/^-?0\d/.test(s)) s=s.replace(/^(-?)0+(?=\d)/,'$1');                // 007 = 7
  return s; };
const fmtNum=x=>String(x).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const rongO=x=>{const n=String(x||'').length; return n>6?`min-width:calc(${n}ch + 30px)`:'';};   /* số dài: ô tự rộng ra */
const cauXep=(c,x)=>x.map(j=>c.manh[j]).join(' ');
/* chấm bài giải: ghép các ô chữ thành câu rồi so với lời giải đúng; phép tính chấp nhận đổi chỗ thừa số / số hạng */
function chamBG(q,v){ const r={xep:[],o:{},dv:{}}, eq=(a,b)=>normNum(a||'')!==''&&normNum(a||'')===normNum(b);
  if(q.type==='dien-hinh'){ q.answer.forEach((a,k)=>{r.o['h'+k]=eq(v.o['h'+k],a); if(q.ansu)r.dv['h'+k]=v.dv['h'+k]===q.ansu[k];}); return r; }
  r.xep=q.cards.map((c,ci)=>c.dung.includes(cauXep(c,v.xep[ci])));
  q.cards.forEach((c,ci)=>{ const n=c.vals.length-1, em=c.vals.map((_,j)=>v.o['c'+ci+'_'+j]);
    const h2=a=>a.reduce((s,x,j)=>s+(eq(em[j],x)?1:0),0), al=c.alts.slice().sort((a,b)=>h2(b)-h2(a))[0];
    al.forEach((x,j)=>{r.o['c'+ci+'_'+j]=eq(em[j],x);}); r.o['c'+ci+'_'+n]=eq(em[n],c.vals[n]); r.dv['c'+ci]=v.dv['c'+ci]===c.u; });
  r.o.ds=eq(v.o.ds,q.ds.o); r.dv.ds=v.dv.ds===q.ds.u; return r; }
function cellResults(q,v){ // true/false cho từng ô; dùng cho câu nhiều ô
  switch(q.type){case 'bai-giai':case 'dien-hinh':{const r=chamBG(q,v);return [...r.xep,...Object.values(r.o),...Object.values(r.dv)];}
    
    case 'number-fill':return q.answer.map((a,i)=>normNum(v[i])!==''&&normNum(v[i])===normNum(a));
    case 'drag-categorise':{const tg={};q.targets.forEach((t,ti)=>q.answer[t].forEach(w=>tg[w]=ti));return q.cards.map((c,ci)=>v[ci]!=null&&tg[cardText(c)]===v[ci]);}
    case 'drag-fill':return q.answer.map((w,i)=>v[i]!=null&&q.cards[v[i]]===w);
    case 'letter-build':{const tail=q.answer.slice(q.given_prefix.length);return v.map((li,i)=>li!=null&&q.letters[li]===tail[i]);}
    case 'sentence-order':case 'rank-order':return v.map((ci,i)=>ci!=null&&q.cards[ci]===q.answer[i]);
    case 'dropdown':return q.answer.map((a,k)=>v[k]===a);
    case 'truefalse-grid':return q.rows.map((r,i)=>v[i]===r.answer);
    case 'error-fix-grid':return q.rows.map((r,i)=>{const x=v[i];if(!x)return false;const c=q.cards[x.c];if(c!==r.answer)return false;return r.wrong_word==null?true:(x.w!=null&&rowWords(r)[x.w].clean===r.wrong_word);});
  }return null;
}
function isCorrect(q,v){
  switch(q.type){
    case 'multi-select':return v.length===q.answer.length&&q.answer.every(a=>v.includes(a));
    case 'dropdown':return q.lines?cellResults(q,v).every(Boolean):(v!=null&&q.answer.includes(v));
    case 'mcq':case 'image-mcq':case 'audio-mcq':case 'audio-click-word':return v!=null&&q.answer.includes(v);
    default:return cellResults(q,v).every(Boolean);
  }
}
function missing(q,v){
  switch(q.type){case 'bai-giai':if(q.cards.some((c,ci)=>v.xep[ci].length<c.so))return 'Có lời giải còn thiếu ô chữ. Em xếp thêm nhé.';
    case 'dien-hinh':{const r=chamBG(q,v); return Object.keys(r.o).some(k=>normNum(v.o[k]||'')==='')?'Em hãy điền đủ các ô trống nhé.':Object.keys(r.dv).some(k=>!v.dv[k])?'Em hãy chọn đủ đơn vị đo nhé.':'';}
    
    case 'dropdown':return q.lines?(v.every(x=>x)?'':'Em hãy chọn đủ các ô nhé.'):(v==null?'Em hãy chọn một đáp án trước nhé.':'');
    case 'mcq':case 'image-mcq':case 'audio-mcq':case 'audio-click-word':return v==null?'Em hãy chọn một đáp án trước nhé.':'';
    case 'multi-select':return v.length?'':'Em hãy chọn ít nhất một đáp án nhé.';
    case 'number-fill':return v.every(x=>normNum(x)!=='')?'':'Em hãy điền đủ các ô trống nhé.';
    case 'letter-build':return v.includes(null)?'Em hãy điền đủ các ô chữ nhé.':'';
    case 'sentence-order':case 'rank-order':return v.includes(null)?'Em hãy xếp hết các thẻ vào chỗ nhé.':'';
    case 'drag-fill':return q.answer.every((_,i)=>v[i]!=null)?'':'Em hãy điền đủ các chỗ trống nhé.';
    case 'drag-categorise':return q.cards.every((_,i)=>v[i]!=null)?'':'Em hãy kéo hết các thẻ vào ô nhé.';
    case 'truefalse-grid':return q.rows.every((_,i)=>v[i]!=null)?'':'Em hãy chọn ✓ hoặc ✗ cho tất cả các câu nhé.';
    case 'error-fix-grid':return q.rows.every((_,i)=>v[i])?'':'Em hãy xử lí đủ tất cả các câu nhé.';
  }return '';
}
function answerText(q){
  switch(q.type){case 'bai-giai':return q.ds.o+' '+q.ds.u;
    case 'dien-hinh':return q.hinh.map((x,k)=>x.ten+': '+q.answer[k]+' '+(q.ansu?q.ansu[k]:'cm²')).join(' · ');
    
    case 'image-mcq':return 'Hình '+q.answer[0];
    case 'number-fill':return q.answer.map((a,i)=>(q.answer.length>1?'Ô '+(i+1)+': ':'')+a).join(' · ');
    case 'dropdown':return q.lines?q.answer.map((a,k)=>(k+1)+') '+ddTextById(q,a)).join(' · '):q.answer.map(a=>ddTextById(q,a)).join(', ');
    case 'mcq':case 'audio-mcq':return q.answer.map(a=>{const o=q.options.find(x=>x.id===a);return a+'. '+(o.text||o.word);}).join(', ');
    case 'audio-click-word':return q.answer.map(a=>q.clickable.find(x=>x.id===a).word).join(', ');
    case 'multi-select':return q.answer.map(a=>a+'. '+q.options.find(x=>x.id===a).text).join(' · ');
    case 'drag-categorise':return q.targets.map(t=>t+' → '+q.answer[t].join(', ')).join(' · ');
    case 'drag-fill':return q.answer.map((w,i)=>(q.answer.length>1?'('+(i+1)+') ':'')+w).join(' · ');
    case 'letter-build':return q.answer;
    case 'sentence-order':return q.answer.join(' ')+'.';
    case 'rank-order':return q.answer.join(' – ');
    case 'truefalse-grid':return q.rows.map((r,i)=>(i+1)+' '+(r.answer?'✓':'✗')).join(' · ');
    case 'error-fix-grid':return q.rows.map((r,i)=>(i+1)+'. '+(r.wrong_word?r.wrong_word+' → '+r.answer:'No mistake')).join(' · ');
  }return '';
}
function points(i){const s=S[i];return s.status==='ok1'?QUIZ_DATA[i].points_first:s.status==='ok2'?QUIZ_DATA[i].points_second:0;}

/* ================= ẢNH: file cùng thư mục; chưa có file → khung chèn ảnh ================= */
const MISSING=new Set();
function media(file,cls,alt,label){
  const ph=`<div class="slotbox"${MISSING.has(file)?'':' style="display:none"'}><span class="ic">🖼️</span>${label?'<b>'+label+'</b>':''}Khung chèn ảnh<br>${file}</div>`;
  const img=MISSING.has(file)?'':`<img src="${file}" alt="${escA(alt||'')}" onerror="imgMiss(this,'${file}')">`;
  return `<div class="media ${cls}">${img}${ph}</div>`;
}
document.addEventListener('click',e=>{ const z=document.querySelector('.zoom'); if(z){z.remove();return;}
  const im=e.target.closest('.media img'); if(!im)return; const d=document.createElement('div'); d.className='zoom'; d.setAttribute('role','dialog');
  d.innerHTML=`<img src="${im.getAttribute('src')}" alt="${escA(im.getAttribute('alt')||'')}">`; document.body.appendChild(d); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){const z=document.querySelector('.zoom'); if(z)z.remove();} });
function imgMiss(el,f){MISSING.add(f);const b=el.parentElement.querySelector('.slotbox');el.remove();if(b)b.style.display='flex';}
/* === VÁ GĐ2 12/11/2026 === */
function gonOpts(q,img,mac){ // đáp án ngắn -> ô gọn, ít dòng
  const n=q.options.length, ngan=q.options.every(o=>String(o.text||'').length<=24&&!/\n/.test(o.text||''));
  if(!ngan||(img&&!WIDE.includes(img))) return `<div class="opts${mac?' '+mac:''}">`;
  const cot=n<=4?n:Math.ceil(n/2); return `<div class="opts gon" style="--cot:${cot}">`; }
function sceneImg(q){return (q.assets.images.length===1)?q.assets.images[0]:null;}

/* ================= DỰNG MÀN HÌNH CÂU HỎI ================= */
function optCls(i,idOrIdx,isSel){ // tô màu phương án chọn một / chọn nhiều
  const q=QUIZ_DATA[i],s=S[i],right=q.answer.includes(idOrIdx);
  if(s.status==='ok1'||s.status==='ok2')return isSel?'ok':'';
  if(s.status==='fail'){if(right)return 'ok';return isSel?'bad':'';}
  if(s.marks[idOrIdx]==='bad')return 'bad';
  return isSel?'sel':'';
}
function audioBar(i){
  const q=QUIZ_DATA[i],s=S[i],src=q.assets.audio[0];if(!src)return '';
  const lim=q.listen_limit, rest=lim?Math.max(0,lim-s.plays):null, dis=lim&&rest===0&&!locked(i);
  return `<div class="audio"><button class="play" data-act="play" ${dis?'disabled':''} aria-label="Phát âm thanh">🔊 ${q.options&&q.options[0]&&q.options[0].clip?'Nghe cả 4 từ':'Nghe'}</button>${lim?`<span class="left" aria-live="polite">${locked(i)?'Đã khoá câu':'Còn '+rest+' lần nghe'}</span>`:''}</div>`;
}
function bankHTML(i,items,usedFn,extraCls){
  const lk=locked(i);let h=`<div class="bank ${extraCls||''}" data-drop="bank">`;let any=false;
  items.forEach((c,ci)=>{if(usedFn(ci))return;any=true;
    h+=`<button class="card ${extraCls==='letters'?'letter':''} ${picked===ci?'picked':''} ${S[i].marks['c'+ci]?'wrong':''}" data-card="${ci}" ${lk?'disabled':''} aria-pressed="${picked===ci}">${cardHTML(c)}</button>`;});
  if(!any)h+=`<span class="empty">Đã dùng hết thẻ.</span>`;
  return h+'</div>';
}
function body(i){
  const q=QUIZ_DATA[i],s=S[i],v=s.v,lk=locked(i),fin=s.status==='fail',res=(fin||s.status)?cellResults(q,v):null,okAll=s.status==='ok1'||s.status==='ok2';
  const slotCls=k=>{if(okAll)return 'ok';if(fin&&res)return res[k]?'ok':'wrong';return s.marks['s'+k]?'wrong':'';};
  let h='';
  /* dạng không tự dựng ảnh (điền số, select nhiều dòng, kéo thả nhiều dòng) → vẽ ảnh ở đầu */
  const selfImg=!((q.type==='dropdown'&&q.lines)||(q.type==='drag-fill'&&q.sentences&&!q.images_per_sentence&&q.assets.images.length!==1));
  if((!selfImg||q.assets.images.length>1)&&q.assets.images.length)
    h+=`<div class="imgrow">`+q.assets.images.map(f=>media(f,'scene',ALT[f]||'Hình minh hoạ')).join('')+`</div>`;
  switch(q.type){case 'bai-giai':case 'dien-hinh':{
    const R=res?chamBG(q,v):null, kq=(nh,k)=>okAll?'ok':fin?(R[nh][k]?'ok':'bad'):(s.marks[nh+k]?'bad':'');
    const o=(k,nho)=>`<input class="numin ov ${nho||''} ${kq('o',k)}" data-o="${k}" type="text" inputmode="decimal" autocomplete="off" value="${escA(v.o[k]||'')}" style="${rongO(v.o[k])}" ${lk?'disabled':''} aria-label="Ô điền số">`;
    const dv=k=>`<button type="button" class="dd dvi ${kq('dv',k)}${!v.dv[k]&&!lk?' pick':''}" data-act="dd" data-k="u:${k}" ${lk?'disabled':''} aria-haspopup="listbox" aria-expanded="false" aria-label="Đơn vị đo${v.dv[k]?': '+escA(v.dv[k]):''}">${v.dv[k]?esc(v.dv[k]):'đơn vị'}</button>`;
    const pt=(m,k,nho)=>esc(m).replace('({u})','<span class="nw">({u})</span>').replace(/\(\{0\}/,'<span class="nw">({0}</span>').replace(/\{1\}\)/,'<span class="nw">{1})</span>').replace(/\{(\d)\}/g,(_,j)=>o(q.type==='bai-giai'?k+'_'+j:k,nho)).replace('{u}',()=>dv(k));
    if(q.type==='dien-hinh'){ h+=`<div class="hinhs">`+q.hinh.map((x,k)=>`<div class="hinh1">${media(x.img,'hv',ALT[x.img])}<b>${esc(x.ten)}</b><div class="ptl">${pt(x.pt,'h'+k)}</div></div>`).join('')+`</div>`; }
    else { h+=`<div class="stem">${esc(q.stem)}</div>`; {const img=sceneImg(q); if(img) h+=media(img,'scene',ALT[img]);}
      if(!Array.isArray(v.xep[0])) v.xep=q.cards.map(()=>[]);   /* lượt làm dở từ bản phiếu trước */
      const mh=(ci,j,tha)=>`<button class="card manh" data-manh="${ci}_${j}" ${tha?'data-tha="1"':''} ${lk?'disabled':''}>${esc(q.cards[ci].manh[j])}</button>`;
      h+=`<div class="bg"><div class="bg-t">Bài giải</div>`+q.orders[0].map((ci,k)=>{ const c=q.cards[ci], x=v.xep[ci], con=c.manh.map((_,j)=>j).filter(j=>!x.includes(j));
        return `<div class="bg-b"><div class="hang ${okAll?'ok':fin?(R.xep[ci]?'ok':'wrong'):(s.marks['s'+ci]?'wrong':'')}" data-hang="${ci}" aria-label="Lời giải ${k+1}">${x.map(j=>mh(ci,j,1)).join('')||`<span class="moi">Xếp lời giải ${k+1} vào đây</span>`}</div>`
        +(con.length&&!lk?`<div class="kho">${con.map(j=>mh(ci,j)).join('')}</div>`:'')+`<div class="ptl">${pt(c.pt,'c'+ci,'nho')}</div></div>`;}).join('')
        +`<div class="bg-ds"><b>Đáp số:</b> ${o('ds')}${dv('ds')}</div></div>`;
      if(!lk) h+=`<p class="note">Kéo (hoặc bấm) các ô chữ để xếp thành câu lời giải; có ô thừa không dùng đến. Kéo ô đã xếp để đổi chỗ, bấm vào ô đó để lấy ra. Số thập phân dùng dấu phẩy.</p>`; }
    break;}
  
  case 'image-mcq':{
    const opts=`<div class="opts ${q.clues?'g2':'g4'}">`+q.options.map(o=>`<button class="opt pic ${optCls(i,o.id,v===o.id)}" data-act="pick" data-id="${o.id}" ${lk?'disabled':''} aria-label="Hình ${o.id}"><span class="key">${o.id}</span>${media(o.img,'opt','Hình '+o.id,o.id)}</button>`).join('')+'</div>';
    if(q.clues) h+=`<div class="row-flex"><div class="clues">${q.clues.map((c,k)=>`<div class="clue"><b>${k+1}.</b>${esc(c)}</div>`).join('')}</div><div style="flex:1 1 0">${opts}</div></div>`;
    else h+=`<div class="stem">${esc(q.stem)}</div>`+opts;
    break;}
  case 'mcq':{const img=sceneImg(q);
    const w=`<div class="stem">${esc(q.stem).replace(/_{2,}/,'<span class="gap"></span>')}</div>`+gonOpts(q,img,'')+q.options.map(o=>`<button class="opt ${optCls(i,o.id,v===o.id)}" data-act="pick" data-id="${o.id}" ${lk?'disabled':''}><span class="key">${o.id}</span>${o.h?`<img class="oh" src="${o.h}" alt="${escA(o.text)}">`:`<span>${esc(o.text)}</span>`}</button>`).join('')+'</div>';
    h+=img?(WIDE.includes(img)?media(img,'scene wide',ALT[img])+w:`<div class="split">${media(img,'side',ALT[img])}<div class="work">${w}</div></div>`):w; break;}
  case 'audio-mcq':{const img=sceneImg(q);
    h+=audioBar(i);
    if(q.options[0].word){
      if(img) h+=media(img,'scene',ALT[img]);
      h+=`<div class="opts g4">`+q.options.map(o=>`<div style="position:relative"><button class="opt word ${optCls(i,o.id,v===o.id)}" data-act="pick" data-id="${o.id}" ${lk?'disabled':''}><span class="key">${o.id}</span><span class="w">${q.no===7?ul(o.word,o.underline,'hl'):ul(o.word,o.underline)}</span></button>${o.clip?`<button class="mini" data-act="clip" data-id="${o.id}" aria-label="Nghe riêng từ ${esc(o.word)}">🔊</button>`:''}</div>`).join('')+'</div>';
    } else {
      if(img) h+=media(img,'scene',ALT[img]);
      h+=`<div class="opts long">`+q.options.map(o=>`<button class="opt ${optCls(i,o.id,v===o.id)}" data-act="pick" data-id="${o.id}" ${lk?'disabled':''}><span class="key">${o.id}</span><span>${esc(o.text)}</span></button>`).join('')+'</div>';
    } break;}
  case 'audio-click-word':{const img=sceneImg(q);
    h+=audioBar(i)+(img?media(img,'scene',ALT[img]):'');
    let sent=esc(q.sentence);
    q.clickable.forEach(c=>{sent=sent.replace(new RegExp('\\b'+c.word+'\\b'),`@@${c.id}@@`);});
    q.clickable.forEach(c=>{sent=sent.replace(`@@${c.id}@@`,`<button class="cw ${optCls(i,c.id,v===c.id)}" data-act="pick" data-id="${c.id}" ${lk?'disabled':''}>${ul(c.word,c.underline)}</button>`);});
    h+=`<div class="sent">${sent}</div>`; if(!lk)h+=`<p class="note">Bấm trực tiếp vào từ trong câu.</p>`; break;}
  case 'multi-select':{const img=sceneImg(q);
    const w=`<div class="stem">${esc(q.stem).replace(/_{2,}/,'<span class="gap"></span>')}</div><p class="note" style="margin:-8px 0 12px">Chọn tất cả các đáp án đúng</p>`+gonOpts(q,img,'g2')+
      q.options.map(o=>{const sel=v.includes(o.id);return `<button class="opt ${optCls(i,o.id,sel)}" data-act="toggle" data-id="${o.id}" ${lk?'disabled':''} role="checkbox" aria-checked="${sel}"><span class="key">${sel?'✓':o.id}</span><span>${esc(o.text)}</span></button>`;}).join('')+'</div>';
    h+=img?(WIDE.includes(img)?media(img,'scene wide',ALT[img])+w:`<div class="split">${media(img,'side',ALT[img])}<div class="work">${w}</div></div>`):w; break;}
  case 'dropdown':{const img=sceneImg(q);
    const sel=k=>{const val=(k==null?v:v[k]), kk=(k==null?'':k);
      const cls=okAll?'ok':(fin?((k==null||!res)?'bad':(res[k]?'ok':'bad')):(s.marks['dd'+kk]?'bad':''));
      const pick=(val==null&&!lk)?' pick':'';
      return `<button type="button" class="dd ${cls}${pick}" data-act="dd" data-k="${kk}" ${lk?'disabled':''} aria-haspopup="listbox" aria-expanded="false" aria-label="Chọn đáp án${k==null?'':' dòng '+(k+1)}${val==null?'':': '+escA(ddTextById(q,val))}">${val==null?'— chọn —':esc(ddTextById(q,val))}</button>`;};
    if(q.lines){ // nhiều ô select, mỗi dòng một ô
      h+=(q.stem?`<div class="stem">${esc(q.stem)}</div>`:'')+`<div class="stem">`+q.lines.map((ln,k)=>{const p=ln.split(/_{2,}/);
        return `<span class="ddline">${esc(p[0])}${sel(k)}${esc(p[1]||'')}</span>`;}).join('')+`</div>`;
    } else {
      const parts=q.stem.split(/_{2,}/);
      h+=(img?media(img,'scene',ALT[img]):'')+`<div class="ddsolo">${sel(null)}</div>`;
    } break;}
  case 'number-fill':{
    const inp=k=>`<input class="numin${String(q.answer[k]||'').length>=9?' dai':''} ${okAll?'ok':fin?(res[k]?'ok':'bad'):(s.marks['b'+k]?'bad':'')}" data-box="${k}" type="text" inputmode="${q.inputmode||'numeric'}" autocomplete="off" value="${escA(v[k]||'')}" ${lk?'disabled':''} aria-label="Ô trống ${k+1}">`;
    {const img=sceneImg(q); if(img) h+=media(img,'scene',ALT[img]);}
    h+=`<div class="stem">${esc(q.prompt)}</div>`;
    if(q.template){let n=0; const t=q.template.replace(/_{3,}/g,()=>'\u0001'+(n++)+'\u0002');
      const html=esc(t).replace(/\u0001(\d+)\u0002/g,(_,k)=>inp(+k))
        .replace(/⟪(\d+)⟫/g,(_,k)=>`<span class="boxref ${v[+k]?'':'empty'}" data-ref="${k}">${v[+k]?escRaw(v[+k]):'ô '+(+k+1)}</span>`);
      h+=`<div class="fillwrap">`+html.split('\n').map(l=>`<div class="fillline">${l}</div>`).join('')+`</div>`;}
    else h+=`<div class="boxrow">`+v.map((_,k)=>`<label class="boxlab">${q.boxes>1?'<span>Ô '+(k+1)+'</span>':''}${inp(k)}</label>`).join('')+`</div>`;
    if(!lk&&NUM_NOTE)h+=`<p class="note">${NUM_NOTE}</p>`;
    break;}
  case 'truefalse-grid':{const img=sceneImg(q);
    h+=(img?media(img,'scene',ALT[img]):'')+(q.stem?`<div class="stem">${esc(q.stem)}</div>`:'')+`<table class="tf"><tr><th>Câu</th><th>✓ Đúng</th><th>✗ Sai</th></tr>`+q.rows.map((r,k)=>{
      const b=(val,sym)=>{let c=v[k]===val?'sel':'';if(okAll&&v[k]===val)c='ok';else if(fin){if(r.answer===val)c='ok';else if(v[k]===val)c='bad';}
        return `<button class="tfb ${c}" data-act="tf" data-k="${k}" data-v="${val}" ${lk?'disabled':''} aria-label="${sym==='✓'?'Đúng':'Sai'}" aria-pressed="${v[k]===val}">${sym}</button>`;};
      return `<tr class="${s.marks['r'+k]?'wrong':''}"><td>${esc(r.text)}</td><td class="c">${b(true,'✓')}</td><td class="c">${b(false,'✗')}</td></tr>`;}).join('')+'</table>'; break;}
  case 'letter-build':{const img=sceneImg(q);
    const w=`<div class="stem">${esc(q.stem.replace(q.given_prefix+'______','@@')).replace('@@','<span class="gap" style="min-width:60px"></span>')}</div>`+
      `<div class="tray locked-none" style="gap:8px"><span class="slot letter given">${q.given_prefix}</span>`+v.map((li,k)=>`<button class="slot letter ${li!=null?'filled':''} ${slotCls(k)}" data-drop="s${k}" ${lk?'disabled':''} aria-label="Ô chữ ${k+2}">${li!=null?q.letters[li]:''}</button>`).join('')+`</div>`+
      bankHTML(i,q.letters,ci=>v.includes(ci),'letters')+(lk?'':`<p class="note">Bấm chữ cái để đưa vào ô trống tiếp theo; bấm vào ô chữ để trả chữ về băng.</p>`);
    h+=img?`<div class="split rev">${media(img,'side',ALT[img])}<div class="work">${w}</div></div>`:w; break;}
  case 'drag-fill':{
    const used=ci=>Object.values(v).includes(ci);
    const slot=(k,day)=>`<button class="slot${day?' day':''} ${v[k]!=null?'filled':''} ${v[k]!=null&&!lk?'movable':''} ${slotCls(k)}" data-drop="s${k}" ${v[k]!=null&&!lk?'data-from="'+v[k]+'"':''} ${lk?'disabled':''} aria-label="Chỗ trống ${k+1}">${v[k]!=null?esc(q.cards[v[k]]):'&nbsp;'}</button>`;
    if(q.stem) h+=`<div class="stem">${esc(q.stem)}</div>`;
    if(q.sentences){
      const img1=(!q.images_per_sentence&&q.assets.images.length===1)?q.assets.images[0]:null;
      const linesH=`<div class="lines">`+q.sentences.map((sn,k)=>{const p=blanks(sn);const im=q.images_per_sentence?media(q.images_per_sentence[k],'line',ALT[q.images_per_sentence[k]]):'';
        const day=!p[0].trim()&&!(p[1]||'').trim();
        return `<div class="line">${im}<span class="txt${day?' day':''}">${k+1}. ${esc(p[0])}${slot(k,day)}${esc(p[1]||'')}</span></div>`;}).join('')+`</div>`;
      h+=(img1?`<div class="dfsplit"><div>${media(img1,'dfimg',ALT[img1])}<p class="note dfzoom">Bấm vào hình để xem to hơn.</p></div>${linesH}</div>`:linesH+`<div style="height:16px"></div>`)+bankHTML(i,q.cards,used);
    } else {const img=sceneImg(q);let k=0;
      const p=blanks(q.sentence);
      h+=(img?media(img,'scene',ALT[img]):'')+`<div class="stem">`+p.map((seg,j)=>esc(seg)+(j<p.length-1?slot(k++):'')).join('')+`</div>`+bankHTML(i,q.cards,used);
    }
    if(!lk)h+=`<p class="note">Kéo thẻ thả vào chỗ trống. Muốn đổi, kéo thẻ sang chỗ trống khác hoặc kéo ra ngoài để trả thẻ về.</p>`; break;}
  case 'drag-categorise':{const img=sceneImg(q);
    h+=(img?media(img,'scene',ALT[img]):'')+bankHTML(i,q.cards,ci=>v[ci]!=null);
    h+=`<div class="boxes">`+q.targets.map((t,ti)=>`<div class="box c${ti%4}" data-drop="t${ti}" role="button" tabindex="${lk?-1:0}" aria-label="Ô ${escA(t)}"><h5>${esc(t)}</h5><div class="in">`+
      q.cards.map((c,ci)=>v[ci]===ti?`<button class="card ${okAll?'ok':fin?(res[ci]?'ok':'wrong'):''}" data-placed="${ci}" ${lk?'disabled':''}>${cardHTML(c)}</button>`:'').join('')+`</div></div>`).join('')+'</div>';
    if(fin) h+=''; if(!lk)h+=`<p class="note">Kéo thẻ vào ô, hoặc bấm chọn thẻ rồi bấm vào ô. Bấm thẻ đã thả để lấy ra.</p>`; break;}
  case 'sentence-order':{const img=sceneImg(q);
    h+=(img?media(img,'scene',ALT[img]):'')+`<div class="tray">`+v.map((ci,k)=>`<button class="slot so ${ci!=null?'filled':''} ${slotCls(k)}" data-drop="s${k}" ${lk?'disabled':''} aria-label="Vị trí ${k+1}"><span class="slno">${k+1}</span>${ci!=null?esc(q.cards[ci]):''}</button>`).join('')+`</div>`+bankHTML(i,q.cards,ci=>v.includes(ci));
    if(!lk)h+=`<p class="note">Bấm thẻ để đưa vào vị trí trống tiếp theo, hoặc kéo thẻ vào đúng vị trí. Bấm vào thẻ trên khay để bỏ ra.</p>`; break;}
  case 'rank-order':{const img=sceneImg(q);
    h+=(img?media(img,'scene',ALT[img]):'')+`<div class="row-flex"><div class="ladder" style="flex:1 1 0"><div class="ladder-lbl">▲ Nhiều nhất</div>`+v.map((ci,k)=>`<div class="step"><span class="n">${k+1}</span><button class="slot ${ci!=null?'filled':''} ${slotCls(k)}" data-drop="s${k}" ${lk?'disabled':''} aria-label="Bậc ${k+1}">${ci!=null?esc(q.cards[ci]):''}</button></div>`).join('')+
      `<div class="ladder-lbl">▼ Ít nhất</div></div><div class="side-bank">`+bankHTML(i,q.cards,ci=>v.includes(ci)).replace('class="bank','class="bank" style="border:none;background:none;flex-direction:column;padding:0;margin:0" data-x="')+`</div></div>`;
    if(!lk)h+=`<p class="note">Kéo thẻ vào từng bậc thang, hoặc bấm thẻ để đưa vào bậc trống tiếp theo.</p>`; break;}
  case 'error-fix-grid':{const img=sceneImg(q);const used=Object.values(v).map(x=>x.c);
    h+=(img?media(img,'scene',ALT[img]):'')+`<div class="row-flex"><div class="slips">`+q.rows.map((r,k)=>{const x=v[k],card=x?q.cards[x.c]:null,nm=card==='No mistake';
      const rc=okAll?'ok':fin?(res[k]?'ok':'wrong'):(s.marks['r'+k]?'wrong':'');
      let row=`<div class="slip ${rc}" data-drop="r${k}"><span class="n">${k+1}.</span>`;
      row+=rowWords(r).map((w,wi)=>(x&&!nm&&x.w===wi)?`<span class="w strike">${esc(w.raw)}</span><button class="mark ${rc==='ok'?'ok':rc==='wrong'&&lk?'bad':''}" data-unfix="${k}" ${lk?'disabled':''}>${esc(card)}</button>`
        :`<button class="w" data-drop="w${k}_${wi}" ${lk?'disabled':''}>${esc(w.raw)}</button>`).join(' ');
      if(nm)row+=` <button class="mark ${rc==='ok'?'ok':rc==='wrong'&&lk?'bad':''}" data-unfix="${k}" ${lk?'disabled':''}>No mistake</button>`;
      return row+'</div>';}).join('')+`</div><div class="side-bank">`+bankHTML(i,q.cards,ci=>used.includes(ci)).replace('class="bank','class="bank" style="border:none;background:none;flex-direction:column;padding:0;margin:0" data-x="')+`</div></div>`;
    if(!lk)h+=`<p class="note">Chọn một thẻ rồi bấm (hoặc thả) lên từ sai. Với "No mistake", thả vào bất kỳ chỗ nào của câu.</p>`; break;}
  }
  return h;
}
const RW={};
function rowWords(r){if(RW[r.text])return RW[r.text];return RW[r.text]=r.text.split(' ').map(w=>({raw:w,clean:w.replace(/[.,?!]+$/,'')}));}

/* ===== bảng câu hỏi: dựng một lần, sau đó chỉ cập nhật ô đổi trạng thái ===== */
const navEl=document.getElementById('qnav');
const GROUPS=(()=>{const g=[];QUIZ_DATA.forEach((q,i)=>{let last=g[g.length-1];
  if(!last){last={part:q.part,idx:[]};g.push(last);} last.idx.push(i);});return g;})();
function buildNav(){
  navEl.innerHTML=`<button class="navtog" id="navtog" aria-expanded="false" aria-controls="navbody"><span id="navtoglab">Danh sách câu</span><span class="x" aria-hidden="true">▾</span></button><div class="navbody" id="navbody">`+GROUPS.map((g,gi)=>`<div class="grp g-${g.part}" data-g="${gi}">
    <div class="grp-h"><span>Danh sách câu</span><span class="sc" data-sc="${gi}">0/${g.idx.length}</span></div>
    <div class="cells">`+g.idx.map(i=>`<button class="cell" data-go="${i}" disabled aria-label="Câu ${i+1}">${i+1}</button>`).join('')+`</div></div>`).join('')+`</div>`;
  const tg=document.getElementById('navtog');
  tg.onclick=()=>{const op=navEl.classList.toggle('open'); tg.setAttribute('aria-expanded',String(op));};
}
function updateNav(){
  if(!navEl.firstChild)buildNav();
  QUIZ_DATA.forEach((q,i)=>{const b=navEl.querySelector('[data-go="'+i+'"]');if(!b)return;
    const st=S[i]?S[i].status:null, open=(i===cur||st!==null);
    let cls='cell'; if(st==='ok1'||st==='ok2')cls+=' ok'; else if(st==='fail')cls+=' bad';
    if(i===cur)cls+=' now'; if(i===view&&i!==cur)cls+=' view';
    b.className=cls; b.disabled=!open; b.setAttribute('aria-disabled',String(!open));
    b.setAttribute('aria-label','Câu '+(i+1)+(i===cur?' – đang làm':st==='fail'?' – đã làm, chưa đúng':st?' – đã làm đúng':' – chưa mở'));});
  const lab=document.getElementById('navtoglab');
  if(lab)lab.textContent='Danh sách câu · đang làm câu '+(cur+1)+'/'+N;
  GROUPS.forEach((g,gi)=>{const ok=g.idx.filter(i=>S[i]&&(S[i].status==='ok1'||S[i].status==='ok2')).length;
    const sc=navEl.querySelector('[data-sc="'+gi+'"]'); if(sc)sc.textContent=ok+'/'+g.idx.length;
    const grp=navEl.querySelector('[data-g="'+gi+'"]'); if(grp)grp.classList.toggle('on',g.idx.includes(cur));});
}
function renderQuestion(){
  if(typeof closeDD==='function')closeDD();
  const i=view, ro=(i!==cur), q=QUIZ_DATA[i],s=S[i];
  document.body.className='part-'+q.part;
  let fb='';
  if(s.msg) fb=`<div class="fb info">${s.msg}</div>`;
  else if(s.status==='ok1'||s.status==='ok2') fb=`<div class="fb ok">${esc(q.feedback_ok)}</div>`+(q.feedback_full?`<div class="explain">${esc(q.feedback_full)}</div>`:'');
  else if(s.status==='fail') fb=`<div class="fb bad">Chưa đúng rồi. Câu này đã được khoá.</div><div class="explain"><div class="anskey">Đáp án đúng: ${esc(answerText(q))}</div>${esc(q.feedback_full)}</div>`;
  else if(s.att===1) fb=`<div class="fb bad">Chưa đúng. Em còn một lần thử nữa!</div>`;
  const hint=(s.att===1&&s.status===null)?`<div class="hint"><b>Gợi ý:</b> ${esc(q.hint)}</div>`:'';
  const btn=ro?`<button class="btn btn-next" data-act="back">← Quay lại câu ${cur+1}</button>`
    :(s.status===null?`<button class="btn btn-main" data-act="check">Kiểm tra</button>`:`<button class="btn btn-next" data-act="next">${cur<N-1?'Câu tiếp theo →':'Xem kết quả →'}</button>`);
  const bar=ro?`<div class="review-bar">Em đang xem lại câu ${i+1} (đã làm xong). Câu này không chấm lại.</div>`:'';
  const inner=`${bar}${q.tn?`<div class="tnu">📖 ${esc(q.tn)}</div>`:''}${body(i)}<div class="actions">${btn}</div>${fb}${hint}`;
  const qb=app.querySelector('.qcard[data-q="'+i+'"] .qbody');
  if(qb){ // cùng câu: chỉ cập nhật phần thân, không dựng lại thẻ câu hỏi → không chớp, không chạy lại hiệu ứng
    const keep={}; qb.querySelectorAll('img[src]').forEach(im=>{keep[im.getAttribute('src')]=im;});
    const y=window.scrollY; qb.innerHTML=inner;
    qb.querySelectorAll('img[src]').forEach(im=>{const o=keep[im.getAttribute('src')]; if(o&&o!==im){im.replaceWith(o); delete keep[im.getAttribute('src')];}});
    if(window.scrollY!==y) window.scrollTo(0,y);
  } else {
    app.innerHTML=`<section class="qcard" data-q="${i}"><div class="qhead qh5"><span class="tag">${esc(String(q.instruction||'').replace(/\.\s*$/,''))}</span><div class="q-title"><span class="qno">Câu ${q.no}:</span> ${deBai(q)}${q.vi?`<div class="vi" lang="vi">${esc(q.vi)}</div>`:''}</div></div>
    <div class="qbody">${inner}</div></section>`;
  }
  document.getElementById('countPill').textContent='Câu '+(cur+1)+' / '+N;
  document.getElementById('progBar').style.width=((cur+(S[cur].status?1:0))/N*100)+'%';
  updateNav();
  const nb=app.querySelector('[data-act=next]'); if(nb&&justChecked) nb.focus({preventScroll:true});
  app.classList.toggle('just-checked',justChecked); justChecked=false;
}

/* ================= TƯƠNG TÁC ================= */
function change(){const s=S[cur];s.msg='';}
function clearMark(k){delete S[cur].marks[k];}
function place(ci,target){ // target: 'bank' | sK | tK | rK | wK_W
  const q=QUIZ_DATA[cur],s=S[cur],v=s.v; if(locked(cur))return; change(); clearMark('c'+ci);
  const t=target[0], k=target==='bank'?null:target.slice(1);
  switch(q.type){
    case 'drag-fill': for(const x in v) if(v[x]===ci) delete v[x]; if(t==='s'){v[+k]=ci;clearMark('s'+k);} break;
    case 'drag-categorise': if(t==='t') v[ci]=+k; else delete v[ci]; break;
    case 'letter-build':case 'sentence-order':case 'rank-order':{const j=v.indexOf(ci); if(j>=0)v[j]=null;
      if(t==='s'){v[+k]=ci;clearMark('s'+k);} break;}
    case 'error-fix-grid':{for(const x in v) if(v[x].c===ci) delete v[x];
      if(t==='r'){ if(q.cards[ci]==='No mistake'){v[+k]={c:ci,w:null};clearMark('r'+k);} }
      else if(t==='w'){const [r,w]=k.split('_').map(Number); v[r]={c:ci,w:q.cards[ci]==='No mistake'?null:w}; clearMark('r'+r);} break;}
  }
  picked=null; renderQuestion();
}
function firstEmpty(v){return v.indexOf(null);}
navEl.addEventListener('click',e=>{
  const b=e.target.closest('[data-go]'); if(!b||b.disabled||phase!=='quiz')return;
  const i=+b.dataset.go; if(i!==cur&&S[i].status===null)return; stopAudio(); view=i;
  if(window.matchMedia('(max-width:1040px)').matches)navEl.classList.remove('open');
  renderQuestion(); ganKhung(true);
});
app.addEventListener('click',e=>{
  if(phase!=='quiz')return;
  const back=e.target.closest('[data-act="back"]'); if(back){stopAudio(); view=cur; renderQuestion(); ganKhung(true); return;}
  if(view!==cur)return;
  const q=QUIZ_DATA[cur],s=S[cur],v=s.v;
  const a=e.target.closest('[data-act]');
  if(a){const act=a.dataset.act,id=a.dataset.id;
    if(act==='play'){playMain();return;} if(act==='clip'){e.stopPropagation();const o=q.options.find(x=>x.id===id);playFile(o.clip,o.word,a);return;}
    if(act==='check'){check();return;} if(act==='next'){next();return;}
    if(locked(cur))return;
    if(act==='dd'){openDD(a); return;}
    if(act==='pick'){change(); s.v=id; s.marks={}; renderQuestion(); return;}
    if(act==='toggle'){change(); const k=v.indexOf(id); k<0?v.push(id):v.splice(k,1); clearMark(id); renderQuestion(); return;}
    if(act==='tf'){change(); v[+a.dataset.k]=a.dataset.v==='true'; clearMark('r'+a.dataset.k); renderQuestion(); return;}
  }
  if(locked(cur))return;
  const unfix=e.target.closest('[data-unfix]'); if(unfix){e.stopPropagation(); if(picked!=null){place(picked,'r'+unfix.dataset.unfix);return;} delete v[+unfix.dataset.unfix]; change(); renderQuestion(); return;}
  const placed=e.target.closest('[data-placed]'); if(placed){e.stopPropagation(); if(picked!=null){place(picked,placed.closest('[data-drop]').dataset.drop);} else place(+placed.dataset.placed,'bank'); return;}
  const card=e.target.closest('[data-card]');
  if(card){const ci=+card.dataset.card;
    if(['letter-build','sentence-order','rank-order'].includes(q.type)){const f=firstEmpty(v); if(f>=0){place(ci,'s'+f);} return;}
    if(q.type==='drag-fill'&&picked==null){const f=q.answer.findIndex((_,k)=>v[k]==null); /* bấm thẻ khi chưa chọn ô → chọn thẻ */}
    picked=(picked===ci?null:ci); renderQuestion(); announce(picked!=null?'Đã chọn thẻ '+card.textContent+'. Bấm vào ô để thả.':'Bỏ chọn thẻ'); return;}
  const drop=e.target.closest('[data-drop]');
  if(drop){const d=drop.dataset.drop;
    if(picked!=null){ if(d.startsWith('r')&&QUIZ_DATA[cur].cards[picked]!=='No mistake')return; place(picked,d); return; }
    if(d[0]==='s'){const k=+d.slice(1); if(q.type!=='drag-fill'&&v[k]!=null){ place(v[k],'bank'); } }
  }
});
/* Ô thả xuống tự dựng: nút + danh sách (thay <select> để căn giữa và giãn dòng được trên mọi trình duyệt) */
let ddMenu=null;
function closeDD(focusBtn){ if(!ddMenu)return; const b=ddMenu._btn; ddMenu.remove(); ddMenu=null; if(b){b.setAttribute('aria-expanded','false'); if(focusBtn)b.focus({preventScroll:true});} }
function setDD(k,id){ const s=S[cur];
  if(k.startsWith('u:')){ s.v.dv[k.slice(2)]=id; delete s.marks['dv'+k.slice(2)]; }
  else if(k==='') { s.v=id; delete s.marks.dd; } else { s.v[+k]=id; delete s.marks['dd'+k]; }
  change(); renderQuestion(); const nb=app.querySelector('.dd[data-k="'+k+'"]'); if(nb)nb.focus({preventScroll:true}); }
function placeDD(m,btn){ const r=btn.getBoundingClientRect(), w=Math.max(r.width,200); m.style.minWidth=w+'px';
  m.style.left=Math.max(8,Math.min(r.left+r.width/2-m.offsetWidth/2, innerWidth-m.offsetWidth-8))+'px';
  const below=innerHeight-r.bottom-8; m.style.top=(below>=m.offsetHeight||below>=r.top)?(r.bottom+6)+'px':Math.max(8,r.top-6-m.offsetHeight)+'px'; }
function openDD(btn){
  if(ddMenu&&ddMenu._btn===btn){closeDD(true);return;} closeDD();
  const q=QUIZ_DATA[cur], k=btn.dataset.k, dvi=k.startsWith('u:'), val=dvi?S[cur].v.dv[k.slice(2)]:(k===''?S[cur].v:S[cur].v[+k]);
  const m=document.createElement('div'); m.className='ddmenu'; m.setAttribute('role','listbox'); m._btn=btn;
  m.innerHTML=(dvi?q.units.map(u=>({id:u,text:u})):q.options).map(o=>`<button type="button" class="ddopt ${val===o.id?'on':''}" role="option" aria-selected="${val===o.id}" data-id="${o.id}">${esc(ddText(o))}</button>`).join('');
  document.body.appendChild(m); ddMenu=m; btn.setAttribute('aria-expanded','true');
  placeDD(m,btn);
  m.addEventListener('click',e=>{const o=e.target.closest('.ddopt'); if(!o)return; closeDD(); setDD(k,o.dataset.id);});
  m.addEventListener('keydown',e=>{const all=[...m.querySelectorAll('.ddopt')], j=all.indexOf(document.activeElement);
    if(e.key==='ArrowDown'){e.preventDefault(); all[(j+1)%all.length].focus();}
    else if(e.key==='ArrowUp'){e.preventDefault(); all[(j-1+all.length)%all.length].focus();}
    else if(e.key==='Escape'){e.preventDefault(); closeDD(true);} else if(e.key==='Tab'){closeDD(true);} });
  (m.querySelector('.ddopt.on')||m.querySelector('.ddopt')).focus({preventScroll:true});
}
document.addEventListener('pointerdown',e=>{ if(ddMenu&&!ddMenu.contains(e.target)&&e.target.closest('.dd')!==ddMenu._btn) closeDD(); },true);
const followDD=e=>{ if(!ddMenu)return; if(e&&e.target&&ddMenu.contains(e.target))return; if(!document.body.contains(ddMenu._btn)){closeDD();return;} placeDD(ddMenu,ddMenu._btn); };
window.addEventListener('resize',followDD); window.addEventListener('scroll',followDD,true);
app.addEventListener('keydown',e=>{ const b=e.target.closest('.dd'); if(b&&!b.disabled&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault(); if(!ddMenu)openDD(b);} });
app.addEventListener('input',e=>{ const k=e.target.dataset.o; if(k==null||view!==cur||locked(cur))return; S[cur].v.o[k]=e.target.value; e.target.style.cssText=rongO(e.target.value); delete S[cur].marks['o'+k]; e.target.classList.remove('bad'); S[cur].msg=''; });
app.addEventListener('keydown',e=>{ if(e.key!=='Enter'||e.target.dataset.o==null)return; e.preventDefault(); const a=[...app.querySelectorAll('[data-o]')], n=a[a.indexOf(e.target)+1]; if(n)n.focus(); });
app.addEventListener('input',e=>{ const b=e.target.dataset.box; if(b==null||view!==cur||locked(cur))return;
  S[cur].v[+b]=e.target.value; delete S[cur].marks['b'+b]; e.target.classList.remove('bad'); S[cur].msg='';
  app.querySelectorAll('.boxref[data-ref="'+b+'"]').forEach(x=>{x.textContent=e.target.value||('ô '+(+b+1)); x.classList.toggle('empty',!e.target.value);}); });
app.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.dataset.box!=null&&view===cur&&!locked(cur)){ e.preventDefault(); check(); }});
app.addEventListener('keydown',e=>{ const b=e.target.closest('.box[data-drop]'); if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault(); b.click();} });
function announce(t){document.getElementById('live').textContent=t;}

/* Kéo – thả bằng chuột và cảm ứng (Pointer Events) */
let drag=null;
app.addEventListener('pointerdown',e=>{
  if(phase!=='quiz'||view!==cur||locked(cur))return; const c=e.target.closest('[data-card],[data-placed],[data-from]'); if(!c||e.button>0)return;
  const fromSlot=c.dataset.from!=null?+c.dataset.drop.slice(1):null;
  drag={ci:+(c.dataset.card??c.dataset.placed??c.dataset.from),el:c,from:fromSlot,x:e.clientX,y:e.clientY,ghost:null,over:null};
});
window.addEventListener('pointermove',e=>{
  if(!drag)return; if(!drag.ghost){ if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
    if(drag.from!=null){ const g=document.createElement('div'); g.className='card ghost'; g.innerHTML=drag.el.innerHTML; drag.ghost=g; }
    else { drag.ghost=drag.el.cloneNode(true); drag.ghost.classList.add('ghost'); }
    document.body.appendChild(drag.ghost); drag.el.style.opacity='.35'; picked=null; app.querySelectorAll('.card.picked').forEach(x=>x.classList.remove('picked')); }
  e.preventDefault(); drag.ghost.style.left=e.clientX+'px'; drag.ghost.style.top=e.clientY+'px'; if(e.clientY>innerHeight-70)window.scrollBy(0,14); else if(e.clientY<90)window.scrollBy(0,-14);
  const t=document.elementFromPoint(e.clientX,e.clientY); const d=t&&t.closest('[data-drop]');
  if(drag.over&&drag.over!==d)drag.over.classList.remove('drop-hover'); if(d&&d!==drag.el){d.classList.add('drop-hover');} drag.over=(d===drag.el?null:d);
},{passive:false});
window.addEventListener('pointerup',e=>{
  if(!drag)return; const g=drag; drag=null;
  if(!g.ghost)return; g.ghost.remove(); g.el.style.opacity=''; if(g.over)g.over.classList.remove('drop-hover');
  suppressClick=true; setTimeout(()=>suppressClick=false,50);
  const q=QUIZ_DATA[cur];
  if(g.from!=null&&q.type==='drag-fill'){ // kéo thẻ từ một ô đã điền
    const t=document.elementFromPoint(e.clientX,e.clientY), d=t&&t.closest('[data-drop]'), dd=d&&d.dataset.drop;
    if(d===g.el) return;                                   // thả lại đúng chỗ cũ
    if(dd&&dd[0]==='s'){ const k=+dd.slice(1), v=S[cur].v, other=v[k];
      place(g.ci,dd); if(other!=null&&other!==g.ci){ v[g.from]=other; renderQuestion(); } return; } // sang ô khác (đổi chỗ nếu ô đó đã có thẻ)
    place(g.ci,'bank'); return;                             // thả vào khay hoặc ra ngoài → trả thẻ về
  }
  if(g.over){ const d=g.over.dataset.drop;
    if(d.startsWith('r')&&q.type==='error-fix-grid'&&q.cards[g.ci]!=='No mistake') return;
    place(g.ci,d); }
});
let suppressClick=false; app.addEventListener('click',e=>{ if(suppressClick){e.stopImmediatePropagation();e.preventDefault();} },true);

let keo=null;
const cam=()=>phase!=='quiz'||view!==cur||locked(cur)||QUIZ_DATA[cur].type!=='bai-giai';
function datManh(ci,j,vt){ const s=S[cur], x=s.v.xep[ci], cu=x.indexOf(j); if(cu>=0){x.splice(cu,1); if(vt!=null&&vt>cu)vt--;} if(vt!=null)x.splice(vt,0,j); s.msg=''; delete s.marks['s'+ci]; renderQuestion(); }
function viTri(hang,x,y){ const a=[...hang.querySelectorAll('.manh')]; for(let k=0;k<a.length;k++){ const r=a[k].getBoundingClientRect(); if(y<r.top-4||(y<=r.bottom+4&&x<r.left+r.width/2))return k; } return a.length; }
app.addEventListener('click',e=>{ const m=e.target.closest('[data-manh]'); if(!m||cam())return; const [ci,j]=m.dataset.manh.split('_').map(Number); datManh(ci,j,m.dataset.tha?null:S[cur].v.xep[ci].length); });
app.addEventListener('pointerdown',e=>{ const m=e.target.closest('[data-manh]'); if(!m||cam()||e.button>0)return; keo={el:m,x:e.clientX,y:e.clientY,g:null}; });
const vach=(h,k)=>{ app.querySelectorAll('.truoc,.sau').forEach(z=>z.classList.remove('truoc','sau')); app.querySelectorAll('.hang.drop-hover').forEach(z=>z.classList.remove('drop-hover')); if(!h)return; h.classList.add('drop-hover'); const a=h.querySelectorAll('.manh'); if(a[k])a[k].classList.add('truoc'); else if(a.length)a[a.length-1].classList.add('sau'); };
const hangDuoi=e=>{ const t=document.elementFromPoint(e.clientX,e.clientY), h=t&&t.closest('.bg-b'); return h&&h.contains(keo.el)&&!t.closest('.kho,.ptl')?h.querySelector('.hang'):null; };
window.addEventListener('pointermove',e=>{ if(!keo)return; if(!keo.g){ if(Math.hypot(e.clientX-keo.x,e.clientY-keo.y)<8)return; keo.g=keo.el.cloneNode(true); keo.g.removeAttribute('data-manh'); keo.g.classList.add('ghost'); document.body.appendChild(keo.g); keo.el.style.opacity='.35'; }
  e.preventDefault(); keo.g.style.left=e.clientX+'px'; keo.g.style.top=e.clientY+'px'; if(e.clientY>innerHeight-50)window.scrollBy(0,12); else if(e.clientY<80)window.scrollBy(0,-12);
  const h=hangDuoi(e); vach(h,h?viTri(h,e.clientX,e.clientY):0); },{passive:false});
function thoiKeo(e){ if(!keo)return; const k=keo; if(k.g){ const h=e.type==='pointerup'?hangDuoi(e):null; k.g.remove(); k.el.style.opacity=''; suppressClick=true; setTimeout(()=>suppressClick=false,50); const [ci,j]=k.el.dataset.manh.split('_').map(Number), vt=h?viTri(h,e.clientX,e.clientY):null; keo=null; vach(null); if(e.type==='pointerup')datManh(ci,j,vt); } keo=null; }
window.addEventListener('pointerup',thoiKeo); window.addEventListener('pointercancel',thoiKeo);

/* ================= KIỂM TRA ================= */
let justChecked=false;
function check(){
  const q=QUIZ_DATA[cur],s=S[cur],m=missing(q,s.v);
  if(m){s.msg=m; renderQuestion(); return;}
  s.msg=''; s.att++; picked=null;
  if(isCorrect(q,s.v)){ s.status=s.att===1?'ok1':'ok2'; sfx('sfxOk'); announce('Chính xác'); }
  else if(s.att>=2){ s.status='fail'; sfx('sfxBad'); announce('Chưa đúng. Câu đã khoá.'); }
  else { sfx('sfxBad'); markWrong(q,s); announce('Chưa đúng. Xem gợi ý và thử lại.'); }
  justChecked=true; renderQuestion(); hienPhanHoi(); REPORT.progress();
}
function markWrong(q,s){ // lần 1 sai: chỉ đánh dấu ô chưa đúng, trả thẻ sai về chỗ cũ, không lộ đáp án
  const v=s.v; s.marks={};
  switch(q.type){case 'bai-giai':case 'dien-hinh':{const r=chamBG(q,v); r.xep.forEach((ok,ci)=>{if(!ok){ s.marks['s'+ci]=1; const c=q.cards[ci], x=v.xep[ci]; let n=0; while(n<x.length&&c.dung.some(d=>(d+' ').startsWith(cauXep(c,x.slice(0,n+1))+' ')))n++; v.xep[ci]=x.slice(0,n); }});
      for(const k in r.o)if(!r.o[k]){delete v.o[k]; s.marks['o'+k]=1;} for(const k in r.dv)if(!r.dv[k]){delete v.dv[k]; s.marks['dv'+k]=1;} break;}
    
    case 'mcq':case 'image-mcq':case 'audio-mcq':case 'audio-click-word':s.marks[v]='bad'; break;
    case 'dropdown':{if(q.lines){const r=cellResults(q,v);r.forEach((ok,k)=>{if(!ok){v[k]=null;s.marks['dd'+k]=1;}});}else s.marks.dd=1; break;}
    case 'number-fill':{const r=cellResults(q,v); r.forEach((ok,k)=>{ if(!ok){ v[k]=''; s.marks['b'+k]=1; } }); break;}
    case 'multi-select':{const wrong=v.filter(x=>!q.answer.includes(x)); wrong.forEach(x=>s.marks[x]='bad'); s.v=v.filter(x=>q.answer.includes(x)); break;}
    case 'drag-categorise':{const r=cellResults(q,v); r.forEach((ok,ci)=>{ if(!ok){delete v[ci]; s.marks['c'+ci]=1;} }); break;}
    case 'drag-fill':{const r=cellResults(q,v); r.forEach((ok,k)=>{ if(!ok){ s.marks['c'+v[k]]=1; delete v[k]; s.marks['s'+k]=1; } }); break;}
    case 'letter-build':case 'sentence-order':case 'rank-order':{const r=cellResults(q,v); r.forEach((ok,k)=>{ if(!ok){ s.marks['c'+v[k]]=1; v[k]=null; s.marks['s'+k]=1; } }); break;}
    case 'truefalse-grid':{const r=cellResults(q,v); r.forEach((ok,k)=>{ if(!ok){ delete v[k]; s.marks['r'+k]=1; } }); break;}
    case 'error-fix-grid':{const r=cellResults(q,v); r.forEach((ok,k)=>{ if(!ok){ if(v[k])s.marks['c'+v[k].c]=1; delete v[k]; s.marks['r'+k]=1; } }); break;}
  }
}
function next(){ stopAudio(); if(cur<N-1){cur++; view=cur; picked=null; renderQuestion(); ganKhung(true);} else showResult(); }

/* ================= ÂM THANH ================= */
let player=null,playingBtn=null;
function stopAudio(){try{if(player)player.pause(); if(window.speechSynthesis)speechSynthesis.cancel();}catch(e){} if(playingBtn)playingBtn.classList.remove('playing'); playingBtn=null;}
function speak(text,btn){ if(!('speechSynthesis' in window)||!text){btn&&btn.classList.remove('playing');return;}
  const u=new SpeechSynthesisUtterance(text); u.lang='en-GB'; u.rate=.85; const vv=speechSynthesis.getVoices().find(x=>/en-GB/i.test(x.lang)); if(vv)u.voice=vv; u.onend=()=>btn&&btn.classList.remove('playing'); speechSynthesis.speak(u); }
function playFile(file,fallback,btn){ stopAudio(); playingBtn=btn; btn&&btn.classList.add('playing');
  player=new Audio((window.AUDIO_INLINE&&AUDIO_INLINE[file])||file); player.onended=()=>btn&&btn.classList.remove('playing');
  let fell=false; const fb=()=>{if(fell)return;fell=true;speak(fallback,btn);}; player.onerror=fb; const p=player.play(); if(p&&p.catch)p.catch(fb); }
function playMain(){ const q=QUIZ_DATA[view],s=S[view],file=q.assets.audio[0];
  if(q.listen_limit&&view===cur&&!locked(cur)){ if(s.plays>=q.listen_limit)return; s.plays++; renderQuestion(); }
  const fallback=TTS[file]||(q.options?q.options.map(o=>o.word).join('. '):'');
  playFile(file,fallback,app.querySelector('.play')); }
function sfx(id){const a=document.getElementById(id);if(!a)return;try{a.currentTime=0;const p=a.play();if(p&&p.catch)p.catch(()=>{});}catch(e){}}

/* ================= MÀN HÌNH MỞ ĐẦU ================= */
function renderIntro(){
  document.body.className='part-nhan-biet'; navEl.innerHTML='';
  app.innerHTML=`<section class="qcard"><div class="qhead"><div class="q-en">Chào mừng em đến với bài tập!</div></div><div class="qbody intro">
   <h2>TOÁN TƯ DUY SONG NGỮ KHỐI ${DE.k}<br>${DE.ten.toUpperCase()}</h2><div class="sub">${DE.sub} · ${N} câu</div>
   <div class="guide"><b>Hướng dẫn làm bài.</b><ul><li>Bài gồm ${N} câu. Đề bài viết bằng tiếng Anh, dòng dưới là bản tiếng Việt.</li><li>Mỗi câu em có tối đa hai lần trả lời: sai lần đầu em được xem gợi ý rồi thử lại.</li><li><b>Thời gian làm bài ${DE.phut} phút</b>, tính từ lúc em bấm "Bắt đầu làm bài". Đồng hồ ở thanh trên cùng; còn 5 phút sẽ có thông báo, hết giờ bài tự nộp.</li><li>Mỗi em chỉ làm bài một lần. Nếu lỡ tắt trang, em mở lại và ghi đúng họ tên, lớp như cũ để làm tiếp.</li></ul></div>
   ${REPORT.introForm()}<div class="actions"><button class="btn btn-main" id="startBtn">Bắt đầu làm bài</button></div></div></section>`;
  document.getElementById('startBtn').onclick=()=>REPORT.guardStart(start);
}
function start(old){
  if(old&&old.picks&&old.picks.length===QUIZ_POOL.length&&old.S&&old.S.length===QUIZ_POOL.length){ PICKS=old.picks.map((k,i)=>(k<QUIZ_POOL[i].length?k:0)); QUIZ_DATA=PICKS.map((k,i)=>QUIZ_POOL[i][k]); S=old.S; t0=old.t0; cur=S.findIndex(x=>!x.status); }
  else { PICKS=QUIZ_POOL.map(p=>Math.floor(Math.random()*p.length)); QUIZ_DATA=PICKS.map((k,i)=>QUIZ_POOL[i][k]); S=QUIZ_DATA.map(blank); cur=0; t0=Date.now(); }
  picked=null; reported=false; phase='quiz'; buildNav();
  history.pushState({q:1},'',location.href);
  if(cur<0){ cur=N-1; view=cur; showResult(); return; }
  view=cur; renderQuestion(); ganKhung(false);
}

/* ================= MÀN HÌNH KẾT QUẢ ================= */
function showResult(){
  phase='result'; stopAudio(); navEl.innerHTML=''; usedSec=Math.round((Date.now()-t0)/1000);
  const nOk=S.filter(x=>x.status==='ok1'||x.status==='ok2').length, nFirst=S.filter(x=>x.status==='ok1').length;
  const pct=nOk/N; let stars=0; if(pct>=0.8)stars=3; else if(pct>=0.5)stars=2; else if(nOk>=1)stars=1;
  const label=['Cố lên nhé!','Khá lắm!','Giỏi lắm!','Tuyệt vời!'][stars];
  const byPart=['nhan-biet','thong-hieu','van-dung'].map(p=>{const idx=QUIZ_DATA.map((q,i)=>q.part===p?i:-1).filter(i=>i>=0);
    return `<tr><td>${PART_NAME[p]}</td><td>${idx.map(i=>i+1).join(', ')}</td><td class="num">${idx.filter(i=>points(i)>0).length}/${idx.length}</td></tr>`;}).join('');
  const wrong=S.map((x,i)=>points(i)===0?i:-1).filter(i=>i>=0);
  const wrongHTML=wrong.length?wrong.map(i=>{const q=QUIZ_DATA[i];
    return `<div class="wrong-item"><div class="h">Câu ${q.no} · ${TYPE_LABEL[q.type]}${S[i].status===null?' (chưa làm)':''}</div><div class="a">Đáp án đúng: ${esc(answerText(q))}</div><div>${esc(q.feedback_full)}</div></div>`;}).join('')
    :'<div class="praise">Em làm đúng tất cả các câu. Tuyệt vời!</div>';
  /* gợi ý ôn tập: gom theo skill của MỌI câu bị trừ điểm (sai hẳn + phải làm tới lần 2), số dòng tuỳ kết quả */
  const lost=S.map((x,i)=>x.status==='ok1'?-1:i).filter(i=>i>=0);
  const agg={}; lost.forEach(i=>{const k=QUIZ_DATA[i].skill;(agg[k]=agg[k]||[]).push(QUIZ_DATA[i].no);});
  const order=Object.keys(agg).sort((a,b)=>agg[b].length-agg[a].length||agg[a][0]-agg[b][0]);
  const tips=order.length?`<ul class="tips">${order.map(k=>`<li>${esc(SKILL_TIP[k]||k)} <span class="tipq">(câu ${agg[k].join(', ')})</span></li>`).join('')}</ul>`
    :'<div class="praise">Em làm đúng tất cả ngay lần đầu. Em đã nắm chắc kiến thức của bài này!</div>';
  const mm=Math.floor(usedSec/60), ss=usedSec%60;
  document.body.className='part-nhan-biet';
  document.getElementById('countPill').textContent='Hoàn thành'; document.getElementById('progBar').style.width='100%';
  app.innerHTML=`<section class="qcard"><div class="qhead"><div class="q-en">Kết quả bài tập</div></div><div class="qbody">
    <div class="res-top">
      <div class="big-stars">${'★★★☆☆☆'.substr(3-stars,3)}</div><div class="star-label">${label}</div>
      <div class="big">${nOk}<small> / ${N} câu đúng</small></div>
      <div class="meta">Đúng ngay lần đầu: ${nFirst} câu · Thời gian làm bài: ${mm} phút ${ss} giây</div></div>
    <div class="res-block" style="margin-top:18px"><h4>Các câu làm chưa đúng</h4>${wrongHTML}</div>
    <div class="res-block" style="margin-top:18px"><h4>Gợi ý ôn tập</h4>${tips}</div>
    <div class="actions"><button class="btn btn-end" id="endBtn">Kết thúc</button></div></div></section>`;
  document.getElementById('endBtn').onclick=closeCourse;
  sfx('sfxDone'); window.scrollTo({top:0,behavior:'smooth'});
  if(!reported){reported=true; const pt=S.reduce((a,_,i)=>a+points(i),0); SCORM.report(pt,N,usedSec,'');}
  REPORT.onResult();
}
function closeCourse(){ if(!reported){reported=true; SCORM.report(S.reduce((a,_,i)=>a+points(i),0),N,usedSec,'');}
  phase='done'; SCORM.finish(true);             // LMS SCORM 2004 nhận exitAll và tự đóng / quay về trang khoá học
  const tryClose=w=>{try{ if(w&&!w.closed) w.close(); }catch(e){}};
  tryClose(window); try{ tryClose(window.top); }catch(e){} try{ if(window.top.opener) tryClose(window.top); }catch(e){}
  setTimeout(()=>{ const b=document.getElementById('endBtn'); if(b){b.textContent='Đã nộp bài · em có thể đóng thẻ này'; b.disabled=true;} },600); }

/* ================= KHOÁ ĐIỀU HƯỚNG: nút Back + phím tắt ================= */
window.addEventListener('popstate',()=>{ if(phase==='quiz') history.pushState({q:1},'',location.href); });
window.addEventListener('keydown',e=>{
  if(phase!=='quiz')return; const typing=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  if((e.altKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))||e.key==='BrowserBack'||e.key==='BrowserForward'||(e.key==='Backspace'&&!typing)||e.key==='F5'||((e.ctrlKey||e.metaKey)&&(e.key==='r'||e.key==='R'))){e.preventDefault();}
});
window.addEventListener('beforeunload',e=>{ if(phase==='quiz'){e.preventDefault(); e.returnValue='';} });

/* ================= KHỞI ĐỘNG ================= */
window.addEventListener('load',()=>{ SCORM.init(); });
window.addEventListener('unload',()=>SCORM.finish());
/* ================= DẠNG CÂU MỚI CHO TO5 (học từ bộ LSDL9): nối có dây · bảng tích nhiều cột · bấm chọn cụm · thẻ lạc nhóm
   + tia số (drag-categorise có q.moc) · ô thả xuống trong một đoạn (dropdown có q.flow, mỗi ô một danh sách riêng q.line_options)
   + khung tư liệu / bảng số liệu cho mọi dạng. Chỉ THÊM vào engine TO5, không sửa hàm gốc (bọc hàm). ================= */
(function(){
const NEWT=['match-lines','tick-grid','pick-words','odd-one-out'];
const MLC=['#7C5CFC','#FF8A3D','#22B573','#FF5D8F','#2E9BD6','#C08A00'];
let mlPick=null;   // ô trái đang chọn (nối)

const _initV=initV; initV=function(q){ switch(q.type){case 'match-lines':case 'tick-grid':case 'odd-one-out':return {}; case 'pick-words':return [];} return _initV(q); };
const _cell=cellResults; cellResults=function(q,v){ switch(q.type){
  case 'match-lines':return q.left.map((_,k)=>v[k]===q.answer[k]);
  case 'tick-grid':return q.rows.map((r,k)=>v[k]===r.answer);
  case 'pick-words':return q.segs.map((_,k)=>v.includes(k)===q.answer.includes(k));
  case 'odd-one-out':return q.sets.map((st,k)=>v['c'+k]===st.odd&&v['r'+k]===st.reason);
  } return _cell(q,v); };
const _miss=missing; missing=function(q,v){ switch(q.type){
  case 'match-lines':return q.left.every((_,k)=>v[k]!=null)?'':'Em hãy nối hết các ô bên trái nhé.';
  case 'tick-grid':return q.rows.every((_,k)=>v[k]!=null)?'':'Em hãy tích đủ mỗi hàng một ô nhé.';
  case 'pick-words':return v.length?'':'Em hãy bấm chọn ít nhất một ô nhé.';
  case 'odd-one-out':return q.sets.every((_,k)=>v['c'+k]!=null&&v['r'+k]!=null)?'':'Em hãy chọn thẻ lạc và lí do ở mỗi nhóm nhé.';
  } return _miss(q,v); };
const _ans=answerText; answerText=function(q){ switch(q.type){
  case 'match-lines':return q.left.map((l,k)=>l+' → '+q.right[q.answer[k]]).join(' · ');
  case 'tick-grid':return q.rows.map(r=>r.text+': '+q.cols[r.answer]).join(' · ');
  case 'pick-words':return q.answer.map(k=>q.segs[k]).join('; ');
  case 'odd-one-out':return q.sets.map((st,k)=>'Nhóm '+(k+1)+': '+st.cards[st.odd]+' – '+st.reasons[st.reason]).join(' · ');
  case 'sentence-order':if(q.chain)return q.answer.join(' → '); break;
  case 'drag-categorise':if(q.moc)return q.targets.map(t=>t+': '+q.answer[t].join('; ')).join(' · '); break;
  } return _ans(q); };
const _mw=markWrong; markWrong=function(q,s){ if(!NEWT.includes(q.type))return _mw(q,s);
  const v=s.v, r=cellResults(q,v); s.marks={};
  if(q.type==='pick-words'){ s.v=v.filter(k=>q.answer.includes(k)); v.filter(k=>!q.answer.includes(k)).forEach(k=>s.marks['p'+k]=1); return; }
  r.forEach((ok,k)=>{ if(ok)return; if(q.type==='odd-one-out'){delete v['c'+k]; delete v['r'+k];} else delete v[k]; s.marks['r'+k]=1; });
};

/* ---- khung ảnh / tư liệu / bảng dùng chung ---- */
function imgTop(q){ return q.assets.images.length?`<div class="imgrow">`+q.assets.images.map(f=>media(f,'scene'+(WIDE.includes(f)?' wide':''),ALT[f]||'Hình minh hoạ')).join('')+`</div>`:''; }
function extraHTML(q){ let h='';
  if(q.tu_lieu) h+=`<div class="tl-box">${q.tu_lieu_ten?`<b>${esc(q.tu_lieu_ten)}</b>`:''}${esc(q.tu_lieu)}</div>`;
  if(q.bang){const b=q.bang; h+=`<div class="sl-wrap"><table class="sl">${b.tieu_de?`<caption>${esc(b.tieu_de)}</caption>`:''}<tr>${b.cot.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>`+
    b.dong.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')+`</table></div>`;}
  return h; }
function afterStem(h,x){ const k=h.indexOf('<div class="stem">'); if(k<0) return x+h; const e=h.indexOf('</div>',k); return h.slice(0,e+6)+x+h.slice(e+6); }

/* ---- thân câu cho các dạng mới ---- */
function newBody(i){
  const q=QUIZ_DATA[i],s=S[i],v=s.v,lk=locked(i),fin=s.status==='fail',okAll=s.status==='ok1'||s.status==='ok2',res=(fin||okAll)?cellResults(q,v):null;
  let h=imgTop(q)+(q.stem?`<div class="stem">${esc(q.stem)}</div>`:'');
  switch(q.type){
  case 'match-lines':{
    const st=(side,k)=>{ if(side==='L'){ if(okAll)return ' ok'; if(fin)return res[k]?' ok':' bad'; if(s.marks['r'+k])return ' wrong'; return (mlPick&&mlPick.s==='L'&&mlPick.k===k&&!lk)?' sel':(v[k]!=null?' on':''); }
      if(mlPick&&mlPick.s==='R'&&mlPick.k===k&&!lk) return ' sel'; const used=Object.keys(v).some(x=>v[x]===k); return used?' on':''; };
    h+=`<div class="ml" data-ml="${i}"><div class="ml-col">`+q.left.map((t,k)=>`<button class="ml-it L${st('L',k)}" data-act="ml" data-side="L" data-k="${k}" ${lk?'disabled':''}>${esc(t)}<i class="dot"></i></button>`).join('')+
      `</div><div class="ml-col">`+q.right.map((t,k)=>`<button class="ml-it R${st('R',k)}" data-act="ml" data-side="R" data-k="${k}" ${lk?'disabled':''}><i class="dot"></i>${esc(t)}</button>`).join('')+`</div><svg class="ml-svg"></svg></div>`;
    if(fin) h+=`<p class="note">Dây xanh: nối đúng · dây đỏ: nối chưa đúng. Đáp án đúng ở khung bên dưới.</p>`;
    else if(!lk) h+=`<p class="note">Bấm một ô ở bên này rồi bấm ô ở bên kia để nối (bắt đầu từ bên nào cũng được), hoặc kéo dây từ ô này sang ô kia. Bấm vào ô đã nối để gỡ dây và nối lại.</p>`;
    break;}
  case 'tick-grid':{
    h+=`<table class="tf tk"><tr><th></th>${q.cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>`+q.rows.map((r,k)=>{
      const b=c=>{let cl=v[k]===c?'sel':''; if(okAll&&v[k]===c)cl='ok'; else if(fin){ if(r.answer===c)cl='ok'; else if(v[k]===c)cl='bad'; }
        return `<button class="tfb ${cl}" data-act="tk" data-k="${k}" data-c="${c}" ${lk?'disabled':''} aria-label="${escA(r.text)} – ${escA(q.cols[c])}" aria-pressed="${v[k]===c}">${v[k]===c||(fin&&r.answer===c)?'✓':''}</button>`;};
      return `<tr class="${s.marks['r'+k]?'wrong':''}"><td>${esc(r.text)}</td>${q.cols.map((_,c)=>`<td class="c">${b(c)}</td>`).join('')}</tr>`;}).join('')+`</table>`;
    break;}
  case 'pick-words':{
    let k=-1; const parts=q.passage.split(/(\u0001\d+\u0002)/);
    h+=`<div class="sent pw">`+parts.map(p=>{const m=p.match(/^\u0001(\d+)\u0002$/); if(!m)return esc(p); const j=+m[1], on=v.includes(j);
      let cl=on?'sel':''; if(okAll&&on)cl='ok'; else if(fin){ if(q.answer.includes(j))cl=on?'ok':'miss'; else if(on)cl='bad'; } else if(s.marks['p'+j])cl='bad';
      return `<button class="cw ${cl}" data-act="pw" data-k="${j}" ${lk?'disabled':''} aria-pressed="${on}">${esc(q.segs[j])}</button>`;}).join('')+`</div>`;
    if(!lk) h+=`<p class="note">Bấm vào các ô phù hợp (bấm lại để bỏ chọn).</p>`;
    break;}
  case 'odd-one-out':{
    h+=q.sets.map((st,k)=>{ const wrongSet=s.marks['r'+k], ok=res?res[k]:null;
      const c=st.cards.map((t,j)=>{let cl=v['c'+k]===j?'picked':''; if(okAll&&v['c'+k]===j)cl='ok'; else if(fin){ if(st.odd===j)cl='ok'; else if(v['c'+k]===j)cl='wrong'; }
        return `<button class="card od-c ${cl}" data-act="od" data-g="${k}" data-c="${j}" ${lk?'disabled':''}>${esc(t)}</button>`;}).join('');
      const r=st.reasons.map((t,j)=>{let cl=v['r'+k]===j?'sel':''; if(okAll&&v['r'+k]===j)cl='ok'; else if(fin){ if(st.reason===j)cl='ok'; else if(v['r'+k]===j)cl='bad'; }
        return `<button class="opt od-r ${cl}" data-act="od" data-g="${k}" data-r="${j}" ${lk?'disabled':''}><span class="key">${v['r'+k]===j||(fin&&st.reason===j)?'✓':j+1}</span><span>${esc(t)}</span></button>`;}).join('');
      return `<div class="od-set ${wrongSet?'wrong':''}"><div class="od-h">Nhóm ${k+1} – bấm thẻ lạc:</div><div class="od-cards">${c}</div><div class="od-h">Vì sao thẻ đó lạc nhóm?</div><div class="opts">${r}</div></div>`;}).join('');
    break;}
  }
  return h;
}
const _body=body; body=function(i){
  const q=QUIZ_DATA[i]; let h=NEWT.includes(q.type)?newBody(i):_body(i);
  if(q.type==='drag-categorise'&&q.moc){ const n=q.moc.length;
    const axis=`<div class="nl-axis" style="--n:${n-1}">`+q.moc.map((m,k)=>`<span class="nl-t" style="left:${k/(n-1)*100}%"></span><span class="nl-m" style="left:${k/(n-1)*100}%">${esc(m)}</span>`).join('')+`</div>`;
    h=h.replace('<div class="boxes">',axis+`<div class="boxes nl" style="--n:${n-1}">`); }
  if(q.type==='dropdown'&&q.flow) h=h.replace('<div class="stem"><span class="ddline">','<div class="stem ddflow"><span class="ddline">');
  h=boDe(q,h);
  if(q.tu_lieu||q.bang) h=extraHTML(q)+h;
  return h; };
/* v5: đề bài hiển thị trong thanh tiêu đề câu (theo mẫu), thân câu chỉ còn phần trả lời */
function deBaiText(q){ return q.type==='number-fill'?q.prompt:q.stem; }
function deBai(q){ const t=deBaiText(q); return t?esc(t).replace(/_{2,}/g,'<span class="gap"></span>'):esc(q.instruction||''); }
function boDe(q,h){ const t=deBaiText(q); if(!t) return h;
  for(const x of [`<div class="stem">${esc(t)}</div>`,`<div class="stem">${esc(t).replace(/_{2,}/,'<span class="gap"></span>')}</div>`]){
    const k=h.indexOf(x); if(k>=0) return h.slice(0,k)+h.slice(k+x.length); }
  return h; }
window.deBai=deBai;   // renderQuestion (ngoài khối này) dùng để dựng thanh tiêu đề

/* ô thả xuống trong đoạn: mỗi ô dùng danh sách lựa chọn riêng */
const _openDD=openDD; openDD=function(btn){ const q=QUIZ_DATA[cur]; if(!q.line_options||btn.dataset.k==='')return _openDD(btn);
  const all=q.options; q.options=q.line_options[+btn.dataset.k]; try{ _openDD(btn); } finally { q.options=all; } };

/* dây nối */
function drawML(){ document.querySelectorAll('.ml[data-ml]').forEach(w=>{ const i=+w.dataset.ml, q=QUIZ_DATA[i], s=S[i]; if(!q||!s)return; const v=s.v, svg=w.querySelector('.ml-svg');
  const box=w.getBoundingClientRect(); svg.setAttribute('width',box.width); svg.setAttribute('height',box.height); svg.innerHTML='';
  const fin=s.status==='fail', okAll=s.status==='ok1'||s.status==='ok2';
  const line=(a,b,col,dash)=>{ const p=a.getBoundingClientRect(), r=b.getBoundingClientRect();
    const l=document.createElementNS('http://www.w3.org/2000/svg','line');
    l.setAttribute('x1',p.left+p.width/2-box.left); l.setAttribute('y1',p.top+p.height/2-box.top); l.setAttribute('x2',r.left+r.width/2-box.left); l.setAttribute('y2',r.top+r.height/2-box.top);
    l.setAttribute('stroke',col); l.setAttribute('stroke-width','4'); l.setAttribute('stroke-linecap','round'); if(dash)l.setAttribute('stroke-dasharray','7 6'); svg.appendChild(l);
    a.style.background=col; a.style.borderColor=col; b.style.background=col; b.style.borderColor=col; };
  const dotL=k=>w.querySelector('.ml-it.L[data-k="'+k+'"] .dot'), dotR=k=>w.querySelector('.ml-it.R[data-k="'+k+'"] .dot');
  Object.keys(v).forEach((k,n)=>{ if(v[k]==null)return; const ok=v[k]===q.answer[+k];
    line(dotL(k),dotR(v[k]), okAll?'#22B573':fin?(ok?'#22B573':'#FF5A6E'):MLC[n%MLC.length]); });
  if(fin) q.left.forEach((_,k)=>{ if(v[k]!==q.answer[k]) line(dotL(k),dotR(q.answer[k]),'#22B573',true); });
}); }
let lastView=-1; const _rq=renderQuestion; renderQuestion=function(){ if(view!==lastView){mlPick=null; lastView=view;} _rq(); requestAnimationFrame(drawML); };
/* === VÁ GĐ2 12/11/2026 === */
/* nối bằng cách kéo dây (chuột / bút); trên điện thoại dùng bấm hai đầu để không chặn cuộn trang */
(function(){ let st=null, tmp=null;
  document.addEventListener('pointerdown',e=>{ if(e.pointerType==='touch'||e.button!==0)return; const it=e.target.closest('.ml-it'); if(!it||it.disabled)return;
    st={it,w:it.closest('.ml'),x:e.clientX,y:e.clientY,moved:false}; },true);
  document.addEventListener('pointermove',e=>{ if(!st)return; if(!st.moved&&Math.hypot(e.clientX-st.x,e.clientY-st.y)<8)return; st.moved=true;
    const svg=st.w.querySelector('.ml-svg'), box=st.w.getBoundingClientRect(), d=st.it.querySelector('.dot').getBoundingClientRect();
    if(!tmp){ tmp=document.createElementNS('http://www.w3.org/2000/svg','line'); tmp.setAttribute('stroke','#7C5CFC'); tmp.setAttribute('stroke-width','4');
      tmp.setAttribute('stroke-dasharray','6 6'); tmp.setAttribute('stroke-linecap','round'); svg.appendChild(tmp); }
    tmp.setAttribute('x1',d.left+d.width/2-box.left); tmp.setAttribute('y1',d.top+d.height/2-box.top);
    tmp.setAttribute('x2',e.clientX-box.left); tmp.setAttribute('y2',e.clientY-box.top); e.preventDefault(); });
  document.addEventListener('pointerup',e=>{ if(!st)return; const s0=st; st=null; if(tmp){tmp.remove(); tmp=null;} if(!s0.moved)return;
    const el=document.elementFromPoint(e.clientX,e.clientY), t=el&&el.closest('.ml-it');
    if(!t||t.closest('.ml')!==s0.w||t.dataset.side===s0.it.dataset.side) return;
    mlPick={s:s0.it.dataset.side,k:+s0.it.dataset.k}; t.click(); });
})();
window.addEventListener('resize',()=>requestAnimationFrame(drawML));

/* bấm cho các dạng mới (engine gốc bỏ qua các data-act này) */
app.addEventListener('click',e=>{
  if(phase!=='quiz'||view!==cur||locked(cur))return; const a=e.target.closest('[data-act]'); if(!a)return;
  const act=a.dataset.act; if(!['ml','tk','pw','od'].includes(act))return;
  const q=QUIZ_DATA[cur], s=S[cur], v=s.v; change();
  if(act==='tk'){ const k=+a.dataset.k, c=+a.dataset.c; v[k]=(v[k]===c?undefined:c); if(v[k]===undefined)delete v[k]; delete s.marks['r'+k]; }
  else if(act==='pw'){ const k=+a.dataset.k, j=v.indexOf(k); j<0?v.push(k):v.splice(j,1); delete s.marks['p'+k]; }
  else if(act==='od'){ const g=+a.dataset.g; if(a.dataset.c!=null){const c=+a.dataset.c; v['c'+g]=(v['c'+g]===c?undefined:c); if(v['c'+g]===undefined)delete v['c'+g];}
    else {const r=+a.dataset.r; v['r'+g]=(v['r'+g]===r?undefined:r); if(v['r'+g]===undefined)delete v['r'+g];} delete s.marks['r'+g]; }
  else if(act==='ml'){ const k=+a.dataset.k, sd=a.dataset.side; /* nối: bắt đầu từ bên nào cũng được */
    const noi=(L,R)=>{ for(const x in v) if(v[x]===R) delete v[x]; v[L]=R; delete s.marks['r'+L]; mlPick=null; };
    if(mlPick&&mlPick.s!==sd){ sd==='L'?noi(k,mlPick.k):noi(mlPick.k,k); }
    else if(sd==='L'&&v[k]!=null){ delete v[k]; delete s.marks['r'+k]; mlPick={s:'L',k}; }
    else if(sd==='R'&&Object.keys(v).some(x=>v[x]===k)){ for(const x in v) if(v[x]===k){ delete v[x]; delete s.marks['r'+x]; } mlPick={s:'R',k}; }
    else mlPick=(mlPick&&mlPick.s===sd&&mlPick.k===k)?null:{s:sd,k}; }
  renderQuestion();
});
})();

/* ================= BÁO CÁO KẾT QUẢ: Google Sheet của giáo viên + tải file Excel ================= */
/* GIÁO VIÊN CHỈ CẦN SỬA 1 DÒNG: dán đường link Web App (Apps Script) vào giữa hai dấu nháy.
   Để trống '' thì bài không gửi đi đâu, học sinh vẫn tải được file Excel để nộp. */
const REPORT_URL = ({"1": "https://script.google.com/macros/s/AKfycby-lGPk9AdlUaZRJjKeC9WMczMxikv5rl_wu7m80irKMO0l0mub0f8rlKUEk0p2E5Fs/exec", "2": "https://script.google.com/macros/s/AKfycbykjGDJyb_arzp-d2AWQKeb6F4HcezzKyrq8iq_qIvkBNkGCsgwFvdtC0h-p9jCZ8CE/exec", "3": "https://script.google.com/macros/s/AKfycbw4p3vkDD1dF7ZStM-d0BHW8wMdhHk5lxaqncRNk-QZRPwEwNjJQE_gWbd01E0Vu53lfg/exec", "4": "https://script.google.com/macros/s/AKfycbwX2nEdLt_YECD_u3RC6i7OBuZhYZ2ZbOfVXdjI82fyzwxyWpmZcVEqfA81nkzEpjufSQ/exec", "5": "https://script.google.com/macros/s/AKfycbyToEZJZzzgjjn8FxhojfVVgQ1fMfEXeWDT96UbGuPeNrUs-1-Mb_gPbebZoo5v0YWx/exec"})[DE.k]||'';
const LESSON_ID = DE.id;

/* ================= HỘP THƯ ĐI (gửi khi nộp, 16/11/2026): giữ kết quả trên máy đến khi file báo cáo trả lời đã nhận ================= */
const HOP_THU=(function(){
  const K='hopthu_ketqua_v1', HAN=90*864e5; let mem={}; const dang={}, lan={}, nhacDo={};
  function doc(){ try{ const v=localStorage.getItem(K); return v?JSON.parse(v):{}; }catch(e){ return mem; } }
  function ghi(o){ mem=o; try{ localStorage.setItem(K,JSON.stringify(o)); }catch(e){} }
  function tt(id,k){ const el=document.getElementById('guiTT'); if(!el||el.dataset.id!==id) return;
    el.className='gui-tt '+k;
    el.textContent={dang:'⏳ Đang gửi kết quả…',cham:'⏳ Mạng chậm hoặc nhiều bạn đang cùng nộp – máy vẫn tự gửi lại kết quả, không cần làm lại bài.',xong:'✓ Đã gửi kết quả.'}[k]; }
  function them(u,id,b){ const o=doc(); o[id]={u,b,t:Date.now()}; ghi(o); tt(id,'dang'); gui(id); }
  function gui(id){ const it=doc()[id]; if(!it||dang[id]) return; dang[id]=1;
    const ac=window.AbortController?new AbortController():null, hen=ac?setTimeout(()=>ac.abort(),90000):0;   /* treo quá 90 giây: bỏ, gửi lại */
    fetch(it.u,{method:'POST',body:it.b,keepalive:it.b.length<60000,signal:ac?ac.signal:undefined})
      .then(r=>r.json()).then(j=>{ clearTimeout(hen); dang[id]=0;
        if(j&&j.ok){ const o=doc(); delete o[id]; ghi(o); lan[id]=0; tt(id,'xong'); if(j.queued) nhac(it.u); }
        else lai(id); })
      .catch(()=>{ clearTimeout(hen); dang[id]=0; lai(id); }); }
  function lai(id){ const n=(lan[id]||0)+1; lan[id]=n; if(n>=2) tt(id,'cham');
    setTimeout(()=>gui(id), Math.min(120000,5000*Math.pow(2,n-1))*(0.7+Math.random()*0.6)); }
  function nhac(u,k){ k=k||0; if(nhacDo[u]&&!k) return; nhacDo[u]=1;   /* nhắc file ghi hàng đợi; còn bài chờ / đang bận thì nhắc tiếp (tối đa 15 lần) */
    const tiep=()=>{ if(k<15) nhac(u,k+1); else nhacDo[u]=0; };
    setTimeout(()=>{ fetch(u,{method:'POST',body:JSON.stringify({nhacHangDoi:1})}).then(r=>r.json())
      .then(j=>{ if(j&&(j.ban||j.con>0)) tiep(); else nhacDo[u]=0; }).catch(tiep); }, (k?30000:60000)+Math.random()*60000); }
  function guiHet(){ const o=doc(), now=Date.now(); let doi=false;
    Object.keys(o).forEach(id=>{ if(!o[id]||!o[id].u||now-(o[id].t||now)>HAN){ delete o[id]; doi=true; } }); if(doi) ghi(o);
    Object.keys(o).forEach(gui); }
  function vang(){ const o=doc(); Object.keys(o).forEach(id=>{ try{ if(navigator.sendBeacon) navigator.sendBeacon(o[id].u,new Blob([o[id].b],{type:'text/plain;charset=utf-8'})); }catch(e){} }); }
  addEventListener('online',guiHet);
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') guiHet(); else vang(); });
  addEventListener('pagehide',vang);
  addEventListener('load',()=>setTimeout(guiHet,1500));
  return {them,guiHet,doc};
})();
const REPORT=(function(){
  let sending=false, pending=false, rec=null, retries=0, attemptId='', finished=false;
  const KEY=()=>{const st=student(); const k=x=>String(x||'').toLowerCase().normalize('NFC').replace(/\s+/g,' ').trim(); return 'bt_'+LESSON_ID+'|'+k(st.name)+'|'+k(st.cls);};
  function store(o){ try{ if(o===null) localStorage.removeItem(KEY()); else localStorage.setItem(KEY(),JSON.stringify(o)); }catch(e){} }
  function load(){ try{ const v=localStorage.getItem(KEY()); return v?JSON.parse(v):null; }catch(e){ return null; } }
  const pad=n=>(n<10?'0':'')+n;
  const fmtDT=d=>`${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const RES={ok1:'Đ',ok2:'Đ2',fail:'S'};
  const RES_LONG={ok1:'Đúng ngay lần 1',ok2:'Đúng ở lần 2',fail:'Sai'};
  function student(){ return {name:(localGet('rp_name')||'').trim(), cls:(localGet('rp_class')||'').trim()}; }
  function localGet(k){ try{return sessionStorage.getItem(k);}catch(e){return window['__'+k]||'';} }
  function localSet(k,v){ try{sessionStorage.setItem(k,v);}catch(e){} window['__'+k]=v; }
  function build(){
    const st=student(), end=new Date(), begin=new Date(t0), secs=finished?usedSec:Math.max(0,Math.round((Date.now()-t0)/1000));
    const pt=S.reduce((a,_,i)=>a+points(i),0), max=QUIZ_DATA.reduce((a,q)=>a+(q.points_first||1),0);
    const nOk=S.filter(x=>x.status==='ok1'||x.status==='ok2').length, nFirst=S.filter(x=>x.status==='ok1').length;
    const parts={}; ['nhan-biet','thong-hieu','van-dung'].forEach(p=>{const idx=QUIZ_DATA.map((q,i)=>q.part===p?i:-1).filter(i=>i>=0);
      parts[PART_NAME[p]]=idx.length?`${idx.filter(i=>points(i)>0).length}/${idx.length}`:'';});
    return { lessonId:LESSON_ID, lesson:document.title, name:st.name, cls:st.cls,
      start:fmtDT(begin), submitted:fmtDT(end), seconds:secs,
      duration:`${Math.floor(secs/60)} phút ${secs%60} giây`,
      attemptId, status:finished?'Đã nộp':'Đang làm', answered:S.filter(x=>x.status).length,
      variants:(typeof PICKS!=='undefined'?PICKS:[]).map(k=>k+1).join('-'),
      score10:Math.round(pt/max*100)/10, points:pt, maxPoints:max, correct:nOk, firstTry:nFirst, total:N, parts,
      answers:S.map(x=>RES[x.status]||'–'),
      detail:QUIZ_DATA.map((q,i)=>({no:q.no, part:PART_NAME[q.part]||'', type:TYPE_LABEL[q.type]||q.type,
        result:RES_LONG[S[i].status]||'Chưa làm', points:points(i), key:mathText(answerText(q))})) };
  }
  /* ---------- gửi về Google Sheet ---------- */
  function send(){ /* === GỬI KHI NỘP 16/11/2026 === */ /* chỉ gửi khi đã nộp; hộp thư đi giữ đến khi file báo cáo nhận */
    if(!REPORT_URL||REPORT_URL.indexOf('http')!==0||!attemptId||!finished) return;
    HOP_THU.them(REPORT_URL, attemptId, JSON.stringify(build()));
  }
  /* === GỬI KHI RỜI TRANG 18/11/2026 === */ /* chưa nộp mà rời trang, có tiến độ mới -> gửi 1 lượt "Đang làm" */
  let roiKhoa='';
  function roiTrang(){
    if(finished||!attemptId||!REPORT_URL||REPORT_URL.indexOf('http')!==0||typeof S==='undefined'||!S) return;
    try{
      const th=(typeof THPT!=='undefined'&&THPT&&typeof THPT.daLam==='function');   /* bản đề thi THPT: chưa chấm trước khi nộp */
      const dl=th?QUIZ_DATA.map((_,i)=>THPT.daLam(i)):null;
      if(!(th?dl.some(x=>x>0):S.some(x=>x&&(x.status||x.att>0)))) return;            /* chưa làm câu nào: không gửi */
      const b=build(); if(th) b.answered=dl.filter(x=>x===2).length;
      const khoa=JSON.stringify([b.answers,b.answered,dl,S.map(x=>x?x.att||0:0)]);
      if(khoa===roiKhoa) return; roiKhoa=khoa;                                       /* không có gì mới: không gửi lại */
      const body=JSON.stringify(b); let ok=false;
      try{ ok=!!(navigator.sendBeacon&&navigator.sendBeacon(REPORT_URL,new Blob([body],{type:'text/plain;charset=utf-8'}))); }catch(e){}
      if(!ok) fetch(REPORT_URL,{method:'POST',mode:'no-cors',body,keepalive:body.length<60000}).catch(()=>{});
    }catch(e){}
  }
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden') roiTrang(); });
  addEventListener('pagehide',roiTrang);
  /* lưu tiến độ trên máy để tải lại trang thì làm tiếp, không làm lại từ đầu */
  function save(){ if(!attemptId) return; store({attemptId, picks:PICKS, S, cur, t0, done:finished, usedSec}); }
  function progress(){ save(); send(); }
  /* ---------- tạo file .xlsx ngay trong trình duyệt (không cần thư viện) ---------- */
  const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
  const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};
  function zip(files){ const enc=new TextEncoder(), parts=[], cen=[]; let off=0;
    const u16=v=>[v&255,(v>>>8)&255], u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
    files.forEach(f=>{ const name=enc.encode(f.name), data=enc.encode(f.data), c=crc32(data);
      const common=[...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0)];
      const loc=new Uint8Array([...u32(0x04034b50),...common]); parts.push(loc,name,data);
      cen.push(new Uint8Array([...u32(0x02014b50),...u16(20),...common,...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),name);
      off+=loc.length+name.length+data.length; });
    const cenSize=cen.reduce((a,b)=>a+b.length,0);
    const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cenSize),...u32(off),...u16(0)]);
    return new Blob([...parts,...cen,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}); }
  const x=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const col=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
  function sheetXML(rows,widths){ // rows: [[{v,s}]] ; s: 1=đậm tiêu đề, 2=đậm, 3=xuống dòng
    const cols=widths?'<cols>'+widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')+'</cols>':'';
    const data=rows.map((r,ri)=>`<row r="${ri+1}">`+r.map((c,ci)=>{ if(c==null)return ''; const o=typeof c==='object'?c:{v:c};
      const ref=col(ci)+(ri+1), st=o.s?` s="${o.s}"`:'';
      return typeof o.v==='number'?`<c r="${ref}"${st}><v>${o.v}</v></c>`:`<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${x(o.v)}</t></is></c>`;}).join('')+'</row>').join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols}<sheetData>${data}</sheetData></worksheet>`; }
  function xlsx(sheets){ const ns='http://schemas.openxmlformats.org/';
    const files=[
      {name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`},
      {name:'_rels/.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
      {name:'xl/workbook.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${x(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`},
      {name:'xl/_rels/workbook.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${ns}package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
      {name:'xl/styles.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${ns}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8E3FF"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fontId="1" applyFont="1"/><xf applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs></styleSheet>`},
      ...sheets.map((s,i)=>({name:`xl/worksheets/sheet${i+1}.xml`,data:sheetXML(s.rows,s.widths)}))];
    return zip(files); }
  function download(){
    const r=rec||build(), H=v=>({v,s:1}), B=v=>({v,s:2}), W=v=>({v,s:3});
    const tong=[[B('BÁO CÁO KẾT QUẢ BÀI TẬP')],[],
      ['Bài',r.lesson],['Họ và tên',r.name],['Lớp',r.cls],['Bắt đầu',r.start],['Nộp bài',r.submitted],['Thời gian làm',r.duration],[],
      ['Điểm (thang 10)',r.score10],['Số câu đúng',`${r.correct}/${r.total}`],['Đúng ngay lần 1',`${r.firstTry}/${r.total}`],
      ];
    const ct=[[H('Câu'),H('Dạng bài'),H('Kết quả'),H('Điểm'),H('Đáp án đúng')],
      ...r.detail.map(d=>[d.no,d.type,d.result,d.points,W(d.key)])];
    const blob=xlsx([{name:'Tổng quan',rows:tong,widths:[20,48]},{name:'Chi tiết từng câu',rows:ct,widths:[6,26,16,7,60]}]);
    const safe=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'');
    const fname=`KetQua_${safe(r.lessonId)}_${safe(r.cls)||'Lop'}_${safe(r.name)||'HocSinh'}.xlsx`;
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=fname; document.body.appendChild(a); a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},1500); return fname; }
  /* ---------- giao diện ---------- */
  function introForm(){ const st=student();
    return `<div class="rp-form"><label>Họ và tên <input id="rpName" autocomplete="name" maxlength="60" placeholder="VD: Nguyễn Minh An" value="${escRaw(st.name)}"></label>
      <label>Lớp <input id="rpClass" maxlength="20" placeholder="VD: ${DE.k}A" value="${escRaw(st.cls)}"></label>
      <div class="rp-err" id="rpErr"></div></div>`; }
  function guardStart(go){ const n=document.getElementById('rpName'), c=document.getElementById('rpClass');
    const nv=(n.value||'').replace(/\s+/g,' ').trim(), cv=(c.value||'').replace(/\s+/g,' ').trim();
    if(!nv||!cv){ document.getElementById('rpErr').textContent='Em hãy ghi đủ họ tên và lớp trước khi bắt đầu nhé.'; (nv?c:n).focus(); return; }
    localSet('rp_name',nv); localSet('rp_class',cv);
    const old=load();
    if(old&&old.done){ document.getElementById('rpErr').textContent='Em đã nộp đề này rồi. Mỗi bạn chỉ làm bài một lần.'; return; }
    if(old&&old.attemptId){ attemptId=old.attemptId; finished=false; go(old); return; }
    attemptId=Date.now().toString(36)+Math.random().toString(36).slice(2,8); finished=false; go(null); progress(); }
  function onResult(){ finished=true; rec=build();
    const acts=app.querySelectorAll('.actions'), act=acts[acts.length-1];
    if(act){ const b=document.createElement('button'); b.className='btn btn-xls'; b.id='xlsBtn'; b.textContent='Tải kết quả (Excel)'; b.onclick=download; act.insertBefore(b,act.firstChild);
    }
    if(act&&REPORT_URL&&REPORT_URL.indexOf('http')===0){ const g=document.createElement('div'); g.className='gui-tt'; g.id='guiTT'; g.dataset.id=attemptId; act.parentNode.insertBefore(g,act); }
    progress(); }
  function prefill(){ // trong LMS: lấy sẵn tên học sinh
    const ln=SCORM.get('cmi.learner_name','cmi.core.student_name'); if(!ln) return;
    const nm=ln.indexOf(',')>0?ln.split(',').map(s=>s.trim()).reverse().join(' '):ln;
    if(!student().name) localSet('rp_name',nm); const el=document.getElementById('rpName'); if(el&&!el.value) el.value=nm; }
  return {introForm,guardStart,onResult,prefill,download,build,progress};
})();
window.addEventListener('load',()=>{ REPORT.prefill(); });

/* ================= v4.2: GIỮ KHUNG HÌNH Ở NỘI DUNG BÀI ================= */
function _khung(){ const sb=document.querySelector('.statusbar'), hd=document.querySelector('header.topbar'), card=app.querySelector('.qcard');
  return {sb, sbH:(sb?sb.offsetHeight:0), hdH:(hd?hd.offsetHeight:0), card}; }
function _dichKhung(){ const k=_khung(); let top=k.hdH;                    // thanh tiến trình nằm ngay dưới tên bài
  if(window.matchMedia('(max-width:760px)').matches && k.card) top=k.card.getBoundingClientRect().top+window.scrollY-k.sbH-8;
  return Math.max(0,Math.round(top)); }
function ganKhung(smooth){ if(phase!=='quiz') return;
  const t=_dichKhung(); window.scrollTo({top:t, behavior:smooth?'smooth':'auto'});
  setTimeout(()=>{ if(phase!=='quiz') return; const t2=_dichKhung(); if(Math.abs(t2-t)>4) window.scrollTo({top:t2, behavior:'auto'}); }, 420); }
/* số có nhiều chữ số (2 000 000) không bị ngắt xuống dòng giữa các nhóm: đổi dấu cách thành dấu cách không ngắt khi hiển thị */
function giuSo(root){ const w=document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while((n=w.nextNode())){ const t=n.nodeValue; if(/\d \d{3}/.test(t)) n.nodeValue=t.replace(/(\d) (?=\d{3}(?!\d))/g,'$1\u00A0'); } }
new MutationObserver(()=>giuSo(app)).observe(app,{childList:true, subtree:true});
function hienPhanHoi(){ if(phase!=='quiz') return;
  setTimeout(()=>{ const k=_khung(); if(!k.card) return; const r=k.card.getBoundingClientRect();
    const want=r.bottom-window.innerHeight+16; if(want<=0) return;
    const fb=k.card.querySelector('.fb'); const lim=(fb?fb.getBoundingClientRect().top:r.top)-k.sbH-10;
    const d=Math.min(want, lim); if(d>0) window.scrollBy({top:d, behavior:'smooth'}); }, 60); }
renderIntro();

;
/* TOÀN MÀN HÌNH KHI BẮT ĐẦU 03/12/2026 */(function(){var ID={startBtn:1,batdau:1,lai:1};document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('button');if(!b||!ID[b.id])return;if(document.fullscreenElement||document.webkitFullscreenElement)return;var d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(!f)return;try{var p=f.call(d,{navigationUI:'hide'});if(p&&p.catch)p.catch(function(){});}catch(x){}},true);})();
;

/* === TRUNG TÂM: LINK CÓ HẠN + ĐỒNG HỒ 40 PHÚT (12/12/2026) ===
   1. Link mở bài phải do cổng trung tâm tạo (?k=…): chữ ký ECDSA P-256 trên {l: mã bài, e: hết hạn (giây)}; trang chỉ có khoá CÔNG KHAI.
      Giờ so theo giờ máy chủ (tiêu đề Date của github.io), không có thì giờ máy. Hết hạn → không vào được.
      Học sinh đã bắt đầu làm trước khi link hết hạn thì vẫn làm tiếp / tải lại được đến hết 40 phút của lượt đó.
   2. Đồng hồ 40 phút tính từ lúc bấm "Bắt đầu làm bài" (tải lại trang vẫn tính tiếp – theo t0 của lượt làm), còn 5 phút báo, hết giờ tự nộp. */
(function(){
  const PUB={"key_ops": ["verify"], "ext": true, "kty": "EC", "x": "OQZ1eNua5wK_cI_kEjOlDUp8DWM-D6r8wjZcGEX3BAU", "y": "ondrHdP-zbg0EpuLNyoKrHS3teGwKWtaFXjWcSw98ZU", "crv": "P-256"}, PHUT=DE.phut, CANH=5, KDL='nttt_han|'+LESSON_ID;
  const b64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u;};
  let lech=0;                                     /* giờ máy chủ − giờ máy (ms) */
  const bay=()=>Date.now()+lech;
  const st=document.createElement('style');
  st.textContent=`.nt-man{position:fixed;inset:0;z-index:5000;background:linear-gradient(160deg,#FFF8EC,#F3EEFF);display:flex;align-items:center;justify-content:center;padding:18px;font-family:inherit}
.nt-hop{background:#fff;border-radius:22px;max-width:460px;width:100%;padding:26px 24px;box-shadow:0 18px 50px rgba(60,40,120,.18);text-align:center;line-height:1.55;color:#2B2540}
.nt-hop .bt{font-size:2.6rem;line-height:1}.nt-hop h3{margin:8px 0 6px;font-size:1.3rem;color:#5B3CC4}.nt-hop p{margin:6px 0;color:#4A4560}
.nt-hop .lh{margin-top:12px;font-size:.92rem;color:#7A7490}
.pill.nt-gio{font-weight:800;font-variant-numeric:tabular-nums;background:#EEF7EE;color:#1E6B34;margin-left:6px;white-space:nowrap}
.pill.nt-gio.it{background:#FDE8EA;color:#A61B29;animation:ntNhay 1s steps(2) infinite}
@keyframes ntNhay{50%{opacity:.55}}
.nt-bao{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:4000;background:#A61B29;color:#fff;padding:12px 20px;border-radius:14px;
 box-shadow:0 10px 30px rgba(0,0,0,.25);font-weight:700;max-width:92vw;text-align:center;line-height:1.45}
.nt-bao button{margin-left:10px;background:#fff;color:#A61B29;border:0;border-radius:999px;padding:4px 14px;font-weight:800;cursor:pointer;font-family:inherit}`;
  document.head.appendChild(st);
  const man=document.createElement('div'); man.className='nt-man'; man.id='ntMan';
  man.innerHTML='<div class="nt-hop"><div class="bt">⏳</div><h3>Đang mở phiếu bài tập…</h3><p>Em chờ một chút nhé.</p></div>';
  document.body.appendChild(man);
  function chan(tieu,loi){ man.innerHTML=`<div class="nt-hop"><div class="bt">🔒</div><h3>${tieu}</h3><p>${loi}</p><p class="lh">Em hãy xin thầy cô link mới để làm bài.</p></div>`; }
  function hanLuot(){ try{ return +localStorage.getItem(KDL)||0; }catch(e){ return 0; } }
  async function gioMayChu(){
    try{ const ac=window.AbortController?new AbortController():null; const h=ac?setTimeout(()=>ac.abort(),4000):0;
      const r=await fetch(location.pathname+'?gio='+Date.now(),{method:'HEAD',cache:'no-store',signal:ac?ac.signal:undefined}); clearTimeout(h);
      const d=Date.parse(r.headers.get('Date')||''); if(d) lech=d-Date.now(); }catch(e){}
  }
  /* ---------- 30/12: link có mật khẩu (đuôi .m) – hỏi mật khẩu, đúng thì máy này nhớ đến khi link hết hạn ---------- */
  const chuanMk=s=>String(s||'').normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
  async function hoiMk(k,thu,het){
    let o={}; try{ o=JSON.parse(localStorage.getItem('nttt_mk')||'{}'); }catch(e){}
    if(o[k]&&await thu(o[k][0])) return true;
    return new Promise(xong=>{
      man.innerHTML='<form class="nt-hop" id="ntMk"><div class="bt">🔑</div><h3>Nhập mật khẩu để mở phiếu</h3><p>Mật khẩu do thầy cô gửi kèm link.</p><input id="ntO" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" aria-label="Mật khẩu" style="width:100%;box-sizing:border-box;margin:10px 0 4px;padding:12px 14px;border:2px solid #D9D0FA;border-radius:14px;font:inherit;font-size:1.2rem;font-weight:700;text-align:center;color:#2B2540;background:#fff"><p id="ntL" role="alert" style="color:#A61B29;font-weight:700;min-height:1.5em"></p><button id="ntV" style="background:#6B4FD8;color:#fff;border:0;border-radius:999px;padding:12px 32px;font:inherit;font-size:1.1rem;font-weight:800;cursor:pointer">Mở phiếu</button></form>';
      const f=document.getElementById('ntMk'), i=document.getElementById('ntO'), l=document.getElementById('ntL'), v=document.getElementById('ntV');
      ['keydown','keyup','keypress','pointerdown','touchstart'].forEach(t=>f.addEventListener(t,e=>e.stopPropagation())); try{ i.focus(); }catch(e){}
      i.oninput=()=>{ l.textContent=''; };
      f.onsubmit=async e=>{ e.preventDefault(); const mk=chuanMk(i.value); if(!mk){ l.textContent='Nhập mật khẩu nhé.'; return; }
        v.disabled=true; const d=await thu(mk); v.disabled=false;
        if(!d){ l.textContent='Mật khẩu chưa đúng, thử lại nhé.'; i.select(); return; }
        Object.keys(o).forEach(x=>{ if(!(o[x][1]>Date.now()-864e5)) delete o[x]; }); o[k]=[mk,het]; try{ localStorage.setItem('nttt_mk',JSON.stringify(o)); }catch(e){}
        xong(true); };
    });
  }
  async function kiem(){
    const kk=(new URLSearchParams(location.search).get('kk')||'').split('.'), coMkk=kk.length===4&&kk[3]==='m', laKhoa=(kk.length===3||coMkk)&&/^[a-z0-9]{1,30}$/.test(kk[0])&&/^[0-9a-z]{1,8}$/.test(kk[1]);
    const k=laKhoa?kk[1]+'.'+kk[2]+(coMkk?'.m':''):new URLSearchParams(location.search).get('k')||'';
    const p=k.split('.');
    const coMk=p.length===3&&p[2]==='m'&&/^[0-9a-z]{1,8}$/.test(p[0]);
    if(p.length!==2&&!coMk) return chan('Link chưa đúng','Phiếu này chỉ mở được bằng link thầy cô gửi từ cổng của trung tâm.');
    /* dạng gọn (13/12): k=<phút hết hạn, cơ số 36>.<chữ ký> – ký trên "LESSON_ID|<phút>"; dạng cũ: k=<JSON base64>.<chữ ký> */
    let tt, tin;
    if(/^[0-9a-z]{1,8}$/.test(p[0])){ tt={l:LESSON_ID,e:parseInt(p[0],36)*60}; tin=(laKhoa?'KHOA:'+kk[0]:LESSON_ID)+'|'+p[0]; }   /* 27/12: link cả khoá ký trên "KHOA:<mã bộ>|<phút>", chỉ mở phiếu cùng bộ */
    else { try{ tt=JSON.parse(new TextDecoder().decode(b64(p[0]))); }catch(e){ return chan('Link chưa đúng','Link bị thiếu hoặc sai ký tự. Em kiểm tra lại link nhé.'); } tin=p[0]; }
    let dung=false;
    try{ const key=await crypto.subtle.importKey('jwk',PUB,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
      const thu=async mk=>{ try{ return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,b64(p[1]),new TextEncoder().encode(tin+(coMk?'|MK:'+mk:''))); }catch(e){ return false; } };
      if(coMk){ await gioMayChu(); const dl=hanLuot(); dung=(bay()<tt.e*1000||(dl&&bay()<dl))?await hoiMk(k,thu,tt.e*1000):true; }   /* hết hạn thì khỏi hỏi, báo hết hạn ở dưới */
      else dung=await thu(''); }catch(e){ dung=false; }
    if(!dung||tt.l!==LESSON_ID||(laKhoa&&kk[0]!==LESSON_ID.split('_')[0].toLowerCase())) return chan('Link chưa đúng','Link không phải của phiếu này hoặc đã bị sửa.');
    await gioMayChu();
    const con=tt.e*1000-bay(), dl=hanLuot();
    if(con<=0&&!(dl&&bay()<dl)){
      const d=new Date(tt.e*1000), p2=n=>(n<10?'0':'')+n;
      return chan('Link đã hết hạn',`Link này hết hạn lúc ${p2(d.getHours())}:${p2(d.getMinutes())} ngày ${p2(d.getDate())}/${p2(d.getMonth()+1)}/${d.getFullYear()}.`);
    }
    man.remove(); window.NT_HAN=tt.e*1000; if(laKhoa) VE='../khoa/?k='+kk.join('.');
  }
  /* ---------- mở từ link cả khoá: nút về danh sách + đánh dấu phiếu đã nộp trên máy này ---------- */
  let VE='';
  document.addEventListener('click',e=>{ const b=VE&&e.target&&e.target.closest&&e.target.closest('#endBtn'); if(!b) return;
    e.stopImmediatePropagation(); e.preventDefault(); b.disabled=true; b.textContent='Đang về danh sách phiếu…'; setTimeout(()=>{ location.href=VE; },500); },true);
  function nutVe(){ if(!VE) return; const b=document.getElementById('endBtn'); if(b&&b.textContent==='Kết thúc') b.textContent='← Về danh sách phiếu';
    const s=document.getElementById('startBtn'); if(s&&!document.getElementById('ntVe')){ const a=document.createElement('a'); a.id='ntVe'; a.href=VE; a.textContent='← Danh sách phiếu';
      a.style.cssText='display:inline-block;margin:10px 12px 0 0;font-weight:700;color:#5B3CC4;text-decoration:none'; s.insertAdjacentElement('afterend',a); } }
  /* ---------- đồng hồ 40 phút ---------- */
  const TONG=PHUT*60000; let pill=null, daBao=false, daNop=false, daGhi=false;
  function hien(){ const sb=document.querySelector('.statusbar'); if(!sb) return null;
    if(!pill){ pill=document.createElement('span'); pill.className='pill nt-gio'; pill.id='ntGio'; pill.setAttribute('aria-live','off'); sb.appendChild(pill); }
    return pill; }
  function bao(txt,ms){ const b=document.createElement('div'); b.className='nt-bao'; b.setAttribute('role','alert');
    b.innerHTML=txt+'<button type="button">Đã hiểu</button>'; b.querySelector('button').onclick=()=>b.remove(); document.body.appendChild(b);
    if(ms) setTimeout(()=>b.remove(),ms); }
  function tick(){
    if(typeof phase==='undefined') return; nutVe();
    if(phase==='result'&&!daGhi){ daGhi=true; try{ const o=JSON.parse(localStorage.getItem('nttt_xong')||'{}'); o[LESSON_ID]=Date.now(); localStorage.setItem('nttt_xong',JSON.stringify(o)); }catch(e){} }
    if(phase!=='quiz'){ if(pill&&phase!=='intro'){ pill.classList.remove('it'); } return; }
    if(!t0) return;
    try{ const dl=t0+TONG; if(hanLuot()!==dl) localStorage.setItem(KDL,String(dl)); }catch(e){}
    const con=Math.max(0,t0+TONG-Date.now()), s=Math.ceil(con/1000), mm=Math.floor(s/60), ss=s%60;
    const p=hien(); if(p){ p.textContent='⏱ '+mm+':'+(ss<10?'0':'')+ss; p.classList.toggle('it',con<=CANH*60000); p.title='Thời gian còn lại'; }
    if(con<=CANH*60000&&con>0&&!daBao){ daBao=true; bao('⏰ Còn '+CANH+' phút nữa là hết giờ. Em kiểm tra lại và làm nốt các câu còn lại nhé!',15000); }
    if(con<=0&&!daNop){ daNop=true;
      try{ stopAudio(); }catch(e){}
      try{ showResult(); }catch(e){}
      bao('⌛ Hết '+PHUT+' phút – bài đã tự nộp.'+(REPORT_URL?' Kết quả đã được gửi về thầy cô.':''),0);
    }
  }
  setInterval(tick,500);
  kiem();
})();
