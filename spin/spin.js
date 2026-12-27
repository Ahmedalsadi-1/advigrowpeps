(() => {
  const root = document.getElementById('spin');
  if (!root) return;
  const asset = new URL('.', document.currentScript.src);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sides = ['Front', 'Left', 'Back', 'Right'];
  // Each sheet has two rows of three frames. Cell boundaries vary by a pixel or two.
  const looks = [
    {id: 'world-denim', title: 'My World Denim', label: 'Blue denim', cuts: [[512,1024],[512,1024],[512,1024],[511,1023]]},
    {id: 'pink-denim', title: 'Pink Script Denim', label: 'Pink script', cuts: [[510,1022],[512,1024],[512,1024],[512,1024]]},
    {id: 'check-puffer', title: 'Checker Puffer', label: 'Puffer', cuts: [[510,1023],[511,1023],[511,1023],[511,1023]]}
  ];
  root.innerHTML = `
    <div class="spin-body">
      <canvas width="512" height="512" role="img" aria-label="I’Me jacket study"></canvas>
      <div class="spin-controls">
        <div class="spin-meta"><span>I’Me &nbsp; / &nbsp; 360° studio</span><span class="spin-count"></span></div>
        <div class="spin-name" aria-live="polite"></div>
        <div class="spin-looks" role="group" aria-label="Choose a look">
          ${looks.map(look => `<button type="button" class="${look.id}">${look.label}</button>`).join('')}
        </div>
        <div class="spin-tools">
          <div class="spin-how" id="spin-how" role="status"></div>
          <button type="button" class="spin-zoom" aria-pressed="false" aria-describedby="spin-how">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round">
              <circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6"/><path class="spin-plus" d="M10 7v6"/>
            </svg>Detail lens
          </button>
        </div>
        <div class="spin-readout">
          <label for="spin-angle">Rotation</label>
          <output for="spin-angle" aria-hidden="true">0°</output>
        </div>
        <input type="range" id="spin-angle" min="0" max="360" step="15" value="0" aria-describedby="spin-how">
        <div class="spin-sides" role="group" aria-label="Jacket views">
          ${sides.map(side => `<button type="button">${side}</button>`).join('')}
        </div>
      </div>
    </div>`;
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d', {alpha: false});
  const angle = root.querySelector('input');
  const views = [...root.querySelectorAll('.spin-sides button')];
  const options = [...root.querySelectorAll('.spin-looks button')];
  const title = root.querySelector('.spin-name');
  const count = root.querySelector('.spin-count');
  const output = root.querySelector('output');
  const hint = root.querySelector('.spin-how');
  const zoom = root.querySelector('.spin-zoom');
  const lens = {on:false, x:256, y:280, radius:96};
  const wrap = n => (n % 24 + 24) % 24;
  let frame = 0;
  let gesture = null;
  let selected = 0;
  let sheets = [];
  let shown = -1;
  let motion = 0;
  let pendingDrag = 0;
  let observer;

  // Sample the selected frame directly so the lens never magnifies an
  // already resized canvas or picks up pixels from a neighboring pose.
  function paintLens(sheet, left, top, width) {
    const {x,y,radius} = lens;
    const r = radius / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x,y,radius,0,2*Math.PI);
    ctx.shadowBlur = 14;
    ctx.shadowColor = 'rgba(5,15,42,.5)';
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sheet, left+(x-r)*width/512, top+(y-r)*506/512,
      2*r*width/512, 2*r*506/512, x-radius, y-radius, radius*2, radius*2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    const idx = Math.floor(frame / 6);
    const sheet = sheets[idx];
    if (!sheet?.naturalWidth) return;
    const look = looks[selected];
    const x = [0, ...look.cuts[idx], 1536];
    const y = frame % 6 < 3 ? 0 : 512;
    const col = frame % 3;
    const width = x[col+1]-x[col]-6;
    ctx.drawImage(sheet, x[col]+3, y+3, width, 506, 0, 0, 512, 512);
    if (lens.on) paintLens(sheet, x[col]+3, y+3, width);
    if (shown !== selected) {
      shown = selected;
      canvas.style.opacity = 1;
      canvas.setAttribute('aria-label', 'Model wearing the I’Me ' + look.title + ' jacket');
      if (!reduced.matches && canvas.animate) {
        canvas.animate([{opacity: .65}, {opacity: 1}], {duration: 150, easing: 'ease-out'});
      }
    }
    const message = lens.on ? 'Tap, drag or use arrow keys.' : 'Drag the jacket to turn it.';
    if (hint.textContent !== message) hint.textContent = message;
  }

  function selectLook(i) {
    observer?.disconnect();
    if (i === selected && sheets.length && sheets.every(s => !s.complete || s.naturalWidth)) return;
    selected = i;
    const look = looks[selected];
    title.textContent = look.title;
    count.textContent = '0' + (i+1) + ' / 03';
    options.forEach((b,j) => b.setAttribute('aria-pressed', i === j));
    hint.textContent = 'Loading ' + look.title + '…';
    // Keep the old canvas visible until the new angle is ready. Release other
    // sheets on change, allowing the browser to reclaim their decoded pixels.
    sheets = [];
    const first = Math.floor(frame/6);
    for (const offset of [0,1,3,2]) {
      const idx = (first+offset)%4;
      const image = new Image();
      sheets[idx] = image;
      image.onload = () => {
        if (sheets[idx] === image && idx === Math.floor(frame/6)) draw();
      };
      image.onerror = () => {
        if (sheets[idx] === image) hint.textContent = 'Select the look again to retry.';
      };
      image.src = new URL(look.id + '-' + idx + '.webp', asset);
    }
  }
  function change(degrees) {
    frame = (degrees / 15) % 24;
    angle.value = degrees;
    const side = sides[frame/6];
    output.textContent = degrees + '°';
    angle.setAttribute('aria-valuetext', degrees + ' degrees' + (side ? ', ' + side : ''));
    views.forEach((view,i) => view.setAttribute('aria-pressed', i*6 === frame));
    draw();
  }

  // A preset turns by the shorter arc. Direct manipulation always takes over.
  function turnTo(target) {
    cancelAnimationFrame(motion);
    const origin = frame;
    const distance = wrap(target - origin + 12) - 12;
    if (reduced.matches || Math.abs(distance) < 2 || !sheets.every(s => s.naturalWidth)) {
      change(target*15);
      return;
    }
    const start = performance.now();
    const duration = 90 + Math.abs(distance)*16;
    function step(time) {
      const t = Math.min(1, Math.max(0, (time-start)/duration));
      const next = wrap(origin + Math.round(distance*t*(2-t)));
      if (frame !== next) change(next*15);
      if (t < 1) motion = requestAnimationFrame(step);
    }
    motion = requestAnimationFrame(step);
  }
  angle.addEventListener('input', () => {
    cancelAnimationFrame(motion);
    change(angle.valueAsNumber);
  });
  views.forEach((view,i) => view.addEventListener('click', () => turnTo(i*6)));
  options.forEach((button,i) => button.addEventListener('click', () => {
    cancelAnimationFrame(motion);
    selectLook(i);
  }));

  function placeLens(x,y) {
    const clamp = n => Math.max(lens.radius+2, Math.min(510-lens.radius,n));
    lens.x = clamp(x);
    lens.y = clamp(y);
    draw();
  }
  function toggleLens() {
    cancelAnimationFrame(motion);
    lens.on = !lens.on;
    zoom.setAttribute('aria-pressed',lens.on);
    canvas.classList.toggle('inspecting', lens.on);
    draw();
  }
  zoom.addEventListener('click',toggleLens);
  zoom.addEventListener('keydown',e => {
    if (!lens.on || e.altKey || e.ctrlKey || e.metaKey) return;
    const d = e.shiftKey ? 40 : 16;
    const delta = {ArrowLeft:[-d,0], ArrowRight:[d,0], ArrowUp:[0,-d], ArrowDown:[0,d]}[e.key];
    if (!delta) return;
    e.preventDefault();
    placeLens(lens.x + delta[0], lens.y + delta[1]);
  });
  root.addEventListener('keydown',e => {
    if (lens.on && e.key === 'Escape') toggleLens();
  });

  function drag() {
    pendingDrag = 0;
    if (!gesture) return;
    if (lens.on) {
      const rect = gesture.bounds;
      placeLens((gesture.lastX-rect.left)*512/rect.width, (gesture.lastY-rect.top)*512/rect.height);
      return;
    }
    const next = wrap(gesture.start + Math.round((gesture.x-gesture.lastX)/gesture.step));
    if (next !== frame) change(next*15);
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || gesture) return;
    cancelAnimationFrame(motion);
    gesture = {id: e.pointerId, start: frame, x: e.clientX, lastX: e.clientX, lastY:e.clientY,
      bounds: canvas.getBoundingClientRect(), step: canvas.clientWidth/30};
    canvas.setPointerCapture(e.pointerId);
    if (lens.on && e.pointerType === 'mouse') drag();
  });
  canvas.addEventListener('pointermove', e => {
    if (gesture?.id !== e.pointerId) return;
    // Keep a vertical swipe available to the page. Touch users can also
    // tap anywhere on a jacket to move the detail lens precisely.
    if (lens.on && e.pointerType === 'touch' && gesture.lastX === gesture.x && Math.abs(e.clientX-gesture.x)<5) return;
    gesture.lastX = e.clientX;
    gesture.lastY = e.clientY;
    if (!pendingDrag) pendingDrag = requestAnimationFrame(drag);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, e => {
      if (gesture?.id !== e.pointerId) return;
      cancelAnimationFrame(pendingDrag);
      pendingDrag = 0;
      if (event === 'pointerup') {
        gesture.lastX = e.clientX;
        gesture.lastY = e.clientY;
        drag();
      }
      gesture = null;
    });
  }
  title.textContent = looks[0].title;
  change(0);
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) selectLook(selected);
    }, {rootMargin: '600px'});
    observer.observe(root);
  } else selectLook(0);
})();
