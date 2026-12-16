const KEY='s360.access.v1';
// Les seuls emplacements de données de Satisfaction 360 concernés par une réinitialisation.
const DATA_KEYS=['s360.state.v1','satisfaction360-history-v1','satisfaction360-progress-v1','satisfaction360-legacy-restored-v1'];
const RESET_KEYS=[...DATA_KEYS,'s360.age18','s360.ads.preferences.v1',KEY];
function resetSnapshot(storage){return RESET_KEYS.map(k=>[k,storage.getItem(k)]);}
function containsProtectedData(snapshot){
 for(const [k,v] of snapshot){
  if(!DATA_KEYS.includes(k)||v===null)continue;
  if(k!=='s360.state.v1')return true;
  try{const x=JSON.parse(v);if(!x||x.schema!==1||Object.keys(x).sort().join(',')!=='draft,history,pending,schema'||!Array.isArray(x.history)||x.history.length||x.draft!==null||x.pending!==null)return true;}catch{return true;}
 }
 return false;
}
function resetConfirmed(storage,expected){
 if(expected.some(([k,v])=>storage.getItem(k)!==v))throw Error('Votre espace a changé. Revenez en arrière, puis réessayez.');
 // Conserver le verrou tant que toutes les données protégées n'ont pas été retirées.
 for(const k of RESET_KEYS){if(k===KEY)continue;storage.removeItem(k);}
 if(RESET_KEYS.some(k=>k!==KEY&&storage.getItem(k)!==null))throw Error('Réinitialisation incomplète. Votre espace reste verrouillé.');
 storage.removeItem(KEY);
 if(storage.getItem(KEY)!==null)throw Error('La protection n’a pas pu être réinitialisée.');
}
const enc=new TextEncoder();
export const normalizeRecovery=s=>s.replace(/[\s\p{Pd}\u2212]/gu,'').toUpperCase();
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
export async function verifier(secret,salt){const k=await crypto.subtle.importKey('raw',enc.encode(secret),'PBKDF2',false,['deriveBits']);return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:310000,hash:'SHA-256'},k,256)));}
export async function credentials(pin){if(!/^\d{6}$/.test(pin))throw Error('Choisissez exactement six chiffres.');const recovery=random(6).toUpperCase(),salt=random(16),rs=random(16);return {recovery,record:{salt,rs,pin:await verifier(pin,salt),recovery:await verifier(recovery,rs),fails:0,until:0}};}
export function installAccess(app){
 let locked=true,busy=false,epoch=0,timer=null,delayPage=false;
 const web=!globalThis.Capacitor?.isNativePlatform?.();
 function stopTimer(){if(timer!==null){clearInterval(timer);timer=null;}}
 const panel=document.createElement('section');panel.id='s360-access';const style=document.createElement('link');style.rel='stylesheet';style.href='./acces.css';document.head.append(style);const responsiveStyle=document.createElement('link');responsiveStyle.rel='stylesheet';responsiveStyle.href='./responsive-web.css';document.head.append(responsiveStyle);app.before(panel);
 const read=()=>{const raw=localStorage.getItem(KEY);return raw===null?null:JSON.parse(raw)};
 const save=r=>localStorage.setItem(KEY,JSON.stringify(r));
 function hide(){locked=true;app.style.setProperty('display','none','important');app.inert=true;panel.hidden=false;}
 function unlock(){stopTimer();epoch++;locked=false;panel.replaceChildren();panel.hidden=true;app.style.removeProperty('display');app.inert=false;}
 function node(tag,text){const e=document.createElement(tag);e.textContent=text;if(tag==='p'&&text.length>150)e.classList.add('access-long');(panel.querySelector('.access-card')||panel).append(e);return e;}
 function page(title,body){stopTimer();delayPage=false;epoch++;hide();panel.replaceChildren();const brand=document.createElement('header');const img=document.createElement('img');img.src='./logo-bandeau.png';img.alt='Satisfaction 360';brand.append(img);const tag=document.createElement('p');tag.textContent='Prenez un instant pour vous.';brand.append(tag);panel.append(brand);const card=document.createElement('div');card.className='access-card';panel.append(card);node('h2',title);if(body)node('p',body);const foot=document.createElement('footer');foot.append('Parce que votre vie mérite',document.createElement('br'),'que vous preniez du temps pour elle.');panel.append(foot);}
 function field(label,pin=true){const l=node('label',label),i=document.createElement('input');i.type='password';i.autocomplete='off';i.maxLength=pin?6:40;if(pin){i.inputMode='numeric';i.pattern='[0-9]{6}';i.placeholder='••••••';}else{i.autocapitalize='characters';i.spellcheck=false;}l.append(i);if(!pin){const toggle=document.createElement('button');toggle.type='button';toggle.className='access-secondary access-toggle';toggle.textContent='Afficher le code';toggle.onclick=()=>{i.type=i.type==='password'?'text':'password';toggle.textContent=i.type==='password'?'Afficher le code':'Masquer le code';};l.after(toggle);}return i;}
 function action(label,fn){const b=node('button',label);b.className= /^(Continuer sans|Annuler|Retour|Code personnel oublié|Effacer|Je ne retrouve|Quitter)/.test(label)?'access-secondary':'access-primary';b.type='button';b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;const e=epoch;try{panel.querySelector('.access-error')?.remove();await fn(e)}catch(err){if(e===epoch){const msg=document.createElement('p');msg.className='access-error';msg.setAttribute('role','alert');msg.textContent=err.message||'Action impossible.';b.before(msg);}}finally{busy=false;b.disabled=false;if(locked&&!document.hidden)refreshDelay();}};return b;}
 function refreshDelay(){
 stopTimer();if(!delayPage)return;const r=read();if(!r?.until||r.until<=Date.now()){panel.querySelectorAll('[data-delay-disabled]').forEach(e=>{e.disabled=false;delete e.dataset.delayDisabled;});panel.querySelector('.access-countdown')?.remove();return;}
 const card=panel.querySelector('.access-card');if(!card)return;
 const inputs=Array.from(card.querySelectorAll('input'));const buttons=Array.from(card.querySelectorAll('button.access-primary'));
 inputs.forEach(i=>{i.value='';i.disabled=true;i.dataset.delayDisabled='1';});buttons.forEach(b=>{b.disabled=true;b.dataset.delayDisabled='1';});
 card.querySelectorAll('.access-error,.access-countdown').forEach(e=>e.remove());const msg=document.createElement('p');msg.className='access-error access-countdown';msg.setAttribute('role','status');card.insertBefore(msg,card.querySelector('label')||card.firstChild);
 const tick=()=>{const left=Math.max(0,Math.ceil((r.until-Date.now())/1000));if(left){msg.textContent='Patientez '+left+' secondes.';return;}stopTimer();msg.remove();inputs.forEach(i=>{i.value='';i.disabled=false;delete i.dataset.delayDisabled;});buttons.forEach(b=>{b.disabled=false;delete b.dataset.delayDisabled;});};timer=setInterval(tick,250);tick();msg.scrollIntoView?.({block:"nearest"});
 }
 async function check(value,recovery=false,requestEpoch=epoch){
 const r=read();if(!r||r.disabled)throw Error('Protection indisponible.');if(Date.now()<r.until)throw Error('Patientez '+Math.ceil((r.until-Date.now())/1000)+' secondes.');
 if(r.until){r.fails=0;r.until=0;save(r);}
 if(!value)throw Error(recovery?'Veuillez saisir votre code de secours.':'Veuillez saisir votre code personnel.');
 if(!(recovery?/^[0-9A-F]{12}$/:/^\d{6}$/).test(value)){if(requestEpoch===epoch)panel.querySelectorAll('input').forEach(i=>i.value='');throw Error(recovery?'Le code de secours doit contenir 12 caractères.':'Le code personnel doit contenir 6 chiffres.');}
 const ok=await verifier(value,recovery?r.rs:r.salt)===(recovery?r.recovery:r.pin);
 if(!ok){r.fails=(r.fails||0)+1;r.until=r.fails>=5?Date.now()+60000:0;save(r);if(requestEpoch===epoch)panel.querySelectorAll('input').forEach(i=>i.value='');throw Error(r.until?'Patientez 60 secondes.':recovery?'Code de secours incorrect. Veuillez réessayer.':'Code personnel incorrect. Veuillez réessayer.');}r.fails=0;r.until=0;save(r);
 }
 function setup(existing=false,reason='activation',cancel=show){page(existing?'Choisir un nouveau code':'Votre vie, votre intimité',existing?'Choisissez puis confirmez votre nouveau code personnel à 6 chiffres.':'Satisfaction 360 a été conçue pour respecter votre vie privée.');if(!existing){const privacy=node('p','');privacy.classList.add('access-long');const strong=document.createElement('strong');strong.textContent='Vos réponses, vos résultats et vos bilans vous appartiennent. ';privacy.append(strong,document.createTextNode('Ils sont conservés sur votre appareil et ne sont transmis ni à l’éditeur de l’application ni à un serveur distant.'));node('p','Aucun compte utilisateur n’est nécessaire.');node('p','Pour préserver également votre intimité lorsque votre téléphone est utilisé par une autre personne, nous vous recommandons de protéger votre espace par un code personnel à 6 chiffres.');}const p=field('Choisissez votre code personnel'),q=field('Confirmez votre code');action('Protéger mon espace personnel',async e=>{if(p.value!==q.value)throw Error('Les codes diffèrent.');const c=await credentials(p.value);if(e!==epoch)return;page('Conservez votre code de secours','Si vous oubliez votre code personnel, ce code de secours vous permettra de retrouver l’accès à vos bilans.');node('p','Votre code de secours');node('h2',c.recovery.match(/.{4}/g).join(' – ')).className='access-recovery';node('p','Notez ce code et conservez-le dans un endroit sûr, de préférence en dehors de votre téléphone.');node('p','Si vous perdez vos deux codes, vous ne pourrez plus accéder à vos bilans sans une sauvegarde préalable.');action('J’ai conservé mon code de secours',()=>{save(c.record);page(reason==='modification'?'Code personnel modifié':reason==='recuperation'?'Accès rétabli':'Protection activée','Votre nouveau code personnel et votre nouveau code de secours sont enregistrés. Vos bilans sont conservés.');action('Continuer',unlock);});});if(!existing){node('p','Cette protection est facultative. Sans code personnel, toute personne ayant accès à votre téléphone pourra consulter vos bilans.').className='access-note';node('p','Vous pouvez à tout moment activer ou désactiver la protection de votre espace personnel, ou modifier votre code, depuis les paramètres de l’application. Ces opérations n’entraînent aucune suppression de vos bilans.');action('Continuer sans protection',()=>{save({disabled:true});unlock();});if(cancel===unlock)action('Annuler',unlock);}else action('Annuler',cancel);if(web)action('Retour au site officiel',leave);}
 function leave(){window.location.assign('https://bfaljac.github.io/');}
 function resetChoice(returnTo=recover){
  if(!web)return;
  const expected=resetSnapshot(localStorage),hasData=containsProtectedData(expected);
  page('Vous avez oublié vos deux codes ?',hasData?'Cette opération effacera définitivement les bilans et questionnaires enregistrés sur ce site. Elle ne les déverrouillera pas.':'Vous pouvez réinitialiser vos codes et créer un nouvel espace. Aucun bilan ni questionnaire n’a été détecté dans cet espace.');
  node('p','Si vous disposez d’un fichier de sauvegarde .s360, vous pourrez ensuite restaurer vos bilans avec le mot de passe de cette sauvegarde. Les fichiers de sauvegarde déjà téléchargés et les données d’autres sites, navigateurs ou appareils ne seront pas effacés.');
  action('Retour sans rien effacer',returnTo);
  const erase=action(hasData?'Effacer définitivement et recommencer':'Réinitialiser mes codes et recommencer',()=>{
   hide();
   resetConfirmed(localStorage,expected);
   // Ne jamais réafficher un écran qui aurait été construit avec les anciennes données.
   app.replaceChildren();window.location.reload();
  });
  if(hasData){erase.className='access-secondary';erase.style.color='#a32222';erase.style.borderColor='#a32222';}
  action('Retour au site officiel',leave);
 }
 function recover(){page('Retrouver votre espace','Saisissez le code de secours communiqué lors de l’activation de votre protection. Vous pourrez choisir un nouveau code personnel sans perdre vos bilans.');delayPage=true;const p=field('Code de secours',false);if(web)node('p','Le code de secours contient 12 caractères (lettres A à F et chiffres). Il est différent du mot de passe d’une sauvegarde. Les espaces et tirets sont facultatifs.');action('Réinitialiser mon code personnel',async e=>{await check(normalizeRecovery(p.value),true,e);if(e===epoch)setup(true,'recuperation');});if(web)action('Je ne retrouve aucun de mes deux codes',()=>resetChoice());action('Retour à l’écran de connexion',show);if(web)action('Retour au site officiel',leave);else node('p','Si vous avez perdu les deux codes, vos bilans ne peuvent pas être déverrouillés par cette procédure. Une sauvegarde chiffrée existante reste restaurable avec son mot de passe après réinitialisation de l’application.');refreshDelay();}
 function show(){try{const r=read();if(!r)return setup();if(r.disabled)return unlock();page('Heureux de vous retrouver','Saisissez votre code personnel pour retrouver votre espace en toute confidentialité.');delayPage=true;const p=field('Code personnel');action('Accéder à mon espace',async e=>{await check(p.value,false,e);if(e===epoch)unlock();});action('Code personnel oublié ?',recover);if(web)action('Retour au site officiel',leave);node('p','Vous pouvez modifier ou désactiver votre protection depuis les paramètres après connexion.');refreshDelay();}catch{page('Accès indisponible','La protection ne peut pas être lue. Vos bilans sont conservés.');if(web){action('Je ne retrouve aucun de mes deux codes',()=>resetChoice(show));action('Retour au site officiel',leave);}}}
 function settings(){const r=read();if(!r||r.disabled)return setup(false,'activation',unlock);page('Protection personnelle','Confirmez votre code actuel.');delayPage=true;const p=field('Code actuel');action('Modifier le code',async e=>{await check(p.value,false,e);if(e===epoch)setup(true,'modification',unlock);});action('Désactiver la protection',async e=>{await check(p.value,false,e);if(e===epoch){page('Désactiver la protection ?','Vos bilans seront conservés. Votre code personnel et votre code de secours seront supprimés. Une réactivation nécessitera de nouveaux codes.');action('Confirmer la désactivation',()=>{save({disabled:true});page('Protection désactivée','Vos bilans sont conservés. Toute personne ayant accès à votre téléphone pourra les consulter.');action('Continuer',unlock);});action('Annuler',unlock);}});action('Annuler',unlock);refreshDelay();}
 // La session reste ouverte tant que le document existe.
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&locked)refreshDelay();});
 // Les autres onglets ne doivent pas conserver un écran de l'ancien espace après réinitialisation.
 if(web)window.addEventListener('storage',e=>{if(e.key===KEY&&e.oldValue!==null&&e.newValue===null){hide();app.replaceChildren();window.location.reload();}});
 show();return {settings,lock:show,isProtected:()=>{const r=read();return !!r&&!r.disabled;}};
}
