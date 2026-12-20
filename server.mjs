import http from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',png:'image/png',jpg:'image/jpeg'}
const cache=new Map()
const port=Number(process.env.PORT||8080)
http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' https://images.metahub.space; frame-src https://vidsrc.mov; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 if(url.pathname==='/search'){
  const q=(url.searchParams.get('q')||'').trim().slice(0,100)
  const key=q.toLowerCase()
  const hit=cache.get(key)
  if(hit && Date.now()<hit.until)return res.writeHead(200,{'Content-Type':'application/json'}).end(hit.body)
  try{
   const r=await fetch('https://v3-cinemeta.strem.io/catalog/movie/top/search='+encodeURIComponent(q)+'.json',{signal:AbortSignal.timeout(7000)})
   if(!r.ok)throw Error()
   const {metas}=await r.json()
   const body=JSON.stringify(metas.slice(0,60).map(({id,name,genres,genre,imdbRating,releaseInfo,year,runtime,description})=>({imdb_id:id,name,genre:genres||genre,imdbRating,year:year||releaseInfo,runtime,description})))
   if(cache.size>=32)cache.delete(cache.keys().next().value)
   cache.set(key,{until:Date.now()+900000,body})
   res.writeHead(200,{'Content-Type':'application/json'}).end(body)
  }catch{res.writeHead(503).end()}
  return
 }
 const path=url.pathname==='/'?'/index.html':url.pathname
 if(!/^\/(index\.html|app\.js|style\.css|movies\.json|art\/tt\d+(poster\.jpg|background\.jpg|logo\.png))$/.test(path))return res.writeHead(404).end()
 try{
  const body=await readFile(new URL('./public'+path,import.meta.url))
  res.writeHead(200,{'Content-Type':types[path.split('.').pop()],'Cache-Control':path.startsWith('/art/')?'public,max-age=86400':'no-cache'}).end(body)
 }catch{res.writeHead(404).end()}
}).listen(port,process.env.HOST||'0.0.0.0',()=>console.log('Movies on http://localhost:'+port))
