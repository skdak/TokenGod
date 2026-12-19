import http from 'node:http'
import fs from 'node:fs'
import {indexer,review} from './adapter.js'
const port=Number(process.env.TG_PORT||48317),host='127.0.0.1:'+port
const scan=indexer(fs.realpathSync(process.argv[2]||process.cwd()))
const assets={'/':'index.html','/style.css':'style.css','/ui.js':'ui.js','/core.js':'core.js','/benchmark.json':'benchmark.json'}
http.createServer(async(req,res)=>{
 res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 const fail=code=>{res.writeHead(code);res.end('Request rejected')}
 if(req.headers.host!==host)return fail(403)
 try{
  const f=Object.hasOwn(assets,req.url)&&assets[req.url]
  if(req.method==='GET'&&f){
   res.setHeader('Content-Type',({'js':'text/javascript',css:'text/css',html:'text/html',json:'application/json'})[f.split('.').pop()]+'; charset=utf-8')
   return res.end(fs.readFileSync(new URL(f,import.meta.url)))
  }
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json'||req.headers['x-tg']!=='1')return fail(403)
  let chunks=[],length=0
  for await(const c of req){if((length+=c.length)>500000)return fail(413);chunks.push(c)}
  const body=JSON.parse(Buffer.concat(chunks))
  if(typeof body.raw!=='string'||body.raw.length>100000)return fail(400)
  res.setHeader('Content-Type','application/json')
  if(req.url==='/scan')return res.end(JSON.stringify(scan(body.raw,body.protect)))
  if(req.url==='/review')return res.end(JSON.stringify(await review(body)))
  fail(404)
 }catch{fail(400)}
}).listen(port,'127.0.0.1',()=>console.log('TokenGod http://'+host+' | Ctrl+C to stop | RSS '+Math.round(process.memoryUsage().rss/1048576)+' MiB'))
