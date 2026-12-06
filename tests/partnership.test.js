import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {parseSubmission,createPartnershipService,emailFor,authorizedCron,readBoundedForm,MAX_FILE_BYTES} from '../lib/partnership.js';

const env={NODE_ENV:'test',VERCEL_ENV:'preview',CRON_SECRET:'test-only-secret',BLOB_READ_WRITE_TOKEN:'test-only-token',RESEND_API_KEY:'test-only-key',RESEND_EMAIL_DOMAIN:'example.org'};
function form(overrides={}){const f=new FormData();for(const [key,value] of Object.entries({name:'Website QA',email:'qa@example.org',message:'A synthetic partnership workflow test.',submission_id:randomUUID(),...overrides}))f.set(key,value);return f;}
function request(data,origin='http://localhost:8765'){return new Request('http://localhost:8765/api/partnership',{method:'POST',headers:{Origin:origin,'x-vercel-forwarded-for':'192.0.2.10'},body:data});}
function memoryStore(){
  const values=new Map();let version=0;const log=[];
  const conflict=()=>Object.assign(new Error('Conflict'),{name:'BlobAlreadyExistsError'});
  return {values,log,
    async read(path){return values.has(path)?structuredClone(values.get(path)):null;},
    async create(path,value){if(values.has(path))throw conflict();const etag=String(++version);values.set(path,{value:structuredClone(value),etag});log.push(['create',path]);return {etag};},
    async update(path,value,etag){if(values.get(path)?.etag!==etag)throw conflict();const next=String(++version);values.set(path,{value:structuredClone(value),etag:next});log.push(['update',path]);return {etag:next};},
    async list(prefix){return {items:[...values.keys()].filter(x=>x.startsWith(prefix)).map(pathname=>({pathname})),cursor:null};},
    isConflict(error){return error.name==='BlobAlreadyExistsError';}
  };
}
test('requires only name, email, and a project description',async()=>{assert.equal((await parseSubmission(form())).fields.name,'Website QA');await assert.rejects(parseSubmission(form({message:''})),/project description/);});
test('rejects header injection, invalid email, non-web links and unknown choices',async()=>{
  for(const override of [{name:'A\nB'},{email:'bad-email'},{project_url:'javascript:alert(1)'},{applicant_type:'unlisted'}])await assert.rejects(parseSubmission(form(override)));
});
test('conditional fields are discarded unless applicable',async()=>{const result=await parseSubmission(form({charitable_purpose:'unselected',funding_program:'not pursuing'}));assert.equal(result.fields.charitable_purpose,'');assert.equal(result.fields.funding_program,'');});
test('captures multiple dimensions, partnership selections, grant deadline, and sponsorship details',async()=>{
  const f=form({charitable_purpose:'Public education',organizational_status:'Informal group',anticipated_funding:'USD 50,000',specific_funding_opportunity:'Yes',funding_program:'Synthetic grant',application_deadline:'2027-01-15'});
  for(const x of ['Care','Ecology'])f.append('dimensions[]',x);for(const x of ['Fiscal sponsorship','Joint grant applications'])f.append('partnership_interests[]',x);
  const {fields}=await parseSubmission(f);assert.deepEqual(fields.dimensions,['Care','Ecology']);assert.equal(fields.charitable_purpose,'Public education');assert.equal(fields.application_deadline,'2027-01-15');
});
test('attachments preserve exact original bytes and sanitized names',async()=>{const f=form();f.append('attachment',new File(['Synthetic supporting material'], '../overview.txt',{type:'text/plain'}));const {attachments}=await parseSubmission(f);assert.equal(attachments[0].filename,'overview.txt');assert.equal(Buffer.from(attachments[0].content,'base64').toString(),'Synthetic supporting material');});
test('rejects oversized files, executable extensions, and mismatched signatures',async()=>{
  for(const [name,bytes] of [['oversize.txt',new Uint8Array(MAX_FILE_BYTES+1)],['run.exe','MZ'],['fake.pdf','not a PDF']]){const f=form();f.append('attachment',new File([bytes],name));await assert.rejects(parseSubmission(f));}
  const f=form();for(let i=0;i<4;i++)f.append('attachment',new File(['small'],`${i}.txt`));await assert.rejects(parseSubmission(f));
});
test('rejects forged origins and missing server configuration before storage',async()=>{const store=memoryStore();const svc=createPartnershipService({store,env,sendMail:async()=>''});await assert.rejects(svc.submit(request(form(),'https://attacker.example')),/Institute website/);assert.equal(store.values.size,0);const missing=createPartnershipService({store,env:{...env,RESEND_API_KEY:''},sendMail:async()=>''});await assert.rejects(missing.submit(request(form())),/temporarily unavailable/);});
test('saves complete inquiry and attachments before forwarding only to David',async()=>{
  const store=memoryStore();let sent;
  const svc=createPartnershipService({store,env,sendMail:async record=>{assert.ok(store.values.has(`preview/inquiries/${record.id}.json`));sent=emailFor(record,env);return 'email-123';}});
  const f=form();f.append('attachment',new File(['test file'],'overview.txt'));
  const result=await svc.submit(request(f));assert.equal(result.notification,'sent');assert.deepEqual(sent.to,['david@kiduna.ai']);assert.equal(sent.reply_to,'qa@example.org');assert.equal(sent.attachments[0].filename,'overview.txt');
  const saved=store.values.get(`preview/inquiries/${result.id}.json`).value;assert.equal(saved.notification.status,'sent');assert.equal(saved.notification.emailId,'email-123');assert.equal(saved.attachments.length,1);
});
test('failed email remains durably saved and a later retry succeeds',async()=>{
  const store=memoryStore();let fail=true;const svc=createPartnershipService({store,env,sendMail:async()=>{if(fail)throw new Error();return 'email-retry';}});
  const result=await svc.submit(request(form()));assert.equal(result.notification,'pending');assert.equal(store.values.get(`preview/inquiries/${result.id}.json`).value.fields.message,'A synthetic partnership workflow test.');fail=false;assert.equal((await svc.retry()).sent,1);assert.equal(store.values.get(`preview/inquiries/${result.id}.json`).value.notification.status,'sent');
});
test('storage failure never sends an email or reports success',async()=>{let sent=0;const store=memoryStore();store.create=async()=>{throw new Error('Store offline');};const svc=createPartnershipService({store,env,sendMail:async()=>{sent++;}});await assert.rejects(svc.submit(request(form())));assert.equal(sent,0);});
test('repeated submission is idempotent and cannot overwrite another payload',async()=>{const store=memoryStore();let sends=0;const svc=createPartnershipService({store,env,sendMail:async()=>{sends++;return 'mail';}});const id=randomUUID();await svc.submit(request(form({submission_id:id})));await svc.submit(request(form({submission_id:id})));assert.equal(sends,1);await assert.rejects(svc.submit(request(form({submission_id:id,message:'changed'}))),/changed/);});
test('limits a connection to five new inquiries per hour without saving raw IPs',async()=>{const store=memoryStore();const svc=createPartnershipService({store,env,sendMail:async()=>'mail'});for(let i=0;i<5;i++)await svc.submit(request(form()));await assert.rejects(svc.submit(request(form())),/Several inquiries/);assert.ok(!JSON.stringify([...store.values]).includes('192.0.2.10'));});
test('retry route requires an exact secret',()=>{assert.equal(authorizedCron(new Request('https://example.org',{headers:{Authorization:'Bearer test-only-secret'}}),'test-only-secret'),true);assert.equal(authorizedCron(new Request('https://example.org'),'test-only-secret'),false);assert.equal(authorizedCron(new Request('https://example.org'),''),false);});
test('rejects unsupported request bodies and spam honeypot',async()=>{await assert.rejects(readBoundedForm(new Request('https://example.org',{method:'POST',body:'bad'})),/partnership form/);await assert.rejects(parseSubmission(form({_gotcha:'spam'})));});

// Exercise the SDK's actual error classes: their .name property is "Error".
test('recognizes actual Blob conditional-write and existing-file conflicts',async()=>{
  const {store}=await import('../lib/services.js');
  const {BlobError,BlobPreconditionFailedError,BlobAccessError}=await import('@vercel/blob');
  assert.equal(store.isConflict(new BlobPreconditionFailedError()),true);
  assert.equal(store.isConflict(new BlobError('This blob already exists, use `allowOverwrite: true` if you want to overwrite it.')),true);
  assert.equal(store.isConflict(new BlobAccessError()),false);
});
test('a delivery-state error after durable saving remains accepted and retryable',async()=>{
  const store=memoryStore();const update=store.update;let fail=true,sends=0;
  store.update=async(...args)=>{if(fail)throw new Error('Temporary update failure');return update(...args);};
  const svc=createPartnershipService({store,env,sendMail:async()=>{sends++;return 'recovered';}});
  const id=randomUUID();const first=await svc.submit(request(form({submission_id:id})));
  assert.equal(first.ok,true);assert.equal(first.notification,'pending');assert.equal(sends,0);
  fail=false;const second=await svc.submit(request(form({submission_id:id})));
  assert.equal(second.notification,'sent');assert.equal(sends,1);
});
