import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'

const root=resolve('public')
const types={'.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.txt':'text/plain','.xml':'application/xml','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'}
const port=Number(process.env.PORT||4173)
createServer(async(req,res)=>{
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file=resolve(root,'.'+(path==='/'?'/index.html':path))
    if(!file.startsWith(root+sep)) throw Error()
    const data=await readFile(file)
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'})
    res.end(data)
  }catch{
    res.writeHead(404,{'Content-Type':types['.html']})
    res.end(await readFile(resolve(root,'404.html')))
  }
}).listen(port,'127.0.0.1',()=>console.log(`http://127.0.0.1:${port}`))
