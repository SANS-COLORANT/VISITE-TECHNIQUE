/**
 * Copy an already validated encrypted ZIP into a newly created Android SAF
 * document. Native streaming handles large archives; never base64 the ZIP.
 * Cancellation retains the private archive. Only this newly created document
 * may be removed on a copy or verification failure.
 */
export async function enregistrerArchiveDansDossier({archive,fileSystem,copy}) {
  const saf=fileSystem?.StorageAccessFramework;
  if(!saf?.requestDirectoryPermissionsAsync || !saf?.createFileAsync || typeof copy!=='function')
    throw Error('Enregistrement dans les fichiers Android indisponible.');
  const filename=String(archive||'').split('/').pop();
  if(!/^METRA_Chiffre_[0-9TZ-]+\.zip$/.test(filename||''))
    throw Error('Nom de sauvegarde chiffrée invalide.');
  const source=await fileSystem.getInfoAsync(archive,{size:true});
  if(!source?.exists || !Number.isSafeInteger(Number(source.size)) || Number(source.size)<=0)
    throw Error('Archive privée de sauvegarde introuvable ou vide.');
  let initialUri;
  try { initialUri=saf.getUriForDirectoryInRoot?.('Documents'); } catch {}
  const permission=await saf.requestDirectoryPermissionsAsync(initialUri);
  if(!permission?.granted || !permission.directoryUri) return {cancelled:true,savedExternal:false};
  const destination=await saf.createFileAsync(permission.directoryUri,filename,'application/zip');
  try{
    if(!String(destination||'').startsWith('content://'))throw Error('Destination Android invalide.');
    const written=await copy(archive,destination);
    if(Number(written)!==Number(source.size))throw Error('Taille de la copie ZIP incorrecte.');
    return {cancelled:false,savedExternal:true,destination,bytes:Number(written),nom:filename};
  }catch(error){
    let cleaned=false;
    try{if(destination){await fileSystem.deleteAsync(destination,{idempotent:true});cleaned=true;}}catch{}
    throw Error('Enregistrement de la sauvegarde interrompu. La copie privée chiffrée reste disponible.'+
      (cleaned?' Le nouveau fichier incomplet a été supprimé.':' Vérifie le dossier choisi et supprime uniquement le nouveau fichier incomplet.'));
  }
}
