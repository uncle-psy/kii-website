import {authorizedCron} from '../lib/partnership.js';
import {service} from '../lib/services.js';
export default {async fetch(request){
  const headers={'Cache-Control':'no-store'};
  if(request.method!=='GET'||!authorizedCron(request,process.env.CRON_SECRET))return Response.json({error:'Unauthorized'},{status:401,headers});
  try{return Response.json(await service().retry(),{headers});}
  catch{console.error('Partnership notification retry failed');return Response.json({error:'Retry failed'},{status:503,headers});}
}};
