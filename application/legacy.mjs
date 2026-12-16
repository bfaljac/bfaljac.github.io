import {encryptPayload,decryptPayload} from './sauvegarde.mjs';
import {legacy} from './legacy-data.mjs';
export const historyKey='satisfaction360-history-v1', progressKey='satisfaction360-progress-v1';
export function legacyScore(key,answers){
 if(!Object.hasOwn(legacy.data,key)||!Array.isArray(answers)||answers.length!==legacy.data[key].length||!answers.every(a=>Array.isArray(a)&&a.length===2&&a.every((v,j)=>Number.isInteger(v)&&v>=(j?1:0)&&v<=(j?4:10))))throw Error('Anciennes réponses invalides');
 const raw=legacy.groups[key].map(g=>100*g.reduce((v,i)=>v+answers[i-1][0]*answers[i-1][1],0)/(10*g.reduce((v,i)=>v+answers[i-1][1],0)));
 return {scores:raw.map(Math.round),global:Math.round(raw.reduce((x,y)=>x+y,0)/raw.length)};
}
export function readLegacy(storage){
 let raw,progress;const records=[],errors=[];
 try{({history:raw,progress}=legacySnapshot(storage));}catch{return {records,errors:['Archive V24 illisible. Les données originales sont conservées.'],hasProgress:false};}
 if(raw!==null){try{const rows=JSON.parse(raw);if(!Array.isArray(rows))throw Error();for(const r of rows){try{if(typeof r.id!=='string'||!Number.isFinite(Date.parse(r.date)))throw Error();const score=legacyScore(r.key,r.answers);records.push({...r,score,method:'V24'});}catch{errors.push('Un ancien bilan ne peut pas être lu. Les données originales sont conservées.')}}}catch{errors.push('Ancien historique illisible. Les données originales sont conservées.')}}
 return {records,errors,hasProgress:progress!==null};
}
export const legacyLabels=key=>legacy.resultLabels[key==='fre'?'re':key==='fet'||key==='fly'?'je':'ac'];
export const legacyQuestions=key=>legacy.data[key];

export const archiveKey='satisfaction360-legacy-restored-v1';
function validateLegacyArchive(a){
 if(!a||a.kind!=='V24-raw'||Object.keys(a).length!==3||!['history','progress'].every(k=>Object.hasOwn(a,k)&&(a[k]===null||typeof a[k]==='string')))throw Error('Archive V24 incompatible');
 return a;
}
export function legacySnapshot(storage){
 const history=storage.getItem(historyKey),progress=storage.getItem(progressKey);
 if(history!==null||progress!==null)return {kind:'V24-raw',history,progress};
 const raw=storage.getItem(archiveKey);
 return raw===null?{kind:'V24-raw',history:null,progress:null}:validateLegacyArchive(JSON.parse(raw));
}
export async function exportLegacy(storage,password){return encryptPayload(legacySnapshot(storage),password);}
export async function importLegacy(file,password){return validateLegacyArchive(await decryptPayload(file,password));}
export function restoreLegacy(storage,incoming,confirmed){
 validateLegacyArchive(incoming);if(confirmed!==true)throw Error('Confirmation requise');
 const current=legacySnapshot(storage);
 if(current.history===incoming.history&&current.progress===incoming.progress)return false;
 if(current.history!==null||current.progress!==null||storage.getItem(archiveKey)!==null)throw Error('Des données V24 existent déjà : aucun remplacement autorisé');
 storage.setItem(archiveKey,JSON.stringify(incoming));return true;
}
