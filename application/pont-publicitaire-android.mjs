import {createAdvertisingAdapter} from './adaptateur-publicitaire.mjs';
// Opt-in native bridge. No questionnaire payload, no SDK initialization on startup.
export function createAndroidAds({capacitor,preferences,online}={}){
 const plugin=capacitor?.Plugins?.S360Advertising;
 if(!plugin||capacitor?.getPlatform?.()!=='android')return null;
 let consent=false,loaded=false,epoch=0;
 const eligible=()=>{try{const p=preferences();return p.adult===true&&p.consent===true&&online()===true;}catch{return false;}};
 async function revoke(){epoch++;consent=false;loaded=false;try{await plugin.cancel();}catch{}}
 async function prepare(){
  if(!eligible())return false;
  const token=++epoch;consent=false;loaded=false;
  try{const r=await plugin.prepare();if(token!==epoch||!eligible())return false;consent=r?.canRequestAds===true;loaded=consent&&r?.ready===true;return loaded;}catch{return false;}
 }
 const adapter=createAdvertisingAdapter({regulatoryConsent:()=>consent&&eligible(),provider:{ready:()=>loaded,present:async({signal,canShow})=>{
  if(!canShow())return false;loaded=false;
  const abort=()=>{void revoke();};signal?.addEventListener('abort',abort,{once:true});
  try{if(!canShow())return false;const r=await plugin.present();return r?.shown===true&&canShow();}finally{signal?.removeEventListener('abort',abort);}
 }}});
 return Object.freeze({adapter,prepare,revoke});
}
