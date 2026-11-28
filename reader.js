(() => {
  'use strict';
  const pages = window.ATLAS_PAGES || [];
  const $ = id => document.getElementById(id);
  const els = {
    toc:$('toc'), tocBackdrop:$('tocBackdrop'), directory:$('pageDirectory'),
    paper:$('paper'), wrap:$('paperWrap'), body:$('readingBody'),
    video:$('pageVideo'), poster:$('pagePoster'), turn:$('turnSheet'),
    hotspots:$('indexHotspots'), heading:$('pageTitle'), kicker:$('pageKicker'),
    meta:$('pageMeta'), current:$('pageCurrent'), total:$('pageTotal'),
    slider:$('pageSlider'), status:$('readStatus'), playOverlay:$('playOverlay'),
    prev:$('prevButton'),next:$('nextButton'), prevRail:$('prevRail'),nextRail:$('nextRail'),
    pauseButton:$('pauseButton'),pauseLabel:$('pauseLabel'),pauseSymbol:$('pauseSymbol'),
    toast:$('toast')
  };
  if (!pages.length) { document.body.innerText='Magazine assets missing: pages.js'; return; }
  const q=window.matchMedia('(prefers-reduced-motion: reduce)');
  let pageIdx=0, turning=false, playing=true, toastTimer=0, turnTimer=0, desiredIndex=null;
  const pad = n => String(n).padStart(2,'0');
  const clamp = i => Math.max(0,Math.min(i,pages.length-1));

  function toast(msg){
    els.toast.textContent=msg;els.toast.classList.add('visible');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>els.toast.classList.remove('visible'),3600);
  }
  function openToc(){ els.toc.classList.add('open');els.tocBackdrop.hidden=false; document.body.style.setProperty('--tocOpen','1'); }
  function closeToc(){ els.toc.classList.remove('open');els.tocBackdrop.hidden=true; }
  $('openToc').addEventListener('click',openToc);
  $('closeToc').addEventListener('click',closeToc);
  els.tocBackdrop.addEventListener('click',closeToc);

  function directory(){
    const frag=document.createDocumentFragment();
    for(const p of pages){
      const btn=document.createElement('button');btn.type='button';btn.className='directory-item';
      btn.dataset.page=p.number;btn.style.setProperty('--rowaccent',p.accent);
      const image=document.createElement('img');image.src=p.thumb;image.alt='';image.loading=p.number>8?'lazy':'eager';
      const copy=document.createElement('span');copy.className='directory-copy';
      const num=document.createElement('span');num.className='directory-number';num.textContent='PAGE '+pad(p.number);
      const title=document.createElement('span');title.className='directory-title';title.textContent=p.title;
      const point=document.createElement('span');point.className='directory-point';
      copy.append(num,title);btn.append(image,copy,point);
      btn.addEventListener('click',()=>{go(p.number-1);closeToc();});frag.appendChild(btn);
    }
    els.directory.appendChild(frag);
    els.total.textContent=pad(pages.length);els.slider.max=String(pages.length);
  }
  function hotspots(){
    els.hotspots.replaceChildren();
    if(pages[pageIdx].number!==2) return;
    const order=['Liora','Selene','Vesper','Elara','Isolde','Aurelia','Sable','Rowan','Maren','Freya','Nyra','Cassia'];
    const firstPageByCharacter={};
    for(const p of pages){for(const name of p.people){if(firstPageByCharacter[name]===undefined)firstPageByCharacter[name]=p.number;}}
    for(let idx=0;idx<order.length;idx++){
      const name=order[idx], row=Math.floor(idx/2),col=idx%2;
      const b=document.createElement('button');b.type='button';
      b.style.cssText=`left:${col?51.5:7.5}%;top:${23+row*10.82}%;width:40.8%;height:9.83%;`;
      b.title=`${name} — first gallery page ${pad(firstPageByCharacter[name])}`;
      b.setAttribute('aria-label',b.title);
      b.addEventListener('click',ev=>{ev.stopPropagation();go(firstPageByCharacter[name]-1);});
      els.hotspots.appendChild(b);
    }
  }
  function setPageUI(){
    const p=pages[pageIdx];
    document.documentElement.style.setProperty('--accent',p.accent);
    els.heading.textContent=p.title;els.kicker.textContent=p.kicker;
    els.meta.textContent=`CHROMATIC ARCHIVE  /  PAGE ${pad(p.number)}`;
    els.current.textContent=pad(p.number);els.slider.value=String(p.number);
    els.slider.style.background=`linear-gradient(90deg, ${p.accent} ${100*(p.number-1)/(pages.length-1)}%, transparent 0)`;
    els.status.textContent=`MOTION · ${p.duration} S LOOP`;
    els.prev.disabled=els.prevRail.disabled=pageIdx===0;
    els.next.disabled=els.nextRail.disabled=pageIdx===pages.length-1;
    for(const b of els.directory.querySelectorAll('button[data-page]')){
      if(Number(b.dataset.page)===p.number){b.setAttribute('aria-current','page');b.scrollIntoView({block:'nearest',behavior:'instant'});}else b.removeAttribute('aria-current');
    }
    const newHash='#page='+pad(p.number);
    if(location.hash!==newHash){
      try{history.replaceState(null,'',newHash);}catch{location.hash=newHash;}
    }
    hotspots();
  }
  async function play(){
    if(!playing) return;
    try {await els.video.play();els.playOverlay.hidden=true;}
    catch (error) {if(error.name !== 'AbortError' && playing && els.video.paused) els.playOverlay.hidden=false;}
  }
  function loadPage(n,first=false){
    pageIdx=clamp(n);const p=pages[pageIdx];
    els.video.pause();els.video.classList.remove('is-ready');
    els.poster.src=p.poster;els.poster.alt=`Page ${p.number}: ${p.title}`;
    els.video.poster=p.poster;
    els.video.src=p.video;
    els.video.load();
    setPageUI();
    els.playOverlay.hidden=true;
    if(!first) document.title=`${pad(p.number)} · ${p.title} — ATLAS OF ELSEWHERE`;
    if(playing)play();
  }
  function go(n){
    const target=clamp(n);
    if(target===pageIdx){closeToc();return;}
    if(turning){desiredIndex=target;return;}
    turning=true;
    const oldPoster=pages[pageIdx].poster;
    const direction=target>pageIdx?'next':'prev';
    els.video.pause();els.video.classList.add('is-transitioning');
    els.turn.style.backgroundImage=`url('${oldPoster}')`;
    els.paper.classList.add(direction==='next'?'is-flipping-next':'is-flipping-prev');
    els.poster.src=pages[target].poster;
    els.poster.alt=`Page ${pages[target].number}: ${pages[target].title}`;
    const time=q.matches?60:540;
    clearTimeout(turnTimer);
    turnTimer=setTimeout(()=>{
      els.paper.classList.remove('is-flipping-next','is-flipping-prev');
      els.video.classList.remove('is-transitioning');
      loadPage(target);
      turning=false;
      if(desiredIndex!==null && desiredIndex!==pageIdx){const next=desiredIndex;desiredIndex=null;go(next);}else desiredIndex=null;
    },time);
  }
  function togglePause(){
    playing=!playing;
    if(playing){play();}else{els.video.pause();els.playOverlay.hidden=true;}
    els.pauseSymbol.textContent=playing?'Ⅱ':'▶';
    els.pauseLabel.textContent=playing?'PAUSE':'PLAY';
    els.pauseButton.setAttribute('aria-label',playing?'Pause animation':'Resume animation');
  }
  els.video.addEventListener('canplay',()=>{els.video.classList.add('is-ready');});
  els.video.addEventListener('error',()=>{
    if(els.video.error){els.playOverlay.hidden=true;toast('Animation is temporarily unavailable. Please try again later.');}
  });
  els.pauseButton.addEventListener('click',togglePause);
  els.playOverlay.addEventListener('click',()=>{playing=true;els.pauseSymbol.textContent='Ⅱ';els.pauseLabel.textContent='PAUSE';play();});
  els.prev.addEventListener('click',()=>go(pageIdx-1));els.prevRail.addEventListener('click',()=>go(pageIdx-1));
  els.next.addEventListener('click',()=>go(pageIdx+1));els.nextRail.addEventListener('click',()=>go(pageIdx+1));
  els.slider.addEventListener('change',ev=>go(Number(ev.target.value)-1));
  $('fullscreenButton').addEventListener('click',async()=>{
    try {if(document.fullscreenElement){await document.exitFullscreen();}else await els.body.requestFullscreen();}
    catch{toast('Fullscreen is unavailable in this browser.');}
  });
  $('shareButton').addEventListener('click',async()=>{
    if(location.protocol==='file:'){toast('This is a local copy. To share a link, host the complete folder on your own site.');return;}
    if(location.hostname==='localhost'||location.hostname==='127.0.0.1'){toast('localhost is only visible on this device. Publish the folder to share it.');return;}
    try {if(navigator.share){await navigator.share({title:'Atlas of Elsewhere — Living Edition',url:location.href});return;}}
    catch(e){if(e.name==='AbortError')return;}
    try{await navigator.clipboard.writeText(location.href);toast('Link copied.');}
    catch{toast('Copy the current URL from your address bar to share this page.');}
  });
  document.addEventListener('keydown',ev=>{
    if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.target.closest('input,button,textarea'))return;
    if(ev.key==='ArrowRight'||ev.key==='PageDown'){go(pageIdx+1);ev.preventDefault();}
    if(ev.key==='ArrowLeft'||ev.key==='PageUp'){go(pageIdx-1);ev.preventDefault();}
    if(ev.key==='Home'){go(0);ev.preventDefault();}
    if(ev.key==='End'){go(pages.length-1);ev.preventDefault();}
    if(ev.key===' '){togglePause();ev.preventDefault();}
    if(ev.key==='Escape')closeToc();
  });
  let touchStart=null;
  els.body.addEventListener('touchstart',ev=>{
    if(ev.touches.length!==1)return;
    touchStart={x:ev.touches[0].clientX,y:ev.touches[0].clientY};
  },{passive:true});
  els.body.addEventListener('touchend',ev=>{
    if(!touchStart||ev.changedTouches.length!==1)return;
    const dx=ev.changedTouches[0].clientX-touchStart.x,dy=ev.changedTouches[0].clientY-touchStart.y;
    touchStart=null;if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.35)go(pageIdx+(dx<0?1:-1));
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)els.video.pause(); else if(playing)play();
  });
  window.addEventListener('hashchange',()=>{
    const m=location.hash.match(/page=(\d+)/);if(m)go(Number(m[1])-1);
  });
  directory();
  const match=location.hash.match(/page=(\d+)/);
  loadPage(match?Number(match[1])-1:0,true);
})();

