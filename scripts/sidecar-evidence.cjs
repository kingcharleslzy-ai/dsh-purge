const fs = require('node:fs'), path = require('node:path'), {createHash}=require('node:crypto');
const hash = b => createHash('sha256').update(b).digest('hex');
const asar = path.join(process.env.EVIDENCE_RESOURCES,'app.asar');
const bytes = fs.readFileSync(asar), header = bytes.subarray(16,16+bytes.readUInt32LE(12)), files = {};
function walk(entries, base) {
  for(const [name,info] of Object.entries(entries)){
    const rel=base+name;
    if(info.files) walk(info.files,rel+'/');
    else if(info.unpacked && !info.link){
      const file = path.join(asar+'.unpacked',rel);
      if(fs.statSync(file).size!==info.size) files[rel]=hash(fs.readFileSync(file));
    }
  }
}
walk(JSON.parse(header).files,'');
console.log('SIDECAR_EVIDENCE '+JSON.stringify({installer:process.env.INSTALLER_SHA,archive:hash(bytes), header:hash(header),files}));
