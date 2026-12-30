/* Turns a project into a real 720x1280 video by painting it on a canvas and recording it. */
(()=>{
const W=720,H=1280,U=W/100,clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>1-(1-clamp(v))**3,back=v=>{v=clamp(v)-1;return 1+v*v*(2.7*v+1.7)};
const load=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
const cover=(c,i)=>{if(!i)return;const k=Math.max(W/i.width,H/i.height);c.drawImage(i,(W-i.width*k)/2,(H-i.height*k)/2,i.width*k,i.height*k)};
const round=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)};

/* CSS gradients and patterns are painted through an SVG; if the browser locks that canvas, blend the colors instead. */
async function cssBg(bg){
  const i=await load('data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px;background:${bg.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}"></div></foreignObject></svg>`));
  const t=document.createElement('canvas');t.width=W;t.height=H;const x=t.getContext('2d');
  if(i){x.drawImage(i,0,0);try{if(x.getImageData(W/2,H/2,1,1).data[3])return t}catch{}}
  const u=document.createElement('canvas');u.width=W;u.height=H;const y=u.getContext('2d'),cols=bg.match(/#[0-9a-f]{3,8}/gi)||['#7b2ff7','#ff3d7f'],g=y.createLinearGradient(0,0,W*.4,H);
  cols.forEach((k,n)=>g.addColorStop(cols.length>1?n/(cols.length-1):0,k));y.fillStyle=g;y.fillRect(0,0,W,H);return u}

function lines(c,t,max){const out=[];for(const para of t.split('\n')){let l='';for(const w of para.split(' ')){const n=l?l+' '+w:w;if(l&&c.measureText(n).width>max){out.push(l);l=w}else l=n}out.push(l)}return out}
function drawText(c,e){
  const px=e.s*U;c.font=`${e.italic?'italic ':''}${e.bold?900:500} ${px}px "${e.font}"`;c.textBaseline='middle';c.textAlign='left';c.lineJoin='round';if('letterSpacing'in c)c.letterSpacing=e.space*px+'px';
  const L=lines(c,e.t,94*U),wid=L.map(l=>c.measureText(l).width),w=Math.max(...wid,1),lh=px*1.15,h=lh*L.length;
  if(e.look==='box'){c.fillStyle=e.edge;round(c,-w/2-px*.4,-h/2-px*.15,w+px*.8,h+px*.3,px*.3);c.fill()}
  L.forEach((l,i)=>{const x=e.align==='left'?-w/2:e.align==='right'?w/2-wid[i]:-wid[i]/2,y=-h/2+lh*(i+.5),put=()=>c.fillText(l,x,y),stroke=(col,lw)=>{c.strokeStyle=col;c.lineWidth=lw*px;c.strokeText(l,x,y)};
    const sh=(col,blur,dy=0)=>{c.shadowColor=col;c.shadowBlur=blur*px;c.shadowOffsetY=dy*px},off=()=>sh('transparent',0);c.fillStyle=e.color;
    if(e.look==='shadow'){sh('#000a',.2,.08);put()}
    else if(e.look==='glow'||e.look==='neon'){sh(e.edge,.45);put();sh(e.edge,.2);put();if(e.look==='neon'){sh('#fff',.06);put()}}
    else if(e.look==='outline'){stroke(e.edge,.1);put()}
    else if(e.look==='sticker'){sh('#0008',.12,.06);stroke('#fff',.18);off();put()}
    else if(e.look==='3D'){const f=c.fillStyle;c.fillStyle=e.edge;for(const k of[.09,.06,.03])c.fillText(l,x+k*px,y+k*px);c.fillStyle=f;put()}
    else if(e.look==='gold'||e.look==='sunset'){const g=c.createLinearGradient(0,y-px/2,0,y+px/2);(e.look==='gold'?['#fff8c9','#ffd54a','#c47f00','#ffe27a']:['#ffe259','#ff8f7a','#ff5f9e','#9b3df0']).forEach((k,n)=>g.addColorStop(n/3,k));sh('#000a',.1,.05);c.fillStyle=g;put()}
    else put();off()});
  return{w,h}}

function drawEl(c,e,t,img,filter){
  const a=e.anim,p=t/.8;let s=1,sx=1,dx=0,dy=0,rot=e.r*Math.PI/180,al=e.o,clip=1;
  if(a==='pop')s=back(p);if(a==='fade')al*=ease(p);if(a==='rise'){dy=(1-ease(p))*.3*H;al*=ease(p)}if(a==='slide')dx=-(1-ease(p))*.9*W;
  if(a==='drop')dy=p<.6?-.7*H+(p/.6)**2*.72*H:(1-ease((p-.6)/.4))*.02*H;if(a==='zoom'){s=1.5-.5*ease(p);al*=ease(p)}if(a==='flip')sx=Math.cos((1-ease(p))*Math.PI/2);
  if(a==='type'||a==='wipe')clip=clamp(t/(a==='type'?1.6:.8));
  if(a==='float')dy=-.0125*H*(1-Math.cos(t*Math.PI));if(a==='pulse')s=1+.06*(1-Math.cos(t*Math.PI));if(a==='wiggle')rot+=.105*Math.sin(t*Math.PI);if(a==='spin')rot+=t*Math.PI/2;
  c.save();c.globalAlpha*=al;c.translate(e.x*W/100+dx,e.y*H/100+dy);c.rotate(rot);c.scale(Math.max(.001,s*sx),Math.max(.001,s));
  if(clip<1){c.beginPath();if(a==='type')c.rect(-W,-H,W-47*U+94*U*clip,H*2);else c.rect(47*U-94*U*clip,-H,W*2,H*2);c.clip()}
  const sz=e.s*U;
  if(e.type==='text')drawText(c,e);
  else if(e.type==='sticker'){c.font=`${sz}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(e.t,0,0)}
  else if(img){let w=sz,h=e.type==='art'?sz:sz*img.height/img.width;
    if(e.type==='art'){c.shadowColor='#0006';c.shadowBlur=2*U;c.shadowOffsetY=1.6*U;
      if(e.ring){const o=document.createElement('canvas'),pad=.7*U;o.width=w+pad*2;o.height=h+pad*2;const x=o.getContext('2d');for(let k=0;k<16;k++)x.drawImage(img,pad+Math.cos(k*Math.PI/8)*pad,pad+Math.sin(k*Math.PI/8)*pad,w,h);x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,o.width,o.height);c.drawImage(o,-w/2-pad,-h/2-pad)}
      c.drawImage(img,-w/2,-h/2,w,h)}
    else{if(e.flip)c.scale(-1,1);const f=e.frame;if(f==='circle'||f==='heart')h=w;
      if(f==='polaroid'){c.fillStyle='#fff';c.fillRect(-w/2,-h/2,w,h);w-=5*U;h-=11.5*U;c.translate(0,-3.25*U)}
      c.beginPath();if(f==='circle')c.arc(0,0,w/2,0,7);else if(f==='heart')[[50,95],[10,55],[2,35],[8,17],[24,8],[40,12],[50,25],[60,12],[76,8],[92,17],[98,35],[90,55]].forEach(([x,y],i)=>c[i?'lineTo':'moveTo']((x/100-.5)*w,(y/100-.5)*h));
      else if(c.roundRect)c.roundRect(-w/2,-h/2,w,h,f==='round'?8*U:f==='border'?3*U:0);else c.rect(-w/2,-h/2,w,h);
      c.save();c.clip();c.filter=filter(e);const k=Math.max(w/img.width,h/img.height);c.drawImage(img,-img.width*k/2,-img.height*k/2,img.width*k,img.height*k);c.restore();
      if(f==='border'){c.strokeStyle='#fff';c.lineWidth=1.5*U;c.stroke()}}}
  c.restore()}

function fall(c,list,t,n,speed){if(!list.length)return;for(let i=0;i<n;i++){const img=list[i%list.length];if(!img)continue;const w=(3.5+i%4*1.4)*U,dur=(5+i%5)/speed,q=((t+(i*1.7)%9)%dur)/dur;
  c.save();c.globalAlpha=.65+i%3*.17;c.translate(((i*37)%97)*U+w/2,-.12*H+q*1.24*H);c.rotate(q*Math.PI*2);c.drawImage(img,-w/2,-w*img.height/img.width/2,w,w*img.height/img.width);c.restore()}}

function button(c,x,y,label,cols,s=1,rot=0,sx=1,al=1){c.save();c.translate(x,y);c.rotate(rot);c.scale(Math.max(.001,s*sx),Math.max(.001,s));c.globalAlpha=al;c.font='900 43px Nunito';const w=Math.max(46*U,c.measureText(label).width+90),h=112;
  c.fillStyle='#0007';round(c,-w/2,-h/2+12,w,h,56);c.fill();const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,cols[0]);g.addColorStop(1,cols[1]);c.fillStyle=g;round(c,-w/2,-h/2,w,h,56);c.fill();c.strokeStyle='#fff';c.lineWidth=6;c.stroke();
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,2);c.restore()}
const SPOTS=[[360,830],[190,1110],[535,230],[190,300],[510,1060]];
function ask(c,a,r,t,puff){
  c.fillStyle='#0004';c.fillRect(0,0,W,H);
  c.save();c.translate(W/2,H*.34);const s=back(t/.6);c.scale(s,s);c.font='900 56px Nunito';const L=lines(c,a.q,W*.74),h=L.length*66+78;c.fillStyle='#fffffff0';c.shadowColor='#0006';c.shadowBlur=40;round(c,-W*.43,-h/2,W*.86,h,50);c.fill();c.shadowColor='transparent';c.fillStyle='#2a1240';c.textAlign='center';c.textBaseline='middle';L.forEach((l,i)=>c.fillText(l,0,-h/2+72+i*66));c.restore();
  const B={yes:{y:H*.54,label:a.yes,cols:['#ff6fa8','#e11d6b']},no:{y:H*.65,label:a.no,cols:['#8b7ba8','#544670']}};
  const HOP=[1.4,2.4,3.4],gone=4.4;
  for(const key of['yes','no']){const b=B[key];let x=W/2,y=b.y,sc=back((t-.3)/.5),rot=0,sx=1,al=1;
    if(r===key){let n=HOP.filter(h=>t>=h).length;if(n){const q=clamp((t-HOP[n-1])/.5),from=n===1?[W/2,b.y]:SPOTS[n-1],to=SPOTS[n];x=from[0]+(to[0]-from[0])*ease(q);y=from[1]+(to[1]-from[1])*ease(q);
          const m=Math.sin(q*Math.PI);if(a.anim==='Spin'){rot=ease(q)*Math.PI*4;sc*=1-.6*m}else if(a.anim==='Flip')sx=Math.cos(ease(q)*Math.PI*4);else if(a.anim==='Bounce')y-=m*220;else if(a.anim==='Poof'){x=q<.5?from[0]:to[0];y=q<.5?from[1]:to[1];sc*=1-m}else{sx=1+m*.9;sc*=1-m*.4}
          for(let k=0;k<10;k++){const img=puff[k%puff.length],d=q*150;if(img&&q<1){c.save();c.globalAlpha=1-q;c.translate(from[0]+Math.cos(k*.628)*d,from[1]+Math.sin(k*.628)*d);c.drawImage(img,-22,-22,44,44);c.restore()}}}
      if(t>gone){const q=clamp((t-gone)/.5);sc*=1-q;rot+=q*8}}
    else if(r!=='none'){const n=HOP.filter(h=>t>=h).length;sc*=1+n*.09+(t>gone?.08*Math.abs(Math.sin((t-gone)*4)):0)}
    if(sc>0)button(c,x,y,b.label,b.cols,sc,rot,sx,al)}}

async function make({P,css,runner,pieces,art,filter,tune,audio,canvas,progress,stopped}){
  const c=canvas.getContext('2d');canvas.width=W;canvas.height=H;
  const images={},get=async(k,src)=>images[k]||(images[k]=await load(src));
  await Promise.all(['500','900'].flatMap(w=>P.pages.flatMap(p=>p.els.filter(e=>e.type==='text').map(e=>document.fonts.load(`${w} 40px "${e.font}"`,e.t).catch(()=>{})))).concat(document.fonts.load('900 40px Nunito').catch(()=>{})));
  const bgs=[];for(const pg of P.pages){const v=pg.bg;bgs.push(v.startsWith('@')?await load(P.assets[v.slice(1)]):v.startsWith('scene:')?await load(css(v).match(/url\("(.*)"\)/)[1]):await cssBg(v));
    for(const e of pg.els){if(e.type==='art')await get('a'+e.t,art(e.t));if(e.type==='photo')await get(e.aid,P.assets[e.aid])}}
  const fx={};for(const k in pieces)fx[k]=await Promise.all(pieces[k].map(load));
  const Q=P.ask.on?6:0,total=P.pages.reduce((n,p)=>n+p.dur,0)+Q;
  const scene=(i,t)=>{const pg=P.pages[i];cover(c,bgs[i]);fall(c,fx[pg.fx]||[],t,22,1);for(const e of pg.els)drawEl(c,e,t,images[e.type==='art'?'a'+e.t:e.aid],filter)};
  const frame=T=>{c.fillStyle='#000';c.fillRect(0,0,W,H);let t=T,i=0;while(i<P.pages.length&&t>=P.pages[i].dur){t-=P.pages[i].dur;i++}
    if(i<P.pages.length){const pg=P.pages[i],q=ease(t/.6);c.save();if(i&&q<1){const k=pg.trans;scene(i-1,P.pages[i-1].dur);
        if(k==='slide')c.translate(-(1-q)*W,0);else if(k==='rise')c.translate(0,(1-q)*H);else if(k==='wipe'){c.beginPath();c.rect(W*(1-q),0,W,H);c.clip()}
        else{c.translate(W/2,H/2);if(k==='zoom')c.scale(1.5-.5*q,1.5-.5*q);if(k==='flip')c.scale(Math.max(.01,q),1);if(k==='spin'){c.rotate((1-q)*Math.PI);c.scale(q,q)}c.translate(-W/2,-H/2);c.globalAlpha=q}}
      scene(i,t);c.restore()}
    else if(P.ask.on){const last=P.pages.length-1;cover(c,bgs[last]);fall(c,fx[P.pages[last].fx]||[],T,22,1);ask(c,P.ask,runner(P.ask),t,fx.stars)}};
  frame(0);
  const stream=canvas.captureStream(30);let beat,dest;
  if(audio&&tune){await audio.resume();dest=audio.createMediaStreamDestination();dest.stream.getAudioTracks().forEach(k=>stream.addTrack(k));const[n,ms,type]=tune;let k=0;
    beat=setInterval(()=>{const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;o.type=type;o.frequency.value=n[k++%n.length];v.gain.setValueAtTime(.12,t);v.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(v).connect(dest);o.start(t);o.stop(t+.5)},ms)}
  const mime=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5e6}),chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  const done=new Promise(r=>rec.onstop=r);rec.start(500);
  await new Promise(r=>{const t0=performance.now(),tick=()=>{const t=(performance.now()-t0)/1000;if(stopped()||t>=total)return r();frame(t);progress(t/total);requestAnimationFrame(tick)};tick()});
  rec.stop();await done;clearInterval(beat);stream.getTracks().forEach(k=>k.stop());
  return stopped()?null:{blob:new Blob(chunks,{type:mime}),ext:mime.includes('mp4')?'mp4':'webm'}}
window.VIDEO={make,supported:()=>!!(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream)};
})();
