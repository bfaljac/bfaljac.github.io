import {restoreDraft,validateAnswers,finish} from './session.mjs';
import {version} from './moteur.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const empty=()=>({schema:1,history:[],draft:null,pending:null});
export function validate(data,state){
 if(!state||state.schema!==1||!Array.isArray(state.history)||state.history.length>20)throw Error('Stockage incompatible');
 const ids=new Set();
 for(const r of [...state.history,...(state.pending?[state.pending]:[])]){
  if(!r||typeof r.id!=='string'||!r.id||ids.has(r.id)||!Number.isFinite(Date.parse(r.date))||!['new','update'].includes(r.kind))throw Error('Bilan invalide');ids.add(r.id);
  if(r.results?.version!==version)throw Error('Version historique non prise en charge');
  if(!same(validateAnswers(data,r.profile,r.mode,r.answers,true),r.results))throw Error('Résultats incohérents');
 }
 if(state.pending&&(state.history.length!==20||state.draft))throw Error('Bilan en attente incohérent');
 if(state.draft){const d=restoreDraft(data,state.draft);if(d.kind!=='new'&&!state.history.some(r=>r.id===d.origin&&r.profile===d.profile&&r.mode===d.mode))throw Error('Origine absente');}
 return clone(state);
}
// Une seule écriture par transaction. Le stockage doit respecter l'atomicité de setItem.
export function repository(data,storage,key='s360.state.v1'){
 const read=()=>{const raw=storage.getItem(key);return raw===null?empty():validate(data,JSON.parse(raw));};
 const commit=fn=>{const before=read();const next=validate(data,fn(clone(before)));storage.setItem(key,JSON.stringify(next));return clone(next);};
 return {read,restore(next,expected,confirmed){if(confirmed!==true)throw Error('Confirmation nécessaire');return commit(s=>{if(!same(s,expected))throw Error('Historique modifié depuis la préparation');return next;});},saveDraft(draft,{replace=false}={}){return commit(s=>{if(s.pending)throw Error('Bilan en attente');if(s.draft&&!replace&&(s.draft.profile!==draft.profile||s.draft.mode!==draft.mode||s.draft.kind!==draft.kind||s.draft.origin!==draft.origin))throw Error('Confirmation nécessaire');return {...s,draft};});},
 discardDraft(confirmed){if(confirmed!==true)throw Error('Confirmation nécessaire');return commit(s=>({...s,draft:null}));},
 complete(id,date){return commit(s=>{if(!s.draft||s.pending)throw Error('Aucun bilan à terminer');return {...s,...finish(data,s.draft,s.history,id,date),draft:null};});},
 remove(ids,confirmed){if(confirmed!==true||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('Confirmation nécessaire');return commit(s=>{if(ids.some(id=>!s.history.some(r=>r.id===id))||ids.includes(s.draft?.origin))throw Error('Suppression impossible');const history=s.history.filter(r=>!ids.includes(r.id));if(s.pending)history.push(s.pending);return {...s,history,pending:null};});}};
}
