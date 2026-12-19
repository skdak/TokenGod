// Offline filter. Only explicit stdin is read. No subprocess, telemetry or network.
import {compile} from './core.mjs'
let raw=''
process.stdin.setEncoding('utf8')
for await(const chunk of process.stdin){
  raw+=chunk
  if(raw.length>100000)throw Error('Split tasks above 100000 characters')
}
const r=compile(raw,{light:process.argv.includes('--literal')})
if(process.argv.includes('--audit')){
  process.stdout.write(JSON.stringify({before:r.before,after:r.after,map:r.map,warnings:r.warnings},null,2)+'\n')
}else{
  if(r.warnings.length)console.error('Review possible conflicts or missing inputs. Use --audit for details.')
  process.stdout.write(r.output)
}
