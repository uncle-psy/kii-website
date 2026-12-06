import {InputError} from '../lib/partnership.js';
import {service} from '../lib/services.js';
export default {async fetch(request){
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  if(request.method!=='POST')return Response.json({error:'Method not allowed'},{status:405,headers:{...headers,Allow:'POST'}});
  try{
    const result=await service().submit(request);
    if(!request.headers.get('accept')?.includes('application/json'))return new Response(null,{status:303,headers:{...headers,Location:'/thank-you.html'}});
    return Response.json(result,{status:201,headers});
  }catch(error){
    const status=error instanceof InputError?error.status:503;
    const message=error instanceof InputError?error.message:'We could not confirm that your inquiry was saved. Your details are still here. Please try again or email david@kiduna.ai.';
    if(!(error instanceof InputError))console.error('Partnership save failed', {name:error?.name, detail:String(error?.message||'').replace(/https?:\/\/\S+/g,'[URL]').replace(/(?:vercel_blob_rw_|re_)[A-Za-z0-9_]+/g,'[credential]').slice(0,300)});
    return Response.json({ok:false,error:message},{status,headers});
  }
}};
