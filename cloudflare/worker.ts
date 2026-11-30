import application from '../build/sites-worker';
import {standaloneRequest} from './request-policy';
export default {
 fetch(request:Request,env:Cloudflare.Env,ctx:Parameters<typeof application.fetch>[2]){
  const checked=standaloneRequest(request);
  if(checked instanceof Response)return checked;
  return application.fetch(checked,env,ctx);
 },
};
