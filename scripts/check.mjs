import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import shop from '../src/toko.json' with { type: 'json' }
import catalog from '../src/katalog.json' with { type: 'json' }
import faq from '../src/faq.json' with { type: 'json' }

const read = file => readFileSync('public/'+file,'utf8')
const size = file => statSync('public/'+file).size
const index = read('index.html')
const title = index.match(/<title>(.*?)<\/title>/)[1]
const desc = index.match(/name="description" content="(.*?)"/)[1]
assert(title.length>=50 && title.length<=60,'Judul SEO harus 50–60 karakter')
assert(desc.length>=140 && desc.length<=160,'Deskripsi SEO harus 140–160 karakter')
for(const text of [title,desc,index.match(/<h1>[\s\S]*?<\/h1>/)[0]]) assert.match(text,/toko tanaman hias online/i)
for(const file of ['index.html','404.html','kebijakan-privasi.html']){
  const html=read(file)
  assert.equal(html.match(/<h1\b/g)?.length,1)
  assert(!html.includes('{{'))
  for(const [,ref] of html.matchAll(/(?:src|href)="([/#][^"]*)"/g)){
    if(ref.startsWith('#')) assert(html.includes('id="'+ref.slice(1)+'"'),ref)
    else assert(existsSync('public'+ref),ref)
  }
  for(const [img] of html.matchAll(/<img\b[^>]+>/g)){
    for (const attr of ['alt','width','height']) assert(img.includes(attr+'="'),img)
  }
  for(const [,href] of html.matchAll(/href="(https:\/\/wa.me\/[^"]*)"/g)){
    const url=new URL(href)
    assert.equal(url.pathname,'/'+shop.whatsapp)
    assert(url.searchParams.get('text').startsWith('Halo Daun Hijau,'))
  }
}
const [store,questions] = [...index.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(match=>JSON.parse(match[1]))
assert.equal(store.url,shop.domain+'/')
assert.equal(questions.mainEntity.length,faq.length)
for (const [i,[q,a]] of faq.entries()){
  assert.equal(questions.mainEntity[i].name,q)
  assert.equal(questions.mainEntity[i].acceptedAnswer.text,a)
}
assert.equal(catalog.length,6)
for(const item of catalog){
  assert(index.includes('id="'+item.id+'"'))
  assert(index.includes('data-wa="'+item.id+'"'))
  for(const width of [320,448]) assert(size(`assets/img/produk/${item.id}-${width}.webp`)>0)
}
assert(read('sitemap.xml').includes(shop.domain+'/kebijakan-privasi.html'))
assert(read('robots.txt').includes(shop.domain+'/sitemap.xml'))
for(const {src} of JSON.parse(read('site.webmanifest')).icons) assert(existsSync('public'+src))
const css=gzipSync(read('css/style.css')).length
const js=size('js/main.js')
assert(css<=30000 && js<=10000)
for(const file of ['hero','hero-mobile']) assert(size('assets/img/'+file+'.webp')<=150000)
console.log(`OK · judul ${title.length}, deskripsi ${desc.length}, CSS gzip ${css} B, JS ${js} B`)
const missing=['whatsapp','instagram','alamat','jamBuka','jamSchema','ga4'].filter(k=>!shop[k])
if(shop.testimoni.length<3) missing.push('3 testimoni asli')
if(catalog.some(item=>!(shop.hargaMulai[item.id]>0))) missing.push('harga katalog')
if(!shop.jumlahJenis||!shop.jumlahPelanggan) missing.push('statistik toko')
if(missing.length) console.warn('Sebelum rilis, lengkapi src/toko.json — '+missing.join(', '))
