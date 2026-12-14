import { readFileSync, writeFileSync } from 'node:fs'
import { faWhatsapp, faInstagram } from '@fortawesome/free-brands-svg-icons'
import shop from '../src/toko.json' with {type:'json'}
import catalog from '../src/katalog.json' with {type:'json'}
import faq from '../src/faq.json' with {type:'json'}

const read = path => readFileSync(path,'utf8')
const write = (path, text) => writeFileSync('public/'+path,text.trim()+'\n')
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const {domain, whatsapp, instagram, ga4, alamat, kota, jamBuka, jamSchema, testimoni} = shop
if (new URL(domain).origin !== domain || !domain.startsWith('https://')) throw Error('Gunakan domain HTTPS tanpa garis miring akhir.')
if (whatsapp && !/^62\d{8,13}$/.test(whatsapp)) throw Error('Periksa format nomor WhatsApp Indonesia.')
if (ga4 && !/^G-[A-Z0-9]+$/.test(ga4)) throw Error('Periksa ID GA4.')
if (instagram && !/^[a-z0-9_.]+$/i.test(instagram)) throw Error('Masukkan nama pengguna Instagram tanpa @.')
const ig = instagram ? 'https://www.instagram.com/'+instagram+'/' : ''
const external = 'target="_blank" rel="noopener noreferrer"'
function icon(name) {
  const brand = {whatsapp:faWhatsapp,instagram:faInstagram}[name]
  if(brand) {
    const [w,h,,,path] = brand.icon
    return `<svg viewBox="0 0 ${w} ${h}" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`
  }
  return read(`node_modules/lucide-static/icons/${name}.svg`).replace(/^[\s\S]*?<svg/,'<svg aria-hidden="true"').replace('stroke-width="2"','stroke-width="1.8"').replace(/\s+/g,' ').trim()
}
const mark = read('src/daun.svg').replace('<svg','<svg aria-hidden="true"')
const logo = `<a class="logo" href="/" aria-label="Daun Hijau, beranda">${mark}Daun Hijau</a>`
function wa(id, label, message, classes='btn primary') {
  const url = 'https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Halo Daun Hijau, '+message)
  return `<a href="${url}" ${external} class="${classes}" data-wa="${id}" ${label?'':'aria-label="Chat melalui WhatsApp"'}>${icon('whatsapp')}${label}</a>`
}
const chat = 'saya ingin berkonsultasi tentang tanaman yang cocok untuk ruangan saya.'
const store = {
  '@context':'https://schema.org', '@type':'Store', name:'Daun Hijau',
  description:'Toko tanaman hias online di Jakarta',url:domain+'/',logo:domain+'/assets/img/logo.png',
  image:domain+'/assets/img/og-image.jpg',telephone:whatsapp?'+'+whatsapp:undefined,
  address:{'@type':'PostalAddress',streetAddress:alamat||undefined,addressLocality:kota,addressCountry:'ID'},
  areaServed:'Jabodetabek',openingHours:jamSchema||undefined,sameAs:ig?[ig]:undefined
}
const questions = {
  '@context':'https://schema.org','@type':'FAQPage',
  mainEntity:faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))
}
const schema = data => `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>`
const title = 'Toko Tanaman Hias Online Jakarta dan Sekitarnya | Daun Hijau'
const desc = 'Daun Hijau, toko tanaman hias online yang jual tanaman hias Jakarta dan sekitarnya. Pengiriman aman se-Jabodetabek. Konsultasi gratis lewat WhatsApp!'
function page(file, name, description, body) {
  const home = file==='index.html'
  const missing = file==='404.html'
  const url = domain+'/'+(home?'':file)
  write(file,`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${name}</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#15803d">
  <meta name="robots" content="${missing?'noindex':'index, follow'}">
  ${shop.verifikasiGoogle?`<meta name="google-site-verification" content="${esc(shop.verifikasiGoogle)}">`:''}
  ${missing?'':`<link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="id_ID">
  <meta property="og:site_name" content="Daun Hijau">
  <meta property="og:title" content="${name}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${domain}/assets/img/og-image.jpg">
  <meta property="og:image:alt" content="Monstera di dekat jendela rumah yang cerah">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${name}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${domain}/assets/img/og-image.jpg">`}
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" href="/assets/icons/icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  ${home?`<link rel="preload" as="image" href="/assets/img/hero.webp" media="(min-width:768px)">
  <link rel="preload" as="image" href="/assets/img/hero-mobile.webp" media="(max-width:767.98px)">
  ${schema(store)}
  ${schema(questions)}`:''}
  <link rel="preload" as="font" href="/assets/fonts/plus-jakarta-sans.woff2" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/style.css">
  <script src="/js/main.js" defer data-ga="${ga4}"></script>
</head>
<body id="top">
<a class="skip" href="#konten">Langsung ke konten</a>
${body}
</body>
</html>`)
}

const trust = [
  shop.jumlahPelanggan ? ['users',shop.jumlahPelanggan.toLocaleString('id-ID')+' pelanggan','Telah berbelanja di Daun Hijau'] : ['truck','Pengiriman Aman','Seluruh Jabodetabek'],
  shop.jumlahJenis ? ['sprout',shop.jumlahJenis+' jenis tanaman','Untuk rumah dan kantor'] : ['messages-square','Konsultasi Gratis','Langsung via WhatsApp'],
  ['shield-check','Garansi Tanaman','Hingga tiba di rumah']
]
const benefits = [
  ['sprout','Sehat & Terawat','Kami memeriksa kondisi daun, batang, dan media tanam sebelum mengirim pesanan Anda.'],
  ['package-check','Pengemasan Aman','Pot kami kunci di dalam kemasan agar tanah tetap di tempat dan daun terlindungi.'],
  ['book-open','Panduan Rawat Gratis','Anda mendapat petunjuk penyiraman dan pencahayaan sesuai jenis tanaman.'],
  ['tags','Harga Bersahabat','Beri tahu kami anggaran Anda. Kami bantu pilih tanaman dan pot yang sesuai.']
]
const steps = [
  ['Pilih tanaman','Lihat katalog dan temukan tanaman yang cocok dengan ruang Anda.'],
  ['Chat WhatsApp','Tanyakan stok, harga, dan biaya kirim. Sepakati jadwal pengiriman bersama kami.'],
  ['Tanaman tiba di rumah','Buka kemasan dan ikuti panduan perawatan untuk membantu tanaman beradaptasi.']
]
const cards = catalog.map((item,i)=>{
  const {id,nama,deskripsi,alt,rawat}=item
  const src='/assets/img/produk/'+id
  const price = shop.hargaMulai[id]
  const label = price ? 'Mulai Rp'+price.toLocaleString('id-ID') : 'Tanya harga'
  const link = wa(id,'Tanya Stok',`apakah ${nama} tersedia? Saya ingin tahu harga dan pilihan ukurannya.`,'btn btn-outline small')
  return `<article class="card product" id="${id}">
    <a href="#detail-${id}" class="product-link" data-product="${i}">
      <picture><img width="448" height="560" loading="lazy" decoding="async" src="${src}-448.webp" srcset="${src}-320.webp 320w, ${src}-448.webp 448w" sizes="(min-width:1024px) 360px, (min-width:640px) 45vw, 94vw" alt="${alt}"></picture>
      <h3>${nama}${icon('arrow-up-right')}</h3>
    </a>
    <p class="description">${deskripsi}</p>
    <div class="product-actions">${price?`<span>${label}</span>`:`<a href="#detail-${id}" data-product="${i}">Lihat detail</a>`}${link}</div>
    <details class="care" id="detail-${id}"><summary>Panduan perawatan</summary><p>${rawat}</p></details>
  </article>`
}).join('\n')
const reviews = testimoni.length ? `<div class="grid gap-6 md:grid-cols-3">${testimoni.map(({nama,kota,rating,ulasan})=>{
  if(!nama||!kota||!ulasan||!Number.isInteger(rating)||rating<1||rating>5) throw Error('Periksa data testimoni.')
  return `<figure class="card p-6"><div class="stars" role="img" aria-label="${rating} dari 5 bintang">${icon('star').repeat(rating)}</div>
    <blockquote class="my-5">“${esc(ulasan)}”</blockquote><figcaption class="flex gap-3 items-center"><span class="bubble" aria-hidden="true">${esc(nama[0])}</span>${esc(nama)}, ${esc(kota)}</figcaption></figure>`
}).join('')}</div>` : `<p class="mb-6">Sudah pernah memesan? Ceritakan bagaimana tanaman Anda tumbuh di rumah.</p>
${wa('ulasan','Bagikan Pengalaman','saya ingin berbagi pengalaman setelah membeli tanaman.')}`
const parts = {
  logo, cards, reviews,
  reviewTitle:testimoni.length?'Kata Mereka Tentang Daun Hijau':'Bagikan Cerita Tanaman Anda',
  navChat:wa('navbar','Pesan Sekarang','saya ingin memesan tanaman hias.'),
  heroChat:wa('hero','Pesan via WhatsApp','saya ingin memesan tanaman hias. Bisa bantu saya memilih?'),
  endChat:wa('kontak','Chat Sekarang',chat,'btn light'),
  floatChat:wa('melayang','',chat,'float-chat'),
  nav:['Produk','Keunggulan','Testimoni','FAQ','Kontak'].filter(text=>text!=='Testimoni'||testimoni.length).map(text=>`<a href="#${text.toLowerCase()}">${text}</a>`).join('\n'),
  trust:trust.map(([symbol,name,text])=>`<li><span class="bubble">${icon(symbol)}</span><div><strong>${name}</strong><p>${text}</p></div></li>`).join('\n'),
  benefits:benefits.map(([symbol,name,text])=>`<article class="card benefit p-6"><span class="bubble">${icon(symbol)}</span><h3 class="mb-1 sm:mt-5 sm:mb-3">${name}</h3><p>${text}</p></article>`).join('\n'),
  steps:steps.map(([name,text],i)=>`<li><span class="bubble">${i+1}</span><h3 class="mt-5 mb-3">${name}</h3><p>${text}</p></li>`).join('\n'),
  questions:faq.map(([q,a])=>`<details><summary>${esc(q)}${icon('plus')}</summary><p>${esc(a)}</p></details>`).join('\n'),
  location:esc(alamat?alamat+', '+kota:kota+' · Melayani Jabodetabek'),
  hours:jamBuka?`<p>${icon('clock')}${esc(jamBuka)}</p>`:'',
  social:ig?`<a href="${ig}" ${external}>${icon('instagram')}@${instagram}</a>`:'',
  phone:whatsapp?wa('footer','+'+whatsapp,chat,'footer-link'):'',
  year:new Date().getFullYear()
}
const html = read('src/index.html').replace(/\{\{([\w-]+)\}\}/g,(_,key)=>parts[key]??icon(key))
page('index.html',title,desc,html)

function info(file,title,description,content){
  page(file,title+' | Daun Hijau',description,`<header class="wrap flex h-20 items-center">${logo}</header>
  <main id="konten" class="info"><h1>${title}</h1>${content}
  <a class="btn primary mt-10" href="/">${icon('arrow-left')}Kembali ke Beranda</a></main>`)
}
info('404.html','Halaman tidak ditemukan','Kembali ke beranda Daun Hijau untuk menemukan tanaman pilihan Anda.',
  '<p>Kesalahan 404. Alamat yang Anda buka mungkin keliru atau halaman sudah dipindahkan.</p>')
info('kebijakan-privasi.html','Kebijakan Privasi','Pelajari bagaimana Daun Hijau mengelola data Anda saat mengunjungi situs, berkonsultasi, dan memesan tanaman melalui WhatsApp.',`
  <p>Anda dapat melihat katalog tanpa membuat akun atau mengisi formulir.</p>
  <h2>Pesanan dan konsultasi</h2>
  <p>Tautan WhatsApp membuka aplikasi atau situs WhatsApp. Anda bisa mengubah pesan sebelum mengirimnya. Kebijakan privasi WhatsApp berlaku saat Anda menggunakan layanannya.</p>
  <p>Kami menggunakan informasi yang Anda kirim, seperti nama, nomor telepon, dan alamat, untuk menjawab pertanyaan dan memenuhi pesanan. Kami membagikan informasi pengantaran yang diperlukan kepada kurir.</p>
  <h2>Kunjungan situs</h2>
  <p>Penyedia hosting dapat menyimpan catatan teknis seperti alamat IP dan waktu kunjungan untuk menjaga layanan.</p>
  <p>${ga4?'Kami menggunakan Google Analytics 4 untuk mengukur kunjungan dan klik tombol WhatsApp. Google dapat menggunakan cookie dan data perangkat. Isi percakapan tidak dikirim melalui fitur ini. Anda dapat membatasi cookie melalui pengaturan peramban.':'Situs ini tidak memasang cookie analitik.'}</p>
  <h2>Permintaan terkait data</h2>
  <p>Untuk menanyakan penggunaan data, memperbaiki informasi, atau meminta penghapusan data, hubungi kami melalui WhatsApp.</p>
  ${wa('privasi','Hubungi Kami','saya ingin bertanya mengenai privasi data saya.','btn btn-outline mt-6 mr-4')}`)

write('robots.txt',`User-agent: *
Allow: /

Sitemap: ${domain}/sitemap.xml`)
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${domain}/</loc></url>
  <url><loc>${domain}/kebijakan-privasi.html</loc></url>
</urlset>`)
const host = new URL(domain).hostname
const other = host.startsWith('www.')?host.slice(4):'www.'+host
write('_redirects',`http://${other}/* ${domain}/:splat 301!
https://${other}/* ${domain}/:splat 301!
http://${host}/* ${domain}/:splat 301!
/index.html / 301!`)
