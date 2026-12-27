# Bản vá khung mầm non / tiền tiểu học 27/12/2026: mũi tên lùi – tới hai bên, mở khoá tiến trình, bong bóng lời chào
# va(s) trả về HTML đã vá (vá lại lần nữa thì thay bản cũ). Chạy thẳng: python3 va_mui_ten.py <tệp index.html ...>
import re,sys
DAU='/* === MŨI TÊN + MỞ KHOÁ TIẾN TRÌNH 27/12/2026 === */'; CUOI='/* === HẾT MŨI TÊN === */'
CSS=DAU+'''
.muiTen{position:fixed;top:56%;transform:translateY(-50%);z-index:30;width:clamp(44px,5.4vw,72px);height:clamp(58px,8vw,96px);border:0;border-radius:18px;background:rgba(255,255,255,.92);color:var(--mint1);box-shadow:0 4px 12px rgba(0,0,0,.2);cursor:pointer;display:none;align-items:center;justify-content:center;padding:0;touch-action:manipulation}
.muiTen svg{width:58%;height:58%;fill:none;stroke:currentColor;stroke-width:4.2;stroke-linecap:round;stroke-linejoin:round}
.muiTen:active{transform:translateY(-50%) scale(.92)}.muiTen:disabled{opacity:.3;cursor:default}
#mtLui{left:8px}#mtToi{right:8px}
body.mtChay .muiTen{display:flex}
body.mtChay #san{margin-left:calc(clamp(44px,5.4vw,72px) + 16px);margin-right:calc(clamp(44px,5.4vw,72px) + 16px)}
#duong .chang{cursor:pointer;z-index:2}#duong .chang::after{content:"";position:absolute;inset:-14px -7px}
#duong .chang.nay{border-color:#FFB300;box-shadow:0 0 0 3px rgba(255,179,0,.45)}#duong #sau{pointer-events:none}
@media (max-aspect-ratio:1/1){
  body.mtChay #san{margin-left:14px;margin-right:14px;margin-bottom:112px}
  body.dangchoi.mtChay::after{bottom:84px}
  .muiTen{top:auto;bottom:10px;transform:none;width:84px;height:62px}.muiTen:active{transform:scale(.92)}
  body.mtChay #sauGoc{left:50%;margin-left:-36px;width:72px}
}
.loiChao{position:relative;background:#fff;border:4px solid var(--mint2);border-radius:26px;padding:.7em 1.1em;font-weight:800;font-size:clamp(19px,3.2vmin,34px);line-height:1.4;color:#33413B;max-width:min(88%,860px);text-align:center;animation:hien .35s}
.loiChao::after{content:"";position:absolute;left:50%;bottom:-17px;margin-left:-13px;border:13px solid transparent;border-bottom:0;border-top-color:var(--mint2)}
.sauChao{width:clamp(130px,30vmin,280px);margin-top:14px;filter:drop-shadow(0 4px 4px rgba(0,0,0,.2))}
'''+CUOI
JS=DAU+'''
(function(){
  const mt=(id,ten,d)=>{ const b=document.createElement('button'); b.id=id; b.type='button'; b.className='muiTen'; b.setAttribute('aria-label',ten); b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'; document.body.appendChild(b); return b; };
  const lui=mt('mtLui','Lượt trước','M15.5 4L7.5 12l8 8'), toi=mt('mtToi','Lượt sau','M8.5 4l8 8-8 8');
  // lượt chưa chơi kế tiếp tính từ i (vòng lại từ đầu); đã chơi hết thì -1
  const chuaChoi=i=>{ const n=DL.luot.length; for(let k=1;k<=n;k++){ const j=(i+k)%n; if(!xong.has(j)) return j; } return -1; };
  const nhan=()=>{ lui.disabled=luot<=0; const cuoi=luot===DL.luot.length-1; toi.disabled=false; toi.setAttribute('aria-label',cuoi&&chuaChoi(luot)<0?'Kết thúc':'Lượt sau'); };
  lui.onclick=()=>{ if(luot>0) moLuot(luot-1); };
  toi.onclick=()=>{ if(luot+1<DL.luot.length){ moLuot(luot+1); return; }
    const j=chuaChoi(luot); if(j<0) ketThuc(); else if(j!==luot) moLuot(j); else if(tiengDoc.paused) doc(DL.luot[luot].am); };   // chỉ còn lượt này chưa chơi thì nhắc lại câu hỏi
  const ml=moLuot; moLuot=function(i){ document.body.classList.add('mtChay'); const r=ml.apply(this,arguments); nhan(); return r; };
  const mc=manChao; manChao=function(){ document.body.classList.remove('mtChay'); return mc.apply(this,arguments); };
  const kt=ketThuc; ketThuc=function(){ document.body.classList.remove('mtChay'); return kt.apply(this,arguments); };
  const vd=veDuong; veDuong=function(){ vd.apply(this,arguments); document.querySelectorAll('#duong .chang').forEach((e,i)=>{ e.classList.toggle('nay',i===luot); e.title='Lượt '+(i+1); e.onclick=()=>{ if(document.body.classList.contains('mtChay')&&i!==luot) moLuot(i); }; }); };
  // chơi lại một lượt cũ thì giữ kết quả lần đầu; xong một lượt thì sang lượt chưa chơi, hết mới tổng kết
  xongLuot=async function(ms=600,my=phien){ if(!con(my)) return; ms=Math.max(ms,1200); khoa=true; khoaSan(ms+1500); const i=luot;
    if(!xong.has(i)) KQ[i]=tuLam?'S':(saiTong===0?'Đ':'Đ2'); xong.add(i); veDuong(); await ngu(ms); if(!con(my)) return;
    const j=chuaChoi(i); if(j<0) ketThuc(); else moLuot(j); };
  // lời chào: Sâu Đo nói trong bong bóng rồi mới vào lượt 1
  const d0=doc; doc=function(k){ if(k==='chao_be'&&luot<0){ const m=document.createElement('div'); m.className='man chao'; m.style.background='none'; const b=document.createElement('div'); b.className='loiChao'; b.textContent=DL.loi_chao||(DL.ma.startsWith('MamNonNu')?'Xin chào bé! Tớ là Sâu Đo. Bé cùng tớ chơi nhé!':'Xin chào bé! Tớ là Sâu Đo. Hôm nay bé cùng tớ chơi nhé!');
      const s=document.createElement('img'); s.className='sauChao'; s.src=A.saudo_chao; s.alt=''; m.append(b,s); san.innerHTML=''; san.appendChild(m); $('#sauGoc').style.display='none'; const xg=()=>{ $('#sauGoc').style.display='block'; };
      return Promise.all([d0(k),ngu(DL.am.chao_be?0:2500)]).then(xg); } return d0.apply(this,arguments); };
})();
'''+CUOI
def va(s):
    s=re.sub(r'<(style|script)>'+re.escape(DAU)+r'.*?'+re.escape(CUOI)+r'</\1>\n?','',s,flags=re.S)
    for t in('async function moLuot(i){','async function xongLuot(ms=600, my=phien){','function veDuong(){',"await doc('chao_be'); moLuot(0);",'</body>'): assert s.count(t)==1,(t,s.count(t))
    i=s.index('</head>'); s=s[:i]+'<style>'+CSS+'</style>\n'+s[i:]
    i=s.rindex('</body>'); return s[:i]+'<script>'+JS+'</script>\n'+s[i:]
if __name__=='__main__':
    for f in sys.argv[1:]:
        s=open(f,encoding='utf8',newline='').read(); open(f,'w',encoding='utf8',newline='').write(va(s))
    print('đã vá',len(sys.argv)-1)
