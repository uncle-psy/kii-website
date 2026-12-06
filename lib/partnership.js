import {createHash,createHmac,randomUUID,timingSafeEqual} from 'node:crypto';

export const RECIPIENT = 'david@kiduna.ai';
export const MAX_FILES = 3;
export const MAX_FILE_BYTES = 3 * 1024 * 1024;
export const MAX_REQUEST_BYTES = MAX_FILE_BYTES + 200000;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const FIELDS = {
  name:200,email:254,organization_or_project:250,project_url:2000,location:300,
  applicant_type:100,message:15000,project_stage:100,charitable_purpose:5000,
  organizational_status:1000,anticipated_funding:1000,specific_funding_opportunity:30,
  funding_program:500,funding_url:2000,application_deadline:10,funding_details:5000,
  partnership_success:10000,supporting_materials_url:2000
};
export const DIMENSIONS=['Technology','Governance','Economics','Culture','Ecology','Care'];
export const INTERESTS=['Fiscal sponsorship','Joint grant applications','Philanthropic funding and fundraising','Research and development','Technology and intelligent agents','Project implementation','Community and coalition building','Strategic partnership','Something else',"I'm not sure yet — let's explore"];
const TYPES=['Individual','Emerging project or informal group','For-profit business','Nonprofit with 501(c)(3) status','Other nonprofit or charitable organization','Academic or research institution','Government or public institution','Coalition or community organization','Other'];
const STAGES=['Exploring an idea','Developing a project','Seeking initial funding','Preparing a funding application','Already operating','Expanding an established initiative'];
const MIME={pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',txt:'text/plain',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png'};
export class InputError extends Error {constructor(message,status=400){super(message);this.status=status;}}
export const digest = value => createHash('sha256').update(value).digest('hex');

function textField(form,key,max){
  const entries=form.getAll(key);
  if(entries.length>1||entries.some(x=>typeof x!=='string')) throw new InputError('Please check your form fields and try again.');
  const value=(entries[0]||'').trim();
  if(value.length>max||value.includes('\0'))throw new InputError(`Please shorten the ${key.replaceAll('_',' ')} field.`);
  return value;
}
function choice(form,key,choices){
  const values=[...new Set(form.getAll(key))];
  if(values.length>choices.length||values.some(value=>!choices.includes(value)))throw new InputError('Please choose one of the listed options.');
  return values;
}
function safeFileName(name){return name.split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f]/g,'').replace(/[^\p{L}\p{N}._ ()-]/gu,'_').slice(-160)||'supporting-material';}
function signatureMatches(ext,bytes){
  if(ext==='pdf')return bytes.subarray(0,5).toString()==='%PDF-';
  if(ext==='png')return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if(ext==='jpg'||ext==='jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  if(ext==='docx'||ext==='pptx')return bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4;
  if(ext==='doc'||ext==='ppt')return bytes.subarray(0,8).equals(Buffer.from([208,207,17,224,161,177,26,225]));
  if(ext==='txt')return !bytes.includes(0)&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(bytes.toString('utf8'));
  return false;
}
export async function parseSubmission(form){
  if(form.get('_gotcha'))throw new InputError('Unable to submit this inquiry. Please email david@kiduna.ai.',400);
  const fields={};
  for(const [key,max] of Object.entries(FIELDS))fields[key]=textField(form,key,max);
  if(!fields.name||!fields.message||!fields.email)throw new InputError('Please include your name, email, and project description.');
  if(!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(fields.email))throw new InputError('Please enter a valid email address.');
  for(const key of ['name','email'])if(/[\r\n]/.test(fields[key]))throw new InputError('Please check your name and email address.');
  for(const key of ['project_url','funding_url','supporting_materials_url']){
    if(!fields[key])continue;
    try{if(!['https:','http:'].includes(new URL(fields[key]).protocol))throw new Error();}
    catch{throw new InputError('Please enter a complete website link beginning with https://.');}
  }
  for(const [key,options] of [['applicant_type',TYPES],['project_stage',STAGES],['specific_funding_opportunity',['Yes','Not yet',"I'm not sure"]]]){
    if(fields[key]&&!options.includes(fields[key]))throw new InputError('Please choose one of the listed options.');
  }
  if(fields.application_deadline&&!/^\d{4}-\d{2}-\d{2}$/.test(fields.application_deadline))throw new InputError('Please check the application deadline.');
  fields.dimensions=choice(form,'dimensions[]',DIMENSIONS);
  fields.partnership_interests=choice(form,'partnership_interests[]',INTERESTS);
  if(!fields.partnership_interests.includes('Fiscal sponsorship'))for(const key of ['charitable_purpose','organizational_status','anticipated_funding'])fields[key]='';
  if(fields.specific_funding_opportunity!=='Yes')for(const key of ['funding_program','funding_url','application_deadline','funding_details'])fields[key]='';
  const files=form.getAll('attachment').filter(file=>typeof file!=='string'&&file.size>0);
  if(files.length>MAX_FILES||files.reduce((sum,file)=>sum+file.size,0)>MAX_FILE_BYTES)throw new InputError('Please attach up to 3 files totaling 3 MB or less, or share a link to larger materials.',413);
  const attachments=[];
  for(const file of files){
    const filename=safeFileName(file.name), ext=filename.split('.').pop().toLowerCase();
    const bytes=Buffer.from(await file.arrayBuffer());
    if(!MIME[ext]||!signatureMatches(ext,bytes))throw new InputError('An attachment is not a supported file. Please use PDF, Word, PowerPoint, plain text, JPG, or PNG.');
    attachments.push({filename,contentType:MIME[ext],size:bytes.length,sha256:digest(bytes),content:bytes.toString('base64')});
  }
  const suppliedId=textField(form,'submission_id',36);
  if(suppliedId&&!UUID.test(suppliedId))throw new InputError('Please refresh this page and try again.');
  const id=suppliedId||randomUUID();
  const payloadHash=digest(JSON.stringify({fields,attachments}));
  return {id,fields,attachments,payloadHash};
}

export function validOrigin(request,env){
  const origin=request.headers.get('origin');
  const allowed=new Set(['https://www.kinship.institute','https://kinship.institute']);
  if(env.VERCEL_URL)allowed.add(`https://${env.VERCEL_URL}`);
  if(env.VERCEL_BRANCH_URL)allowed.add(`https://${env.VERCEL_BRANCH_URL}`);
  if(env.NODE_ENV==='test')allowed.add('http://localhost:8765');
  return Boolean(origin&&allowed.has(origin));
}
export async function readBoundedForm(request){
  if(!request.headers.get('content-type')?.startsWith('multipart/form-data'))throw new InputError('Please use the partnership form.',415);
  if(Number(request.headers.get('content-length'))>MAX_REQUEST_BYTES)throw new InputError('Your attachments are too large. Please keep the total under 3 MB.',413);
  const reader=request.body?.getReader();
  if(!reader)throw new InputError('The inquiry was empty.');
  let size=0;const chunks=[];
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_REQUEST_BYTES){await reader.cancel();throw new InputError('Your attachments are too large. Please keep the total under 3 MB.',413);}chunks.push(value);}
  try{return await new Response(Buffer.concat(chunks),{headers:{'Content-Type':request.headers.get('content-type')}}).formData();}
  catch{throw new InputError('We could not read the inquiry. Please try again.');}
}
export function authorizedCron(request,secret){
  if(!secret)return false;
  const actual=Buffer.from(request.headers.get('authorization')||'');const expected=Buffer.from(`Bearer ${secret}`);
  return actual.length===expected.length&&timingSafeEqual(actual,expected);
}

// A single private record atomically contains the inquiry, original attachments,
// and durable delivery state. No public download/read route is exposed.
export function createPartnershipService({store,sendMail,env,now=()=>new Date()}){
  const prefix=env.VERCEL_ENV==='production'?'production':'preview';
  const recordPath=id=>`${prefix}/inquiries/${id}.json`;
  async function rateLimit(request){
    const ip=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'unknown';
    const ipHash=createHmac('sha256',env.CRON_SECRET).update(ip.split(',')[0].trim()).digest('hex');
    const hour=now().toISOString().slice(0,13);
    for(let slot=0;slot<5;slot++){
      try{await store.create(`${prefix}/rate/${hour}/${ipHash}-${slot}.json`,{createdAt:now().toISOString()},{ttlDays:2});return;}
      catch(error){if(!store.isConflict(error))throw error;}
    }
    throw new InputError('Several inquiries have been received from your connection. Please try again later or email david@kiduna.ai.',429);
  }
  async function notify(path){
    const existing=await store.read(path);if(!existing)return false;
    const record=existing.value;
    if(record.notification.status==='sent')return true;
    if(record.notification.lockUntil&&new Date(record.notification.lockUntil)>now())return false;
    const claimed={...record,notification:{...record.notification,lockUntil:new Date(now().getTime()+120000).toISOString(),attempts:(record.notification.attempts||0)+1,lastAttemptAt:now().toISOString()}};
    let lock;
    try{lock=await store.update(path,claimed,existing.etag);}catch(error){if(store.isConflict(error))return false;throw error;}
    try{
      const emailId=await sendMail(claimed);
      claimed.notification={...claimed.notification,status:'sent',emailId,sentAt:now().toISOString(),lockUntil:null};
      await store.update(path,claimed,lock.etag);
      return true;
    }catch(error){
      claimed.notification={...claimed.notification,status:'pending',lockUntil:null,lastError:'Email delivery attempt was not confirmed.'};
      await store.update(path,claimed,lock.etag).catch(()=>{});
      // Do not log form contents, email addresses, attachments, or provider payloads.
      console.warn('Partnership notification pending',record.id);
      return false;
    }
  }
  async function submit(request){
    if(!validOrigin(request,env))throw new InputError('Please submit your inquiry from the Institute website.',403);
    if(!env.CRON_SECRET||(!env.BLOB_READ_WRITE_TOKEN&&!env.BLOB_STORE_ID)||!env.RESEND_API_KEY||(!env.RESEND_FROM_EMAIL&&!env.RESEND_EMAIL_DOMAIN))throw new InputError('Partnership inquiries are temporarily unavailable. Please email david@kiduna.ai.',503);
    const parsed=await parseSubmission(await readBoundedForm(request));
    const path=recordPath(parsed.id);
    const existing=await store.read(path);
    if(existing){
      if(existing.value.payloadHash!==parsed.payloadHash)throw new InputError('This inquiry has changed. Please refresh the page before submitting a new inquiry.',409);
      const sent=existing.value.notification.status==='sent'||await notify(path).catch(()=>false);
      return {ok:true,id:parsed.id,notification:sent?'sent':'pending'};
    }
    await rateLimit(request);
    const record={schemaVersion:1,...parsed,receivedAt:now().toISOString(),environment:prefix,recipient:RECIPIENT,notification:{status:'pending',attempts:0}};
    try{await store.create(path,record);}catch(error){
      if(!store.isConflict(error))throw error;
      const raced=await store.read(path);
      if(!raced||raced.value.payloadHash!==parsed.payloadHash)throw new InputError('An inquiry with this reference already exists.',409);
      return {ok:true,id:parsed.id,notification:raced.value.notification.status};
    }
    // Saving succeeds first. Email failure cannot lose an accepted inquiry.
    const sent=await notify(path).catch(error=>{console.warn('Saved inquiry awaiting notification retry',parsed.id,error?.name);return false;});
    return {ok:true,id:parsed.id,notification:sent?'sent':'pending'};
  }
  async function retry(){
    let cursor;let checked=0,sent=0,pending=0;
    do{
      const page=await store.list(`${prefix}/inquiries/`,cursor);
      for(const item of page.items){
        const record=await store.read(item.pathname);checked++;
        if(record?.value.notification.status==='sent')continue;
        // Keep each run bounded. All records stay saved; pending records are retried.
        if(pending>=30)continue;
        pending++;if(await notify(item.pathname))sent++;
      }
      cursor=page.cursor;
    }while(cursor);
    return {checked,attempted:pending,sent};
  }
  return {submit,retry,notify};
}

export function emailFor(record,env){
  const subjectPrefix=record.environment==='production'?'':'[PREVIEW TEST] ';
  const lines=[`${subjectPrefix}KINSHIP INTELLIGENCE INSTITUTE — PARTNERSHIP INQUIRY`,`Reference: ${record.id}`,`Received: ${record.receivedAt}`,`Saved privately before this notification was sent.`,''];
  for(const [key,value] of Object.entries(record.fields))if(value&&(!Array.isArray(value)||value.length))lines.push(`${key.replaceAll('_',' ').toUpperCase()}\n${Array.isArray(value)?value.join(', '):value}\n`);
  lines.push('SUPPORTING MATERIALS',...record.attachments.map(f=>`${f.filename} (${f.size} bytes)`),'','This inquiry is exploratory and is not a funding commitment or an approved fiscal sponsorship.');
  return {from:env.RESEND_FROM_EMAIL||`Kinship Intelligence Institute <partnerships@${env.RESEND_EMAIL_DOMAIN}>`,to:[RECIPIENT],reply_to:record.fields.email,subject:`${subjectPrefix}Partnership inquiry — ${record.fields.name.slice(0,100)}`,text:lines.join('\n'),attachments:record.attachments.map(file=>({filename:file.filename,content:file.content,content_type:file.contentType}))};
}
