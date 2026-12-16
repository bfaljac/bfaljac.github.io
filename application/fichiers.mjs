// Répertoire réservé aux exports temporaires de cette version.
const prefix='s360-export-';
const active=new Set();
const validDir=/^s360-export-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function cleanupExports(env=globalThis){
 const fs=env.Capacitor?.Plugins?.Filesystem;
 if(!env.Capacitor?.isNativePlatform?.()||!fs?.readdir||!fs?.rmdir)return {removed:0,failed:0};
 let removed=0,failed=0;
 try{
  const {files}=await fs.readdir({path:'',directory:'CACHE'});
  for(const entry of files){
   if(entry.type!=='directory'||!validDir.test(entry.name)||active.has(entry.name))continue;
   try{await fs.rmdir({path:entry.name,directory:'CACHE',recursive:true});removed++;}catch{failed++;}
  }
 }catch{failed++;}
 return {removed,failed};
}
function exportPath(env,name){const dir=prefix+env.crypto.randomUUID();active.add(dir);return {dir,path:dir+'/'+name};}
async function removeExport(fs,dir,path){
 try{if(fs.rmdir)await fs.rmdir({path:dir,directory:'CACHE',recursive:true});else await fs.deleteFile({path,directory:'CACHE'});}
 finally{active.delete(dir);}
}
export function backupName(date=new Date(),legacy=false){
 const pad=(n,w=2)=>String(n).padStart(w,'0');
 return `Satisfaction360-${legacy?'V24-':''}${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}-${pad(date.getHours())}h${pad(date.getMinutes())}m${pad(date.getSeconds())}s-${pad(date.getMilliseconds(),3)}.s360`;
}
// Partage des sauvegardes chiffrées uniquement. Aucun accès réseau.
export async function saveBackupFile(content,name,env=globalThis){
 if(typeof content!=='string'||!/^Satisfaction360-(?:V24-)?\d{4}-\d{2}-\d{2}(?:-\d{2}h\d{2}m\d{2}s-\d{3})?\.s360$/.test(name))throw Error('Fichier invalide');
 const cap=env.Capacitor;
 if(cap?.isNativePlatform?.()){
  const fs=cap.Plugins?.Filesystem,share=cap.Plugins?.Share;
  if(!fs?.writeFile||!fs?.deleteFile||!share?.share)throw Error('Partage natif indisponible');
  const {dir,path}=exportPath(env,name);
  try{
   const {uri}=await fs.writeFile({path,data:content,directory:'CACHE',encoding:'utf8',recursive:true});
   if(!uri)throw Error('Fichier temporaire indisponible');
   await share.share({title:'Sauvegarde chiffrée SATISFACTION 360',files:[uri]});
  }finally{await removeExport(fs,dir,path).catch(()=>{throw Error('Le fichier temporaire n’a pas pu être supprimé.');});}
  return;
 }
 const url=env.URL.createObjectURL(new env.Blob([content],{type:'application/json'}));
 try{const a=env.document.createElement('a');a.href=url;a.download=name;a.click();}
 finally{env.setTimeout(()=>env.URL.revokeObjectURL(url),1000);}
}

export async function sharePdfFile(pdf,name,env=globalThis){
 if(!/^Satisfaction360-(bilan|reponses)-\d{4}-\d{2}-\d{2}\.pdf$/.test(name)||!pdf.startsWith('%PDF-'))throw Error('PDF invalide');
 const fs=env.Capacitor?.Plugins?.Filesystem,share=env.Capacitor?.Plugins?.Share;
 if(!fs?.writeFile||!fs?.deleteFile||!share?.share)throw Error('Partage natif indisponible');
 const {dir,path}=exportPath(env,name);
 try{const {uri}=await fs.writeFile({path,data:env.btoa(pdf),directory:'CACHE',recursive:true});if(!uri)throw Error('Fichier temporaire indisponible');await share.share({title:'SATISFACTION 360',files:[uri]});}
 finally{await removeExport(fs,dir,path).catch(()=>{throw Error('Le fichier temporaire n’a pas pu être supprimé.');});}
}

// Enregistrement Android par le sélecteur système, sans permission de stockage globale.
export async function writeBackupFile(content,name,env=globalThis){
 if(typeof content!=='string'||!/^Satisfaction360-(?:V24-)?\d{4}-\d{2}-\d{2}(?:-\d{2}h\d{2}m\d{2}s-\d{3})?\.s360$/.test(name))throw Error('Fichier invalide');
 const cap=env.Capacitor;
 if(!cap?.isNativePlatform?.()||cap.getPlatform?.()!=='android')throw Error('Enregistrement direct Android indisponible');
 const plugin=cap.Plugins?.BackupDocument;
 if(!plugin?.save)throw Error('Sélecteur de fichiers indisponible');
 const result=await plugin.save({content,name});
 if(result?.status==='cancelled')return false;
 if(result?.status!=='saved')throw Error('Réponse inattendue du sélecteur');
 return true;
}
