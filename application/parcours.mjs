// Ordre déterministe, indépendant de l'ordre de référence utilisé pour les égalités.
export function presentation(data,profile,mode){
 const qs=data[profile]?.[mode];if(!qs)throw Error('Configuration inconnue');
 const groups=Array.from({length:12},(_,i)=>qs.filter(q=>q.theme===i+1));
 const order=[];while(groups.some(g=>g.length)){const candidates=groups.map((g,i)=>({g,i})).filter(({g,i})=>g.length&&i+1!==order.at(-1)?.theme).sort((a,b)=>b.g.length-a.g.length||a.i-b.i);const next=candidates[0]??groups.map((g,i)=>({g,i})).find(x=>x.g.length);order.push(next.g.shift());}return order;
}
// Applique les exclusions liées au moment de la saisie, sans inventer de notes.
export function updateAnswer(data,profile,mode,answers,id,answer){
 const qs=data[profile]?.[mode];const q=qs?.find(q=>q.id===id);if(!q)throw Error('Critère inconnu');
 if(answer?.excluded===true){if(!q.exclusion||answer.s!=null||answer.w!=null)throw Error('Exclusion invalide');}
 else if(!answer||!Number.isInteger(answer.s)||answer.s<0||answer.s>10||!Number.isInteger(answer.w)||answer.w<0||answer.w>4)throw Error('Note invalide');
 const out={...answers,[id]:answer.excluded?{excluded:true}:{s:answer.s,w:answer.w}};
 if(mode==='complet'&&['AS','CS'].includes(profile)&&[profile+'-7.2',profile+'-7.3'].includes(id)){
 const other=profile+(id.endsWith('7.2')?'-7.3':'-7.2');if(answer.excluded)out[other]={excluded:true};else if(out[other]?.excluded)delete out[other];
 }return out;
}
