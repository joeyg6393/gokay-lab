import {createRenderer} from './render.js';

const screen=document.querySelector('main');
const canvas=document.querySelector('canvas');
const audio=document.querySelector('audio');
const find=id=>document.getElementById(id);
const controls=find('controls'), play=find('play'), sound=find('sound'), full=find('full');
const status=find('status'), seek=find('seek'), clock=find('clock');
const duration=30, fps=24, last=duration*fps-1;

let scene, playing=false, dragging=false, resume=false;
let silent=false, anchor=0, position=0, lastDrawn=-1, raf=0, hideTimer;
let misses=0, count=0, quality=0, pendingResize=false;
const small=matchMedia('(pointer:coarse)').matches;
const settings=small ?
  [[1136,true,4],[960,false,3],[720,false,2],[512,false,1]] :
  [[1920,true,6],[1536,true,5],[1280,false,4],[960,false,3],[672,false,1]];

function resize(){
  const [maxWidth,aa]=settings[quality];
  const width=canvas.getBoundingClientRect().width*devicePixelRatio;
  scene.resize(Math.min(maxWidth,Math.max(640,Math.ceil(width/16)*16)),aa);
  lastDrawn=-1;
  misses=count=0;
  pendingResize=false;
}
function label(el,name,shortcut){
  el.setAttribute('aria-label',name);
  el.title=name+' ('+shortcut+')';
}
function reveal(){
  screen.classList.remove('quiet');
  clearTimeout(hideTimer);
  if(playing&&!dragging)hideTimer=setTimeout(()=>screen.classList.add('quiet'),1500);
}
function updateButtons(){
  const ended=position>=duration;
  screen.classList.toggle('running',playing);
  screen.classList.toggle('ended',ended&&!playing);
  screen.classList.toggle('silent',audio.muted||silent);
  label(play,playing?'Pause':ended?'Replay':'Play','Space');
  label(sound,silent?'Sound unavailable':audio.muted?'Unmute':'Mute','M');
  sound.disabled=silent;
}
function showTime(){
  const time='0:'+String(Math.floor(position)).padStart(2,'0');
  if(time!==clock.textContent)clock.textContent=time;
  if(!dragging)seek.value=position;
  seek.style.setProperty('--pct',(100*position/duration)+'%');
  seek.setAttribute('aria-valuetext',time+' of 0:30');
}
function draw(force=false){
  if(!scene)return;
  const frame=Math.min(last,Math.floor(position*fps));
  if(!force&&lastDrawn===frame&&!pendingResize)return;
  if(!scene.available()&&!force)return;
  if(pendingResize)resize();
  // Use the score as the clock. Lower the render budget on sustained
  // missed frames, ignoring seeks, startup and changes of window size.
  if(playing&&lastDrawn>=0&&frame>lastDrawn){
    misses+=Math.min(3,frame-lastDrawn-1);
    if(++count>=16){
      if(misses>=4&&quality<settings.length-1){
        quality++;
        resize();
      }
      count=misses=0;
    }
  }
  scene.render((frame+.5)/fps,settings[quality][2]);
  lastDrawn=frame;
}
function tick(){
  if(!playing)return;
  position=Math.min(duration,silent?(performance.now()-anchor)/1000:audio.currentTime);
  if(position>=duration)return finish();
  draw();
  showTime();
  raf=requestAnimationFrame(tick);
}
function pause(){
  playing=false;
  audio.pause();
  cancelAnimationFrame(raf);
  updateButtons();
  reveal();
}
function finish(){
  position=duration;
  pause();
  draw(true);
  showTime();
}
function silentClock(){
  silent=true;
  audio.pause();
  anchor=performance.now()-1000*position;
  updateButtons();
}
function start(){
  if(!scene||playing||dragging)return;
  if(position>=duration)position=0;
  playing=true;
  count=misses=0;
  if(silent||audio.error)silentClock();
  else {
    audio.currentTime=position;
    audio.play().catch(e=>{
      if(playing&&e.name!=='AbortError')silentClock();
    });
  }
  updateButtons();
  clearTimeout(hideTimer);
  screen.classList.add('quiet');
  tick();
}
function toggle(){ if(playing)pause();else start(); }
function jump(t,final=true){
  position=Math.max(0,Math.min(duration,t));
  if(final&&!silent)audio.currentTime=position;
  anchor=performance.now()-position*1000;
  lastDrawn=-1;
  showTime();
  draw(final);
  if(position>=duration&&playing)pause();
  updateButtons();
  reveal();
}
function mute(){
  audio.muted=!audio.muted;
  updateButtons();
  reveal();
}
function maxState(){
  const active=!!document.fullscreenElement;
  screen.classList.toggle('maximized',active);
  label(full,active?'Exit fullscreen':'Enter fullscreen','F');
}
async function fullscreen(){
  if(!document.fullscreenEnabled)return;
  try {
    if(document.fullscreenElement)await document.exitFullscreen();
    else await screen.requestFullscreen();
  }catch{ reveal(); }
}
full.hidden=!document.fullscreenEnabled;
full.onclick=fullscreen;
document.addEventListener('fullscreenchange',maxState);
play.onclick=toggle;
sound.onclick=mute;
screen.addEventListener('click',event=>{
  if(event.target===canvas||event.target===screen)toggle();
});
screen.addEventListener('pointermove',event=>{
  if(event.pointerType==='mouse')reveal();
});
screen.addEventListener('focusin',reveal);
screen.addEventListener('pointerleave',()=>{
  if(playing&&!dragging)screen.classList.add('quiet');
});
seek.addEventListener('pointerdown',event=>{
  seek.setPointerCapture(event.pointerId);
  resume=playing;
  dragging=true;
  pause();
});
seek.addEventListener('input',()=>jump(Number(seek.value),!dragging));
seek.addEventListener('lostpointercapture',()=>{
  if(!dragging)return;
  dragging=false;
  jump(Number(seek.value));
  if(resume&&position<duration)start();
});
audio.addEventListener('ended',()=>{ if(playing&&!silent)finish(); });
audio.addEventListener('error',silentClock);
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&playing)pause(); });
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!scene||dragging)return;
  const key=e.key.toLowerCase();
  if(key==='tab'){reveal();return;}
  if(key===' '&&e.target.matches('button:not(#play),a'))return;
  if(e.repeat&&!key.startsWith('arrow'))return;
  if(key===' '||key==='k')toggle();
  else if(key==='m')mute();
  else if(key==='f')fullscreen();
  else if(key==='arrowleft'||key==='arrowright'){
    const direction=key==='arrowright'?1:-1;
    jump(position+direction*(e.shiftKey?1/fps:1));
  }else if(key==='home')jump(0);
  else if(key==='end')jump(duration);
  else return;
  e.preventDefault();
});
let resizeTimer;
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{
    if(!scene)return;
    pendingResize=true;
    if(!playing)draw(true);
  },160);
});
function fail(message){
  pause();
  scene=null;
  controls.hidden=true;
  screen.classList.remove('ready');
  status.hidden=false;
  status.textContent=message;
}
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  fail('The graphics device was interrupted. Reload the page to restart the film.');
});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
// Keep the small score in memory so seeking also works on static servers
// which ignore byte-range requests. The animation can run without sound.
const score=fetch('./score.mp3').then(async response=>{
  if(!response.ok)throw new Error('Audio unavailable');
  const blob=await response.blob();
  audio.src=URL.createObjectURL(blob);
  audio.load();
}).catch(silentClock);

try {
  const renderer=await createRenderer(canvas);
  await score;
  scene=renderer;
  resize();
  draw(true);
  showTime();
  updateButtons();
  screen.classList.add('ready');
  status.hidden=true;
  controls.hidden=false;
  if(new URLSearchParams(location.search).get('autoplay')==='1'){
    audio.muted=true;
    start();
  }
}catch(e){
  console.error(e);
  fail('The shaders could not start. Check your connection and use a browser with WebGL 2 and hardware acceleration enabled.');
}
