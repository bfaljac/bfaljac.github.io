import {pdfName,reportDate} from './pdf-mobile.mjs';
import {nativePdf} from './pdf-mobile.mjs';
import {sharePdfFile} from './fichiers.mjs';
import {openPrint} from './pdf.mjs';
let exporting=false;
export async function exportResultPdf(data,record,detail=false,env=globalThis){
 if(!env.Capacitor?.isNativePlatform?.()){const pdf=nativePdf(data,record,detail);const bytes=Uint8Array.from(pdf,c=>c.charCodeAt(0));const blob=new Blob([bytes],{type:'application/pdf'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=pdfName(record,detail);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return true;}
 if(exporting)return false;
 exporting=true;
 try {
 const pdf=nativePdf(data,record,detail);
 const name=pdfName(record,detail);
 if(env.Capacitor.getPlatform?.()==='android'){
  const plugin=env.Capacitor.Plugins?.BackupDocument;
  if(!plugin?.savePdf)throw Error('Enregistrement PDF indisponible dans cette version de Satisfaction 360');
  const result=await plugin.savePdf({name,content:env.btoa(pdf)});
  if(result?.status==='cancelled')return false;
  if(result?.status!=='saved'||result.size!==pdf.length)throw Error('Enregistrement non confirmé');
  const message=(result.location==='selected'?'PDF enregistré à l’emplacement choisi : ':'PDF enregistré dans Téléchargements : ')+(result.name||name);
  if(result.uri && plugin.openPdf && env.confirm?.(message+'\n\nOuvrir le PDF maintenant ?')){
   try{await plugin.openPdf({uri:result.uri});}catch{env.alert?.(result.location==='selected'?'Le PDF est bien enregistré. Ouvrez-le depuis l’emplacement choisi.':'Le PDF est bien enregistré. Ouvrez-le depuis Téléchargements.');}
  }else if(!result.uri || !plugin.openPdf || !env.confirm){env.alert?.(message);}
  return true;
 }
 return await sharePdfFile(pdf,name,env);
 } finally {exporting=false;}
}
