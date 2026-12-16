// Local only. Unknown age or consent always denies advertising.
const key='s360.ads.preferences.v1';
export function readAdPreferences(storage){
 try{const p=JSON.parse(storage.getItem(key));return {adult:p?.adult===true,consent:p?.adult===true&&p?.consent===true};}catch{return {adult:false,consent:false};}
}
export function writeAdPreferences(storage,adult,consent){
 const p={adult:adult===true,consent:adult===true&&consent===true};storage.setItem(key,JSON.stringify(p));return p;
}
