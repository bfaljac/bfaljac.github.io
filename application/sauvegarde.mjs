import {validate} from './stockage.mjs';
const enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
const rounds=600000, max=8*1024*1024;
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
function bytes(s,n){if(typeof s!=='string'||s.length!==n*2||!/^[0-9a-f]+$/.test(s))throw Error('Format invalide');return Uint8Array.from(s.match(/../g),x=>parseInt(x,16));}
async function key(password,salt){if(typeof password!=='string'||password.length<8||password.length>1024)throw Error('Mot de passe : 8 caractères minimum');const k=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:rounds},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
const aad=enc.encode('SATISFACTION360|backup|1|PBKDF2-SHA256|600000|AES-256-GCM');
export async function encryptPayload(state,password){const payload=enc.encode(JSON.stringify(state));if(payload.length>max/2-1024)throw Error('Sauvegarde trop volumineuse');const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},await key(password,salt),payload);return JSON.stringify({format:'SATISFACTION360',version:1,salt:hex(salt),iv:hex(iv),cipher:hex(new Uint8Array(cipher))});}
export async function decryptPayload(file,password){if(typeof file!=='string'||file.length>max)throw Error('Fichier invalide');const f=JSON.parse(file);if(f.format!=='SATISFACTION360'||f.version!==1||typeof f.cipher!=='string'||f.cipher.length<32||f.cipher.length%2)throw Error('Format incompatible');const salt=bytes(f.salt,16),iv=bytes(f.iv,12),cipher=bytes(f.cipher,f.cipher.length/2);let plain;try{plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad},await key(password,salt),cipher);}catch{throw Error('Mot de passe incorrect ou fichier altéré');}return JSON.parse(dec.decode(plain));}
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
export const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
export function mergeBackup(data,local,incoming,{conflicts={},keep=null,draftChoice=null}={}){local=validate(data,local);incoming=validate(data,incoming);const records=s=>[...s.history,...(s.pending?[s.pending]:[])];const map=new Map(local.history.map(r=>[r.id,r]));let pending=local.pending??null;for(const r of records(incoming)){const old=map.get(r.id)??(pending?.id===r.id?pending:null);if(!old){map.set(r.id,r);}else if(!same(old,r)){if(!Object.hasOwn(conflicts,r.id)||!['local','incoming'].includes(conflicts[r.id]))throw Error('Choix requis pour le bilan '+r.id);if(conflicts[r.id]==='incoming'){if(pending?.id===r.id)pending=r;else map.set(r.id,r);}}}
let history=[...map.values()];let draft=local.draft||incoming.draft;if(local.draft&&incoming.draft&&!same(local.draft,incoming.draft)){if(!['local','incoming'].includes(draftChoice))throw Error('Choix du questionnaire en cours requis');draft=draftChoice==='local'?local.draft:incoming.draft;}
// Une restauration intégrale sur stockage vide conserve aussi le bilan en attente.
if(!local.history.length&&!local.pending&&!local.draft&&keep===null)return incoming;
if(same(local,incoming)&&keep===null)return local;
if(keep!==null){const all=new Map([...history,...(pending?[pending]:[])].map(r=>[r.id,r]));if(!Array.isArray(keep)||keep.length>20||new Set(keep).size!==keep.length||keep.some(id=>!all.has(id)))throw Error('Sélection invalide');history=keep.map(id=>all.get(id));pending=null;}
else if(pending){if(history.length!==20)throw Error('Historique en attente incohérent');}
else if(history.length>20)throw Error('Sélection des bilans à conserver requise');
return validate(data,{schema:1,history,draft,pending});}

export const exportBackup=(data,state,password)=>encryptPayload(validate(data,state),password);
export async function importBackup(data,file,password){try{return validate(data,await decryptPayload(file,password));}catch(e){if(e.message==='Mot de passe incorrect ou fichier altéré'||e.message==='Mot de passe : 8 caractères minimum')throw e;throw Error('Choisissez un fichier de sauvegarde valide (8 Mo maximum).');}}
