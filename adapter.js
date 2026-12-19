import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {compile,handoff,estimate} from './core.js'
const skip=/^(?:\.|node_modules$|vendor$|dist$|coverage$|build$|out$|target$|__pycache__|venv$)|certificate|session|cookie|vault|billing|payment|identity|customer|personal|id_rsa|id_ed25519|secret|credential|password|private|token[s]?\.|^auth\.|\.min\.|lock\.json|key\.|config\.local/i
const allowed=/\.(md|txt|js|ts|tsx|jsx|py|html|css|rs|go|cpp|java|cs|vue|rb|sql|c|h|toml|json|yaml|yml)$/i
export function indexer(root){
 let cache=new Map()
 return function scan(query,protect=''){
  const terms=[...new Set(query.toLowerCase().match(/[a-z0-9_]{3,}|[\u3400-\u9fff]{2,4}/g)||[])].slice(0,24)
  const exclude=protect.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean)
  const files=[],ignored=[],next=new Map(),types={}
  let git=null,bytes=0,hits=0,entries=0,truncated=false
  try{
   // Ignore repository-controlled external status helpers.
   if(process.env.TG_TRUST_GIT!=="1")throw Error()
   git=new Set(execFileSync('git',['-c','core.fsmonitor=false','-c','core.untrackedCache=false','--no-optional-locks','status','--ignore-submodules=all','--porcelain','-z','--untracked-files=normal'],{cwd:root,windowsHide:true,timeout:2500,stdio:'pipe',encoding:'utf8'}).split('\0').map(x=>x.slice(3)))
  }catch{}
  function walk(dir='',depth=0){
   if(depth>12){truncated=true;return}
   for(const ent of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){
    if(++entries>5000||bytes>12e6){truncated=true;break}
    const name=ent.name,f=dir+name,p=path.join(root,f)
    if(exclude.some(x=>f.toLowerCase().includes(x))||skip.test(name)||ent.isSymbolicLink()){ignored.push(f);continue}
    try{
     if(ent.isDirectory()){walk(f+'/',depth+1);continue}
     if(!ent.isFile()||!allowed.test(name)){ignored.push(f);continue}
     let st=fs.lstatSync(p)
     if(!st.isFile()||st.nlink>1||st.size>200000){ignored.push(f);continue}
     bytes+=st.size
     let stamp=st.mtimeMs+':'+st.ctimeMs+':'+st.size,old=cache.get(f),text
     if(old?.stamp===stamp){text=old.text;hits++}
     else text=fs.readFileSync(p,'utf8')
     if(text.includes('\0')){ignored.push(f);continue}
     next.set(f,{stamp,text})
     let ext=path.extname(f)
     types[ext]=(types[ext]||0)+1
     const body=text.toLowerCase(),changed=git?.has(f),rules=/^(agents\.md|adr-|decisions\.md)/i.test(name)
     const score=terms.reduce((n,t)=>n+Number(body.includes(t))+3*Number(f.toLowerCase().includes(t)),0)+2*Number(!!changed)+5*Number(rules)
     files.push({f,score,changed,bytes:st.size,state:!old?'new':old.stamp===stamp?'cached':'updated',rules:rules?text.split('\n').filter(s=>/必须|禁止|不得|决策|must|never|decision/i.test(s)).slice(0,6).map(s=>s.slice(0,160)):undefined})
    }catch{ignored.push(f)}
   }
  }
  walk();cache=next
  return {root,bytes,hits,truncated,types,git:!!git,files:files.sort((a,b)=>b.score-a.score),ignored:ignored.slice(0,100)}
 }
}
export async function review({raw,base,model,key='',timeout,max,retries,inputPrice,outputPrice,benefit},send=fetch){
 const url=new URL(base)
 const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname)
 if((url.protocol!=='https:'&&!(local&&url.protocol==='http:'))||url.username||url.password||url.search||url.hash||!model?.trim())throw Error('configuration')
 if(![timeout,max,retries,inputPrice,outputPrice,benefit].every(n=>Number.isFinite(n)&&n>=0)||timeout<1||timeout>90||max<1||max>16000||retries>2||![max,timeout,retries].every(Number.isInteger))throw Error('limits')
 const content=handoff(raw),estimateCost=(estimate(content)*inputPrice+max*outputPrice)*(1+retries)/1e6
 const analysis=compile(raw)
 if(!analysis.complex||analysis.warnings.length||benefit<=estimateCost||(!local&&(!inputPrice||!outputPrice)))return {skip:true,estimateCost}
 for(let i=0;i<=retries;i++){
  const res=await send(base.replace(/\/$/,'')+'/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(timeout*1000),headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify({model,max_tokens:max,messages:[{role:'user',content}]})})
  if(!res.ok){if(i<retries&&[429,502,503].includes(res.status)){await new Promise(r=>setTimeout(r,500*(i+1)));continue}throw Error('upstream')}
  let data='',size=0,dec=new TextDecoder()
  for await(const part of res.body){if((size+=part.length)>1e6)throw Error('size');data+=dec.decode(part,{stream:true})}
  const d=JSON.parse(data+dec.decode()),candidate=d.choices[0].message.content,u=d.usage
  if(typeof candidate!=='string'||!candidate||candidate.length>100000)throw Error('content')
  const cost=Number.isSafeInteger(u?.prompt_tokens)&&Number.isSafeInteger(u?.completion_tokens)?(u.prompt_tokens*inputPrice+u.completion_tokens*outputPrice)/1e6:null
  return {candidate,tokens:Number.isSafeInteger(u?.total_tokens)?u.total_tokens:null,cost,retries:i,estimateCost}
 }
}
