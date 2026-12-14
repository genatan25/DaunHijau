import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import pngToIco from 'png-to-ico'
import catalog from '../src/katalog.json' with {type:'json'}

const root = 'public/assets'
for (const dir of ['img/produk', 'icons', 'fonts']) mkdirSync(`${root}/${dir}`,{recursive:true})
for (const font of ['inter','plus-jakarta-sans']) {
  const pkg = `node_modules/@fontsource-variable/${font}`
  copyFileSync(`${pkg}/files/${font}-latin-wght-normal.woff2`, `${root}/fonts/${font}.woff2`)
  copyFileSync(`${pkg}/LICENSE`, `${root}/fonts/${font}-license.txt`)
}
copyFileSync('node_modules/lucide-static/LICENSE', `${root}/icons/lucide-license.txt`)
copyFileSync('node_modules/@fortawesome/free-brands-svg-icons/LICENSE.txt', `${root}/icons/fontawesome-license.txt`)
copyFileSync('src/daun.svg',`${root}/icons/icon.svg`)
const logo = size => sharp('src/daun.svg',{density:1024}).resize(size).png()
await logo(512).toFile(`${root}/img/logo.png`)
for (const size of [180,192,512]) {
  const file = size===180?'apple-touch-icon':`icon-${size}`
  const edge = Math.floor(size / 10)
  await logo(size-edge*2).flatten({background:'white'}).extend({top:edge,bottom:edge,left:edge,right:edge,background:'white'}).toFile(`${root}/icons/${file}.png`)
}
writeFileSync('public/favicon.ico', await pngToIco(await Promise.all([16,32,48].map(s=>logo(s).toBuffer()))))

const hero = sharp('src/hero.png')
await hero.clone().webp({quality:84}).toFile(`${root}/img/hero.webp`)
await hero.clone().extract({left:574,top:0,width:1098,height:941}).resize(840).webp({quality:82}).toFile(`${root}/img/hero-mobile.webp`)
await hero.clone().resize(1200,630).composite([{ input:Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="fade"><stop stop-color="#fffff8"/><stop offset="1" stop-color="#fffff8" stop-opacity="0"/></linearGradient></defs>
<rect width="660" height="630" fill="url(#fade)"/>
<g transform="translate(66 176) scale(2)">${readFileSync('src/daun.svg','utf8')}</g>
<g font-family="Arial,sans-serif" fill="#14532d"><text x="66" y="350" font-size="72" font-weight="bold">Daun Hijau</text>
<text x="70" y="402" font-size="28">Toko Tanaman Hias Online</text></g></svg>`)}]).jpeg({quality:87}).toFile(`${root}/img/og-image.jpg`)

for(const [i, item] of catalog.entries()) {
  const top = i < 3 ? 4 : 560
  const img = sharp('src/katalog.png').extract({left:i%3*458+4,top,width:450,height:i<3?549:581})
  // Sirih gading butuh ruang di bawah dudukannya, tanaman lain di atas pucuknya.
  const position = item.id==='sirih-gading' ? 'centre' : 'top'
  for(const w of [320,448]) {
    await img.clone().resize(w,w*1.25,{fit:'cover',position}).webp({quality:82}).toFile(`${root}/img/produk/${item.id}-${w}.webp`)
  }
}
