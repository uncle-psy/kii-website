import {get,put,list,BlobError,BlobPreconditionFailedError} from '@vercel/blob';
import {createPartnershipService,emailFor} from './partnership.js';
const opts={access:'private',addRandomSuffix:false,contentType:'application/json',cacheControlMaxAge:60};
export const store={
  async read(path){const result=await get(path,{access:'private',useCache:false,headers:{'Accept-Encoding':'identity'}});if(!result||result.statusCode!==200)return null;return {value:await new Response(result.stream).json(),etag:result.blob.etag};},
  create(path,value,extra={}){return put(path,JSON.stringify(value),{...opts,...extra,allowOverwrite:false});},
  update(path,value,etag){return put(path,JSON.stringify(value),{...opts,allowOverwrite:true,ifMatch:etag});},
  async list(prefix,cursor){const result=await list({prefix,cursor,limit:100});return {items:result.blobs,cursor:result.hasMore?result.cursor:null};},
  isConflict(error){return error instanceof BlobPreconditionFailedError || (error instanceof BlobError && error.message.startsWith('Vercel Blob: This blob already exists,'));}
};
export async function sendMail(record){
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':`kii-partnership-${record.id}`},body:JSON.stringify(emailFor(record,process.env)),signal:AbortSignal.timeout(12000)});
  const result=await response.json();
  if(!response.ok||!result.id)throw new Error('Email delivery not accepted');
  return result.id;
}
export function service(){return createPartnershipService({store,sendMail,env:process.env});}
