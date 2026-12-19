import test from 'node:test'
import assert from 'node:assert/strict'
import {compile,gate,usage,compare} from './core.js'
test('offline',()=>{
 let x='修改 C:\\src\\x.js\n必须 ≤ 20ms\n必须 ≤ 20ms\n不得联网\n验收 pass'
 let r=compile(x)
 assert.deepEqual(r.map,[1,2,2,4,5])
 for(let y of ['20','x.js','不得联网','pass','修改'])assert.equal(compile(x,{candidate:r.output.replace(y,'')}).output,x)
 assert.ok(compile(x,{candidate:r.output+'\nnew'}).issues.length)
 assert.equal(compile('hello').output,'hello')
 assert.equal(compile('必须删除\n禁止删除').warnings.length,1)
 assert.equal(compile('耗时至少20ms\n耗时最多10ms').warnings.length,1)
 assert.equal(compile('~~~\n必须保留\n必须保留\n~~~').map[2],3)
})
test('accounting',()=>{
 assert.equal(usage('{"type":"turn.completed","usage":{"input_tokens":3,"output_tokens":2,"cached_input_tokens":1}}').total_tokens,5)
 assert.equal(gate({status:'pass'}),'pending')
 assert.equal(compare(100,95,10),-.05)
 assert.equal(compare(1,0,null),null)
})
import {review,indexer} from './adapter.js'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
test('provider routing and failure',async()=>{
 const opts={base:'http://127.0.0.1/v1',model:'test',raw:'修改'.repeat(300),timeout:2,max:100,retries:0,inputPrice:0,outputPrice:0,benefit:1}
 assert.ok((await review({...opts,raw:'hi'})).skip)
 await assert.rejects(review({...opts,base:'http://outside.invalid'}))
 await assert.rejects(review(opts,async()=>new Response('',{status:500})))
 await assert.rejects(review(opts,async()=>new Response('invalid')))
 let m=await review(opts,async(url,r)=>{
  assert.equal(r.redirect,'error')
  assert.deepEqual(Object.keys(JSON.parse(r.body)),['model','max_tokens','messages'])
  return Response.json({choices:[{message:{content:'unsafe'}}],usage:{total_tokens:5}})
 })
 assert.equal(m.tokens,5)
 assert.equal(compile(opts.raw,m).output,opts.raw)
})
test('incremental and exclusions',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tg-'))
 const files=['a.ts','.env','credentials.json','hidden.py','secret.md']
 const scan=indexer(dir)
 for(let f of files)fs.writeFileSync(path.join(dir,f),'hello')
 assert.equal(scan('hello','hidden').files.length,1)
 assert.equal(scan('hello','hidden').hits,1)
 fs.writeFileSync(path.join(dir,'a.ts'),'updated')
 assert.equal(scan('hello','hidden').files[0].state,'updated')
 for(let f of files)fs.unlinkSync(path.join(dir,f))
 fs.rmdirSync(dir)
})

test('controlled paraphrase and literals',()=>{
 const x='请勿修改 main.js\n不得修改 main.js'
 assert.equal(compile(x).output,'请勿修改 main.js')
 assert.equal(compile(x,{light:true}).output,x)
 assert.equal(compile('请勿修改 main.js\n不得修改 Main.js').map[1],2)
})
test('cumulative session snapshots, unknowns and failures',()=>{
 const lines=[1,2].map(n=>JSON.stringify({payload:{type:'token_count',info:{total_token_usage:{total_tokens:n}}}}))
 assert.equal(usage(lines.join('\n')).total_tokens,2)
 assert.equal(usage('bad').total_tokens,undefined)
 assert.equal(gate({status:'pass',method:'test',location:'file',evidence:'ok'}),'pass')
})

import http from 'node:http'
import {once} from 'node:events'
test('loopback compatibility: retry, JSON body, costs',async()=>{
 let count=0,seen
 const h=http.createServer(async(req,res)=>{
  let data=''
  for await(const part of req)data+=part
  seen=JSON.parse(data)
  if(++count===1){res.writeHead(429);res.end();return}
  res.end(JSON.stringify({choices:[{message:{content:'review'}}],usage:{prompt_tokens:10,completion_tokens:1,total_tokens:11}}))
 }).listen(0,'127.0.0.1')
 try{
  await once(h,'listening')
  const m=await review({raw:'must keep this line\n'.repeat(40),base:'http://127.0.0.1:'+h.address().port+'/v1',model:'fixture',timeout:3,max:30,retries:1,inputPrice:1,outputPrice:2,benefit:1})
  assert.equal(m.tokens,11)
  assert.equal(m.retries,1)
  assert.equal(m.cost,12/1e6)
  assert.equal(seen.max_tokens,30)
 }finally{h.close()}
})

test('literal request bypass',()=>{
 const raw='逐字输出\n必须保留\n必须保留'
 assert.equal(compile(raw).output,raw)
})

import {execFileSync} from 'node:child_process'
test('trusted git status and content-only discovery',t=>{
 try{execFileSync('git',['--version'],{stdio:'ignore'})}catch{return t.skip('Git not installed')}
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'tg-git-'))
 const prior=process.env.TG_TRUST_GIT
 try{
  execFileSync('git',['init','--quiet'],{cwd:d})
  fs.writeFileSync(path.join(d,'a.js'),'invoice')
  fs.writeFileSync(path.join(d,'b.js'),'other')
  process.env.TG_TRUST_GIT='1'
  const result=indexer(d)('invoice')
  assert.equal(result.git,true)
  assert.equal(result.files[0].changed,true)
  assert.equal(result.files[0].f,'a.js')
 }finally{
  if(prior===undefined)delete process.env.TG_TRUST_GIT
  else process.env.TG_TRUST_GIT=prior
  if(path.dirname(d)===path.resolve(os.tmpdir())&&path.basename(d).startsWith('tg-git-'))fs.rmSync(d,{recursive:true})
 }
})

test('replay real Codex results and independent verifier',()=>{
 const data=JSON.parse(fs.readFileSync('docs/live-results.json','utf8'))
 assert.equal(compile(data.cases[1]).output,data.finalPass)
 assert.equal(data.finalPass.split('\n').length,5)
 for(const x of data.runs){
  if(x.run.startsWith('timeout')){assert.equal(x.total,null);continue}
  const pass=x.run.startsWith('pagination')?x.answer==='const size = n ?? 20;':
   JSON.stringify(JSON.parse(x.answer))===JSON.stringify({total:50,ids:['y','x','p'],rejected:5})
  assert.equal(x.correct,pass)
  assert.equal(x.total,x.input_tokens+x.output_tokens)
 }
 for(const s of ['必须运行两次','必须再次提交','必须重复检查']){
  const raw=s+'\n'+s
  assert.equal(compile(raw).output,raw)
 }
})
test('published plugin is self-contained and matches local compiler',()=>{
 const base='plugins/tokengod/'
 assert.equal(fs.readFileSync(base+'core.mjs','utf8'),fs.readFileSync('core.js','utf8'))
 const input='必须保留首次出现的记录\n必须保留首次出现的记录'
 const invoke=(...args)=>execFileSync(process.execPath,[base+'compile.mjs',...args],{input,encoding:'utf8',windowsHide:true})
 assert.equal(invoke(),compile(input).output)
 assert.deepEqual(JSON.parse(invoke('--audit')).map,[1,1])
 assert.equal(invoke('--literal'),input)
})
