@echo off
cd /d "%~dp0"
set JAVA_HOME=%CD%\..\..\work\jdk21.0.13_1
call node_modules\.bin\tailwindcss.cmd -i style.css --content ./app.tsx -o base.css
call node_modules\.bin\esbuild.cmd app.tsx --bundle --minify --loader:.woff2=file --loader:.woff=file --outdir=public
call ..\..\work\apache-maven-3.9.9\bin\mvn.cmd -B package
