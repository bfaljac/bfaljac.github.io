import {advertisingPolicy} from './publicite.mjs';
// No questionnaire data crosses this boundary. Production adapter deliberately absent.
export function adTransitions({platform='web',preferences=()=>({}),online=()=>false,now,adapter=null,timeoutMs=120000}={}){
 const policy=advertisingPolicy({platform,adult:true,consent:true,online:()=>{try{const p=preferences();return p?.adult===true&&p?.consent===true&&online()===true;}catch{return false;}},now,adapter});
 let busy=false,disabled=false;
 return {action:()=>policy.action(),get busy(){return busy;},run(event,proceed){
  if(busy)return;
  if(disabled||!adapter||!policy.allowed(event))return proceed();
  busy=true;
  const controller=new AbortController();
  let timer;
  const deadline=new Promise(resolve=>{timer=setTimeout(()=>{disabled=true;controller.abort();resolve(false);},timeoutMs);});
  return Promise.race([policy.transition(event,controller.signal),deadline]).finally(()=>{clearTimeout(timer);busy=false;}).then(proceed);
 }};
}
