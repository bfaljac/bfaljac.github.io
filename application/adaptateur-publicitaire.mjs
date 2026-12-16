// Pont générique, inactif tant qu'aucun fournisseur natif n'est raccordé.
// Le fournisseur doit vérifier l'autorisation au moment de présenter l'annonce.
export function createAdvertisingAdapter({provider,regulatoryConsent=()=>false}={}){
 let busy=false;
 const permitted=()=>{try{return regulatoryConsent()===true;}catch{return false;}};
 const ready=()=>{try{return !busy&&permitted()&&provider?.ready()===true;}catch{return false;}};
 return Object.freeze({ready,async show({signal,canShow}={}){
  const allowed=()=>{try{return !signal?.aborted&&permitted()&&canShow?.()===true;}catch{return false;}};
  if(!ready()||!allowed())return false;
  busy=true;
  try{return (await provider.present({signal,canShow:allowed}))===true&&!signal?.aborted;}
  catch{return false;}finally{busy=false;}
 }});
}
