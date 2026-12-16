// Moteur pur, sans stockage ni interface. Référentiel 2.3.
export const version='2.3-socle.2';
const labels=['Aucune','Faible','Modérée','Forte','Cruciale'];
// Fraction exacte : évite les erreurs binaires aux demi-points.
const f=(n,d=1n)=>{n=BigInt(n);d=BigInt(d);let a=n,b=d;while(b){[a,b]=[b,a%b]}return [n/a,d/a]};
const add=(a,b)=>f(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const div=(a,b)=>f(a[0]*b[1],a[1]*b[0]);
const num=a=>Number(a[0])/Number(a[1]);
const round=a=>Number((2n*a[0]+a[1])/(2n*a[1]));
const color=n=>n===null?'#C9CED4':n<=32?'#F2384D':n<=66?'#FFAA00':'#43C51D';
export function calculate(data,profile,mode,answers){
 if(!Object.hasOwn(data,profile)||!['flash','complet'].includes(mode))throw Error('Profil ou mode invalide');
 const qs=data[profile][mode];
 if(!answers||typeof answers!=='object'||Array.isArray(answers)||Object.keys(answers).length!==qs.length)throw Error('Réponses incomplètes ou inconnues');
 const rows=qs.map((q,index)=>{if(!Object.hasOwn(answers,q.id))throw Error('Réponse manquante '+q.id);const a=answers[q.id];if(!a||typeof a!=='object')throw Error('Réponse invalide');if(a.excluded===true){if(!q.exclusion||a.s!=null||a.w!=null)throw Error('Exclusion invalide '+q.id);return {...q,index,excluded:true};}if((a.excluded!==undefined&&a.excluded!==false)||!Number.isInteger(a.s)||a.s<0||a.s>10||!Number.isInteger(a.w)||a.w<0||a.w>4)throw Error('Note invalide '+q.id);return {...q,index,s:a.s,w:a.w,excluded:false};});
 let numerator=f(0),denominator=f(0);
 const themes=Array.from({length:12},(_,i)=>{const all=rows.filter(q=>q.theme===i+1),r=all.filter(q=>!q.excluded),w=r.reduce((a,q)=>a+q.w,0),sw=r.reduce((a,q)=>a+q.s*q.w,0);const imp=r.length?f(w,r.length):null;const score=w?f(10*sw,w):null;if(score){numerator=add(numerator,f(10*sw,r.length));denominator=add(denominator,imp);}const displayed=score?round(score):null;const level=!imp||!w?0:Math.max(1,round(imp));return {theme:i+1,label:all[0].label,applicable:r.length,score:score?num(score):null,displayed,color:color(displayed),importance:imp?num(imp):null,importanceLabel:imp?labels[level]:null,dots:imp?level+1:0};});
 const global=denominator[0]?div(numerator,denominator):null,displayed=global?round(global):null;
 const rank=positive=>rows.filter(q=>!q.excluded&&q.w>=3&&(positive?q.s>=7:q.s<=3)).map(q=>({id:q.id,title:q.title,s:q.s,w:q.w,displayed:q.s*10,importanceLabel:labels[q.w],index:q.index,rank:(positive?q.s:10-q.s)*q.w})).sort((a,b)=>b.rank-a.rank||b.w-a.w||a.index-b.index).slice(0,5).map(({index,rank,...q})=>q);
 return {version,profile,mode,global:{score:global?num(global):null,displayed,color:color(displayed)},themes,sources:rank(true),priorities:rank(false),showHelp:mode==='complet'&&rows.some(q=>q.id===profile+'-12.4'&&!q.excluded&&q.s<=3)};
}
