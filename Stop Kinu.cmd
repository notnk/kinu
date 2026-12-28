@echo off
cd /d "%~dp0"
call "Disconnect iPhone.cmd"
powershell.exe -NoProfile -Command "$p=Get-CimInstance Win32_Process -Filter ('ProcessId='+ (Get-Content ../../work/server.pid)); if($p.CommandLine -like '*-jar target/kinu-1.jar*'){Stop-Process -Id $p.ProcessId}"
..\..\work\pg\bin\pg_ctl.exe -D ..\..\work\data stop -m fast
