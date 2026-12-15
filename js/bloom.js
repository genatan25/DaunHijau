;(() => {
  const root=document.querySelector('#bloom')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const small=matchMedia('(max-width:820px), (orientation:portrait)')
  const fine=matchMedia('(pointer:fine)')
  const connection=navigator.connection
  const limited=()=>motion.matches||connection?.saveData||/2g|3g/.test(connection?.effectiveType)
  if(!root||!window.IntersectionObserver)return

  const stage=root.querySelector('.bloom-stage')
  const dawnLayer=root.querySelector('.bloom-dawn')
  const dayLayer=root.querySelector('.bloom-day')
  const canvas=root.querySelector('.bloom-canvas')
  const ctx=canvas.getContext('2d')
  const pollen=root.querySelector('.bloom-pollen')
  const dust=pollen.getContext('2d')
  const scenes=[...root.querySelectorAll('.bloom-scene')]
  const links=scenes.map(scene=>[...scene.querySelectorAll('a')])
  const labels=[...root.querySelectorAll('.bloom-labels li')]
  const dashes=[...root.querySelectorAll('.bloom-dashes i')]
  const base=new URL('.',root.querySelector('.bloom-poster').src)
  const clamp=t=>Math.min(1,Math.max(0,t))
  const seg=(v,a,b)=>clamp((v-a)/(b-a))
  const ease=t=>t<.5?4*t*t*t:1-4*(1-t)**3
  const smooth=t=>t*t*(3-2*t)
  const boundaries=[0,.22,.48,.72,.9,1]
  const ranges={}
  const previews=[]
  const particles=Array.from({length:40},()=>[Math.random(),Math.random(),.5+Math.random()*1.6])
  const frames=[]
  const decoded=new Map()
  const controller=new AbortController()
  const {signal}=controller
  let progress=0,target=0,inside=false,near=false,started=false,ready=false
  let intro=0,previous=0,raf=0,current=0,painted,fetching=0,decoding=0
  let lastScene=-1,lastProgress=-1
  let width,height,travel,compact,desktop,ratio,entered=false,direction=1,lastRect

  function stop(){
    controller.abort()
    approach.disconnect()
    visibility.disconnect()
    cancelAnimationFrame(raf)
    for(const {bitmap} of decoded.values())bitmap.close?.()
    for(const frame of previews)frame.entry?.bitmap.close?.()
    previews.length=0
    decoded.clear()
    frames.length=0
    root.classList.remove('is-live','is-light')
    document.querySelector('.depth-panel')?.classList.remove('enabled')
    for(const a of root.querySelectorAll('article a'))a.removeAttribute('tabindex')
  }

  async function load(url){
    const response=await fetch(new URL(url,base),{signal,priority:'low'})
    if(!response.ok)throw Error(url)
    return response
  }

  function buildQueue(variants,version){
    const economy=small.matches?'m':'d'
    // The lightweight tracks also provide fast seeking and network fallback.
    const track=variants.hd?'hd':economy
    const path=(dir,clip,index)=>dir+'/'+clip+'_'+String(index+1).padStart(3,'0')+'.webp?v='+version
    for(const [clip,count] of Object.entries(variants[track].clips)){
      const start=frames.length
      ranges[clip]=[start,start+count-1]
      for(let i=0;i<count;i++){
        const fallbackIndex=Math.round(i*(variants[economy].clips[clip]-1)/(count-1))
        const url=path(track,clip,i)
        const fallback=path(economy,clip,fallbackIndex)
        frames.push({url,fallback,bounds:variants.hd?.bounds[clip][i]})
        if((clip!=='a'&&i%6===0)||i===count-1)previews.push({index:start+i,url:fallback})
      }
    }
  }

  async function start(){
    started=true
    try{
      const manifest=await (await load('manifest.json')).json()
      buildQueue(manifest.variants,manifest.version)
      await download(frames[0])
      await decode(frames[0],0)
      if(signal.aborted)return
      root.classList.add('is-live')
      ready=true
      resize()
      pump()
    }catch{stop()}
  }

  async function download(frame){
    frame.loading=true
    try{
      frame.blob=await (await load(frame.url)).blob()
    }catch(error){
      if(signal.aborted||!frame.bounds)throw error
      frame.bounds=null
      frame.blob=await (await load(frame.fallback)).blob()
    }
  }

  async function decode(frame,index,preview=false){
    frame.decoding=true
    decoding++
    try{
      let bitmap
      if(window.createImageBitmap){
        // Keep the decoder off the rendering path. Resizing every HD bitmap
        // on the CPU can block the next frame on integrated graphics.
        bitmap=preview
          ?await createImageBitmap(frame.blob,{resizeWidth:compact?820:1024,resizeQuality:'low'})
          :await createImageBitmap(frame.blob)
      }else{
        bitmap=new Image()
        bitmap.src=URL.createObjectURL(frame.blob)
        try{await bitmap.decode()}finally{URL.revokeObjectURL(bitmap.src)}
      }
      if(signal.aborted){bitmap.close?.();return}
      const entry={bitmap,index,bounds:frame.bounds}
      if(preview)frame.entry=entry
      else decoded.set(index,entry)
      if(ready)request()
    }finally{
      decoding--
      frame.decoding=false
    }
  }

  // Fetch further ahead than we decode. Retain only the compressed data
  // outside the active window, and skip frames passed on a rapid swipe.
  function pump(){
    if(!ready||!near||signal.aborted||!entered||document.hidden)return
    const ahead=compact?4:6
    for(const [i,entry] of decoded){
      const delta=(i-current)*direction
      if(delta < -4||delta>ahead){
        entry.bitmap.close?.()
        decoded.delete(i)
      }
    }
    const schedule=(frame,i,mayDecode,preview=false)=>{
      if(!frame||frame.failed||frame.entry||frame.decoding||(!preview&&decoded.has(i)))return
      if(!frame.loading&&fetching<6){
        fetching++
        download(frame).catch(()=>{frame.failed=true}).finally(()=>{fetching--;pump()})
      }
      if(frame.blob&&mayDecode&&decoding<2){
        decode(frame,i,preview).catch(()=>{frame.failed=true}).finally(pump)
      }
    }
    // Prioritize the timed intro over previews for the later scenes.
    const playingIntro=intro<1&&current<ranges.a[1]
    for(let n=0;n<=(playingIntro?24:ahead);n++){
      const i=current+n*direction
      schedule(frames[i],i,n<=ahead)
    }
    if(!playingIntro&&window.createImageBitmap){
      for(const frame of previews){
        if(fetching>=6&&decoding>=2)break
        schedule(frame,frame.index,true,true)
      }
    }
    for(let n=1;n<=28;n++){
      const i=current+n*direction
      if(n>ahead)schedule(frames[i],i,false)
      const j=current-n*direction
      if(n<=3)schedule(frames[j],j,true)
    }
  }

  function paint(wanted){
    if(current!==wanted){
      direction=Math.sign(wanted-current)
      current=wanted
      pump()
    }
    let best=decoded.get(current)
    if(!best){
      // Hold a sharp nearby frame in preference to flashing a blurry preview.
      const consider=entry=>{
        if(entry&&(!best||Math.abs(entry.index-current)<Math.abs(best.index-current)))best=entry
      }
      consider(painted)
      for(const entry of decoded.values())consider(entry)
      if(!best||Math.abs(best.index-current)>6){
        for(const frame of previews)consider(frame.entry)
      }
    }
    if(!best||painted===best)return
    const {bitmap,bounds}=best
    if(lastRect)ctx.clearRect(...lastRect)
    if(bounds){
      const [x,y,w,h]=bounds.map(n=>Math.round(n*canvas.width/900))
      ctx.drawImage(bitmap,x,y,w,h)
      lastRect=[x,y,w,h]
    }else{
      ctx.drawImage(bitmap,(bitmap.width-bitmap.height)/2,0,bitmap.height,bitmap.height,0,0,canvas.width,canvas.height)
      lastRect=[0,0,canvas.width,canvas.height]
    }
    painted=best
  }

  function resize(){
    if(!ready)return
    width=stage.clientWidth
    height=stage.clientHeight
    travel=root.offsetHeight-height
    compact=small.matches
    desktop=!compact&&fine.matches
    ratio=Math.min(3,Math.max(1.25,devicePixelRatio))
    const unit=compact?Math.min(width/640,(height-200)/620):Math.min(width/1440,height/900)
    root.style.setProperty('--u',Math.max(.15,unit)+'px')
    canvas.width=canvas.height=Math.min(2160,Math.round(canvas.clientWidth*ratio))
    ctx.imageSmoothingEnabled=true
    ctx.imageSmoothingQuality='medium'
    lastRect=null
    pollen.width=desktop?width:0
    pollen.height=desktop?height:0
    if(desktop){
      dust.fillStyle='#e5c579'
      for(const [x,y,r] of particles){
        dust.globalAlpha=.23*r
        dust.beginPath()
        dust.arc(width*x,height*y,r,0,Math.PI*2)
        dust.fill()
      }
    }
    painted=null
    scroll()
    progress=target
    if(target>0)intro=1
    draw()
  }
  function scroll(){
    if(!ready)return
    const top=root.getBoundingClientRect().top
    target=clamp(-top/travel)
    if(!entered&&top<=height*.8){entered=true;pump()}
    if(!inside||!desktop||target===1)progress=target
    if(top<=height*.6&&inside)request()
    else if(inside&&progress!==target)request()
  }
  function request(){
    if(inside&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)
  }

  function tick(now){
    raf=0
    if(!inside||document.hidden||signal.aborted)return
    const dt=Math.min(64,now-previous||16)
    previous=now
    progress+=(target-progress)*(1-.865**(dt/16.667))
    if(Math.abs(target-progress)<.00015)progress=target
    if(progress>.01)intro=1
    else if(intro<1&&root.getBoundingClientRect().top<=height*.6){
      // Avoid skipping over the opening frames on a cold connection.
      const next=Math.min(ranges.a[1],current+1)
      if(decoded.has(next)||frames[next].failed)intro=Math.min(1,intro+Math.min(dt,34)/3000)
    }
    draw()
    if(progress!==target||intro>0&&intro<1)request()
  }

  function draw(){
    const s=progress
    const scene=boundaries.slice(1).filter(end=>s>=end&&end<1).length
    const t=seg(s,boundaries[scene],boundaries[scene+1])
    const clip='abcdd'[scene]
    const [start,end]=ranges[clip]
    // Settle on the completed pose before the copy changes.
    const local=clamp(t/(scene===2 ? .84 : .94))
    const position=scene===0?intro:scene===4?1:.4*local+.6*smooth(local)
    paint(start+Math.round((end-start)*position))
    if(lastProgress===s)return
    lastProgress=s
    if(lastScene!==scene){
      stage.dataset.scene=scene
      dashes.forEach((dash,i)=>dash.classList.toggle('active',i===Math.min(3,scene)))
    }
    const zoom=1+.08*(ease(seg(s,0,.22))-ease(seg(s,.22,.37)))
    canvas.style.transform='scale('+zoom+')'
    const dawn=smooth(seg(s,0,.46)),day=smooth(seg(s,.48,.62))
    dawnLayer.style.opacity=dawn
    dayLayer.style.opacity=day
    root.classList.toggle('is-light',s>=.55)
    if(scene===2)scenes[2].style.setProperty('--shade',String(1-smooth(seg(Math.abs(s-.55),.005,.066))))
    scenes.forEach((article,i)=>{
      const active=i===scene
      if(lastScene!==-1&&!active&&i!==lastScene)return
      const alpha=active?smooth(Math.min(i===0?1:t/.12,i===4?1:(1-t)/.12,1)):0
      article.style.setProperty('--alpha',alpha)
      article.style.setProperty('--dy',((t>.5&&i<4?-1:1)*(1-alpha)*(i===4?40:24))+'px')
      article.classList.toggle('is-current',active)
      article.classList.toggle('is-interactive',alpha>.5)
      for(const a of links[i]){
        const tabIndex=alpha>.5?0:-1
        if(a.tabIndex!==tabIndex)a.tabIndex=tabIndex
      }
    })
    if(scene===1||lastScene===1)labels.forEach((li,i)=>li.classList.toggle('pointing',s>=.38+i*.012&&scene===1))
    lastScene=scene
  }

  const visibility=new IntersectionObserver(([entry])=>{
    inside=entry.isIntersecting
    root.classList.toggle('in-view',inside)
    if(!inside){cancelAnimationFrame(raf);raf=0;previous=0}
    else if(ready){scroll();request()}
  })
  const approach=new IntersectionObserver(([entry])=>{
    near=entry.isIntersecting
    if(near){if(!started)start();else pump()}
  },{rootMargin:'100% 0px'})
  if(limited()||!ctx||!dust)return
  const panel=document.querySelector('.depth-panel')
  if(panel){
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
      if(!desktop)return
      const box=panel.getBoundingClientRect()
      panel.style.setProperty('--dx',((e.clientX-box.left)/box.width-.5)*22+'px')
      panel.style.setProperty('--dy',((e.clientY-box.top)/box.height-.5)*22+'px')
    },{signal})
    panel.addEventListener('pointerleave',()=>panel.removeAttribute('style'),{signal})
  }
  motion.addEventListener('change',stop,{signal})
  connection?.addEventListener?.('change',()=>{if(limited())stop()},{signal})
  window.addEventListener('resize',resize,{signal})
  window.addEventListener('scroll',scroll,{passive:true,signal})
  document.addEventListener('visibilitychange',()=>{pump();request()},{signal})
  stage.addEventListener('pointermove',e=>{
    if(!desktop)return
    const bounds=stage.getBoundingClientRect()
    pollen.style.setProperty('--x',e.clientX-bounds.x+'px')
    pollen.style.setProperty('--y',e.clientY-bounds.y+'px')
  },{signal})
  for(const card of root.querySelectorAll('.bloom-cards a')){
    card.addEventListener('pointermove',e=>{
      if(!desktop)return
      const box=card.getBoundingClientRect()
      const x=clamp((e.clientX-box.left)/box.width),y=clamp((e.clientY-box.top)/box.height)
      card.style.transform='perspective(1000px) rotateX('+(6-12*y)+'deg) rotateY('+(12*x-6)+'deg)'
      card.style.setProperty('--shine',x*100+'% '+y*100+'%')
    },{signal})
    card.addEventListener('pointerleave',()=>card.removeAttribute('style'),{signal})
  }
  approach.observe(root)
  visibility.observe(root)
})()
