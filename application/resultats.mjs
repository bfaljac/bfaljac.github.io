// Surface colorée proportionnelle au score, commune aux trois rendus.
export function wheelRadius(radius,score){return score===null?radius:radius*Math.sqrt(score/100);}
export function wheelBackground(score){return score===0?'#FCE2E5':'#EDF1F5';}
export function wheelMarkup(themes){
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pt=(r,a)=>`${(400+r*Math.cos(a)).toFixed(3)} ${(300+r*Math.sin(a)).toFixed(3)}`;
 let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img" aria-label="Roue des douze dimensions">';
 for(const [i,t] of themes.entries()) {const a=-Math.PI/2+i*Math.PI/6,b=a+Math.PI/6,m=(a+b)/2;const sector=r=>`M 400 300 L ${pt(r,a)} A ${r} ${r} 0 0 1 ${pt(r,b)} Z`;const right=Math.cos(m)>0, x=right?615:185, y=55+(right?i:11-i)*98;const words=t.label.split(' '),lines=[];let line='';for(const word of words){if(line&&(line+' '+word).length>23){lines.push(line);line=word}else line+=(line?' ':'')+word;}if(line)lines.push(line);const score=t.displayed===null?'Non évaluée':t.displayed+' %';out+=`<g><title>${esc(t.label)} : ${score}</title><path d="${sector(170)}" fill="${wheelBackground(t.displayed)}" stroke="white"/>${t.displayed===0?'':`<path d="${sector(wheelRadius(170,t.displayed))}" fill="${t.color}" stroke="white"/>`}<polyline points="${pt(170,m).replace(' ',',')} ${right?590:210},${y} ${right?608:192},${y}" fill="none" stroke="#A5B5C7"/><text x="${x}" y="${y-8}" text-anchor="${right?'start':'end'}" font-size="14" font-weight="bold" fill="#173B60">${lines.map((l,j)=>`<tspan x="${x}" dy="${j?16:0}">${esc(l)}</tspan>`).join('')}<tspan x="${x}" dy="18" fill="${t.displayed===null?'#596573':t.displayed<=32?'#B51E32':t.displayed<=66?'#875800':'#237B16'}">${score}</tspan></text></g>`;}
 return out+'</svg>';
}
export function interpretation(g,youth){if(g.displayed===null)return youth?'Tu n’as accordé d’importance à aucun des critères pris en compte dans ton bilan. Il n’est donc pas possible de calculer ton niveau de satisfaction de vie. Tu peux revoir tes réponses si tu le souhaites.':'Vous n’avez accordé d’importance à aucun des critères pris en compte dans votre bilan. Il n’est donc pas possible de calculer votre niveau de satisfaction de vie. Vous pouvez revoir vos réponses si vous le souhaitez.';
 const i=g.displayed<=32?0:g.displayed<=66?1:2;return (youth?['Tu es assez insatisfait(e) de ta vie. Identifie les sources de ton insatisfaction et réfléchis aux actions qui pourraient améliorer ta situation.','Tu es moyennement satisfait(e) de ta vie. Identifie les aspects de ta vie qui mériteraient davantage ton attention.','Tu es assez satisfait(e) de ta vie. Prends conscience de ce qui contribue à ta satisfaction et veille à le préserver.']:['Vous êtes assez insatisfait(e) de votre vie. Identifiez les sources de votre insatisfaction et réfléchissez aux actions qui pourraient améliorer votre situation.','Vous êtes moyennement satisfait(e) de votre vie. Identifiez les aspects de votre vie qui mériteraient davantage votre attention.','Vous êtes assez satisfait(e) de votre vie. Prenez conscience de ce qui contribue à votre satisfaction et veillez à le préserver.'])[i];}

// Compact wheel: numbered sectors retain full accessible labels and scores.
export function compactWheelMarkup(themes){
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pt=(r,a)=>`${(180+r*Math.cos(a)).toFixed(2)} ${(180+r*Math.sin(a)).toFixed(2)}`;
 let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" role="img" aria-label="Roue des douze dimensions numérotées">';
 for(const [i,t] of themes.entries()){
  const a=-Math.PI/2+i*Math.PI/6,b=a+Math.PI/6,m=(a+b)/2;
  const sector=r=>`M 180 180 L ${pt(r,a)} A ${r} ${r} 0 0 1 ${pt(r,b)} Z`;
  const score=t.displayed===null?'N/E':t.displayed+' %';
  const [x,y]=pt(150,m).split(' ');
  out+=`<g><title>${i+1}. ${esc(t.label)} : ${score}</title><path d="${sector(117)}" fill="${wheelBackground(t.displayed)}" stroke="#B9D2DD" stroke-width="0.7"/>${t.displayed===0?'':`<path d="${sector(wheelRadius(117,t.displayed))}" fill="${t.color}" stroke="white" stroke-width="1.5"/>`}<text x="${x}" y="${Number(y)-4}" text-anchor="middle" font-size="11" fill="#173B60">${i+1}</text><text x="${x}" y="${Number(y)+10}" text-anchor="middle" font-size="12" font-weight="bold" fill="${t.displayed===null?'#596573':t.displayed<=32?'#B51E32':t.displayed<=66?'#875800':'#237B16'}">${score}</text></g>`;
 }
 for(const r of [25,50,75,100].map(n=>wheelRadius(117,n)))out+=`<circle cx="180" cy="180" r="${r}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width=".8"/>`;
 return out+'</svg>';
}

// Classement sur le score non arrondi ; dimensions non évaluées en dernier.
export function rankThemesBySatisfaction(themes){
 return [...themes].sort((a,b)=>(a.score??Infinity)-(b.score??Infinity)||a.theme-b.theme);
}
