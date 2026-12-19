param([switch]$Install,[string]$Project)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
function Find-TokenGodRuntime {
 $paths=@((Get-Command node.exe -ErrorAction SilentlyContinue).Source,"$env:ProgramFiles\nodejs\node.exe")
 if(Get-Command Get-AppxPackage -ErrorAction SilentlyContinue){
   $paths+=@(Get-AppxPackage '*CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | ForEach-Object { Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe' })
 }
 foreach($p in $paths){
  if($p -and (Test-Path -LiteralPath $p) -and ($p -ne "$PSScriptRoot\node.exe")){
   if((& $p -p "Number(process.versions.node.split('.')[0])") -ge 22){return $p}
  }
 }
}
Write-Host 'Detecting Node.js 22+ ...'
$runtime=Find-TokenGodRuntime
if(!$runtime -and $Install){
 Write-Host 'Installing Node.js LTS via winget ...'
 winget.exe install --exact --id OpenJS.NodeJS.LTS --source winget
 $runtime=Find-TokenGodRuntime
}
if(!$runtime){throw 'Node.js 22+ unavailable. Run install.cmd or install LTS from nodejs.org.'}
Write-Host $runtime
if($Install){
 & $runtime --test test.js
 exit $LASTEXITCODE
}
if(!$Project){$Project=$PSScriptRoot}
$env:TG_PORT='48317'
$proc=Start-Process -FilePath $runtime -ArgumentList @('server.js',('"'+$Project+'"')) -NoNewWindow -PassThru
try{
 for($i=0;$i -lt 60;$i++){
  Start-Sleep -Milliseconds 150
  if($proc.HasExited){throw 'Server exited. Check folder and port.'}
  try{$code=(Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:48317/' -TimeoutSec 1).StatusCode}catch{continue}
  if($code -eq 200 -and !$proc.HasExited){
   if($env:TG_TEST -eq '1'){Write-Host 'Startup OK';return}
   Start-Process 'http://127.0.0.1:48317/'
   $proc.WaitForExit()
   return
  }
 }
 throw 'Timeout waiting for local service.'
}finally{if(!$proc.HasExited){$proc.Kill()}}
