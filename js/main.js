const one=(selector,root=document)=>root.querySelector(selector)
const all=(selector,root=document)=>[...root.querySelectorAll(selector)]
const en=document.documentElement.lang==='en'
const brandName=one('.brand').textContent.trim()
const menu=one('.menu')
const language=one('.language button')
const languages=one('#languages')
const nav=all('nav a')
// Preserve links to sections from the former single-page site.
if(one('.hero')){
  const legacy=['#beranda','#tentang','#produk','#proses','#faq'].indexOf(location.hash)
  if(legacy>0)location.replace(nav[legacy].href)
}

function expand(button,open){
  button.setAttribute('aria-expanded',String(open))
  if(button===language) languages.hidden=!open
}
document.addEventListener('click',event=>{
  for(const button of [menu,language]){
    const toggle=button.contains(event.target)
    expand(button,toggle && button.getAttribute('aria-expanded')!=='true')
    if(toggle && button===menu && button.getAttribute('aria-expanded')==='true')nav[0].focus()
  }
})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){
    for(const button of [menu,language]){
      if(button.getAttribute('aria-expanded')==='true'){
        expand(button,false)
        button.focus()
      }
    }
  }
})
document.addEventListener('focusin',event=>{
  if(!event.target.closest('.language'))expand(language,false)
  if(!event.target.closest('header'))expand(menu,false)
})
function gallery(root){
  const slides=all('.slide',root)
  const pictures=all('.scene',root)
  const [prev,next,toggle]=all('.controls button',root)
  let index=0, timer
  function show(n){
    index=(n+slides.length)%slides.length
    slides.forEach((slide,i)=>{
      slide.hidden=i!==index
      pictures[i].classList.toggle('active',i===index)
      pictures[i].setAttribute('aria-hidden',String(i!==index))
    })
    one('.current',root).textContent=String(index+1).padStart(2,'0')
    one('.track',root).style.setProperty('--progress',(index+1)/slides.length*100+'%')
  }
  function play(on){
    if(!toggle)return
    clearInterval(timer)
    timer=on?setInterval(()=>show(index+1),6500):null
    toggle.classList.toggle('paused',!on)
    toggle.setAttribute('aria-label',on?toggle.dataset.pause:toggle.dataset.play)
  }
  function move(step){play(false);show(index+step)}
  prev.onclick=()=>move(-1)
  next.onclick=()=>move(1)
  root.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft')move(-1)
    if(event.key==='ArrowRight')move(1)
  })
  let start
  root.addEventListener('touchstart',event=>{start=event.touches[0]},{passive:true})
  root.addEventListener('touchend',event=>{
    if(!start)return
    const end=event.changedTouches[0],dx=end.clientX-start.clientX
    if(Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(start.clientY-end.clientY))move(dx<0?1:-1)
  })
  show(0)
  if(toggle){
    toggle.onclick=()=>play(!timer)
    root.onclose=()=>play(false)
    for(const button of all('[data-story]')){
      button.onclick=()=>{
        root.showModal()
        show(0)
        play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      }
    }
  }
}
if(one('.hero')){gallery(one('.hero'));gallery(one('#story'))}
for(const dialog of all('dialog')){
  one('.close',dialog).onclick=()=>dialog.close()
  dialog.onclick=event=>{
    if(event.target!==dialog)return
    const rect=dialog.getBoundingClientRect()
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close()
  }
}


function setupQuote(quote){
  const form=one('form',quote), statusText=one('[role=status]',quote)
  const draft=one('#draft'), content=one('textarea',draft)
  const fields=form.elements
  const today=new Date()
  fields.arrival.min=new Date(today-today.getTimezoneOffset()*60000).toISOString().slice(0,10)
  const tr=(id,english)=>en?english:id
  for(const select of all('select',form))dropdown(select)
  function productFields(){
    const buds=fields.product.selectedIndex===0
    one('#unit').textContent=buds?tr('Berat bersih (kg)','Net weight (kg)'):tr('Jumlah untaian','Number of garlands')
    one('#format').textContent=buds?tr('Pilihan tangkai','Stem preference'):tr('Bentuk roncean','Garland style')
    fields.quantity.step=fields.quantity.min=buds?'0.01':'1'
    const options=buds?[tr('Bertangkai (polos)','With stems'),tr('Tanpa tangkai (gundul)','Without stems')]:[tr('Lurus','Straight string'),tr('Lingkaran','Closed loop')]
    fields.format.replaceChildren(...[tr('Belum ditentukan','No preference'),...options].map(label=>new Option(label,label)))
    fields.format.dispatchEvent(new Event('refresh'))
    fields.specs.placeholder=buds?tr('Ukuran kuncup, berat per kemasan, bandara','Bud size, net weight per pack, airport'):tr('Panjang per untaian, pola, tanggal acara','Length per garland, design, event date')
    fields.quantity.value=''
    fields.specs.value=''
  }
  if(new URLSearchParams(location.search).get('product')==='garlands')fields.product.selectedIndex=1
  function syncProduct(){
    productFields()
    for(const link of all('#languages a'))link.search=fields.product.selectedIndex===1?'?product=garlands':'?product=buds'
  }
  fields.product.addEventListener('change',syncProduct)
  fields.product.dispatchEvent(new Event('refresh'))
  syncProduct()
  one('#download').onclick=()=>{
    const link=document.createElement('a')
    link.download=brandName.replace(/\s+/g,'-')+'-RFQ.txt'
    link.href=URL.createObjectURL(new Blob([content.value],{type:'text/plain;charset=utf-8'}))
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }
  if(navigator.share){
    one('#share').hidden=false
    one('#share').onclick=async()=>{
      try{await navigator.share({title:brandName,text:content.value})}
      catch(error){if(error.name!=='AbortError')statusText.textContent=tr('Silakan salin draf.','Please copy the draft.')}
    }
  }
  function edit(){
    statusText.textContent=''
    draft.hidden=true
    form.hidden=false
    fields.buyer.focus()
  }
  one('#edit').onclick=edit
  one('#copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(content.value)
      statusText.textContent=en?'Message copied.':'Pesan disalin.'
    }catch{
      content.focus()
      content.select()
      statusText.textContent=en?'Copy the selected text.':'Salin teks yang disorot.'
    }
  }
  form.onsubmit=async event=>{
    event.preventDefault()
    const data=new FormData(form)
    const lines=[tr('Permintaan penawaran harga','Request for a quote')+' · '+brandName]
    for(const label of all('label',form)){
      const control=one('input,select,textarea',label)
      const value=control.value.trim()
      if(value) lines.push(label.firstChild.textContent+' — '+value)
    }
    lines.push(tr('Mohon informasikan harga satuan, jumlah minimum, ketersediaan, biaya kemasan, ongkos kirim, dan masa berlaku penawaran.','Please confirm unit pricing, minimum quantity, availability, packing and shipping costs, and how long the quote is valid.'))
    const message=lines.join('\n')
    const {channel,whatsapp,email}=form.dataset
    const via=event.submitter?.value||(whatsapp?'whatsapp':'email')
    const encoded=encodeURIComponent(message)
    if(channel==='direct'&&via==='whatsapp'&&whatsapp){
      openLink('https://wa.me/'+whatsapp+'?text='+encoded,true)
      statusText.textContent=tr('WhatsApp dibuka di tab baru. Tinjau lalu kirim pesannya.','WhatsApp opened in a new tab. Review and send the message there.')
    }else if(channel==='direct'&&email){
      openLink('mailto:'+email+'?subject='+encodeURIComponent(tr('Permintaan penawaran','Quote request')+' · '+brandName)+'&body='+encoded)
      statusText.textContent=tr('Aplikasi email dibuka. Jika tidak muncul, kirim ke '+email+'.','Your email app is opening. If nothing happens, write to '+email+'.')
    }
    else if(channel==='netlify'){
      const submit=one('button',form)
      submit.disabled=true
      statusText.textContent=en?'Sending…':'Mengirim…'
      try{
        const result=await fetch('/',{method:'POST',body:new URLSearchParams(data)})
        if(!result.ok)throw Error()
        form.reset(); fields.product.dispatchEvent(new Event('refresh')); syncProduct()
        form.hidden=true
        statusText.textContent=en?'Inquiry received. Thank you.':'Permintaan telah diterima. Terima kasih.'
      }catch{
        statusText.textContent=en?'Could not send. Please try again.':'Gagal mengirim. Silakan coba lagi.'
      }finally{submit.disabled=false}
    }else{
      content.value=message
      form.hidden=true
      draft.hidden=false
      one('#copy').focus()
    }
  }
}

// Open WhatsApp or email through a real link click: in-app browsers and popup blockers allow it more often than window.open.
function openLink(url,newTab){
  const link=document.createElement('a')
  link.href=url
  if(newTab){link.target='_blank';link.rel='noopener'}
  link.hidden=true
  document.body.append(link)
  link.click()
  link.remove()
}

// Replace a native <select> with a styled listbox; the select stays as the form value.
let dropdownCount=0
function dropdown(select){
  const id='list'+(++dropdownCount)
  const box=document.createElement('div')
  box.className='dropdown'
  box.innerHTML=`<button type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}"><span></span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button><ul role="listbox" id="${id}" tabindex="-1" hidden></ul>`
  const [button,list]=box.children, text=button.firstChild
  select.before(box)
  // The dropdown sits inside a <label>: without this, a click on an option is forwarded to the button and reopens the list.
  list.addEventListener('click',event=>event.preventDefault())
  select.hidden=true
  select.tabIndex=-1
  let active=0
  function render(){
    text.textContent=select.selectedOptions[0]?.text||''
    list.replaceChildren(...[...select.options].map((option,i)=>{
      const item=document.createElement('li')
      item.setAttribute('role','option')
      item.id=id+'-'+i
      item.textContent=option.text
      item.setAttribute('aria-selected',String(option.selected))
      item.onclick=()=>choose(i)
      item.onmousemove=()=>highlight(i)
      return item
    }))
  }
  function highlight(i){
    active=(i+select.options.length)%select.options.length
    for(const [n,item] of [...list.children].entries())item.classList.toggle('active',n===active)
    list.setAttribute('aria-activedescendant',id+'-'+active)
    list.children[active]?.scrollIntoView({block:'nearest'})
  }
  function open(show){
    list.hidden=!show
    button.setAttribute('aria-expanded',String(show))
    if(show){highlight(select.selectedIndex);list.focus()}
  }
  function choose(i){
    open(false)
    button.focus()
    if(select.selectedIndex===i)return
    select.selectedIndex=i
    render()
    select.dispatchEvent(new Event('change'))
  }
  button.onclick=event=>{event.preventDefault();open(list.hidden)}
  button.onkeydown=event=>{
    if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();open(true)}
  }
  list.onkeydown=event=>{
    const keys={ArrowDown:active+1,ArrowUp:active-1,Home:0,End:-1}
    if(event.key in keys){event.preventDefault();highlight(keys[event.key])}
    else if(event.key==='Enter'||event.key===' '){event.preventDefault();choose(active)}
    else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();open(false);button.focus()}
    else if(event.key==='Tab')open(false)
  }
  document.addEventListener('click',event=>{if(!box.contains(event.target))open(false)})
  select.addEventListener('refresh',render)
  render()
}
// Start the quote form only after every helper above is defined.
const quote=one('#quote')
if(quote)setupQuote(quote)

;(() => {
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const fine=matchMedia('(pointer:fine)')
  const connection=navigator.connection
  const limited=()=>motion.matches||connection?.saveData||/2g|3g/.test(connection?.effectiveType)
  if(!window.IntersectionObserver||limited())return
  const panel=document.querySelector('.depth-panel')
  if(panel){
    const controller=new AbortController()
    const {signal}=controller
    function disable(){
      if(!limited())return
      controller.abort()
      showPanel.disconnect()
      panel.classList.remove('enabled')
    }
    motion.addEventListener('change',disable,{signal})
    connection?.addEventListener?.('change',disable,{signal})
    const slides=[...panel.children]
    const options=[...document.querySelectorAll('details[name="occasion"]')]
    function select(){
      const index=Math.max(0,options.findIndex(item=>item.open))
      for(const [i,slide] of slides.entries()){
        if(slide.classList.contains('selected')&&i!==index){
          panel.querySelector('.previous')?.classList.remove('previous')
          slide.classList.add('previous')
        }
        slide.classList.toggle('selected',i===index)
      }
    }
    const showPanel=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting||signal.aborted)return
      showPanel.disconnect()
      Promise.all(slides.map(slide=>{
        const image=slide.querySelector('img')
        image.loading='eager'
        return image.decode()
      })).then(()=>{
        if(!signal.aborted){select();panel.classList.add('enabled')}
      }).catch(()=>{}) // Keep the original occasion photography on load failure.
    },{rootMargin:'300px'})
    showPanel.observe(panel.parentElement)
    for(const item of options)item.addEventListener('toggle',select,{signal})
    panel.addEventListener('pointermove',e=>{
      if(!fine.matches)return
      const box=panel.getBoundingClientRect()
      panel.style.setProperty('--dx',((e.clientX-box.left)/box.width-.5)*22+'px')
      panel.style.setProperty('--dy',((e.clientY-box.top)/box.height-.5)*22+'px')
    },{signal})
    panel.addEventListener('pointerleave',()=>panel.removeAttribute('style'),{signal})
  }
})()
