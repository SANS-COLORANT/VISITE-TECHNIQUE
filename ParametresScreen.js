/** Écran Paramètres — réserves + catalogue matériel + sécurité des données. */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, BackHandler, FlatList, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { MetraSpinner as ActivityIndicator } from './MetraSpinner.js';
import { COLORS, styles, CIBLE_MIN } from './styles.js';
import { METRA_PLAY_SECURE_BUILD } from './playSecurityRuntime.generated.js';
import { FONTS } from './styles.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listerBibliothequeReserves, ajouterReserveBiblio, modifierReserveBiblio, supprimerReserveBiblio } from './db.js';

import { ensureEquipmentCatalogReady } from './database/index.js';


import { ButtonGlow } from './ButtonGlow.js';

import { getPrefSync, setPrefSync, PREFS } from './uiPrefs.js';
import { EmptyIcon } from './EmptyState.js';

// Charger les modules lourds uniquement lors de l'ouverture de leur onglet.
function EquipmentCatalogueBrowser(props) {
  const Component = require('./EquipmentCatalogueBrowser.js').EquipmentCatalogueBrowser;
  return <Component {...props} />;
}
function TrameLibraryPanel(props) {
  const Component = require('./TrameLibraryPanel.js').TrameLibraryPanel;
  return <Component {...props} />;
}
function CategorieCritereSelector(props) {
  const Component = require('./GenericFields.js').CategorieCritereSelector;
  return <Component {...props} />;
}
const backup = () => require('./databaseBackup.js');
const exporterSauvegardeBase = (...args) => backup().exporterSauvegardeBase(...args);
const exporterSauvegardeComplete = (...args) => backup().exporterSauvegardeComplete(...args);
const partagerDerniereSauvegarde = (...args) => backup().partagerDerniereSauvegarde(...args);
const enregistrerDerniereSauvegarde = (...args) => backup().enregistrerDerniereSauvegarde(...args);
const motDePasseSauvegardeMemorise = (...args) => backup().motDePasseSauvegardeMemorise(...args);
const oublierMotDePasseSauvegarde = (...args) => backup().oublierMotDePasseSauvegarde(...args);
const choisirEtRestaurerSauvegardeComplete = (...args) => backup().choisirEtRestaurerSauvegardeComplete(...args);
const choisirDossierSauvegardeAuto = (...args) => backup().choisirDossierSauvegardeAuto(...args);
const desactiverSauvegardeAuto = (...args) => backup().desactiverSauvegardeAuto(...args);
const etatSauvegardeAuto = (...args) => backup().etatSauvegardeAuto(...args);
const sauvegardeAutoSiNecessaire = (...args) => backup().sauvegardeAutoSiNecessaire(...args);
const diagnostiquerStockageLocal = (...args) => require('./storageHealth.js').diagnostiquerStockageLocal(...args);
const exporterSupportDump = (...args) => require('./supportDump.js').exporterSupportDump(...args);
const reloadAppAsync = (...args) => require('expo').reloadAppAsync(...args);

const CATEGORIES_EQUIPEMENT=['Adoucisseur','Armoire électrique','Ballon ECS','Chaudière','Circulateur','Coffret gaz','Compteur','Désemboueur','Détendeur','Échangeur','Extincteur','Filtre','Manomètre','Pompe','Robinetterie','Soupape','Vanne',"Vase d'expansion"];
const MARQUES_EQUIPEMENT=['De Dietrich','Viessmann','Grundfos','Wilo','Saunier Duval','Atlantic','Frisquet','Chappée','Chaffoteaux','Elm Leblanc','Bosch','Vaillant','Fernox','Alfa Laval'];

function ParametresScreen({topContent=null}={}){
  const[onglet,setOnglet]=useState('reserves');
  const[cataloguePret,setCataloguePret]=useState(false);
  const[catalogueErreur,setCatalogueErreur]=useState(null);

  useEffect(()=>{
    if(onglet!=='equipements'||cataloguePret)return;
    let actif=true;
    setCatalogueErreur(null);
    ensureEquipmentCatalogReady()
      .then(()=>{if(actif)setCataloguePret(true);})
      .catch((e)=>{if(actif)setCatalogueErreur(String(e.message||e));});
    return()=>{actif=false;};
  },[onglet,cataloguePret]);

  const tabs=<View style={styles.paramTabs}>
      <TouchableOpacity style={[styles.paramTab,onglet==='reserves'&&styles.paramTabActive]} onPress={()=>setOnglet('reserves')}><Text style={[styles.paramTabText,onglet==='reserves'&&styles.paramTabTextActive]}>Réserves</Text></TouchableOpacity>
      <TouchableOpacity style={[styles.paramTab,onglet==='equipements'&&styles.paramTabActive]} onPress={()=>setOnglet('equipements')}><Text style={[styles.paramTabText,onglet==='equipements'&&styles.paramTabTextActive]}>Équipements</Text></TouchableOpacity>
      <TouchableOpacity style={[styles.paramTab,onglet==='trames'&&styles.paramTabActive]} onPress={()=>setOnglet('trames')}><Text style={[styles.paramTabText,onglet==='trames'&&styles.paramTabTextActive]}>Trames</Text></TouchableOpacity>
      <TouchableOpacity style={[styles.paramTab,onglet==='donnees'&&styles.paramTabActive]} onPress={()=>setOnglet('donnees')}><Text style={[styles.paramTabText,onglet==='donnees'&&styles.paramTabTextActive]}>Données</Text></TouchableOpacity>
  </View>;
  const equipmentHeader=<>{topContent}{tabs}</>;
  const contenuEquipements=cataloguePret
    ?<EquipmentCatalogueBrowser header={equipmentHeader}/>
    :<View style={{flex:1,alignItems:'center',justifyContent:'center',padding:28}}>
      {catalogueErreur?
        <>
          <Text style={{fontSize:16,fontFamily: FONTS.bold,color:COLORS.text}}>Catalogue indisponible</Text>
          <Text style={{marginTop:8,color:COLORS.muted,textAlign:'center'}}>{catalogueErreur}</Text>
          <TouchableOpacity style={[styles.btnPrimary,{marginTop:16}]} onPress={()=>{setCatalogueErreur(null);setCataloguePret(false);setOnglet('reserves');setTimeout(()=>setOnglet('equipements'),0);}}><ButtonGlow /><Text style={styles.btnPrimaryText}>Réessayer</Text></TouchableOpacity>
        </>
        :<>
          <ActivityIndicator size="large" color={COLORS.orange}/>
          <Text style={{marginTop:12,fontFamily: FONTS.bold,color:COLORS.text}}>Préparation du catalogue…</Text>
          <Text style={{marginTop:5,color:COLORS.muted,textAlign:'center'}}>Cette étape est surtout visible au premier lancement. Les ouvertures suivantes utilisent la base déjà enrichie.</Text>
        </>}
    </View>;

  return <View style={{flex:1,minHeight:0,backgroundColor:'transparent'}}>
    {onglet!=='equipements'||!cataloguePret?<>{topContent}{tabs}</>:null}
    {onglet==='trames'?<TrameLibraryPanel/>:onglet==='reserves'?<BibliothequeReserves/>:onglet==='equipements'?contenuEquipements:<GestionDonnees/>}
  </View>;
}

function BoutonDonnees({label,onPress,disabled=false,secondaire=false,danger=false}){
  const base=secondaire?styles.btnSecondary:styles.btnPrimary;
  return <TouchableOpacity
    style={[base,{flex:0,marginTop:10,alignSelf:'stretch',alignItems:'center'},disabled&&{opacity:.5},danger&&{backgroundColor:'#FFF1F0',borderWidth:1,borderColor:'#F5B7B1'}]}
    disabled={disabled}
    onPress={onPress}
  >
    {!secondaire&&!danger?<ButtonGlow/>:null}
    <Text style={danger?{color:'#A61B1B',fontFamily:FONTS.bodyBold}:(secondaire?styles.btnSecondaryText:styles.btnPrimaryText)}>{label}</Text>
  </TouchableOpacity>;
}

function ReglageBascule({titre,description,actif,onChange}){
  return <TouchableOpacity accessibilityRole="switch" accessibilityState={{checked:actif}} activeOpacity={0.85} onPress={()=>onChange(!actif)} style={[styles.card,{flexDirection:'row',alignItems:'center',gap:12}]}>
    <View style={{flex:1}}>
      <Text style={styles.cardTitle}>{titre}</Text>
      <Text style={[styles.cardSub,{marginTop:4}]}>{description}</Text>
    </View>
    <View style={{width:50,height:30,borderRadius:15,padding:3,backgroundColor:actif?COLORS.orange:'#D6D1C6',alignItems:actif?'flex-end':'flex-start'}}>
      <View style={{width:24,height:24,borderRadius:12,backgroundColor:COLORS.white}}/>
    </View>
  </TouchableOpacity>;
}

function dateCourte(iso){
  if(!iso)return null;
  const d=new Date(iso);if(Number.isNaN(d.getTime()))return null;
  return d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})+' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
}

function GestionDonnees(){
  const { bottom: backupBottomInset } = useSafeAreaInsets();
  const [backupMode, setBackupMode] = useState(null);
  const [backupPassword, setBackupPassword] = useState('');
  const [backupPasswordConfirm, setBackupPasswordConfirm] = useState('');
  const [backupLegacy, setBackupLegacy] = useState(false);
  const [backupPartial, setBackupPartial] = useState(false);
  const [backupRemember, setBackupRemember] = useState(false);
  const [backupRemembered, setBackupRemembered] = useState(false);
  const [backupUseRemembered, setBackupUseRemembered] = useState(false);
  const [backupShowPassword, setBackupShowPassword] = useState(false);
  useEffect(()=>{
    if(!METRA_PLAY_SECURE_BUILD)return;
    let active=true;
    motDePasseSauvegardeMemorise().then(v=>{if(active)setBackupRemembered(v);}).catch(()=>{});
    return()=>{active=false;};
  },[]);
  const resetBackupForm=()=>{
    setBackupPassword('');setBackupPasswordConfirm('');setBackupLegacy(false);setBackupPartial(false);
    setBackupRemember(false);setBackupUseRemembered(false);setBackupShowPassword(false);
  };
  const ouvrirSauvegarde = (mode) => {
    if(action)return;
    resetBackupForm();
    if(mode==='export'&&backupRemembered){
      sauvegarderComplet({utiliserMotDePasseMemorise:true,destination:'local'});
      return;
    }
    setBackupMode(mode);
  };
  const fermerSauvegarde = () => {
    if (action) return;
    setBackupMode(null);resetBackupForm();
  };
  const[pleinSoleil,setPleinSoleil]=useState(()=>getPrefSync(PREFS.pleinSoleil,'0')==='1');
  const[ongletsEnBas,setOngletsEnBas]=useState(()=>getPrefSync(PREFS.ongletsEnBas,'0')==='1');
  const[auto,setAuto]=useState(()=>etatSauvegardeAuto());
  const basculerPleinSoleil=(v)=>{
    setPleinSoleil(v);setPrefSync(PREFS.pleinSoleil,v?'1':'0');
    Alert.alert('Plein soleil',v?'Contraste renforcé activé. L’application redémarre pour l’appliquer partout.':'Retour à l’affichage normal. L’application redémarre.',[{text:'Plus tard',style:'cancel'},{text:'Redémarrer',onPress:()=>{reloadAppAsync().catch(()=>{});}}]);
  };
  const basculerOnglets=(v)=>{setOngletsEnBas(v);setPrefSync(PREFS.ongletsEnBas,v?'1':'0');};
  const[action,setAction]=useState(null);
  const[diagnostic,setDiagnostic]=useState(null);
  const[supportVisible,setSupportVisible]=useState(false);

  const executer=async(nom,fn)=>{
    if(action)return;
    setAction(nom);
    try{return await fn();}
    finally{setAction(null);}
  };

  const sauvegarderBase=()=>executer('base',async()=>{
    try{await exporterSauvegardeBase();}
    catch(e){Alert.alert('Sauvegarde impossible',String(e.message||e));}
  });

  const sauvegarderComplet=(options={})=>executer('complete',async()=>{
    try{
      const r=await exporterSauvegardeComplete(options);
      if(!r)return;
      if(r.encryption){
        setBackupRemembered(await motDePasseSauvegardeMemorise());
        const counts=`${r.manifeste?.counts?.visites||0} visite(s), ${r.manifeste?.counts?.photos||0} photo(s).`;
        const note=r.rememberFailed?'\nLe mot de passe n’a pas pu être mémorisé. Conserve-le séparément.':'';
        if(r.savedExternal)Alert.alert('Sauvegarde enregistrée',r.nom+'\n'+counts+'\nLe ZIP chiffré a été copié et vérifié dans le dossier choisi.'+note);
        else Alert.alert('Archive chiffrée conservée dans METRA',counts+'\nAucun fichier externe n’a été confirmé. Tu peux enregistrer la dernière sauvegarde sans la recréer.'+note);
      }else Alert.alert('Partage de sauvegarde ouvert',`Archive ZIP créée pour ${r.manifeste?.counts?.visites||0} visite(s) et ${r.manifeste?.counts?.photos||0} photo(s). Vérifie que le ZIP est bien enregistré.`);
    }catch(e){
      if(METRA_PLAY_SECURE_BUILD)setBackupRemembered(await motDePasseSauvegardeMemorise());
      Alert.alert('Sauvegarde complète impossible',String(e.message||e));
    }
  });

  const repartagerSauvegarde=()=>executer('reshare',async()=>{
    try{await partagerDerniereSauvegarde();}
    catch(e){Alert.alert('Partage impossible',String(e?.message||e));}
  });

  const enregistrerSauvegardeExistante=()=>executer('save-last',async()=>{
    try{
      const r=await enregistrerDerniereSauvegarde();
      if(r?.savedExternal)Alert.alert('Sauvegarde enregistrée',r.nom+'\nCopie ZIP vérifiée dans le dossier choisi.');
    }catch(e){Alert.alert('Enregistrement impossible',String(e?.message||e));}
  });
  const oublierSauvegardeMotDePasse=()=>Alert.alert('Oublier le mot de passe mémorisé ?',
    'Les archives déjà créées restent chiffrées avec leur mot de passe initial. Garde-le séparément pour pouvoir les restaurer.',
    [{text:'Annuler',style:'cancel'},{text:'Oublier',style:'destructive',onPress:()=>executer('forget-password',async()=>{
      try{await oublierMotDePasseSauvegarde();setBackupRemembered(false);}
      catch{Alert.alert('Action impossible','Le mot de passe n’a pas pu être oublié. Réessaie.');}
    })}]);

  const lancerRestauration=(options={})=>executer('restore',async()=>{
    try{
      const resultat=await choisirEtRestaurerSauvegardeComplete(options);
      if(!resultat)return;
      Alert.alert(
        resultat.partial?'Restauration partielle terminée':'Restauration terminée',
        `Visites : ${resultat.manifeste?.counts?.visites??'?'}. Photos référencées : ${resultat.manifeste?.counts?.photos??'?'}.` +
        (resultat.partial?`\n${resultat.mediaReport.missingMedia} référence(s) média manquante(s), dont ${resultat.mediaReport.missingVisitPhotos} photo(s) de visite. Les lignes sont conservées; les fichiers absents ne peuvent pas être recréés.`:'\nLa sauvegarde a été restaurée et contrôlée.') +
        (resultat.legacyLimited?`\nAncien ZIP : les médias historiques Intranet/Missions hors des photos de visite ne sont pas garantis (${resultat.mediaReport?.unarchivedMedia??0} référence(s)).`:'') +
        '\nL’application va se fermer pour recharger les données.',
        [{text:'Fermer l’application',onPress:()=>BackHandler.exitApp()}],
        {cancelable:false}
      );
    }catch(e){
      // Le ZIP peut être rejeté avant toute écriture. Dans ce cas, forcer
      // une fermeture fait croire à tort qu'une restauration a commencé.
      const sqlitePotentiellementModifie = Boolean(e?.restoreTouchedDatabase);
      Alert.alert(
        'Restauration impossible',
        String(e?.message || e) + (sqlitePotentiellementModifie
          ? '\n\nUne écriture a été tentée : ferme puis relance METRA avant toute nouvelle opération.'
          : '\n\nAucune restauration des données locales n’a été commencée.'),
        sqlitePotentiellementModifie
          ? [{text:'Fermer l’application',onPress:()=>BackHandler.exitApp()}]
          : [{text:'Compris'}],
        {cancelable:!sqlitePotentiellementModifie}
      );
    }
  });

  const demanderRestauration=(options={})=>Alert.alert(
    'Restaurer une sauvegarde complète ?',
    'Les données actuellement présentes sur cette tablette seront remplacées par le contenu de l’archive sélectionnée. Une copie de sécurité privée, vérifiée et récupérable au redémarrage est créée automatiquement pendant l’opération.',
    [
      {text:'Annuler',style:'cancel'},
      {text:'Choisir une sauvegarde',style:'destructive',onPress:()=>lancerRestauration(options)},
    ]
  );

  const diagnostiquer=()=>executer('diagnostic',async()=>{
    try{
      const d=await diagnostiquerStockageLocal();
      setDiagnostic(d);
    }catch(e){Alert.alert('Diagnostic impossible',String(e.message||e));}
  });

  const deverrouillerSupport=()=>{
    if(supportVisible)return;
    setSupportVisible(true);
    Alert.alert('Support METRA activé','Le bouton de DUMP technique est disponible pour cette session dans Paramètres > Données.');
  };

  const lancerDump=()=>executer('dump',async()=>{
    try{
      await exporterSupportDump();
    }catch(e){Alert.alert('DUMP impossible',String(e.message||e));}
  });

  const demanderDump=()=>Alert.alert(
    'Exporter un DUMP support ?',
    'Le fichier contient les liaisons Client/Site/Local Intranet, les trames et critères reçus, les données des visites liées et les erreurs d’envoi. Il ne contient ni photo, ni fichier SQLite, ni jeton de connexion, mot de passe ou clé DPoP. Les données techniques et noms de clients/sites restent des données métier : partage-le uniquement avec le support METRA.',
    [
      {text:'Annuler',style:'cancel'},
      {text:'Exporter le DUMP',onPress:lancerDump},
    ]
  );

  const configurerAuto=()=>executer('auto',async()=>{
    try{const r=await choisirDossierSauvegardeAuto();setAuto(etatSauvegardeAuto());if(r)Alert.alert('Sauvegarde automatique activée','Une copie de la base est faite chaque jour dans ce dossier (7 dernières conservées). Elle reste sur le téléphone même si l’application est désinstallée.');}
    catch(e){setAuto(etatSauvegardeAuto());Alert.alert('Sauvegarde automatique impossible',String(e.message||e));}
  });
  const sauverMaintenant=()=>executer('auto',async()=>{
    try{await sauvegardeAutoSiNecessaire({force:true});setAuto(etatSauvegardeAuto());Alert.alert('Sauvegarde faite','Copie du jour enregistrée.');}
    catch(e){Alert.alert('Sauvegarde impossible',String(e.message||e));}
  });
  const couperAuto=()=>Alert.alert('Désactiver la sauvegarde automatique ?','Les copies déjà faites restent dans le dossier.',[{text:'Annuler',style:'cancel'},{text:'Désactiver',style:'destructive',onPress:()=>{desactiverSauvegardeAuto();setAuto(etatSauvegardeAuto());}}]);

  const occupe=!!action;
  // Cartes « données » en colonne : texte en haut, boutons pleine largeur dessous
  // (styles.card est une ligne, qui écrasait le texte entre deux boutons géants).
  const dataCard={flexDirection:'column',alignItems:'stretch',justifyContent:'flex-start',gap:0};
  return <ScrollView contentContainerStyle={styles.content}>
    <Text style={styles.sectionLabel}>Affichage terrain</Text>
    <ReglageBascule titre="Plein soleil" description="Textes plus foncés, fonds plus opaques, grands caractères Android autorisés. Pour l’extérieur ou une chaufferie mal éclairée." actif={pleinSoleil} onChange={basculerPleinSoleil}/>
    <ReglageBascule titre="Onglets en bas (une main)" description="Dans une visite, les onglets passent au-dessus de la barre d’actions, à portée de pouce. Glisser à gauche ou à droite change d’onglet." actif={ongletsEnBas} onChange={basculerOnglets}/>

    <Text style={[styles.sectionLabel,{marginTop:18}]}>Sauvegardes</Text>
    {METRA_PLAY_SECURE_BUILD ? (<>
      <View style={[styles.card,dataCard]}>
        <Text style={styles.cardTitle}>Sauvegarde complète chiffrée</Text>
        <Text style={[styles.cardSub,{marginTop:7,lineHeight:19}]}>
          Exporte les visites, la base SQLite, les photos de visites et les médias/documents des Missions en archive ZIP AES-256.
          Enregistre le ZIP dans un dossier de ton choix sur l’appareil. Tu peux ensuite le partager ou le copier vers un ordinateur.
        </Text>
        <Text style={[styles.cardSub,{marginTop:9,lineHeight:19}]}>
          {backupRemembered?'Mot de passe mémorisé dans le stockage sécurisé Android. Les prochains exports ne demandent plus de saisie.':'Choisis un mot de passe de 16 caractères minimum. Tu peux le mémoriser sur cet appareil pour les prochains exports.'}
          {' '}Conserve-le aussi séparément : sans lui, une restauration après désinstallation ou sur un autre appareil est impossible.
        </Text>
        <BoutonDonnees label={action==='complete'?'Sauvegarde…':'Enregistrer une sauvegarde sur l’appareil'} disabled={occupe} onPress={()=>ouvrirSauvegarde('export')}/>
        <BoutonDonnees label={action==='save-last'?'Enregistrement…':'Enregistrer la dernière sauvegarde'} disabled={occupe} secondaire onPress={enregistrerSauvegardeExistante}/>
        <BoutonDonnees label={action==='reshare'?'Partage…':'Partager la dernière sauvegarde'} disabled={occupe} secondaire onPress={repartagerSauvegarde}/>
        {backupRemembered?<BoutonDonnees label="Oublier le mot de passe mémorisé" disabled={occupe} secondaire onPress={oublierSauvegardeMotDePasse}/>:null}
        <BoutonDonnees label={action==='restore'?'Restauration…':'Restaurer une sauvegarde ZIP'} disabled={occupe} secondaire onPress={()=>ouvrirSauvegarde('restore')}/>
        <Text style={[styles.cardSub,{marginTop:9,lineHeight:19}]}>
          Une copie privée reste dans METRA pour être enregistrée ou partagée ultérieurement. Choisis un dossier Android hors de METRA pour conserver le ZIP même après désinstallation, et garde aussi une copie sur un autre appareil.
        </Text>
        <Text style={[styles.cardSub,{marginTop:10,lineHeight:19,color:COLORS.red}]}>
          Les sauvegardes automatiques non chiffrées restent désactivées. Une archive existante créée avec l'ancien APK
          peut être importée après confirmation explicite. Ne désinstalle pas METRA avant d'avoir vérifié ta sauvegarde.
        </Text>
      </View>
      <Modal visible={!!backupMode} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent
        onRequestClose={fermerSauvegarde}>
        <View style={[styles.modalOverlay,{paddingBottom:Math.max(16,backupBottomInset+16)}]}>
          <View style={[styles.modalSheet,{maxHeight:'88%'}]}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>{backupMode==='export'?'Protéger la sauvegarde':'Restaurer une sauvegarde'}</Text>
              <Text style={[styles.cardSub,{marginTop:8,lineHeight:19}]}>
                {backupMode==='export'
                  ? 'Choisis un mot de passe fort et confirme-le une fois. Tu peux ensuite le mémoriser dans le coffre sécurisé Android. Garde-le aussi séparément du ZIP.'
                  : 'Entre le mot de passe de l’archive chiffrée. Pour une ancienne archive ZIP non chiffrée, active l’option ci-dessous.'}
              </Text>
              {backupMode==='restore'&&backupRemembered?<TouchableOpacity accessibilityRole="checkbox"
                accessibilityState={{checked:backupUseRemembered}} onPress={()=>setBackupUseRemembered(v=>!v)}
                style={{ minHeight: CIBLE_MIN, flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12}}>
                <Text style={{fontSize:20,color:COLORS.orange}}>{backupUseRemembered?'☑':'☐'}</Text>
                <Text style={[styles.cardSub,{flex:1}]}>Utiliser le mot de passe mémorisé sur cet appareil</Text>
              </TouchableOpacity>:null}
              {!(backupMode==='restore'&&backupUseRemembered)?<>
                <Text style={[styles.fieldLabel,{marginTop:14}]}>Mot de passe {backupMode==='export'?'(16 caractères minimum)':''}</Text>
                <TextInput style={styles.input} value={backupPassword} onChangeText={setBackupPassword}
                  secureTextEntry={!backupShowPassword} autoCapitalize="none" autoCorrect={false} textContentType="password"
                  placeholder="Mot de passe de la sauvegarde" accessibilityLabel="Mot de passe sauvegarde"/>
                <TouchableOpacity onPress={()=>setBackupShowPassword(v=>!v)} accessibilityRole="button" style={{ minHeight: CIBLE_MIN, justifyContent: 'center', paddingVertical:8}}>
                  <Text style={{color:COLORS.orange,fontFamily:FONTS.bodyBold}}>{backupShowPassword?'Masquer le mot de passe':'Afficher le mot de passe'}</Text>
                </TouchableOpacity>
              </>:null}
              {backupMode==='export'?<>
                <Text style={[styles.fieldLabel,{marginTop:12}]}>Confirmer le mot de passe</Text>
                <TextInput style={styles.input} value={backupPasswordConfirm} onChangeText={setBackupPasswordConfirm}
                  secureTextEntry={!backupShowPassword} autoCapitalize="none" autoCorrect={false} textContentType="password"
                  placeholder="Retaper le mot de passe" accessibilityLabel="Confirmer mot de passe sauvegarde"/>
                <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:backupRemember}}
                  onPress={()=>setBackupRemember(v=>!v)} style={{ minHeight: CIBLE_MIN, flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12}}>
                  <Text style={{fontSize:20,color:COLORS.orange}}>{backupRemember?'☑':'☐'}</Text>
                  <Text style={[styles.cardSub,{flex:1,lineHeight:19}]}>Mémoriser sur cet appareil pour ne plus le saisir à chaque sauvegarde (coffre sécurisé Android).</Text>
                </TouchableOpacity>
              </>:null}
              {backupMode==='restore'?<TouchableOpacity accessibilityRole="checkbox"
                accessibilityState={{checked:backupLegacy}}
                onPress={()=>setBackupLegacy(v=>!v)}
                style={{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:15}}>
                <Text style={{fontSize:20,color:COLORS.orange}}>{backupLegacy?'☑':'☐'}</Text>
                <Text style={[styles.cardSub,{flex:1,lineHeight:19}]}>Importer une ancienne sauvegarde ZIP non chiffrée (ancien APK METRA). À utiliser uniquement avec un fichier de confiance.</Text>
              </TouchableOpacity>:null}
              {backupMode==='restore'?<TouchableOpacity accessibilityRole="checkbox"
                accessibilityState={{checked:backupPartial}} onPress={()=>setBackupPartial(v=>!v)}
                style={{ minHeight: CIBLE_MIN, flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10}}>
                <Text style={{fontSize:20,color:COLORS.orange}}>{backupPartial?'☑':'☐'}</Text>
                <Text style={[styles.cardSub,{flex:1,lineHeight:19}]}>Autoriser la restauration partielle si des médias sont absents (les visites et références sont conservées). Laisser décoché pour une restauration stricte.</Text>
              </TouchableOpacity>:null}
              <View style={[styles.modalActions,{marginTop:15}]}>
                <TouchableOpacity style={styles.btnSecondary} disabled={occupe} onPress={fermerSauvegarde}>
                  <Text style={styles.btnSecondaryText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btnPrimary, {flex:1},
                  (backupMode==='export' && (backupPassword.length<16 || backupPassword!==backupPasswordConfirm)
                    || backupMode==='restore' && !backupLegacy && !backupUseRemembered && backupPassword.length<16) && {opacity:.5}]}
                  disabled={occupe || (backupMode==='export' && (backupPassword.length<16 || backupPassword!==backupPasswordConfirm))
                    || (backupMode==='restore' && !backupLegacy && !backupUseRemembered && backupPassword.length<16)}
                  onPress={()=>{
                    const password=backupPassword, legacy=backupLegacy, partial=backupPartial, mode=backupMode;
                    const remember=backupRemember,useRemembered=backupUseRemembered;
                    setBackupMode(null);resetBackupForm();
                    if(mode==='export') sauvegarderComplet({motDePasse:password,memoriserMotDePasse:remember,destination:'local'});
                    else demanderRestauration({motDePasse:password,utiliserMotDePasseMemorise:useRemembered,autoriserArchiveAncienne:legacy,autoriserRestaurationPartielle:partial});
                  }}>
                  <Text style={styles.btnPrimaryText}>{backupMode==='export'?'Créer le ZIP chiffré':'Choisir le ZIP'}</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>) : (<>
    <View style={[styles.card,dataCard]}>
      <View style={{alignSelf:'stretch'}}>
        <Text style={styles.cardTitle}>Sauvegarde automatique</Text>
        <Text style={[styles.cardSub,{marginTop:5}]}>{auto.actif?`Chaque jour dans : ${auto.dossier}`:'Une copie de la base chaque jour dans un dossier du téléphone de ton choix (photos non incluses).'}</Text>
        {auto.actif?<Text style={[styles.cardSub,{marginTop:4,color:auto.derniere?'#2E7D32':COLORS.amber}]}>{auto.derniere?`Dernière copie : ${dateCourte(auto.derniere)}`:'Aucune copie pour le moment'}</Text>:null}
      </View>
      {auto.actif?<>
        <BoutonDonnees label={action==='auto'?'Sauvegarde…':'Sauvegarder maintenant'} disabled={occupe} secondaire onPress={sauverMaintenant}/>
        <BoutonDonnees label="Changer de dossier" disabled={occupe} secondaire onPress={configurerAuto}/>
        <TouchableOpacity onPress={couperAuto} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', marginTop:10,alignSelf:'center',padding:6}}><Text style={{color:COLORS.inkSoft,fontFamily:FONTS.bodySemi,fontSize:12.5}}>Désactiver</Text></TouchableOpacity>
      </>:<BoutonDonnees label={action==='auto'?'Choix du dossier…':'Choisir le dossier et activer'} disabled={occupe} onPress={configurerAuto}/>}
    </View>
    <View style={[styles.card,dataCard]}>
      <View style={{alignSelf:'stretch'}}>
        <Text style={styles.cardTitle}>Sauvegarde complète</Text>
        <Text style={[styles.cardSub,{marginTop:5}]}>Archive ZIP recommandée pour le terrain : base SQLite, toutes les visites et photos gérées par l’application, plus un manifeste de version.</Text>
        <Text style={[styles.cardSub,{marginTop:6}]}>L’archive peut être enregistrée dans Drive, OneDrive, un dossier réseau ou envoyée par mail.</Text>
      </View>
      <BoutonDonnees label={action==='complete'?'Création de l’archive…':'Exporter base + photos'} disabled={occupe} onPress={sauvegarderComplet}/>
      <BoutonDonnees label={action==='base'?'Export…':'Exporter la base seule (.db)'} disabled={occupe} secondaire onPress={sauvegarderBase}/>
    </View>

    <Text style={[styles.sectionLabel,{marginTop:18}]}>Restauration</Text>
    <View style={[styles.card,dataCard]}>
      <View style={{alignSelf:'stretch'}}>
        <Text style={styles.cardTitle}>Restaurer une tablette</Text>
        <Text style={[styles.cardSub,{marginTop:5}]}>Restaure une archive complète créée par l’application. La version est vérifiée avant remplacement, les chemins des photos sont automatiquement adaptés à la nouvelle tablette et l’intégrité SQLite est contrôlée après restauration.</Text>
      </View>
      <BoutonDonnees label={action==='restore'?'Restauration…':'Restaurer une sauvegarde ZIP'} disabled={occupe} danger onPress={demanderRestauration}/>
    </View>
    </>)}

    <TouchableOpacity activeOpacity={1} onLongPress={deverrouillerSupport} delayLongPress={1600}>
      <Text style={[styles.sectionLabel,{marginTop:18}]}>Santé des données</Text>
    </TouchableOpacity>
    <View style={[styles.card,dataCard]}>
      <View style={{alignSelf:'stretch'}}>
        <Text style={styles.cardTitle}>Diagnostic local</Text>
        <Text style={[styles.cardSub,{marginTop:5}]}>Vérifie l’intégrité SQLite, les relations de base, la version du schéma et la présence physique des photos.</Text>
        {diagnostic&&<View style={{marginTop:12,padding:12,borderRadius:10,backgroundColor:diagnostic.ok?'#EDF8F0':'#FFF4E5',alignSelf:'stretch'}}>
          <Text style={{fontFamily: FONTS.black,color:diagnostic.ok?'#246B38':'#8A5400'}}>{diagnostic.ok?'✓ Données saines':'⚠ Vérification nécessaire'}</Text>
          <Text style={[styles.cardSub,{marginTop:6}]}>SQLite : {diagnostic.integrityOk?'OK':'Erreur'} · Relations : {diagnostic.foreignKeysOk?'OK':'Erreur'} · Schéma : v{diagnostic.versionSchema}/{diagnostic.versionAttendue}</Text>
          <Text style={[styles.cardSub,{marginTop:3}]}>{diagnostic.clients} clients · {diagnostic.sites} sites · {diagnostic.visites} visites · {diagnostic.remarques} réserves</Text>
          <Text style={[styles.cardSub,{marginTop:3}]}>Photos : {diagnostic.photosTotal} référencées · {diagnostic.photosManquantes} manquante(s)</Text>
        </View>}
      </View>
      <BoutonDonnees label={action==='diagnostic'?'Diagnostic…':'Lancer le diagnostic'} disabled={occupe} secondaire onPress={diagnostiquer}/>
    </View>

    {supportVisible&&<>
      <Text style={[styles.sectionLabel,{marginTop:18}]}>Support avancé</Text>
      <View style={[styles.card,dataCard]}>
        <View style={{flex:1}}>
          <Text style={styles.cardTitle}>DUMP diagnostic Intranet</Text>
          <Text style={[styles.cardSub,{marginTop:5}]}>Génère un JSON lisible par le support avec les références Intranet reçues, les catégories/sous-catégories/critères, les liaisons locales et les dernières visites concernées. Les secrets d’authentification sont exclus ou masqués.</Text>
        </View>
        <BoutonDonnees label={action==='dump'?'Création du DUMP…':'Exporter le DUMP support'} disabled={occupe} secondaire onPress={demanderDump}/>
      </View>
    </>}
  </ScrollView>;
}

function BibliothequeReserves(){
  const { bottom: modalBottomInset } = useSafeAreaInsets();
  const [reservesErreur,setReservesErreur]=useState(null);
  const[reserves,setReserves]=useState([]),[modalVisible,setModalVisible]=useState(false),[editId,setEditId]=useState(null),[nom,setNom]=useState(''),[description,setDescription]=useState(''),[prix,setPrix]=useState(''),[poste,setPoste]=useState(''),[delai,setDelai]=useState(''),[recherche,setRecherche]=useState('');
  const charger=useCallback(async()=>{
    try { setReserves(await listerBibliothequeReserves()); setReservesErreur(null); }
    catch (error) { setReservesErreur(String(error?.message || error)); console.warn('[METRA Réglages] Bibliothèque indisponible', error); }
  },[]);
  useEffect(()=>{charger();},[charger]);
  const ouvrirNouveau=()=>{setEditId(null);setNom('');setDescription('');setPrix('');setPoste('');setDelai('');setModalVisible(true);};
  const ouvrirEdition=r=>{setEditId(r.id);setNom(r.nom);setDescription(r.description||'');setPrix(r.prix?String(r.prix):'');setPoste(r.poste||'');setDelai(r.delai?String(r.delai):'');setModalVisible(true);};
  const enregistrer=async()=>{if(!nom.trim()){Alert.alert('Nom requis','Merci de donner un nom à cette réserve.');return;}const data={nom:nom.trim(),description:description.trim()||null,prix:prix?parseFloat(prix.replace(',','.')):null,poste:poste.trim()||null,delai:delai?parseInt(delai,10):null};try{if(editId)await modifierReserveBiblio(editId,data);else await ajouterReserveBiblio(data);setModalVisible(false);await charger();}catch(e){Alert.alert('Erreur d’enregistrement',String(e.message||e));}};
  const supprimer=r=>Alert.alert('Supprimer',`Supprimer « ${r.nom} » de la bibliothèque ?`,[{text:'Annuler',style:'cancel'},{text:'Supprimer',style:'destructive',onPress:async()=>{await supprimerReserveBiblio(r.id);charger();}}]);
  const visibles=useMemo(()=>{const q=recherche.trim().toLocaleLowerCase('fr');if(!q)return reserves;return reserves.filter(r=>`${r.nom||''} ${r.description||''} ${r.poste||''}`.toLocaleLowerCase('fr').includes(q));},[reserves,recherche]);
  const fermerModal=()=>setModalVisible(false);

  return <View style={{flex:1,minHeight:0}}>
    <FlatList
      style={{flex:1}}
      contentContainerStyle={[styles.content,{paddingBottom:96,flexGrow:1}]}
      data={visibles}
      keyExtractor={i=>String(i.id)}
      initialNumToRender={18}
      maxToRenderPerBatch={18}
      windowSize={9}
      removeClippedSubviews={false}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={<View>
        <View style={styles.sectionHeaderRow}><View style={{flex:1,paddingRight:12}}><Text style={styles.sectionLabel}>Bibliothèque de réserves</Text><Text style={[styles.cardSub,{marginTop:4}]}>{reserves.length} réserve(s) disponible(s) · toucher une ligne pour l’ouvrir entièrement</Text></View><TouchableOpacity onPress={ouvrirNouveau}><Text style={styles.addLink}>+ Ajouter</Text></TouchableOpacity></View>
        {reservesErreur?<View style={{padding:12,backgroundColor:'#FFF4F2',borderRadius:12,marginBottom:10}}><Text style={{color:COLORS.red}}>Réserves indisponibles : {reservesErreur}</Text><TouchableOpacity onPress={charger} style={{ minHeight: CIBLE_MIN, justifyContent: 'center', padding:10}}><Text style={{color:COLORS.orangeDark}}>Réessayer (aucune donnée supprimée)</Text></TouchableOpacity></View>:null}
        <TextInput style={[styles.input,{marginBottom:12,backgroundColor:COLORS.white}]} value={recherche} onChangeText={setRecherche} placeholder="Rechercher une réserve, un poste, une prestation…" returnKeyType="search" />
      </View>}
      ListEmptyComponent={<View style={styles.empty}><EmptyIcon name={recherche?'search':'remark'} /><Text style={styles.emptyText}>{recherche?'Aucune réserve trouvée':'Aucune réserve enregistrée'}</Text><Text style={styles.emptySub}>{recherche?'Essaie un autre mot-clé.':'Ajoute une réserve pour la retrouver ensuite pendant les visites.'}</Text></View>}
      renderItem={({item})=>{
        const meta=[item.poste,item.delai?`${item.delai} mois`:null,item.prix!=null?`${item.prix} € HT`:null].filter(Boolean).join(' · ');
        return <TouchableOpacity style={[styles.card,{alignItems:'flex-start'}]} activeOpacity={.7} onPress={()=>ouvrirEdition(item)}>
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.cardTitle}>{item.nom}</Text>
            {item.description?<Text style={[styles.cardSub,{marginTop:4,lineHeight:17}]}>{item.description}</Text>:null}
            {meta?<Text style={{fontSize:10.5,color:COLORS.inkFaint,marginTop:6,fontFamily: FONTS.bodyBold}}>{meta}</Text>:null}
            <Text style={{fontSize:9.5,color:COLORS.orangeDark,marginTop:6,fontFamily: FONTS.bold}}>Ouvrir / modifier</Text>
          </View>
          <TouchableOpacity accessibilityLabel="Supprimer cette réserve" onPress={()=>supprimer(item)} hitSlop={{top:10,bottom:10,left:10,right:10}} style={{width:34,height:34,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(185,28,28,0.08)'}}><CvcIcon name="trash" size={16} color={COLORS.red}/></TouchableOpacity>
        </TouchableOpacity>;
      }}
    />
    <Modal visible={modalVisible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={fermerModal}>
      <View style={[styles.modalOverlay,{paddingTop:24,paddingBottom:Math.max(24,modalBottomInset+16),paddingHorizontal:18}]}>
        <View style={[styles.modalSheet,{width:'94%',maxWidth:760,maxHeight:'92%',paddingBottom:12,overflow:'hidden'}]}>
          <ScrollView
            style={{flexGrow:0}}
            contentContainerStyle={{paddingBottom:12}}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            showsVerticalScrollIndicator
          >
            <Text style={styles.modalTitle}>{editId?'Modifier la réserve':'Nouvelle réserve'}</Text>
            {!editId?<View style={{marginBottom:14,paddingBottom:14,borderBottomWidth:1,borderBottomColor:COLORS.line}}><CategorieCritereSelector onRempli={r=>{setNom(r.nom);setDescription(r.description);setPoste(r.poste||'');setDelai(r.delai?String(r.delai):'');setPrix(r.prix?String(Math.round(r.prix)):'');}}/></View>:null}
            <TextInput style={styles.input} placeholder="Nom" value={nom} onChangeText={setNom}/>
            <TextInput style={[styles.input,{marginTop:10,minHeight:90,textAlignVertical:'top'}]} placeholder="Description / prestation" value={description} onChangeText={setDescription} multiline/>
            <TextInput style={[styles.input,{marginTop:10}]} placeholder="Poste" value={poste} onChangeText={setPoste}/>
            <View style={{flexDirection:'row',gap:10,marginTop:10}}><TextInput style={[styles.input,{flex:1}]} placeholder="Prix (€HT)" value={prix} onChangeText={setPrix} keyboardType="numeric"/><TextInput style={[styles.input,{flex:1}]} placeholder="Délai (mois)" value={delai} onChangeText={setDelai} keyboardType="numeric"/></View>
          </ScrollView>
          <View style={[styles.modalActions,{paddingTop:10,borderTopWidth:1,borderTopColor:COLORS.line}]}><TouchableOpacity style={styles.btnSecondary} onPress={fermerModal}><Text style={styles.btnSecondaryText}>Annuler</Text></TouchableOpacity><TouchableOpacity style={styles.btnPrimary} onPress={enregistrer}><ButtonGlow /><Text style={styles.btnPrimaryText}>Enregistrer</Text></TouchableOpacity></View>
        </View>
      </View>
    </Modal>
  </View>;
}

export { ParametresScreen, CATEGORIES_EQUIPEMENT, MARQUES_EQUIPEMENT };