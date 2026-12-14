const ga = document.currentScript.dataset.ga
if (ga) {
  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer.push(arguments) }
  window.gtag('js', new Date())
  window.gtag('config', ga)
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ga
  document.head.append(script)
}
document.addEventListener('click', event => {
  const link = event.target.closest('[data-wa]')
  if (link) window.gtag?.('event', 'click_whatsapp', {cta_location:link.dataset.wa})
})

const menu = document.querySelector('.menu')
if (menu) {
  document.documentElement.classList.add('js')
  const header = menu.closest('header')
  const toggle = open => menu.setAttribute('aria-expanded', String(open))
  menu.addEventListener('click', () => toggle(menu.getAttribute('aria-expanded') !== 'true'))
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      toggle(false)
      menu.focus()
    }
  })
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggle(false)
  })
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) toggle(false)
  })
  matchMedia('(min-width: 1024px)').addEventListener('change', () => toggle(false))

  const up = document.querySelector('.up')
  const update = () => { up.hidden = window.scrollY < 550 }
  window.addEventListener('pageshow', update)
  document.addEventListener('scroll', update, {passive:true})
  up.addEventListener('click', () => header.querySelector('a').focus({preventScroll:true}))

  const dialog = document.querySelector('dialog')
  if (dialog.showModal) {
    const cards = document.querySelectorAll('.product')
    document.documentElement.classList.add('has-dialog')
    document.querySelectorAll('[data-product]').forEach(link => {
      link.setAttribute('aria-haspopup','dialog')
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        const card = cards[link.dataset.product]
        const title = document.createElement('h2')
        title.id = 'plant-title'
        title.textContent = card.querySelector('h3').textContent.trim()
        const care = document.createElement('h3')
        care.textContent = 'Panduan perawatan'
        const detail = document.createElement('div')
        detail.append(title, card.querySelector('.description').cloneNode(true), care,
          card.querySelector('.care p').cloneNode(true),card.querySelector('[data-wa]').cloneNode(true))
        const order = detail.querySelector('[data-wa]')
        order.classList.remove('btn-outline','small')
        order.classList.add('primary')
        const photo = card.querySelector('img').cloneNode(true)
        photo.loading = 'eager'
        dialog.querySelector('.detail').replaceChildren(photo,detail)
        dialog.showModal()
        dialog.scrollTop = 0
      })
    })
    dialog.querySelector('.close').addEventListener('click', () => dialog.close())
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close()
    })
  }
}
