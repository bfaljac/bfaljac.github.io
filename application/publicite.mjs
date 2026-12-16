// Politique locale : aucune donnée de questionnaire, aucun SDK.
const opportunities = new Set(['complete-half','complete-end','flash-end','resume','update','old-result','old-answers','pdf','answers-pdf','evolution','comparison']);
export function advertisingPolicy({platform='web',adult=false,consent=false,online=()=>false,now=()=>performance.now(),adapter=null}={}) {
 let lastClose=null, actions=0, busy=false, generation=0;
 function action(){generation++; actions++;}
 function allowed(event){return opportunities.has(event)&&['android','ios'].includes(platform)&&adult===true&&consent===true&&online()===true&&adapter!==null&&!busy&&(lastClose===null||(now()-lastClose>=180000&&actions>=2));}
 async function transition(event,signal){
  if(signal?.aborted||!allowed(event))return false;
  const token=generation; busy=true;
  try {
   // Adaptateur strictement synchrone pour la disponibilité : aucune attente de chargement.
   if(adapter.ready()!==true||token!==generation||online()!==true||signal?.aborted)return false;
   const shown=await adapter.show({signal,canShow:()=>!signal?.aborted&&token===generation&&online()===true});
   if(signal?.aborted)return false;
   if(shown===true){lastClose=now();actions=0;return true;}
   return false;
  }catch{return false;}finally{busy=false;}
 }
 return Object.freeze({action,allowed,transition});
}
