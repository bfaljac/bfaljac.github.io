import {createAdvertisingAdapter} from './adaptateur-publicitaire.mjs';
export function createAdMob({capacitor,preferences,online}={}){
 const sdk=capacitor?.Plugins?.AdMob;
 const platform=capacitor?.getPlatform?.();if(!['android','ios'].includes(platform)||!sdk)return null;
 let diagnostic="En attente", epoch=0,ready=false,consent=false,initialized=false,pending=false,consentChecked=false;
 const eligible=()=>{try{const p=preferences();return p.adult===true&&p.consent===true&&online()===true;}catch{return false;}};
 const revoke=()=>{epoch++;ready=false;consent=false;consentChecked=false;};
 async function prepare({allowForm=true,canPresentForm=()=>true}={}){
  if(pending||ready||!eligible()){diagnostic=pending?"Opération en cours":ready?"Annonce prête":"Âge minimum ou connexion non confirmé";return false;}
  pending=true;const token=++epoch;ready=false;
  const valid=()=>token===epoch&&eligible();
  try{if(!consentChecked){
   diagnostic="Vérification Google";let info=await sdk.requestConsentInfo();if(!valid())return false;
   if(info?.status==='REQUIRED'){if(!allowForm||!canPresentForm()||info.isConsentFormAvailable!==true)return false;info=await sdk.showConsentForm();if(!valid())return false;if(typeof info?.canRequestAds!=='boolean'){info=await sdk.requestConsentInfo();}}
   if(!info||!['OBTAINED','NOT_REQUIRED'].includes(info.status))return false;
   if(!valid())return false;
   consent=info?.canRequestAds===true;consentChecked=consent;
   if(!consent){diagnostic="Google ne permet pas de demander une annonce ("+info.status+", canRequestAds="+String(info.canRequestAds)+")";return false;}
   }
   if(!consent){diagnostic="Google ne permet pas de demander une annonce";return false;}
   if(!initialized){await sdk.initialize({maxAdContentRating:'Teen'});initialized=true;}
   if(!valid())return false;
   await sdk.prepareInterstitial({adId:platform==='ios'?'ca-app-pub-8978355578514373/4656413266':'ca-app-pub-8978355578514373/6553477546',isTesting:platform==='ios',npa:true});
   if(!valid())return false;consent=true;ready=true;diagnostic="Annonce prête";return true;
  }catch(e){diagnostic="Échec Google : "+String(e?.message||e).slice(0,200);return false;}finally{pending=false;}
 }
 const adapter=createAdvertisingAdapter({regulatoryConsent:()=>consent&&eligible(),provider:{ready:()=>ready,present:async({signal,canShow})=>{
  if(!canShow())return false;ready=false;
  const abort=()=>revoke();signal?.addEventListener('abort',abort,{once:true});
  try{if(!canShow())return false;await sdk.showInterstitial();return !signal?.aborted;}finally{signal?.removeEventListener('abort',abort);}
 }}});
 async function privacy(){if(!eligible()||pending)return false;revoke();pending=true;try{await sdk.showPrivacyOptionsForm();return true;}catch{return false;}finally{pending=false;}}
 return {adapter,prepare,revoke,privacy,diagnostic:()=>diagnostic};
}
