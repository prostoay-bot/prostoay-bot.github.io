(() => {
  const $ = id => document.getElementById(id);
  const scenes = ['envelopeScene','frostScene','storyScene','snowflakeScene','albumScene','familyScene','finalScene'].map($);
  const music = $('musicTrack');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = [
    {src:'assets/cards/tea.webp',alt:'Чай с малиновым вареньем, горчичники и шерстяные носки',effect:'steam'},
    {src:'assets/cards/mittens.webp',alt:'Варежки на резинке',effect:'snow'},
    {src:'assets/cards/hat.webp',alt:'Шапка, которую мама просила надевать',effect:'snow'},
    {src:'assets/cards/boots.webp',alt:'Промокшие сапоги, которые мама сушила на батарее',effect:'glow'},
    {src:'assets/cards/mandarins.webp',alt:'Мандарины и конфеты к Новому году',effect:'shine'},
    {src:'assets/cards/scarf.webp',alt:'Шарф, из-под которого видны только глаза',effect:'snow'},
    {src:'assets/cards/gloves.webp',alt:'Мамины перчатки',effect:'heart'},
    {src:'assets/cards/snowflake-card.webp',alt:'Костюм снежинки, который мама шила по вечерам',effect:'shine'},
    {src:'assets/cards/gift.webp',alt:'Новогодний подарок под ёлкой',effect:'shine'}
  ];
  const album = [
    ['assets/photos/marina-child-portrait.webp','Когда я была совсем маленькой…','Детский портрет Марины'],
    ['assets/photos/mom-lap-red-car.png','Ты всегда была рядом','Марина с мамой у красной машины'],
    ['assets/photos/marina-mom-outdoors.webp','Прошло столько лет…','Марина с мамой вместе на прогулке'],
    ['assets/photos/marina-mom-hug.webp','А рядом с тобой я всё та же маленькая девочка','Марина сидит у мамы на коленях дома']
  ];
  let sceneIndex=0, soundOn=false, frostDone=false, drawing=false, frostSamples=0, frostAdvanceBusy=false;
  let storyIndex=0, albumIndex=0, storyBusy=false, albumBusy=false, sceneBusy=false, pointerStart=null;
  music.volume=.14;

  function waitForMotion(element,eventName,propertyName,duration=500){
    if(reducedMotion)return Promise.resolve();
    return new Promise(resolve=>{
      let settled=false;
      const finish=event=>{if(settled)return;if(event&&(event.target!==element||(propertyName&&event.propertyName!==propertyName)))return;settled=true;clearTimeout(timer);element.removeEventListener(eventName,onMotion);resolve()};
      const onMotion=event=>finish(event);
      const timer=setTimeout(()=>finish(),duration+120);
      element.addEventListener(eventName,onMotion);
    });
  }
  async function fadeSwap(element,className,update,duration=160){
    const fadeOut=waitForMotion(element,'transitionend','opacity',duration);
    element.classList.add(className);
    await fadeOut;
    await update();
    const fadeIn=waitForMotion(element,'transitionend','opacity',duration);
    element.classList.remove(className);
    await fadeIn;
  }
  function showScene(index){scenes.forEach((scene,n)=>scene.classList.toggle('active',n===index));sceneIndex=index;}
  function setSound(on,restart=false){soundOn=on;const button=$('soundToggle');button.classList.toggle('muted',!on);button.setAttribute('aria-label',on?'Выключить музыку':'Включить музыку');if(on){if(restart)music.currentTime=0;music.play().catch(()=>{});}else music.pause();}
  $('soundToggle').addEventListener('click',()=>setSound(!soundOn));
  $('envelope').addEventListener('click',async()=>{
    if(sceneIndex!==0||sceneBusy)return;sceneBusy=true;
    setSound(true,true);
    const flapMotion=waitForMotion(document.querySelector('.env-flap'),'transitionend','transform',650);
    $('envelope').classList.add('open');
    await flapMotion;
    showScene(1);paintFrost();sceneBusy=false;
  });

  const canvas=$('frostCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  function paintFrost(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,r.width,r.height);const gradient=ctx.createLinearGradient(0,0,r.width,r.height);gradient.addColorStop(0,'rgba(225,240,245,.99)');gradient.addColorStop(.5,'rgba(186,213,225,.97)');gradient.addColorStop(1,'rgba(231,240,242,.99)');ctx.fillStyle=gradient;ctx.fillRect(0,0,r.width,r.height);for(let i=0;i<100;i++){const x=(i*83%r.width),y=(i*149%r.height),s=3+i%12;ctx.beginPath();ctx.arc(x,y,s,0,Math.PI*2);ctx.strokeStyle=`rgba(255,255,255,${.17+(i%4)*.055})`;ctx.lineWidth=1;ctx.stroke();if(i%3===0){ctx.beginPath();ctx.moveTo(x-s*1.7,y);ctx.lineTo(x+s*1.7,y);ctx.moveTo(x,y-s*1.7);ctx.lineTo(x,y+s*1.7);ctx.stroke()}}ctx.globalCompositeOperation='destination-out';}
  function eraseAt(x,y,radius){const gradient=ctx.createRadialGradient(x,y,radius*.2,x,y,radius);gradient.addColorStop(0,'rgba(0,0,0,1)');gradient.addColorStop(.72,'rgba(0,0,0,.92)');gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill()}
  function sampleFrost(){const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let clear=0,total=0;for(let i=3;i<pixels.length;i+=256){total++;if(pixels[i]<40)clear++}if(total&&clear/total>.4)finishFrost()}
  function scratch(event){if(!drawing||frostDone)return;const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top,radius=Math.max(24,Math.min(42,rect.width*.055));ctx.globalCompositeOperation='destination-out';if(pointerStart){const dx=x-pointerStart.x,dy=y-pointerStart.y,distance=Math.hypot(dx,dy),steps=Math.max(1,Math.ceil(distance/(radius*.32)));for(let i=0;i<=steps;i++)eraseAt(pointerStart.x+dx*i/steps,pointerStart.y+dy*i/steps,radius)}else eraseAt(x,y,radius);pointerStart={x,y};if(++frostSamples%5===0)sampleFrost();}
  function finishFrost(){if(frostDone)return;frostDone=true;drawing=false;canvas.style.pointerEvents='none';canvas.style.opacity='0';canvas.addEventListener('transitionend',function onFade(e){if(e.target!==canvas||e.propertyName!=='opacity')return;canvas.removeEventListener('transitionend',onFade);canvas.hidden=true});document.querySelector('.frost-intro').classList.add('revealed');$('frostAction').textContent='Дальше';$('frostAction').classList.add('ready');}
  canvas.addEventListener('pointerdown',event=>{if(frostDone)return;drawing=true;pointerStart=null;canvas.setPointerCapture(event.pointerId);scratch(event)});
  canvas.addEventListener('pointermove',scratch);canvas.addEventListener('pointerup',()=>{drawing=false;pointerStart=null});canvas.addEventListener('pointercancel',()=>{drawing=false;pointerStart=null});
  $('frostAction').addEventListener('click',()=>{if(!frostDone){finishFrost();return;}if(frostAdvanceBusy)return;frostAdvanceBusy=true;$('frostAction').disabled=true;storyIndex=0;updateCard();const sceneMotion=waitForMotion($('storyScene'),'transitionend','opacity',450);showScene(2);sceneMotion.then(()=>{frostAdvanceBusy=false;$('frostAction').disabled=false;});});

  function applyEffect(kind){const layer=$('effectLayer');layer.replaceChildren();if(kind==='steam'){for(let i=0;i<2;i++){const item=document.createElement('i');item.className='steam';layer.append(item)}}if(kind==='snow'){for(let i=0;i<7;i++){const item=document.createElement('i');item.className='snowflake';item.textContent='✧';item.style.left=`${8+i*13}%`;item.style.animationDelay=`${i*.45}s`;item.style.animationDuration=`${4+i%3}s`;layer.append(item)}}if(kind==='heart'){const heart=document.createElement('i');heart.className='heart-paper';heart.textContent='♥';layer.append(heart)}if(kind==='shine'){for(let i=0;i<4;i++){const star=document.createElement('i');star.className='twinkle';star.textContent='✦';star.style.left=`${19+i*18}%`;star.style.top=`${24+(i%2)*37}%`;star.style.animationDelay=`${i*.45}s`;layer.append(star)}}}
  function updateCard(){const card=cards[storyIndex];$('storyImage').src=card.src;$('storyImage').alt=card.alt;$('pageCount').textContent=`${storyIndex+1} / ${cards.length}`;applyEffect(card.effect);}
  function setStoryButtons(disabled){$('prevBtn').disabled=disabled||storyIndex===0;$('nextBtn').disabled=disabled;}
  async function turnPage(direction){if(sceneIndex!==2||storyBusy)return;const next=storyIndex+direction;if(next<0)return;if(next>=cards.length){storyBusy=true;setStoryButtons(true);const sceneMotion=waitForMotion($('snowflakeScene'),'transitionend','opacity',450);showScene(3);await sceneMotion;storyBusy=false;return;}
    storyBusy=true;setStoryButtons(true);const page=$('storyPage');page.classList.remove('page-fade-in','page-fade-out');void page.offsetWidth;const leaveMotion=waitForMotion(page,'transitionend','opacity',180);page.classList.add('page-fade-out');await leaveMotion;storyIndex=next;updateCard();page.classList.remove('page-fade-out');void page.offsetWidth;const enterMotion=waitForMotion(page,'animationend',null,180);page.classList.add('page-fade-in');await enterMotion;page.classList.remove('page-fade-in');storyBusy=false;setStoryButtons(false);
  }
  $('nextBtn').addEventListener('click',()=>turnPage(1));$('prevBtn').addEventListener('click',()=>turnPage(-1));
  $('storyPage').addEventListener('pointerdown',event=>{if(storyBusy)return;pointerStart={x:event.clientX,y:event.clientY};},{passive:true});
  $('storyPage').addEventListener('pointerup',event=>{if(!pointerStart)return;const dx=event.clientX-pointerStart.x,dy=event.clientY-pointerStart.y;pointerStart=null;if(Math.abs(dx)>64&&Math.abs(dx)>Math.abs(dy)*1.2)turnPage(dx<0?1:-1);},{passive:true});
  $('storyPage').addEventListener('pointercancel',()=>{pointerStart=null},{passive:true});

  $('snowflakeNext').addEventListener('click',()=>showScene(4));
  function waitForImage(image){
    if(image.complete&&image.naturalWidth)return Promise.resolve();
    if(typeof image.decode==='function')return image.decode().catch(()=>{});
    return new Promise(resolve=>{
      image.addEventListener('load',resolve,{once:true});
      image.addEventListener('error',resolve,{once:true});
    });
  }
  async function renderAlbum(){const item=album[albumIndex],image=$('albumImage');image.alt=item[2];$('albumCaption').textContent=item[1];$('albumProgress').textContent=`${albumIndex+1} / ${album.length}`;image.src=item[0];await waitForImage(image);}
  async function advanceAlbum(){if(sceneIndex!==4||albumBusy)return;albumBusy=true;$('albumNext').disabled=true;if(albumIndex<album.length-1){await fadeSwap($('albumFrame'),'leaving',async()=>{albumIndex++;await renderAlbum()});albumBusy=false;$('albumNext').disabled=false;}else{const sceneMotion=waitForMotion($('familyScene'),'transitionend','opacity',450);showScene(5);await sceneMotion;albumBusy=false;$('albumNext').disabled=false;}}
  $('albumNext').addEventListener('click',advanceAlbum);
  $('familyNext').addEventListener('click',()=>showScene(6));
  $('hugButton').addEventListener('click',()=>{const box=$('heartBurst');box.replaceChildren();for(let i=0;i<16;i++){const heart=document.createElement('span');heart.className='heart';heart.textContent='♥';heart.style.left=`${5+Math.random()*90}%`;heart.style.top=`${35+Math.random()*58}%`;heart.style.animationDelay=`${Math.random()*.55}s`;box.append(heart)}$('hugCaption').textContent='Крепко-крепко обнимаю';$('finalScene').classList.remove('glow-screen');void $('finalScene').offsetWidth;$('finalScene').classList.add('glow-screen')});
  $('replay').addEventListener('click',()=>{storyBusy=false;albumBusy=false;sceneBusy=false;frostAdvanceBusy=false;frostDone=false;drawing=false;pointerStart=null;frostSamples=0;storyIndex=0;albumIndex=0;if(soundOn)setSound(true,true);canvas.hidden=false;canvas.style.opacity='1';canvas.style.pointerEvents='auto';$('frostAction').disabled=false;$('frostAction').textContent='Пропустить иней';$('frostAction').classList.remove('ready');document.querySelector('.frost-intro').classList.remove('revealed');$('envelope').classList.remove('open');showScene(0);});
  [...cards.map(card=>card.src),...album.map(item=>item[0])].forEach(src=>{const image=new Image();image.src=src;image.decode?.().catch(()=>{});});
  window.addEventListener('resize',()=>{if(sceneIndex===1&&!frostDone)paintFrost()});
})();
