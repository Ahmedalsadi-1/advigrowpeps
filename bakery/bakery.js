(() => {
  const one = selector => document.querySelector(selector)
  const all = selector => [...document.querySelectorAll(selector)]
  const publicSite = location.pathname.includes('/sites/damascus-bread-pastry-shop/')
  one(publicSite ? '#original' : '#advigrow').hidden = false

  const menu = all('.products li')
  const pictures = all('#portrait img')
  const box = one('#box')
  const products = menu.map(item => ({
    title: item.querySelector('h3').textContent,
    price: Number(item.dataset.price)
  }))
  const memoryKey = 'damascus.sample-selection.v1'
  let counts = products.map(() => 0)
  try {
    const previous = JSON.parse(sessionStorage.getItem(memoryKey))
    if (Array.isArray(previous) && previous.length === counts.length &&
        previous.every(n => Number.isInteger(n) && n >= 0 && n <= 99)) {
      counts = previous
    }
  } catch {}

  const show = i => pictures.forEach((picture, index) =>
    picture.classList.toggle('chosen', i === index))

  function button(label, symbol, handler) {
    const el = document.createElement('button')
    el.type = 'button'
    el.setAttribute('aria-label', label)
    el.textContent = symbol
    el.addEventListener('click', handler)
    return el
  }

  const rows = products.map(({title}, i) => {
    const li = document.createElement('li')
    const heading = document.createElement('h3')
    heading.textContent = title
    const subtotal = document.createElement('span')
    const controls = document.createElement('div')
    controls.className = 'quantity'
    const value = document.createElement('output')
    value.setAttribute('aria-label', title + ' quantity')
    const minus = button('Remove one ' + title, '−', () => change(i, -1))
    const plus = button('Add one ' + title, '+', () => change(i, 1))
    controls.append(minus, value, plus)
    li.append(heading, subtotal, controls)
    one('#items').append(li)
    const add = button('Add ' + title + ' to sample box', '+', () => {
      show(i)
      change(i, 1)
    })
    menu[i].append(add)
    menu[i].addEventListener('pointerenter', () => show(i))
    add.addEventListener('focus', () => show(i))
    return {li, value, subtotal, minus, plus, add}
  })

  function render() {
    const total = counts.reduce((sum, n) => sum + n, 0)
    all('[data-count]').forEach(el => {el.textContent = total})
    one('#empty').hidden = total > 0
    one('#clear').hidden = total === 0
    one('#total-price').value = '$' + products.reduce((sum, product, i) =>
      sum + counts[i] * product.price, 0)
    rows.forEach((row, i) => {
      row.li.hidden = counts[i] === 0
      row.value.value = counts[i]
      row.subtotal.textContent = '$' + products[i].price * counts[i]
      row.plus.disabled = row.add.disabled = counts[i] >= 99
    })
    try { sessionStorage.setItem(memoryKey, JSON.stringify(counts)) } catch {}
  }

  function change(i, delta) {
    counts[i] = Math.max(0, Math.min(99, counts[i] + delta))
    render()
    one('#notice').textContent = products[i].title + ' in your sample box · ' + counts[i]
    if (box.open && !counts[i]) {
      const next = rows.find(row => !row.li.hidden)
      ;(next?.minus || box.querySelector('form button')).focus()
    }
  }

  one('#clear').addEventListener('click', () => {
    counts.fill(0)
    render()
    one('#notice').textContent = 'Sample products shown with concept imagery.'
    box.querySelector('form button').focus()
  })
  all('[data-open]').forEach(el => el.addEventListener('click', () => box.showModal()))
  box.querySelector('.primary').addEventListener('click', () => box.close())
  render()
})()
