const one = selector => document.querySelector(selector);
const local = location.pathname.includes('/sites/before-coffee/');
if (local) {
  one('#back').remove();
} else {
  const base = 'https://ahmedalsadi-1.github.io/nyc-business-showcase/sites/before-coffee/';
  for (const link of document.querySelectorAll('[data-route]')) {
    link.href = new URL(link.getAttribute('href'), base).href;
  }
}

const brooklynTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
});
function clock(){
  const now = new Date();
  one('#clock').dateTime = now.toISOString();
  one('#clock').textContent = brooklynTime.format(now);
}
clock();
setInterval(clock, 15000);

const photos = [...document.querySelectorAll('.pictures img')];
let visible = 0;
one('#change-photo').onclick = () => {
  visible = (visible + 1) % photos.length;
  photos.forEach((img, i) => img.setAttribute('aria-hidden', String(i !== visible)));
  one('#change-photo span').textContent = (visible + 1) + ' / ' + photos.length;
};

const tray = one('#tray');
const currency = cents => '$' + (cents / 100).toFixed(2);
const items = [...document.querySelectorAll('#items li')].map(row => {
  const name = row.querySelector('h3').textContent;
  const cents = Number(row.dataset.cents);
  const add = row.querySelector('button');
  const line = document.createElement('li');
  const title = document.createElement('div');
  const amount = document.createElement('span');
  const count = document.createElement('span');
  title.append(name, amount);
  line.append(title);
  const item = {name, cents, add, line, amount, count, qty:0};
  for (const step of [-1,1]) {
    const adjust = document.createElement('button');
    adjust.textContent = step < 0 ? '−' : '+';
    adjust.setAttribute('aria-label', (step < 0 ? 'Remove one ' : 'Add one ') + name);
    adjust.onclick = () => {
      change(item, step);
      if (!item.qty) {
        const remaining = items.find(i => i.qty > 0);
        (remaining?.line.querySelector('button') || one('#edit')).focus();
      }
    };
    line.append(adjust);
    if (step < 0) line.append(count);
  }
  one('#summary').append(line);
  add.setAttribute('aria-label', 'Add ' + name + ' to sample tray');
  add.onclick = () => change(item, 1);
  return item;
});

function change(item, delta){
  item.qty = Math.max(0, Math.min(item.qty + delta, 99));
  render();
  one('#added').textContent = item.name + ' × ' + item.qty + '. Sample total ' + one('#total').textContent;
}
function render(){
  let quantity = 0, total = 0;
  for (const item of items) {
    item.line.hidden = !item.qty;
    item.count.textContent = item.qty;
    item.amount.textContent = currency(item.qty * item.cents);
    quantity += item.qty;
    total += item.qty * item.cents;
  }
  one('#count').textContent = quantity;
  one('#empty').hidden = quantity > 0;
  one('#reset').hidden = quantity === 0;
  one('#total').textContent = one('#subtotal').textContent = currency(total);
}
one('#reset').onclick = () => {
  items.forEach(item => item.qty = 0);
  render();
  one('#edit').focus();
};
one('#open-tray').onclick = one('#view-tray').onclick = () => tray.showModal();
one('#edit').onclick = () => tray.close();
tray.onclick = e => {
  if (e.target !== tray) return;
  const box = tray.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) tray.close();
};
render();
