export const estimate=s=>Math.ceil((s.match(/[^\x00-\x7f]/gu)||[]).length+s.replace(/[^\x00-\x7f]/gu,'').length/3.6)
const types=[/长期|里程碑|roadmap/i,/从零|完整软件|full app/i,/研究|调查|research/i,/自动化|定时|automate/i,/数据|csv|dataset/i,/生成文件|导出|pdf/i,/bug|修复|fix\b/i,/新增|开发|添加|implement|feature/i,/修改|更新|change|edit/i]
const labels=[/不得|请勿|禁止|不要|must not|never|don't/i,/验收|测试|test|verify/i,/安全|隐私|security/i,/性能|耗时|ms\b|latency/i,/已决定|已确认|decided/i,/输入|附件|input/i,/交付|输出|deliver/i,/windows|linux|[\\/]|环境/i,/必须|务必|must/i,/最好|优先|prefer/i,/自行|自主|optional/i,/背景|background/i]
export function analyze(raw){
 const lines=raw.split('\n'),kind=types.findIndex(r=>r.test(raw))+1
 let warnings=[],prior=new Map(),bounds=new Map(),fence=false
 const list=lines.map((s,i)=>{
  if(/^\s*(```|~~~)/.test(s))fence=!fence
  const t=s.trim(), m=t.match(/^(必须|请务必|务必|请勿|禁止|不得|不要|must not |must |never )(.+?)。?$/i)
  if(m){
   let yes=/^(必须|请务必|务必|must )$/i.test(m[1])
   if(prior.has(m[2])&&prior.get(m[2])!==yes)warnings.push('± '+m[2])
   prior.set(m[2],yes)
  }
  const b=t.match(/^(.+?)(至少|最多|>=|<=)\s*(\d+(?:\.\d+)?)\s*(\S*)$/)
  if(b){
   const key=b[1]+b[4],v=bounds.get(key)||[-Infinity,Infinity]
   if(['至少','>='].includes(b[2]))v[0]=Math.max(v[0],+b[3]);else v[1]=Math.min(v[1],+b[3])
   bounds.set(key,v)
   if(v[0]>v[1])warnings.push('∅ '+key)
  }
  if(/待定|那个文件|TBD|<path>|如前所述|待补充|按之前|待确认|as before/i.test(t)||/^(修复|修改|新增|fix|change|add)[。.!！]?$/i.test(t))warnings.push('? '+t)
  return {id:i+1,s,label:labels.findIndex(r=>r.test(s))+1,tags:labels.flatMap((r,i)=>r.test(s)?[i+1]:[]),fence}
 })
 return {list,kind,warnings,complex:raw.length>450||lines.length>6||[1,2].includes(kind)}
}
export function verify(list,candidate){
 const actual=candidate.split('\n'),issues=[]
 for(let i=0;i<Math.max(actual.length,list.length);i++)
  if(actual[i]!==list[i]?.s)issues.push({line:i+1,expected:list[i]?.s,got:actual[i]})
 return issues
}
function equivalent(a,b){
 if(a===b)return true
 // Only normalise the leading polite marker, never the operand.
 const norm=s=>s.replace(/^请务必(?=保留|确保|保持|兼容)/,'必须').replace(/^请勿(?=修改|泄露|上传|删除)/,'不得')
 return norm(a)===norm(b)
}
export function compile(raw,{candidate,light=false}={}){
 const a=analyze(raw),kept=[],map=[]
 if(/(^|\n)(?: {4}|\t|.*(?:逐字|原样|一字不差|verbatim|exactly as written))/i.test(raw))light=true
 for(const x of a.list){
  const prev=kept.at(-1)
  // Only adjacent declarative constraints. Preserve literals, steps and repetitions.
  if(!light&&!a.warnings.length&&!x.fence&&prev&&equivalent(prev.s,x.s)&&/^(请务必|请勿|必须|不得|禁止|must |never )/i.test(x.s)&&!/(重复(?!的)|再|(?<!首)次|执行|运行|run |again|repeat|步骤)/i.test(x.s)){
    map.push(prev.id)
  }else{kept.push(x);map.push(x.id)}
 }
 const local=kept.map(x=>x.s).join('\n')
 const issues=verify(kept,candidate??local)
 const output=issues.length?raw:candidate??local
 return {...a,output,issues,map:issues.length?a.list.map(x=>x.id):map,before:estimate(raw),after:estimate(output),route:a.complex?'review':'local'}
}
export const handoff=s=>'Rewrite the task as concise executable instructions. Retain every goal, constraint, path, number and acceptance criterion. Flag conflicts. For automatic adoption remove only identical adjacent declarative constraints. Prefer original lines, order, whitespace and language. Other edits require human review. Return plain text only.\n\n'+s

export function usage(data){
 let result={tools:0,failed:0,retries:0,repeatedReads:0,compactions:0,invalid:0},reads=new Set(),failed=new Set(),calls=new Map(),first,last
 for(const line of data.split('\n')){
  if(!line.trim())continue
  let e
  try{e=JSON.parse(line)}catch{result.invalid++;continue}
  if(!e||typeof e!=='object'){result.invalid++;continue}
  const p=e.payload??e,t=p.type,time=Date.parse(e.timestamp)
  if(Number.isFinite(time)){first??=time;last=time}
  let u=p.info?.total_token_usage
  if(t==='token_count'&&u){
   for(let k of ['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens','total_tokens'])if(Number.isSafeInteger(u[k]))result[k]=u[k]
  }
  if(e.type==='turn.completed'&&e.usage){
    for(let k of ['input_tokens','cached_input_tokens','output_tokens'])if(Number.isSafeInteger(e.usage[k]))result[k]=(result[k]??0)+e.usage[k]
    if(result.input_tokens!=null&&result.output_tokens!=null)result.total_tokens=result.input_tokens+result.output_tokens
  }
  if(t==='function_call'){
   result.tools++
   let key=p.name+':'+p.arguments
   calls.set(p.call_id,key)
   if(failed.has(key))result.retries++
   if(/read_file|Get-Content|\bcat |view_file/.test(key)){if(reads.has(key))result.repeatedReads++;reads.add(key)}
  }
  if(t==='function_call_output'&&/(exit(?:ed with)? code[: ]+|exit_code"\s*:\s*)-?[1-9]/i.test(p.output)){
   result.failed++;failed.add(calls.get(p.call_id))
  }
  if(t==='context_compacted'||e.type==='compacted')result.compactions++
  if(['task_started','task_complete','turn_aborted','turn.completed','turn.failed'].includes(t))result.status=t
 }
 if(first!=null)result.seconds=(last-first)/1000
 result.loop=result.retries>=2
 return result
}
export function gate(row){
 return ['pass','fail','na'].includes(row.status)&&row.evidence?.trim()&&row.location?.trim()&&row.method?.trim()?row.status:'pending'
}
export function compare(a,b,cost){
 if(![a,b,cost].every(x=>Number.isFinite(x)&&x>=0)||!a)return null
 return (a-b-cost)/a
}
