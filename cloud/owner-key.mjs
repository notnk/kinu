import {createHmac} from 'node:crypto'
const secret=process.env.KINU_MASTER?.trim()
if(!secret || secret.length!==64 || !process.stdout.isTTY)throw Error('Run in a private terminal with KINU_MASTER set')
console.log(createHmac('sha256',secret).update('login').digest('hex').slice(0,40))
