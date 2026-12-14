/** Résolution en lecture, partagée par l'écran et les exports sans dépendance Android. */
import { libelleControleRemarque } from './remarkPresentation.js';

export async function resoudreLibelleElementControle(db, visiteId, controleKey, definition) {
  const [sectionCode, cleBrute] = String(controleKey || '').split('||');
  const parts=String(controleKey||'').split('||');
  const cle = String(parts[0] === 'remar' && parts.length >= 6 ? parts.slice(5).join('||') : cleBrute || '').trim() || 'Élément technique';
  // Individual REMAR CTA/VMC remarks have an equipment UUID in the
  // immutable control key. Resolve the NAME from that exact installation,
  // never from a guessed "CTA 1" or a display index.
  if(parts[0]==='remar' && parts[1]==='equipement' && parts.length>=6){
    const equipment=await db.getFirstAsync(`
      SELECT e.designation FROM equipements e
      JOIN visites v ON v.installation_id=e.installation_id
      WHERE v.id=? AND e.id=? LIMIT 1`,[visiteId,parts[2]]);
    const nom=String(equipment?.designation||'').trim();
    const champ=String(parts.slice(5).join('||')||cle).trim();
    if(nom)return `${nom} · ${champ}`;
  }
  if(parts[0]==='remar' && parts[1]==='item' && parts.length>=6){
    const item=await db.getFirstAsync(`
      SELECT i.nom,e.designation FROM remar_items i
      JOIN visites v ON v.installation_id=i.installation_id
      LEFT JOIN equipements e ON e.id=i.parent_equipement_id AND e.installation_id=i.installation_id
      WHERE v.id=? AND i.id=? LIMIT 1`,[visiteId,parts[2]]);
    if(item?.nom)return [item.designation,item.nom,cle].filter(Boolean).join(' · ');
  }
  const matchVmc = String(sectionCode || '').match(/^vmc-c(\d+)\./);
  if (!matchVmc) {
    return libelleControleRemarque(controleKey, definition) || cle;
  }
  const index = Number(matchVmc[1]);
  const row = await db.getFirstAsync(`SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code='vmc.config' AND cle=?`, [visiteId, `caisson_${index}_nom`]);
  const brut = String(row?.valeur || '').trim();
  const defaut = `Caisson n°${index}`;
  const nom = !brut || new RegExp(`^Caisson(?: n°)? ${index}$`, 'i').test(brut) ? defaut : `${defaut} - ${brut}`;
  return `${nom} · ${cle}`;
}

/** Enrichissement en lecture : aucune visite ancienne ni libellé personnalisé n'est réécrit. */
export async function enrichirLibellesRemarques(db, visiteId, rows, definition) {
  return Promise.all((rows || []).map(async row => {
    if (!row.controle_key || row.reference_type === 'reserve_historique') return row;
    const reference = String(row.reference_libelle || '').trim();
    const cle = String(row.controle_key).split('||').pop();
    if (reference && reference !== cle && reference !== 'equipement' && reference !== 'item') return row;
    return { ...row, reference_libelle: await resoudreLibelleElementControle(db, visiteId, row.controle_key, definition) };
  }));
}

