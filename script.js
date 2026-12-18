const menu = document.querySelector('.menu-toggle');
const nav = document.getElementById('nav');
function closeMenu(){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Menüyü aç')}
menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Menüyü kapat':'Menüyü aç')});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
const sections=[...document.querySelectorAll('main section[id]')];
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){nav.querySelectorAll('a').forEach(a=>{const active=a.getAttribute('href')===`#${entry.target.id}`;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}},{rootMargin:'-20% 0px -60% 0px'});sections.forEach(s=>observer.observe(s))}
function setupFilter(buttonSelector,itemSelector,filterData,itemData){const buttons=[...document.querySelectorAll(buttonSelector)];const items=[...document.querySelectorAll(itemSelector)];buttons.forEach(button=>button.addEventListener('click',()=>{const value=button.dataset[filterData];buttons.forEach(b=>{const selected=b===button;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))});items.forEach(item=>{item.hidden=value!=='all'&&item.dataset[itemData]!==value})}))}
setupFilter('[data-pub-filter]','.pub-card','pubFilter','type');setupFilter('[data-social-filter]','[data-social]','socialFilter','social');
const details={
 book:{category:'KİTAP ÇALIŞMASI',title:'Yarım Kalan İnşaatlar',body:'<p><strong>Hak Sahipleri İçin Hukuki ve Uygulamalı Tamamlama Rehberi</strong></p><p>Yazarlar: Av. Gürhan Gülsevin ve Can Volkan Dökmeci.</p><p>Kitap, yarım kalan konut projelerini yalnızca bir inşaat sorunu olarak değil; hak sahiplerinin hukuki konumu, ortak irade, teknik yapılabilirlik ve finansman açısından ele alan uygulamaya dönük bir başvuru çalışmasıdır.</p><ul><li>Hak sahipliği ve belgelerin değerlendirilmesi</li><li>İnşaat tamamlama sürecinde izlenebilecek yöntemler</li><li>İdari, hukuki ve teknik konulara ilişkin uygulama araçları</li><li>50 Soru–50 Cevap ile genişletilmiş açıklamalar</li></ul><p class="dialog-status">215 sayfalık mevcut çalışma sürümü yayınevi ve yazar incelemesine yönelik hazırlanmıştır. Kesin baskı, satış veya yayın tarihi ilan edilmemiştir.</p>'},
 international:{category:'KARŞILAŞTIRMALI ARAŞTIRMA · 18 ARALIK 2026',title:'Yarım Kalan Konut Projeleri Nasıl Tamamlanıyor?',body:'<p><strong>Beş ülkeden çözüm modelleri ve Türkiye için bir karar çerçevesi</strong></p><p>Hindistan, Malezya, İrlanda, Dubai ve Brezilya uygulamalarını inceleyen araştırma; projeyi devralma yetkisi, finansman kaynağı, geri ödeme riski ve hak sahipleri açısından belgelenen sonuçları karşılaştırır.</p><p>Çalışmanın temel önerisi, geri ödenebilir yatırım ihtiyacı ile kalıcı finansman açığını ayıran, karar ve uygulama yetkilerini açıklığa kavuşturan ve başarıyı konut bazında teslim sonuçlarıyla izleyen bir değerlendirme düzenidir.</p><p class="dialog-status">Araştırma ve dergi başvuru hazırlığı. Bu çalışma yayımlanmış veya hakem onayı almış gibi sunulmamaktadır.</p>'},
 policy:{category:'AKADEMİK MAKALE TASLAĞI · 2026',title:'Türkiye’de Yarım Kalan Konut Projelerinin Bir Kamu Politikası Sorunu Olarak Değerlendirilmesi',body:'<p><strong>Uluslararası Uygulamalar ve Bütünleşik Çözüm Modeli Önerisi</strong></p><p>Bu araştırma yarım kalan konut projelerinin bireysel sözleşme uyuşmazlıklarının ötesinde bir kamu politikası meselesi olup olmadığını inceler. Türkiye, Hindistan ve Malezya deneyimleri doküman ve mevzuat incelemesi çerçevesinde karşılaştırılır.</p><p>Önerilen Ulusal Konut Tamamlama ve Güvence Modeli; erken uyarı, geri ödemeli tamamlama finansmanı, kurumsal iş birliği, katılımcı yönetişim, denetim ve hukuki tamamlama bileşenlerini bir araya getirir.</p><p class="dialog-status">Akademik çalışma taslağıdır; hakemli dergide yayımlanma durumu doğrulanmamıştır.</p>'}
};
const dialog=document.getElementById('detail-dialog');const dialogCategory=document.getElementById('dialog-category');const dialogContent=document.getElementById('dialog-content');const closeDialog=document.getElementById('dialog-close');let opener=null;
function showDialog(trigger,category){opener=trigger;dialogCategory.textContent=category;dialog.showModal();closeDialog.focus()}
document.querySelectorAll('[data-detail]').forEach(btn=>btn.addEventListener('click',()=>{const detail=details[btn.dataset.detail];dialogContent.innerHTML=`<h2 id="dialog-title">${detail.title}</h2>${detail.body}`;showDialog(btn,detail.category)}));
document.querySelectorAll('[data-gallery]').forEach(btn=>btn.addEventListener('click',()=>{dialogContent.replaceChildren();const img=document.createElement('img');img.src=btn.dataset.gallery;img.alt=btn.dataset.caption;const title=document.createElement('p');title.className='caption';title.id='dialog-title';title.textContent=btn.dataset.caption;dialogContent.append(img,title);showDialog(btn,'İÇERİK GÖRSELİ')}));
closeDialog.addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});dialog.addEventListener('close',()=>{opener?.focus();dialogContent.replaceChildren()});
const copyButton=document.querySelector('[data-copy]');copyButton.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(copyButton.dataset.copy);document.getElementById('copy-status').textContent='E-posta adresi kopyalandı.'}catch{document.getElementById('copy-status').textContent='Kopyalama desteklenmiyor. Adresi yukarıdan seçip kopyalayabilirsiniz.'}});

/* =====================================================================
   HAREKET VE EFEKT KATMANI
   ===================================================================== */
(()=>{
const root=document.documentElement;
const motion=root.classList.contains('motion');
const finePointer=matchMedia('(hover:hover) and (pointer:fine)').matches;
const header=document.querySelector('.header');
const toTop=document.querySelector('.to-top');

/* Kaydırma: ilerleme çubuğu, menü, başa dön */
let scrollQueued=false;
function onScroll(){
  const max=root.scrollHeight-innerHeight;
  root.style.setProperty('--p',max>0?(scrollY/max).toFixed(4):0);
  header.classList.toggle('scrolled',scrollY>30);
  toTop.classList.toggle('show',scrollY>700);
  scrollQueued=false;
}
addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(onScroll)}},{passive:true});
addEventListener('resize',onScroll,{passive:true});
onScroll();

/* Sayaçlar */
const counters=[...document.querySelectorAll('[data-count]')];
const fmt=(n,plain)=>plain?String(n):n.toLocaleString('tr-TR');
function runCounter(el){
  const end=+el.dataset.count,start=+(el.dataset.from||0),plain='plain' in el.dataset,dur=2000,t0=performance.now();
  (function step(t){const k=Math.min((t-t0)/dur,1),e=1-Math.pow(2,-10*k);el.textContent=fmt(Math.round(start+(end-start)*(k===1?1:e)),plain);if(k<1)requestAnimationFrame(step)})(t0);
}

if(!motion||!('IntersectionObserver' in window))return;

/* Kaydırınca belirme */
const SEL=['.section-head','.about-photo','.about-content>*','.timeline-title','.work-card','.principles>div','.featured-book','.archive-head','.pub-card','.orcid','.social-toolbar','.social-card','.social-reels','.social-foot','.press-row','.press-more','.contact-grid>div'].join(',');
const targets=[...document.querySelectorAll(SEL)];
targets.forEach(el=>{
  el.classList.add(el.matches('.about-photo')?'reveal-clip':'reveal');
  const sib=[...el.parentElement.children].filter(c=>targets.includes(c));
  el.dataset.d=Math.min(sib.indexOf(el),6)*95;
});
const io=new IntersectionObserver(entries=>{
  for(const e of entries){
    if(!e.isIntersecting)continue;
    const el=e.target;io.unobserve(el);
    const d=+el.dataset.d||0;
    el.style.transitionDelay=d+'ms';
    el.classList.add('in');
    setTimeout(()=>{el.style.transitionDelay=''},d+1300);
  }
},{rootMargin:'0px 0px -8% 0px',threshold:.08});
targets.forEach(el=>io.observe(el));

/* Rakam şeridi ve zaman çizelgesi */
counters.forEach(el=>{el.textContent=fmt(+(el.dataset.from||0),'plain' in el.dataset)});
document.querySelectorAll('.timeline li').forEach((li,i)=>li.style.setProperty('--i',i));
const once=new IntersectionObserver(entries=>{
  for(const e of entries){
    if(!e.isIntersecting)continue;
    once.unobserve(e.target);
    e.target.classList.add('in');
    if(e.target.matches('.focus-strip')){const go=()=>e.target.querySelectorAll('[data-count]').forEach(runCounter);performance.now()<1500?setTimeout(go,1100):go()}
  }
},{threshold:.35});
document.querySelectorAll('.focus-strip,.timeline').forEach(el=>once.observe(el));

/* Filtre değişiminde yumuşak yeniden diziliş */
[['[data-pub-filter]','.pub-card'],['[data-social-filter]','[data-social]']].forEach(([btnSel,itemSel])=>{
  document.querySelectorAll(btnSel).forEach(btn=>btn.addEventListener('click',()=>{
    let i=0;
    document.querySelectorAll(itemSel).forEach(item=>{
      item.classList.remove('pop');
      if(item.hidden)return;
      item.classList.add('in');
      void item.offsetWidth;
      item.style.animationDelay=(i++*70)+'ms';
      item.classList.add('pop');
    });
  }));
});

/* Açılış: altın toz ağı (dayanışma ağı metaforu) */
const hero=document.querySelector('.hero');
const canvas=document.querySelector('.hero-canvas');
const ctx=canvas&&canvas.getContext('2d');
let W=0,H=0,dpr=1,parts=[],running=false,heroVisible=true,mouse={x:-9999,y:-9999};
function sizeCanvas(){
  dpr=Math.min(devicePixelRatio||1,2);
  W=hero.clientWidth;H=hero.clientHeight;
  canvas.width=W*dpr;canvas.height=H*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const n=Math.round(Math.min(80,Math.max(28,W*H/16000)));
  parts=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.18,vy:-(.06+Math.random()*.22),r:.6+Math.random()*1.6,tw:Math.random()*Math.PI*2}));
}
function frame(t){
  if(!running)return;
  ctx.clearRect(0,0,W,H);
  const link=Math.min(140,W/8);
  for(const p of parts){
    p.x+=p.vx;p.y+=p.vy;
    const dx=p.x-mouse.x,dy=p.y-mouse.y,dd=dx*dx+dy*dy;
    if(dd<14400){const f=(1-Math.sqrt(dd)/120)*.6;p.x+=dx/120*f;p.y+=dy/120*f}
    if(p.y<-10){p.y=H+10;p.x=Math.random()*W}
    if(p.x<-10)p.x=W+10;else if(p.x>W+10)p.x=-10;
  }
  ctx.lineWidth=.6;
  for(let i=0;i<parts.length;i++){
    const a=parts[i];
    for(let j=i+1;j<parts.length;j++){
      const b=parts[j],dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy;
      if(d<link*link){ctx.strokeStyle=`rgba(210,188,158,${(1-Math.sqrt(d)/link)*.16})`;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
    }
  }
  for(const p of parts){
    const al=.35+.4*Math.sin(t*.0012+p.tw);
    ctx.fillStyle=`rgba(232,214,187,${al})`;
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill();
  }
  requestAnimationFrame(frame);
}
function setRunning(){
  const want=heroVisible&&!document.hidden;
  if(want&&!running){running=true;requestAnimationFrame(frame)}
  else if(!want)running=false;
}
if(ctx){
  sizeCanvas();
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(sizeCanvas,150)},{passive:true});
  new IntersectionObserver(([e])=>{heroVisible=e.isIntersecting;setRunning()}).observe(hero);
  document.addEventListener('visibilitychange',setRunning);
  setRunning();
}

/* Açılış: ışık huzmesi ve portre derinliği fareyi izler */
const frameEl=document.querySelector('.portrait-frame');
if(finePointer){
  let hq=false,hx=0,hy=0;
  hero.addEventListener('pointermove',e=>{
    const r=hero.getBoundingClientRect();hx=e.clientX-r.left;hy=e.clientY-r.top;
    mouse.x=hx;mouse.y=hy;
    if(hq)return;hq=true;
    requestAnimationFrame(()=>{
      hero.style.setProperty('--mx',hx+'px');hero.style.setProperty('--my',hy+'px');
      const nx=hx/r.width-.5,ny=hy/r.height-.5;
      frameEl.style.setProperty('--px',(nx*-14).toFixed(1)+'px');
      frameEl.style.setProperty('--py',(ny*-12).toFixed(1)+'px');
      hq=false;
    });
  });
  hero.addEventListener('pointerleave',()=>{mouse.x=mouse.y=-9999;frameEl.style.setProperty('--px','0px');frameEl.style.setProperty('--py','0px')});

  /* Kartlarda fareyi izleyen ışık */
  document.querySelectorAll('.work-card').forEach(card=>card.addEventListener('pointermove',e=>{
    const r=card.getBoundingClientRect();
    card.style.setProperty('--cx',(e.clientX-r.left)+'px');card.style.setProperty('--cy',(e.clientY-r.top)+'px');
  }));

  /* Kitap: 3B eğim */
  const book=document.querySelector('.featured-book'),cover=document.querySelector('.book-cover');
  if(book&&cover){
    book.addEventListener('pointermove',e=>{
      const r=cover.getBoundingClientRect();
      const nx=Math.max(-1,Math.min(1,(e.clientX-(r.left+r.width/2))/(r.width*1.6)));
      const ny=Math.max(-1,Math.min(1,(e.clientY-(r.top+r.height/2))/(r.height*1.2)));
      cover.style.setProperty('--ry',(nx*16-2).toFixed(2)+'deg');
      cover.style.setProperty('--rx',(-ny*10).toFixed(2)+'deg');
      cover.style.setProperty('--shine',(40+nx*35).toFixed(0)+'%');
      cover.style.setProperty('--bsx',(-nx*18+6).toFixed(0)+'px');
    });
    book.addEventListener('pointerleave',()=>['--ry','--rx','--shine','--bsx'].forEach(v=>cover.style.removeProperty(v)));
  }
}
})();
