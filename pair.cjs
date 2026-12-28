const fs=require('node:fs'), path=require('node:path'), qr=require('qrcode')
const dir=process.argv[2]
const link=fs.readFileSync(path.join(dir,'phone-link'),'utf8').trim()
qr.toDataURL(link,{width:340,margin:3}).then(img=>fs.writeFileSync(path.join(dir,'pair.html'),`<!doctype html><meta charset=utf-8><title>KINU | Connect iPhone</title>
<style>body{background:#faf9f6;color:#303828;font:16px/1.6 system-ui;margin:6vh auto;width:min(90%,510px)}h1{font:44px Georgia}img{display:block;margin:auto;max-width:100%}</style>
<h1>Connect your iPhone</h1>
<p>Install Tailscale on your iPhone and connect with the same personal account. Allow the VPN configuration.</p>
<img src="${img}" alt="Private sign-in code">
<p>Scan with the iPhone Camera and open in Safari. Tap <b>Add item → Choose a garment photo → Photo Library</b>.</p>
<p>Keep this code private. It works only inside your Tailscale account while the bridge is running. Leave this PC awake.</p>`))
