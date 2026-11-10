const crypto=require('node:crypto'); const readline=require('node:readline');
const rl=readline.createInterface({input:process.stdin,output:process.stdout});
rl.question('PIN admin baru (6–12 digit): ',pin=>{rl.close();if(!/^\d{6,12}$/.test(pin)){console.error('PIN harus 6–12 digit.');process.exit(1);}const salt=crypto.randomBytes(16).toString('hex');const hash=crypto.scryptSync(pin,salt,64).toString('hex');console.log('\nADMIN_PIN_HASH=scrypt$'+salt+'$'+hash+'\n');});
