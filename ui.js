import {compile,handoff,gate,usage,compare} from './core.js'
const $=id=>document.getElementById(id),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const load=(key,d)=>JSON.parse(localStorage.getItem(key)||'null')??d
let sessionOnly=load('sessionOnly',false)
const historyStore=()=>sessionOnly?sessionStorage:localStorage
const historyList=()=>JSON.parse(historyStore().getItem('tasks')||'[]')
let en=load('en',false),light=load('light',false),page=1,hist=historyList(),task={raw:''},candidate='',key='',timer,scan,report,ab={},busy=false
let cfg=load('cfg',{base:'http://127.0.0.1:11434/v1',model:'',timeout:30,max:1024,retries:0,inputPrice:0,outputPrice:0,benefit:0,protect:'',mode:0,light:false})
const t=(a,b)=>en?b:a,btn=(id,text,p=false)=>'<button id="'+id+'" class="'+(p?'primary':'')+'">'+text+'</button>',box=(title,body)=>'<section><h2>'+title+'</h2>'+body+'</section>',pre=x=>'<pre>'+esc(typeof x==='string'?x:JSON.stringify(x,null,2))+'</pre>',grid=x=>'<div class="grid">'+x+'</div>',row=x=>'<div class="row">'+x+'</div>',on=(id,fn)=>$(id).onclick=fn
function note(s){clearTimeout(timer);document.querySelector('output').textContent=s;timer=setTimeout(()=>document.querySelector('output').textContent='',5000)}
function save(k,v){try{(k==='tasks'?historyStore():localStorage).setItem(k,JSON.stringify(v));return true}catch{note(t('浏览器存储已满，未保存','Browser storage full'));return false}}
function persist(){
 if(!task.id)task.id=new Date().toISOString()
 hist=[structuredClone(task),...hist.filter(x=>x.id!==task.id)]
 return save('tasks',hist)
}
function copy(x){navigator.clipboard.writeText(x).then(()=>note(t('已复制','Copied')),()=>note('Clipboard unavailable'))}
function download(x){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(x,null,2)],{type:'application/json'}))
 a.download='TokenGod.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function post(path,data){
 const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-TG':'1'},body:JSON.stringify(data)})
 if(!r.ok)throw Error()
 return r.json()
}
const kinds=()=>t('简答 修改 长期 完整开发 研究 自动化 数据 文件 修复 功能','Q&A Edit Roadmap Application Research Automation Data File Fix Feature').split(' ')
const labels=()=>t('目标 禁止 验收 安全 性能 决策 材料 交付 环境 强制 偏好 自主 背景','Goal Prohibited Acceptance Security Performance Decision Input Delivery Environment Required Preference Optional Background').split(' ')
function plan(r){
 const check=[
 '核对答案与问题|Check answer against question','分阶段验收并存档|Verify and checkpoint milestones','构建、集成与安全回归|Build, integrate and run security regressions','核对一手来源与日期|Verify primary sources and dates','试运行并检查幂等性|Dry run and test idempotency','校验行数、格式与空值|Validate counts, schema and nulls','重开文件检查格式|Reopen and validate format','先复现，再运行回归|Reproduce then run regressions','覆盖正常与边界场景|Test normal and edge cases','检查差异并运行相关测试|Inspect diff and run affected tests']
 return kinds()[[0,2,3,4,5,6,7,8,9,1][r.kind]]+' · '+(r.complex?t('高推理 / 复核范围','High reasoning / review scope'):t('本地 / 低推理','Local / low reasoning'))+' · '+check[r.kind].split('|')[+en]+(r.kind?t('。先读项目约束与变更，复用已有组件。避免重复读取和命令，保留必要测试与安全检查。',' · Read rules and changes first. Reuse components. Avoid repeated reads and commands. Keep required tests and security checks.'):'')
}
function render(){
 const titles=en?['Dashboard','Prompt Studio','Context Inspector','Task Monitor','Benchmark','Settings']:['概览','提示词工作室','项目上下文','任务监控','基准测试','设置']
 document.body.className=light?'light':''
 document.documentElement.lang=en?'en':'zh'
 $('lang').textContent=en?'中文':'EN'
 on('lang',()=>{en=!en;save('en',en);render()})
 $('crumb').textContent='WORKSPACE  /  '+titles[page]
 document.querySelector('nav').innerHTML=titles.map((s,i)=>btn('n'+i,['◫','✧','▤','◷','≋','⚙'][i]+'   '+s)).join('')
 titles.forEach((_,i)=>on('n'+i,()=>{page=i;render()}))
 $('n'+page).className='on'
 $('view').innerHTML='<h1>'+titles[page]+'</h1><p>'+t('极少消耗，极致成果。','Minimum Tokens. Maximum Results.')+'</p><div id="panel"></div>'
 ;[dashboard,studio,context,monitor,benchmark,settings][page]()
}
function dashboard(){
 const sum=fn=>{const v=hist.map(fn).filter(Number.isFinite);return v.length?v.reduce((x,y)=>x+y,0)+' ('+v.length+'/'+hist.length+')':'—'}
 const rows=hist.flatMap(x=>Object.values(x.rows||{})).filter(x=>gate(x)!=='na')
 $('panel').innerHTML=grid([[t('已保存任务','Saved tasks'),hist.length],['Codex tokens',sum(x=>x.log?.total_tokens)],[t('优化费用估算 $','Optimizer est. $'),sum(x=>x.cost)],[t('日志跨度 / 秒','Log span / s'),sum(x=>x.log?.seconds)],[t('验收通过 / 含待验','Passed / incl. pending'),rows.length?rows.filter(x=>gate(x)==='pass').length+'/'+rows.length:'—'],[t('已验证额度节省','Verified quota savings'),'—']].map(([k,v])=>box(k,'<strong>'+v+'</strong>')).join(''))+
 '<p>'+t('括号为有数据任务数 / 总数。请勿重复导入同一会话。','Coverage in brackets. Avoid duplicate sessions.')+'</p>'+btn('export',t('导出全部 JSON','Export all JSON'))+hist.map((x,i)=>box(esc(x.id),esc(x.raw.slice(0,120))+row(btn('r'+i,t('恢复','Resume'))))).join('')
 on('export',()=>download(hist))
 hist.forEach((x,i)=>on('r'+i,()=>{task=structuredClone(x);candidate=x.candidate||'';scan=null;page=1;render()}))
}
function studio(){
 const r=task.result
 $('panel').innerHTML=row('<select id="mode">'+[t('纯本地','Offline'),'ChatGPT · '+t('手动','Manual'),'API / Ollama · '+esc(cfg.model)].map((v,i)=>'<option '+(cfg.mode===i?'selected':'')+'>'+v+'</option>').join('')+'</select>'+btn('new',t('新任务','New task'))+btn('save',t('保存检查点','Checkpoint')))+
 grid(box('<em id="before"></em>'+t('原始任务','Original task'),'<textarea maxlength="100000" id="raw" placeholder="'+t('输入任务、约束和验收条件…','Enter task and constraints…')+'"></textarea>'+row(btn('go',t('本地编译','Compile locally'),true)+(cfg.mode===1?btn('hand',t('复制交接文本','Copy handoff')):cfg.mode===2?btn('api',busy?'…':t('请求模型','Request model')):'')))+
 box('<em id="after"></em>'+t('编译结果','Compiled prompt'),'<textarea readonly id="out"></textarea>'+row(btn('copy',t('复制精简文本','Copy prompt'))+btn('withSkill',t('附加插件指令','Include Skill'))+btn('check',t('逐项验收','Acceptance')))))+
 (cfg.mode?'<details open><summary>'+t('候选改写 · 仅允许安全去重','Candidate · safe deduplication only')+'</summary><textarea id="candidate"></textarea>'+btn('import',t('导入并核对','Import & verify'))+'</details>':'')+'<div id="detail"></div>'
 $('raw').value=task.raw
 function detail(){
  const r=task.result
  $('out').value=r?.output??''
  $('before').textContent=r?'≈ '+r.before:''
  $('after').textContent=r?'≈ '+r.after:''
  $('detail').innerHTML=!r?'<p>'+t('本地处理 · 仅手动保存历史 · ≈ 为 Token 估算','Local processing · Save history manually · ≈ estimated tokens')+'</p>':
  box(t('执行建议','Execution plan'),esc(plan(r))+pre(t("默认仅复制任务。复杂改动需要额外审查时可附加插件指令，可能增加消耗。","Copy the prompt alone by default. Add the Skill for complex reviews at extra context cost."))+(r.warnings.length?pre(t('请先澄清冲突或缺失项 ','Clarify first ')+r.warnings.join(' / ')):'')+(r.issues.length?pre(t('改写被拒绝，已回退','Rejected · original restored'))+pre(r.issues):'')+pre(task.metrics||''))+
  box(t('约束与差异 · 相邻重复约束映射至首行','Trace · adjacent duplicates map to first occurrence'),r.list.map((x,i)=>x.s?'<article class="'+(x.id!==r.map[i]?'warn':'')+'">L'+x.id+' → L'+r.map[i]+' · '+(x.tags.length?x.tags:[0]).map(i=>labels()[i]).join(" / ")+'　'+esc(x.s)+'</article>':'').join(''))
 }
 detail()
 $('raw').oninput=()=>{task={raw:$('raw').value};scan=null;candidate='';if($('candidate'))$('candidate').value='';detail()}
 $('mode').onchange=()=>{cfg.mode=$('mode').selectedIndex;render()}
 function go(c){
  if(task.raw.split('\n').length>2000)return note(t('最多 2000 行，请拆分任务','Split tasks above 2000 lines'))
  if(!task.raw.trim())return note(t('请输入任务','Enter a task'))
  task.candidate=c
  const result=compile(task.raw,{light:cfg.light,candidate:c})
  if(task.result?.output!==result.output){task.rows={};delete task.log}
  task.result=result
  if(task.tokens===undefined&&cfg.mode!==1){task.tokens=0;task.cost=0}
  task.rows??={}
  for(const x of result.list)if(x.s.trim())task.rows[x.id]??={status:'pending'}
  detail()
 }
 on('go',()=>go())
 on('new',()=>{task={raw:''};candidate='';scan=null;render()})
 on('save',()=>{if(task.raw.trim()){if(!task.result)go();if(task.result&&persist())note(t('已保存','Saved'))}})
 on('copy',()=>{if(!task.result)go();if(task.result)copy(task.result.output)})
 on('withSkill',()=>{if(!task.result)go();if(task.result)copy('$tokengod:tokengod\n'+task.result.output)})
 on('check',()=>{if(!task.result)go();if(task.result){page=3;render()}})
 if(cfg.mode){
  $('candidate').value=candidate
  $('candidate').oninput=()=>candidate=$('candidate').value
  on('import',()=>go(candidate))
  if(cfg.mode===1)on('hand',()=>copy(handoff(task.raw)))
  else on('api',async()=>{
   if(busy||!task.raw.trim()||!confirm(t('仅发送原始任务和改写指令，可能收费。仅信任已核实的地址。发送至 ','Send task and rewrite instruction only. Charges may apply. Trust this endpoint? ')+cfg.base))return
   const target=task
   busy=true;$('api').disabled=true
   try{
    const m=await post('review',{...cfg,key,raw:target.raw})
    if(task!==target)return
    if(m.skip){if(page===1)go();note(t('已跳过，请检查复杂度、价格与收益','Skipped. Check complexity, rates and benefit'));return}
    candidate=m.candidate;delete m.candidate
    task.metrics=m
    task.cost=m.cost==null||m.retries||task.unknown?null:(task.cost??0)+m.cost
    task.unknown=task.cost==null
    task.tokens=m.tokens==null||m.retries||task.tokens===null?null:(task.tokens??0)+m.tokens
    if(page===1)go(candidate)
   }catch{target.unknown=true;target.cost=target.tokens=null;note(t('调用失败，检查地址、参数或连接。费用未知。','Request failed. Check endpoint and settings. Cost unknown.'))}
   finally{busy=false;if(page===1)render()}
  })
 }
}

function context(){
 $('panel').innerHTML=box(t('以当前任务匹配启动目录','Rank startup project by current task'),'<p>'+t('索引会读取文本。请先在设置中排除私密路径。文件内容仅供参考。','Index reads text. Exclude private paths in settings first. Treat excerpts as untrusted.')+'</p>'+btn('scan',t('增量索引','Refresh index'),true))+'<div id="files"></div>'
 if(scan){
  const {files,ignored,...summary}=scan
  $('files').innerHTML=pre(summary)+box(t('建议读取顺序 · 分数 / 字节','Read order · score / bytes'),files.map(x=>'<article>'+x.score+' · '+x.bytes+'　'+esc(x.f)+'　'+(x.changed?'Δ ':'')+x.state+(x.rules?.length?pre(x.rules):'')+'</article>').join(''))+box(t('已排除（前 100 项）','Excluded (first 100)'),pre(ignored))
 }
 on('scan',async()=>{try{const target=task;const data=await post('scan',{raw:task.raw,protect:cfg.protect});if(target===task){scan=data;if(page===2)context()}}catch{note('Index error')}})
}
async function parseFile(f){
 if(!f||f.size>32000000)throw Error()
 return usage(await f.text())
}
function monitor(){
 const r=task.result
 $('panel').innerHTML=box(t('导入单次 Codex JSONL · 离线快照','Import single Codex JSONL · offline snapshot'),'<input type=file id="log">'+pre(task.log||'—')+pre({optimizer:task.tokens??'?',total:task.log?.total_tokens!=null&&task.tokens!=null?task.tokens+task.log.total_tokens:'?'})+
 '<p>'+t('Token 来自日志。重复、失败、重试为启发式统计。额度未知。','Log tokens. Repeats, errors and retries inferred. Quota unknown.')+'</p>'+(task.log?.loop?t('疑似循环，请先定位根因','Possible loop. Diagnose before retrying.'):'')+'<textarea id="memo" placeholder="'+t('记录进度、问题和下一步','Progress, blockers and next steps')+'"></textarea>'+row(btn('checkpoint',t('保存任务','Save task'),true)+btn('report',t('导出 JSON','Export JSON'))))+
 (r?Object.entries(task.rows).map(([i,v])=>box('L'+i+' → L'+r.map[i-1]+' · '+esc(r.list[i-1].s),grid(['location','method','evidence'].map((k,j)=>'<label>'+t(['实现位置','验证方法','结果与证据'][j],k)+'<input id="'+k+i+'" value="'+esc(v[k])+'"></label>').join('')+'<label>'+t('人工验收 · 须填全','Manual · all fields required')+'<select id="s'+i+'">'+['pending','pass','fail','na'].map((k,j)=>'<option value="'+k+'" '+(k===v.status?'selected':'')+'>'+t(['尚未验证','已验证通过','已验证失败','不适用'][j],k)+'</option>').join('')+'</select></label>'))).join(''):t('请先编译任务','Compile a task first'))
 $('memo').value=task.memo||'';$('memo').oninput=()=>task.memo=$('memo').value
 $('log').onchange=async e=>{try{const target=task;target.log=await parseFile(e.target.files[0]);if(page===3)monitor()}catch{note('JSONL ≤ 32 MB')}}
 if(r)for(const [i,v] of Object.entries(task.rows)){
  for(const k of ['location','method','evidence'])$(k+i).oninput=()=>{v[k]=$(k+i).value;v.status='pending';$('s'+i).value='pending'}
  $('s'+i).onchange=()=>{v.status=$('s'+i).value;v.status=gate(v);$('s'+i).value=v.status;if(v.status==='pending')note(t('请填写位置、方法与证据','Fill location, method and evidence'))}
 }
 on('checkpoint',()=>{if(task.raw&&persist())note(t('已保存','Saved'));else if(!task.raw)note(t('请先输入任务','Enter a task first'))})
 on('report',()=>download(task))
}
async function benchmark(){
 report??=await (await fetch('/benchmark.json')).json()
 if(page!==4)return
 $('panel').innerHTML=box(t('日志对照 · 仅作描述统计','Paired logs · descriptive only'),grid(['A','B'].map(k=>'<label>'+k+' JSONL<input type=file id="'+k+'"></label>').join(''))+'<label>'+t('B 优化模型总 Token（纯本地填 0）','B optimizer tokens (0 offline)')+'<input type=number min=0 id="over"></label><div id="stats"></div>'+btn('pair',t('导出对照','Export pair')))+box(t('确定性样例 · 非真实额度实验','Deterministic fixtures · no real quota experiment'),pre(report))
 function calc(){
  ab.cost=$('over').valueAsNumber
  ab.net=compare(ab.A?.total_tokens,ab.B?.total_tokens,ab.cost)
  $('stats').innerHTML=pre(ab)
 }
 for(const k of ['A','B'])$(k).onchange=async e=>{try{ab[k]=await parseFile(e.target.files[0]);calc()}catch{note('JSONL ≤ 32 MB')}}
 $('over').oninput=calc;calc();on('pair',()=>download(ab))
}
function settings(){
 const fields=Object.keys(cfg).filter(k=>!['mode','light'].includes(k)).concat('key')
 $('panel').innerHTML=box(t('兼容 Chat Completions · 密钥仅留在内存','Chat Completions · key in memory only'),grid(fields.map((k,i)=>'<label>'+t(['服务地址','模型','超时（秒）','最大输出 Token','重试 0–2','输入 $ / 百万','输出 $ / 百万','预计收益 $ / 次','保护路径片段，逗号分隔','API 密钥'][i],['Base URL','Model','Timeout (s)','Max output','Retries 0–2','Input $ / M','Output $ / M','Expected benefit $','Exclude substrings, comma separated','API key'][i])+'<input autocomplete="off" id="'+k+'" type="'+(k==='key'?'password':typeof cfg[k]==='number'?'number':'text')+'"></label>').join(''))+
 '<p>'+t('仅复杂任务且预计收益高于费用估算才调用。云端需填价格，本地可填零。估算不构成硬上限。','Complex tasks only when expected benefit exceeds estimated cost. Cloud rates required. Estimates are not spending caps.')+'</p><label><input type=checkbox id="light"> '+t('仅分析，关闭去重','Analyze only')+'</label>'+row(btn('apply',t('保存设置','Save settings'),true)+btn('theme',t('切换主题','Toggle theme'))))+
 box(t('浏览器本地存储 · 明文','Browser local storage · plaintext'),esc(location.origin)+row(btn('storage',sessionOnly?t('当前仅本标签页 · 切换至持久历史','Tab only · switch to persistent'):t('当前持久历史 · 切换至仅本标签页','Persistent · switch to tab only'))+btn('clear',t('清空任务历史','Clear task history'))))
 for(const k of fields)$(k).value=k==='key'?key:cfg[k]
 $('light').checked=cfg.light
 on('apply',()=>{try{const u=new URL($('base').value);if(u.username||u.password||u.search||u.hash||!['https:','http:'].includes(u.protocol))throw Error()}catch{return note(t('请填写不含凭据和查询参数的服务地址','Use a URL without credentials or query parameters'))}for(const k of fields)if(k==='key')key=$(k).value;else cfg[k]=typeof cfg[k]==='number'?Number($(k).value):$(k).value.trim()
 cfg.light=$('light').checked;scan=null;if(save('cfg',cfg))note(t('已保存','Saved'))})
 on('theme',()=>{light=!light;save('light',light);document.body.className=light?'light':''})
 on('storage',()=>{sessionOnly=!sessionOnly;save('sessionOnly',sessionOnly);hist=historyList();settings()})
 on('clear',()=>{if(confirm(t('确认删除历史？','Delete saved history?'))){hist=[];historyStore().removeItem('tasks');task={raw:''};candidate='';scan=null;note('OK')}})
}
render()
