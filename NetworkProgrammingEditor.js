/**
 * Saisie additive de courbe multipoints et d'horaires par réseau.
 * Les anciens champs pente/T°/programme restent disponibles dans la carte.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { KeyboardAwareTextInput as TextInput } from './keyboardFocus.js';
import { MetraSpinner as ActivityIndicator } from './MetraSpinner.js';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { COLORS, FONTS } from './styles.js';
import { useDurableAutosave, flushVisitAutosavesStrict } from './durableAutosave.js';
import { getNetworkProgramming, saveNetworkProgrammingDraft } from './networkProgrammingDb.js';
import { CvcIcon } from './MetraCvcIcons.js';
import {
  WEEK_DAYS, parseNetworkPoints, parseWeeklySchedule,
  validateNetworkPoints, validateWeeklySchedule, pointsFromLegacy,
} from './networkProgramming.js';

function numeric(v) {
  const str=String(v ?? '').trim().replace(',','.');
  return /^[-+]?\d+(?:\.\d+)?$/.test(str) ? Number(str) : null;
}
function CurvePreview({ points }) {
  const valid=points.map(p=>({x:numeric(p.ext),y:numeric(p.dep)}))
    .filter(p=>p.x!==null && p.y!==null).sort((a,b)=>a.x-b.x);
  if(valid.length<2) return null;
  const minX=Math.min(...valid.map(p=>p.x)),maxX=Math.max(...valid.map(p=>p.x));
  const minY=Math.min(...valid.map(p=>p.y)),maxY=Math.max(...valid.map(p=>p.y));
  const px=x=>12+(x-minX)*276/Math.max(1,maxX-minX);
  const py=y=>84-(y-minY)*68/Math.max(1,maxY-minY);
  const coords=valid.map(p=>px(p.x)+','+py(p.y)).join(' ');
  return <View style={{ borderRadius: 10, backgroundColor: '#F8F8F6', padding: 7, marginTop: 8 }}>
    <Text style={{ fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.inkSoft }}>T° extérieure (horizontal) → T° départ (verticale)</Text>
    <Svg width="100%" height={96} viewBox="0 0 300 96">
      <Polyline points={coords} stroke={COLORS.orangeDark} fill="none" strokeWidth={2.5} />
      {valid.map((p,i)=><Circle key={i} cx={px(p.x)} cy={py(p.y)} r={3.4} fill={COLORS.orangeDark}/>)}
    </Svg>
  </View>;
}
const buttonStyle={ minHeight: 44, minWidth: 44, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center',
  borderRadius: 10, borderWidth: 1, borderColor: '#E3DED7' };
const inputStyle={ minHeight: 48, flex: 1, borderWidth: 1, borderColor: '#E3DED7', borderRadius: 9,
  paddingHorizontal: 7, fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.ink };
function Action({ label,onPress,icon }) {
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={buttonStyle}>
    {icon ? <CvcIcon name={icon} size={18} color={COLORS.orangeDark}/> :
      <Text style={{ color: COLORS.orangeDark, fontFamily: FONTS.bodyBold, fontSize: 12 }}>{label}</Text>}
  </TouchableOpacity>;
}
const blankPeriod=()=>({start:'06:00',end:'22:00',comfort:'20',reduced:'16'});

export function NetworkProgrammingEditor({ reseau, onSaved }) {
  const [loaded,setLoaded]=useState(false);
  const [curveOpen,setCurveOpen]=useState(false);
  const [weekOpen,setWeekOpen]=useState(false);
  const [error,setError]=useState(null);
  const [loadError,setLoadError]=useState(null);
  const [loadAttempt,setLoadAttempt]=useState(0);
  // React may batch several native input events before the next render. Each
  // edit must start from the last draft, not from that render's closed-over row.
  const curveDraftRef=useRef('[]');
  const weekDraftRef=useRef('{}');
  const [curveJson,setCurveJson,flushCurve,,adoptCurve]=useDurableAutosave('[]',async value=>{
    await saveNetworkProgrammingDraft(reseau.id,'points',value);
    setError(null);
    onSaved?.();
  });
  const [weekJson,setWeekJson,flushWeek,,adoptWeek]=useDurableAutosave('{}',async value=>{
    await saveNetworkProgrammingDraft(reseau.id,'schedule',value);
    setError(null);
    onSaved?.();
  });

  useEffect(()=>{
    let active=true;
    setLoaded(false);
    setError(null);
    setLoadError(null);
    // Reopening a collapsed card can mount a new editor before its closing
    // write has committed. Await that write before reading/adopting SQLite.
    flushVisitAutosavesStrict(reseau.visite_id).then(()=>getNetworkProgramming(reseau.id)).then(item=>{
      if(!active)return;
      const legacy=pointsFromLegacy(reseau.t_ext_c,reseau.t_dep_c);
      const points=item.hasPoints ? item.points : legacy;
      curveDraftRef.current=JSON.stringify(points);
      weekDraftRef.current=JSON.stringify(item.schedule);
      adoptCurve(curveDraftRef.current);
      adoptWeek(weekDraftRef.current);
      setCurveOpen(points.length>0);
      setWeekOpen(Boolean(item.hasSchedule));
      setLoaded(true);
    }).catch(err=>{if(active)setLoadError(String(err?.message||err));});
    return ()=>{active=false;};
  },[reseau.id,loadAttempt]);

  const points=useMemo(()=>parseNetworkPoints(curveJson),[curveJson]);
  const week=useMemo(()=>parseWeeklySchedule(weekJson),[weekJson]);
  const updatePoints=(mutate)=>{
    const next=mutate(parseNetworkPoints(curveDraftRef.current));
    curveDraftRef.current=JSON.stringify(next);
    setCurveJson(curveDraftRef.current);
    setError(null);
  };
  const updateWeek=(mutate)=>{
    const next=mutate(parseWeeklySchedule(weekDraftRef.current));
    weekDraftRef.current=JSON.stringify(next);
    setWeekJson(weekDraftRef.current);
    setError(null);
  };
  const saveError=(title,err)=>{
    const message=String(err?.message||err);
    setError(message);
    Alert.alert(title,message);
  };
  const checkCurve=()=>{
    try {validateNetworkPoints(curveDraftRef.current);setError(null);flushCurve().catch(err=>saveError('Courbe non enregistrée',err)); }
    catch(err){setError(String(err?.message||err));Alert.alert('Courbe à compléter',String(err?.message||err));}
  };
  const checkWeek=()=>{
    try {validateWeeklySchedule(weekDraftRef.current);setError(null);flushWeek().catch(err=>saveError('Programme non enregistré',err));}
    catch(err){setError(String(err?.message||err));Alert.alert('Programme à corriger',String(err?.message||err));}
  };
  const blurCurve=()=>{flushCurve().catch(err=>saveError('Courbe non enregistrée',err));};
  const blurWeek=()=>{flushWeek().catch(err=>saveError('Programme non enregistré',err));};
  if(loadError)return <View style={{gap:8,marginTop:12}}>
    <Text style={{fontFamily:FONTS.bodySemi,fontSize:12,color:'#B42318'}}>Courbe et horaires indisponibles : {loadError}</Text>
    <Action label="Réessayer le chargement" onPress={()=>setLoadAttempt(n=>n+1)}/>
  </View>;
  if(!loaded)return <ActivityIndicator size="small" color={COLORS.orangeDark}/>;
  return <View style={{ gap: 9, marginTop: 12, borderTopWidth: 1, borderTopColor: '#E8E4DE', paddingTop: 10 }}>
    <Text style={{ fontFamily: FONTS.bold, fontSize: 12, color: COLORS.ink }}>Régulation avancée · par réseau</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Afficher ou masquer la courbe multipoints"
      style={{ minHeight:44, flexDirection:'row', alignItems:'center', gap:7, paddingVertical: 9 }} onPress={()=>setCurveOpen(v=>!v)}>
      <CvcIcon name={curveOpen?'chevron-up':'chevron-down'} size={16} color={COLORS.orangeDark}/>
      <Text style={{ color: COLORS.orangeDark, fontFamily: FONTS.bold, fontSize: 12 }}>
        Courbe multipoints ({points.length} point(s)) · pente classique conservée
      </Text>
    </TouchableOpacity>
    {curveOpen?<View style={{gap:8}}>
      <Text style={{fontFamily:FONTS.bodyMedium,fontSize:12,color:COLORS.inkSoft}}>
        Un couple extérieur/départ par point ; la courbe historique par pente reste utilisable.
      </Text>
      {points.map((point,i)=><View key={i} style={{flexDirection:'row',alignItems:'center',gap:5}}>
        <Text style={{fontFamily:FONTS.bodyMedium,fontSize:12,color:COLORS.inkSoft,width:20}}>{i+1}.</Text>
        <TextInput accessibilityLabel={'Température extérieure point '+(i+1)} keyboardType="numeric"
          placeholder="Ext. °C" value={point.ext} style={inputStyle} onBlur={blurCurve}
          onChangeText={value=>updatePoints(rows=>{if(rows[i])rows[i].ext=value;return rows;})}/>
        <TextInput accessibilityLabel={'Température départ point '+(i+1)} keyboardType="decimal-pad"
          placeholder="Départ °C" value={point.dep} style={inputStyle} onBlur={blurCurve}
          onChangeText={value=>updatePoints(rows=>{if(rows[i])rows[i].dep=value;return rows;})}/>
        <Action label={'Retirer le point '+(i+1)} icon="trash" onPress={()=>updatePoints(rows=>rows.filter((_,j)=>j!==i))}/>
      </View>)}
      <View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>
        <Action label="+ Ajouter un point" onPress={()=>updatePoints(rows=>[...rows,{ext:'',dep:''}])}/>
        {points.length>0?<Action label="Vérifier la courbe" onPress={checkCurve}/>:null}
      </View>
      <CurvePreview points={points}/>
    </View>:null}
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Afficher ou masquer le programme hebdomadaire"
      style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:7,paddingVertical:9}} onPress={()=>setWeekOpen(v=>!v)}>
      <CvcIcon name={weekOpen?'chevron-up':'chevron-down'} size={16} color={COLORS.orangeDark}/>
      <Text style={{color:COLORS.orangeDark,fontFamily:FONTS.bold,fontSize:12}}>
        Programme hebdomadaire (structuré, texte libre conservé)
      </Text>
    </TouchableOpacity>
    {weekOpen?<View style={{gap:8}}>
      <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:week.allDays}}
        accessibilityLabel="Mêmes horaires tous les jours"
        onPress={()=>updateWeek(s=>({...s,allDays:!s.allDays}))} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:8}}>
        <CvcIcon name={week.allDays?'check':'plus'} size={18} color={COLORS.orangeDark}/>
        <Text style={{fontFamily:FONTS.bodySemi,color:COLORS.ink,fontSize:12}}>
          Mêmes horaires tous les jours
        </Text>
      </TouchableOpacity>
      {(week.allDays?[WEEK_DAYS[0]]:WEEK_DAYS).map(day=><View key={day} style={{gap:6,borderBottomWidth:1,borderColor:'#EDE9E4',paddingBottom:9}}>
        <Text style={{fontFamily:FONTS.bold,color:COLORS.ink,fontSize:12}}>
          {week.allDays?'Tous les jours':day}
        </Text>
        {week.days[day].map((period,i)=><View key={i} style={{gap:5}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:5}}>
            <TextInput accessibilityLabel={'Début plage '+day} placeholder="Début HH:MM"
              value={period.start} style={inputStyle} onBlur={blurWeek}
              onChangeText={value=>updateWeek(s=>{if(s.days[day][i])s.days[day][i].start=value;return s;})}/>
            <TextInput accessibilityLabel={'Fin plage '+day} placeholder="Fin HH:MM"
              value={period.end} style={inputStyle} onBlur={blurWeek}
              onChangeText={value=>updateWeek(s=>{if(s.days[day][i])s.days[day][i].end=value;return s;})}/>
            <Action label={'Retirer la plage '+(i+1)+' '+day} icon="trash" onPress={()=>updateWeek(s=>{s.days[day].splice(i,1);return s;})}/>
          </View>
          <View style={{flexDirection:'row',alignItems:'center',gap:5}}>
            <TextInput accessibilityLabel={'Consigne confort '+day} keyboardType="decimal-pad"
              placeholder="Confort °C" value={period.comfort} style={inputStyle} onBlur={blurWeek}
              onChangeText={value=>updateWeek(s=>{if(s.days[day][i])s.days[day][i].comfort=value;return s;})}/>
            <TextInput accessibilityLabel={'Consigne réduite '+day} keyboardType="decimal-pad"
              placeholder="Réduit °C" value={period.reduced} style={inputStyle} onBlur={blurWeek}
              onChangeText={value=>updateWeek(s=>{if(s.days[day][i])s.days[day][i].reduced=value;return s;})}/>
          </View>
        </View>)}
        {week.days[day].length<12?<Action label="+ Ajouter une plage" onPress={()=>updateWeek(s=>{
          s.days[day].push(blankPeriod());return s;})}/>:null}
      </View>)}
      <Action label="Vérifier les horaires" onPress={checkWeek}/>
    </View>:null}
    {error?<Text style={{fontFamily:FONTS.bodySemi,fontSize:12,color:'#B42318'}}>{error}</Text>:null}
  </View>;
}
