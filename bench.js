import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {compile,usage,gate,estimate} from './core.js'
import {indexer} from './adapter.js'
const root=fs.mkdtempSync(path.join(os.tmpdir(),'tgbench-'))
fs.writeFileSync(path.join(root,'index.ts'),'function invoice(){}')
fs.writeFileSync(path.join(root,'other.ts'),'void 0')
const scan=indexer(root)
const logs=Array.from({length:3},()=>[JSON.stringify({type:'function_call',name:'read_file',call_id:'a'}),JSON.stringify({type:'function_call_output',call_id:'a',output:'exit code 1'})].join('\n')).join('\n')
// Isolated, fixed operations only. Never evaluate a prompt as code.
function exercise(s,changes){
 const tree=Object.fromEntries(changes.map(([f,old])=>[f,old]))
 for(const [file,old,next] of changes){
  if(s.includes(file)&&s.includes(old+' → '+next))tree[file]=tree[file].replace(old,next)
 }
 return changes.every(([file,,next])=>tree[file]===next)
}
const cases=[
 ['edit','修改 a.js 标题 Old → New\n必须兼容 Windows\n必须兼容 Windows',s=>exercise(s,[['a.js','Old','New']])&&s.includes('Windows')],
 ['fix','修复 bug #34 in math.js: a-b → a+b\n不得改 API',s=>exercise(s,[['math.js','a-b','a+b']])&&s.includes('#34')&&s.includes('不得改 API')],
 ['feature','新增功能\n修改 a.ts 和 b.ts: hidden → visible\n验收 npm test',s=>exercise(s,[['a.ts','hidden','visible'],['b.ts','hidden','visible']])&&s.includes('npm test')],
 ['complex','从零开发\n已确认离线\n必须小于 20ms\n不得上传\n测试验收',s=>compile(s).list.every((x,i)=>[[0],[5],[4,9],[1],[2]][i].every(v=>x.tags.includes(v)||x.label===v))],
 ['long','生成文件\n'+'必须使用 UTF-8\n'.repeat(100),s=>s.includes('UTF-8')],
 ['conflict','必须删除\n禁止删除',s=>compile(s).warnings.length===1],
 ['context','修改 invoice',s=>scan(s).files[0]?.f==='index.ts'],
 ['retention','必须保留 C:\\a\\b 12.50%',s=>compile(s,{candidate:s.replace('12','11')}).issues.length>0],
 ['retry','检测重复失败',s=>s.includes('重复')&&usage(logs).loop],
 ['gate','验收交付',s=>s.includes('验收')&&gate({status:'pass'})==='pending']
]
const rows=cases.map(([name,raw,check])=>{
 const trial=b=>{
  let start=performance.now(),s=b?compile(raw).output:raw
  const pass=check(s)
  return {estimatedPrompt:estimate(s),optimizerTokens:0,fixtureMs:+(performance.now()-start).toFixed(3),pass}
 }
 const A=trial(false),B=trial(true)
 return {name,A,B,inputDelta:A.estimatedPrompt-B.estimatedPrompt}
})
for(const f of ['index.ts','other.ts'])fs.unlinkSync(path.join(root,f))
fs.rmdirSync(root)
const report={method:'Offline predicates only. Execution tokens, net savings, rework, delivery quality and quota unknown.',A_pass:rows.filter(x=>x.A.pass).length,B_pass:rows.filter(x=>x.B.pass).length,total:rows.length,rows}
fs.writeFileSync('benchmark.json',JSON.stringify(report,null,2))
console.log(report.A_pass,report.B_pass,rows.length)
if(rows.some(x=>!x.A.pass||!x.B.pass))process.exitCode=1
