// Run the real interface in a disposable Edge profile and copy. No external services.
import {spawn,execFile} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import {promisify} from 'node:util'
import {once} from 'node:events'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tg-ui-'))
const port=49100+Math.floor(Math.random()*2000)
const base='http://127.0.0.1:'+port
for(const f of ['index.html','style.css','ui.js','adapter.js','core.js','benchmark.json','server.js','package.json'])
 fs.copyFileSync(f,path.join(dir,f))
fs.appendFileSync(path.join(dir,'ui.js'),String.raw`
try{
 const click=id=>$(id).click()
 const ok=(v,s)=>{if(!v)throw Error(s)}
 ok(document.body.innerText.includes('提示词工作室'),'zh')
 $('raw').value='修改 app.js\n必须保留 20ms\n必须保留 20ms'
 $('raw').dispatchEvent(new Event('input'))
 click('go');ok($('out').value.split('\n').length===2,'compile')
 click('check');$('s1').value='pass';$('s1').dispatchEvent(new Event('change'));ok($('s1').value==='pending','gate')
 click('checkpoint');click('lang');click('n0')
 ok(document.body.innerText.includes('Dashboard'),'en')
 click('r0');ok($('out').value.includes('app.js'),'resume')
 click('n5');$('key').value='mock-marker';click('apply')
 ok(!JSON.stringify(localStorage).includes('mock-marker'),'privacy')
 click('n2');click('scan')
 for(let i=0;i<100&&!$('files').textContent;i++)await new Promise(r=>setTimeout(r,30))
 ok($('files').textContent.includes('core.js'),'scan')
 click('n4');await benchmark();ok($('stats'),'benchmark')
 document.title='TG_OK'
}catch(e){document.title='FAIL '+e.message}
`)
const server=spawn(process.execPath,['server.js'],{cwd:dir,windowsHide:true,env:{...process.env,TG_PORT:String(port)}})
try{
 await once(server.stdout,'data')
 assert.equal((await fetch(base+'/server.js')).status,403)
 assert.equal((await fetch(base+'/scan',{method:'POST',headers:{Origin:'https://untrusted.invalid','Content-Type':'application/json','X-TG':'1'},body:'{}'})).status,403)
 const edge=process.env.TG_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
 const {stdout}=await promisify(execFile)(edge,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--disable-extensions','--user-data-dir='+path.join(dir,'profile'),'--virtual-time-budget=6000','--dump-dom',base],{windowsHide:true,timeout:20000})
 assert.equal(stdout.match(/<title>(.*?)<\/title>/)?.[1],'TG_OK')
 console.log('PASS Edge: zh/en, compile, checkpoint, restore, gate, privacy, scan, benchmark, origin and file boundaries')
}finally{
 server.kill()
 await once(server,'exit')
 if(path.dirname(dir)===path.resolve(os.tmpdir())&&path.basename(dir).startsWith('tg-ui-'))
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:4})
}
