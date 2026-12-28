$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$env:KINUTEST='yes'
& ./launch.ps1
$w=(Resolve-Path ../../work).Path
$job=$null
if(Test-Path "$w/phone.pid"){
 $job=Get-Process -Id (Get-Content "$w/phone.pid") -ErrorAction SilentlyContinue
 if($job -and $job.Path -ne "$w\kinu-phone.exe"){$job=$null}
}
if(!$job){
 if(Test-Path "$w/phone-link"){Remove-Item -LiteralPath "$w/phone-link"}
 $env:OWNER_KEY=Get-Content "$w/access"
 $job=Start-Process "$w/kinu-phone.exe" -ArgumentList '../../work' -WindowStyle Hidden -RedirectStandardError "$w/phone.log" -PassThru
 $job.Id | Set-Content "$w/phone.pid"
}
Write-Host 'Waiting for Tailscale sign-in. Use the same personal account on your iPhone.'
$opened=$false
while(!(Test-Path "$w/phone-link")){
 if($job.HasExited){throw 'See work/phone.log for details.'}
 if(!$opened -and ((Get-Content "$w/phone.log" -Raw) -match 'https://login\.tailscale\.com/[a-zA-Z0-9/_-]+')){
  Start-Process $Matches[0]
  $opened=$true
 }
 Start-Sleep 2
}
node pair.cjs $w
if($LASTEXITCODE -ne 0){throw 'Unable to display pairing code'}
Start-Process "$w/pair.html"
