import React,{useEffect,useState,useCallback} from 'react';
import {View,Text,TextInput,FlatList,TouchableOpacity,StyleSheet,Linking,SafeAreaView,StatusBar,RefreshControl} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

// >>> METTRE ICI l'adresse de votre fichier jobs.json (voir README) <<<
const JOBS_URL='https://raw.githubusercontent.com/VOTRE_COMPTE/baara-ai/main/jobs.json';
const TASK='baara-sync';
Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowAlert:true,shouldPlaySound:true,shouldSetBadge:false})});

async function sync(){
  const r=await fetch(JOBS_URL+'?t='+Date.now());const jobs=await r.json();
  const old=JSON.parse((await AsyncStorage.getItem('jobs'))||'[]');
  const seen=new Set(old.map(j=>j.id));
  const fresh=jobs.filter(j=>!seen.has(j.id));
  await AsyncStorage.setItem('jobs',JSON.stringify(jobs));
  if(old.length&&fresh.length){
    await Notifications.scheduleNotificationAsync({content:{title:'BAARA AI : '+fresh.length+' nouvelle(s) offre(s)',body:fresh.slice(0,3).map(j=>j.t).join(' • ')},trigger:null});
  }
  return jobs;
}
TaskManager.defineTask(TASK,async()=>{try{await sync();return BackgroundFetch.BackgroundFetchResult.NewData}catch(e){return BackgroundFetch.BackgroundFetchResult.Failed}});

const SEC=['Tous','Mines','BTP','Ingénierie','ONG','Administration','Logistique'];
const n=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function score(j,p){let pts=0;const t=n(j.t+' '+(j.k||[]).join(' ')+' '+(j.r||''));
  const w=n(p.m).split(/\s+/).filter(a=>a.length>2);if(w.length)pts+=30*w.filter(a=>n(j.t).includes(a)).length/w.length;
  if(p.s&&p.s===j.s)pts+=20;
  const k=n(p.k).split(/[,;\s]+/).filter(Boolean);if(k.length)pts+=30*k.filter(a=>t.includes(a)).length/k.length;
  const x=parseFloat(p.x);if(!isNaN(x))pts+=x>=j.x?15:Math.max(0,15-(j.x-x)*5);
  if(p.l&&n(j.l).includes(n(p.l)))pts+=5;return Math.round(Math.min(pts,100));}

export default function App(){
  const [jobs,setJobs]=useState([]);const [q,setQ]=useState('');const [sec,setSec]=useState('Tous');
  const [tab,setTab]=useState('offres');const [p,setP]=useState({m:'',x:'',s:'',k:'',l:''});
  const [info,setInfo]=useState('');const [ref,setRef]=useState(false);
  const refresh=useCallback(async()=>{setRef(true);try{setJobs(await sync());setInfo('À jour')}catch(e){setInfo('Hors connexion : dernières annonces enregistrées')}setRef(false)},[]);
  useEffect(()=>{(async()=>{
    const c=await AsyncStorage.getItem('jobs');if(c)setJobs(JSON.parse(c));
    const pr=await AsyncStorage.getItem('profile');if(pr)setP(JSON.parse(pr));
    await Notifications.requestPermissionsAsync();
    try{await BackgroundFetch.registerTaskAsync(TASK,{minimumInterval:60*60*3,stopOnTerminate:false,startOnBoot:true})}catch(e){}
    refresh();})()},[]);
  const setProf=v=>{const np={...p,...v};setP(np);AsyncStorage.setItem('profile',JSON.stringify(np))};
  let list=jobs.filter(j=>(sec==='Tous'||j.s===sec)&&(!q||n(j.t+' '+j.c+' '+j.l).includes(n(q))));
  if(tab==='moi')list=jobs.map(j=>({...j,sc:score(j,p)})).sort((a,b)=>b.sc-a.sc);
  return(<SafeAreaView style={s.f}><StatusBar backgroundColor="#0b5d3b" barStyle="light-content"/>
    <View style={s.h}><Text style={s.ht}>BAARA AI</Text><Text style={s.hs}>{info}</Text></View>
    <View style={s.tabs}>{['offres','moi'].map(t=><TouchableOpacity key={t} style={s.tab} onPress={()=>setTab(t)}><Text style={[s.tt,tab===t&&s.on]}>{t==='offres'?'Offres':'Pour moi'}</Text></TouchableOpacity>)}</View>
    {tab==='offres'?<View style={{padding:10}}><TextInput style={s.in} placeholder="Métier, entreprise, ville…" value={q} onChangeText={setQ}/>
      <FlatList horizontal data={SEC} keyExtractor={x=>x} showsHorizontalScrollIndicator={false} renderItem={({item})=><TouchableOpacity onPress={()=>setSec(item)} style={[s.chip,sec===item&&s.chipOn]}><Text style={sec===item&&{color:'#fff'}}>{item}</Text></TouchableOpacity>}/></View>
    :<View style={{padding:10}}>{[['m','Métier'],['x','Années d’expérience'],['l','Ville'],['s','Secteur (Mines, BTP…)'],['k','Compétences (virgules)']].map(([k,l])=><TextInput key={k} style={s.in} placeholder={l} value={p[k]} onChangeText={v=>setProf({[k]:v})}/>)}</View>}
    <FlatList data={list} keyExtractor={j=>String(j.id)} refreshControl={<RefreshControl refreshing={ref} onRefresh={refresh}/>} contentContainerStyle={{padding:10}}
      ListEmptyComponent={<Text style={{textAlign:'center',color:'#666'}}>Aucune offre. Tirez vers le bas pour actualiser.</Text>}
      renderItem={({item:j})=><View style={s.card}>{j.sc!==undefined&&<Text style={s.sc}>{j.sc}%</Text>}
        <Text style={s.ct}>{j.t}</Text><Text style={s.mu}>{j.c} • {j.l} • {j.s}</Text>
        {!!j.r&&<Text style={{marginTop:6}}>{j.r}</Text>}<Text style={s.mu}>Source : {j.src}{j.d?' • Limite : '+j.d:''}</Text>
        <View style={{flexDirection:'row',marginTop:8}}>
          <TouchableOpacity style={s.btn} onPress={()=>j.url&&Linking.openURL(j.url)}><Text style={{color:'#fff'}}>Voir l’annonce</Text></TouchableOpacity>
          <TouchableOpacity style={[s.btn,{backgroundColor:'#25d366'}]} onPress={()=>Linking.openURL('https://wa.me/?text='+encodeURIComponent(j.t+' – '+j.c+' '+(j.url||'')))}><Text>Partager</Text></TouchableOpacity></View></View>}/>
  </SafeAreaView>);
}
const s=StyleSheet.create({f:{flex:1,backgroundColor:'#f5f6f4'},h:{backgroundColor:'#0b5d3b',padding:14},ht:{color:'#fff',fontSize:20,fontWeight:'700'},hs:{color:'#cfe',fontSize:12},
tabs:{flexDirection:'row',backgroundColor:'#fff'},tab:{flex:1,padding:12,alignItems:'center'},tt:{color:'#666'},on:{color:'#0b5d3b',fontWeight:'700'},
in:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dfe4e0',borderRadius:10,padding:10,marginBottom:8},chip:{borderWidth:1,borderColor:'#dfe4e0',borderRadius:99,paddingHorizontal:12,paddingVertical:7,marginRight:6,backgroundColor:'#fff'},chipOn:{backgroundColor:'#0b5d3b'},
card:{backgroundColor:'#fff',borderRadius:14,padding:12,marginBottom:10,borderWidth:1,borderColor:'#dfe4e0'},ct:{fontSize:16,fontWeight:'700'},mu:{color:'#5d6a62',fontSize:13},sc:{position:'absolute',right:10,top:10,backgroundColor:'#e9a100',borderRadius:8,paddingHorizontal:8,fontWeight:'700'},
btn:{backgroundColor:'#0b5d3b',borderRadius:10,paddingVertical:8,paddingHorizontal:12,marginRight:8}});
