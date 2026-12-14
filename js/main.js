const one=(selector,root=document)=>root.querySelector(selector)
const all=(selector,root=document)=>[...root.querySelectorAll(selector)]
const en=document.documentElement.lang==='en'
const menu=one('.menu')
const language=one('.language button')
const languages=one('#languages')
const nav=all('nav a')
const translations=all('#languages a')
let currentLink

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
function updateNav(){
  const active=nav.findLast(link=>one(link.hash).getBoundingClientRect().top<=innerHeight*.35)||nav[0]
  if(currentLink===active)return
  currentLink=active
  for(const link of nav){
    if(link===active)link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }
  for(const link of translations)link.hash=active.hash
}
addEventListener('scroll',updateNav,{passive:true})
updateNav()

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
gallery(one('.hero'))
gallery(one('#story'))
for(const dialog of all('dialog')){
  one('.close',dialog).onclick=()=>dialog.close()
  dialog.onclick=event=>{
    if(event.target!==dialog)return
    const rect=dialog.getBoundingClientRect()
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close()
  }
}

const quote=one('#quote'), form=one('form'), statusText=one('[role=status]')
const draft=one('#draft'), content=one('textarea',draft)
function edit(){
  statusText.textContent=''
  draft.hidden=true
  form.hidden=false
}
for(const button of all('[data-inquiry]')){
  button.onclick=()=>{
    edit()
    form.elements.product.selectedIndex=Number(button.dataset.inquiry)||0
    quote.showModal()
  }
}
one('#edit').onclick=edit
one('#copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(content.value)
    statusText.textContent=en?'Draft copied.':'Draf disalin.'
  }catch{
    content.focus()
    content.select()
    statusText.textContent=en?'Copy the selected text.':'Salin teks yang disorot.'
  }
}
form.onsubmit=async event=>{
  event.preventDefault()
  const data=new FormData(form)
  const {buyer,email,product,destination,specs}=Object.fromEntries(data)
  const message=[en?'Hello Ekspor Melati, please quote for':'Halo Ekspor Melati, saya ingin meminta penawaran untuk',product,destination,specs,buyer,email].join('\n')
  const {channel,target}=form.dataset
  const encoded=encodeURIComponent(message)
  if(channel==='whatsapp')location.href='https://wa.me/'+target+'?text='+encoded
  else if(channel==='email')location.href='mailto:'+target+'?subject=Ekspor%20Melati&body='+encoded
  else if(channel==='netlify'){
    const submit=one('button',form)
    submit.disabled=true
    statusText.textContent=en?'Sending…':'Mengirim…'
    try{
      const result=await fetch('/',{method:'POST',body:new URLSearchParams(data)})
      if(!result.ok)throw Error()
      form.reset()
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
