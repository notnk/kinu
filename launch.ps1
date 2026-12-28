$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$w=(Resolve-Path ../../work).Path
$env:DB_KEY=Get-Content "$w/dbkey"
$env:OWNER_KEY=Get-Content "$w/access"
& "$w/pg/bin/pg_ctl.exe" -D "$w/data" status | Out-Null
if($LASTEXITCODE -ne 0){& "$w/pg/bin/pg_ctl.exe" -D "$w/data" -o "-p 55438 -h 127.0.0.1" -l "$w/postgres.log" start}
$url="http://127.0.0.1:8174/"
function Test-KinuReady {try {return (Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 2).Content.Contains('KINU')}catch{return $false}}
if(!(Test-KinuReady)){
 Start-Process "$w/jdk21.0.13_1/bin/java.exe" -ArgumentList '-jar target/kinu-1.jar' -WindowStyle Hidden -RedirectStandardOutput "$w/server.log" -RedirectStandardError "$w/error.log" -PassThru | Select-Object -ExpandProperty Id | Set-Content "$w/server.pid"
 for($i=0;$i -lt 45;$i++){if(Test-KinuReady){break};Start-Sleep 1}
}
if(!(Test-KinuReady)){throw "Check $w/server.log"}
if(!$env:KINUTEST){Start-Process ($url+'#'+$env:OWNER_KEY)}
