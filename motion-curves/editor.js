const $ = selector => document.querySelector(selector);
const presets = [[.22,1,.36,1],[.3,1.17,.55,1.16],[0,0,1,1],[.42,0,.58,1]];
const svg = $('.graph svg'), time = $('#time'), duration = $('#duration');
const handles = [...document.querySelectorAll('.handle')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let points = [...presets[0]], frame, drag, feedback, comparing = false;
const controls = ['X1','Y1','X2','Y2'].map((name,i)=>{
  const label = document.createElement('label');
  label.textContent = name;
  const field = document.createElement('input');
  Object.assign(field,{type:'number', step:.01,min:i%2?-.17:0,max:i%2?1.17:1});
  field.oninput = ()=>{
    if(!Number.isFinite(field.valueAsNumber)) return;
    adjust(i,field.valueAsNumber);
    inspect(i);
    draw(field);
  };
  field.onblur = ()=>draw();
  field.onkeydown = e=>{ if(e.key==='Enter') field.blur() };
  label.append(field);
  $('#coords').append(label);
  return field;
});

function adjust(i,value){
  const field = controls[i];
  points[i] = +Math.max(+field.min, Math.min(+field.max,value)).toFixed(2);
  $('#preset').selectedIndex = presets.length;
}

// Pin the preview to a meaningful frame while the handles move.
function inspect(i){
  cancelAnimationFrame(frame);
  if (+time.value===1000 || +time.value===0) time.value = i<2?250:750;
}

function titleTransform(progress){
  return 'translateX('+((progress-1)*50)+'%) scale('+(.58+.42*progress)+')';
}

function preview(){
  const x = time.value/1000, y = ease(x,points);
  const ms = Math.round(x*duration.value);
  const current = Math.round(y*100)+'%', linear = Math.round(x*100)+'%';
  $('#type').style.transform = titleTransform(y);
  $('#readout').textContent = ms+' ms / '+current;
  if (comparing) {
    $('#linear-type').style.transform = titleTransform(x);
    $('#linear-readout').textContent = ms+' ms / '+linear;
    $('#linear-dot').setAttribute('cx',300*x);
    $('#linear-dot').setAttribute('cy',300*(1-x));
  }
  time.style.setProperty('--pct',x*100+'%');
  time.setAttribute('aria-valuetext',ms+' of '+duration.value+' milliseconds, current '+current+(comparing?', linear '+linear:''));
  $('#cursor').setAttribute('d','M'+300*x+' 300 V'+300*(1-y)+' H0');
  $('#dot').setAttribute('cx',300*x);
  $('#dot').setAttribute('cy',300*(1-y));
}

function clearFeedback(){
  clearTimeout(feedback);
  $('#copy').textContent='Copy CSS';
  $('#notice').textContent='';
}

function draw(editing){
  const [a,b,c,d] = points.map((v,i)=>300*(i%2?1-v:v));
  controls.forEach((field,i)=>{ if(field!==editing)field.value=points[i] });
  const path = 'M0 300 C'+[a,b,c,d,300,0].join(' ');
  $('#curve').setAttribute('d',path);
  $('#fill').setAttribute('d',path+' V300Z');
  $('#arms').setAttribute('d','M0 300 L'+a+' '+b+' M300 0 L'+c+' '+d);
  const bounds = svg.viewBox.baseVal;
  for(const node of handles){
    const i = +node.dataset.i;
    node.style.left = 100*(300*points[i]-bounds.x)/bounds.width+'%';
    node.style.top = 100*(300*(1-points[i+1])-bounds.y)/bounds.height+'%';
    node.setAttribute('aria-label', (i?'Second':'First')+' point, X '+points[i]+', Y '+points[i+1]);
  }
  $('#curve-name').textContent = $('#preset').value;
  $('#result').textContent = css(points,duration.value);
  clearFeedback();
  preview();
}

function play(){
  cancelAnimationFrame(frame);
  const start = performance.now();
  function tick(){
    time.value = 1000*Math.min(1,(performance.now()-start)/duration.value);
    preview();
    if (+time.value < 1000) frame = requestAnimationFrame(tick);
  }
  tick();
}

for(const handle of handles){
  const i = +handle.dataset.i;
  handle.onpointerdown = e=>{
    if (!e.isPrimary || e.button!==0 || drag) return;
    const box = svg.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:points[i],b:points[i+1],
      scale:svg.viewBox.baseVal.width/(300*box.width)};
    handle.setPointerCapture(e.pointerId);
    cancelAnimationFrame(frame);
  };
  handle.onpointermove = e=>{
    if (drag?.id!==e.pointerId) return;
    adjust(i,drag.a+(e.clientX-drag.x)*drag.scale);
    adjust(i+1,drag.b-(e.clientY-drag.y)*drag.scale);
    inspect(i);
    draw();
  };
  handle.onlostpointercapture = e=>{ if (drag?.id===e.pointerId) drag=null };
  handle.onkeydown = e=>{
    const step=e.shiftKey ? .1 : .01;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')adjust(i,points[i]+(e.key==='ArrowRight'?step:-step));
    else if(e.key==='ArrowUp'||e.key==='ArrowDown')adjust(i+1,points[i+1]+(e.key==='ArrowUp'?step:-step));
    else return;
    e.preventDefault();
    inspect(i);
    draw();
  };
  handle.onclick=e=>{if (e.detail===0) play()};
}

$('#compare').onclick = ()=>{
  comparing = !comparing;
  $('#compare').setAttribute('aria-pressed',String(comparing));
  document.body.classList.toggle('comparing',comparing);
  // The endpoints coincide. Open the comparison on a useful frame when at rest.
  if (comparing && (+time.value===0 || +time.value===1000)) time.value=400;
  preview();
};

$('#preset').onchange = e=>{
  points = [...presets[e.target.selectedIndex]];
  draw();
  if(!reduced.matches)play();
};
time.oninput = ()=>{cancelAnimationFrame(frame); preview()};
time.onpointerdown = ()=>cancelAnimationFrame(frame);
time.onkeydown = e=>{
  const step=e.shiftKey?100:10;
  const positions={ArrowRight:+time.value+step,ArrowUp:+time.value+step,
    ArrowLeft:+time.value-step,ArrowDown:+time.value-step,Home:0,End:1000};
  if(!(e.key in positions))return;
  e.preventDefault();
  cancelAnimationFrame(frame);
  time.value=positions[e.key];
  preview();
};
duration.onchange = ()=>{draw(); if(!reduced.matches)play()};
$('#play').onclick = $('#stage').onclick = play;
$('#copy').onclick = async ()=>{
  const result=$('#result'), value=result.textContent;
  let copied=false;
  try{
    await navigator.clipboard.writeText(value);
    copied=true;
  }catch{
    getSelection().selectAllChildren(result);
    try{ copied=document.execCommand('copy') }catch{}
    if(copied)getSelection().removeAllRanges();
  }
  if(value!==result.textContent)return;
  clearFeedback();
  if(copied){
    $('#copy').textContent='Copied';
    $('#notice').textContent='CSS copied to clipboard.';
    feedback=setTimeout(clearFeedback,2000);
  }else{
    $('#notice').textContent='CSS selected. Choose Copy or press Ctrl/Cmd + C.';
  }
};
draw();
