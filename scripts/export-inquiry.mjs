// Extract a privately downloaded inquiry record. Never publish the output.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {basename,resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [input,destination]=process.argv.slice(2);
if(!input||!destination)throw new Error('Usage: node scripts/export-inquiry.mjs record.json private-output-directory');
const record=JSON.parse(await readFile(input,'utf8'));
await mkdir(destination,{recursive:true,mode:0o700});
for(const [i,file] of record.attachments.entries()){
  const bytes=Buffer.from(file.content,'base64');
  if(createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw new Error('Attachment checksum mismatch');
  await writeFile(resolve(destination,`${i+1}-${basename(file.filename)}`),bytes,{mode:0o600,flag:'wx'});
}
const summary={...record,attachments:record.attachments.map(({content,...metadata})=>metadata)};
await writeFile(resolve(destination,'inquiry.json'),JSON.stringify(summary,null,2),{mode:0o600,flag:'wx'});
console.log(`Exported inquiry ${record.id} and ${record.attachments.length} supporting files.`);
