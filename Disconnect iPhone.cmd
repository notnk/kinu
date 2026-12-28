@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$w=(Resolve-Path ../../work).Path; if(Test-Path $w/phone.pid){$p=Get-Process -Id (Get-Content $w/phone.pid) -ErrorAction SilentlyContinue; if($p.Path -eq ($w+'\kinu-phone.exe')){Stop-Process -Id $p.Id}}; foreach($f in 'phone-link','pair.html','phone.log','phone.pid'){Remove-Item -LiteralPath (Join-Path $w $f) -ErrorAction SilentlyContinue}"
