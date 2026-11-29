import {buildEntries} from './entryRoster.mjs'
import {currentMoves,subscribeMoves,teamId} from './liveMoves.js'
import {playerMoves,isRetired} from './playerStatus.js'
import {trackedJson} from './syncActivity.js'
import {applyAdminExtras} from './adminExtras.mjs'
import {currentAdminContent,subscribeAdminContent} from './adminContent.js'
import {applyIdentityRules} from './adminIdentity.mjs'
import {currentSeason,currentCboSeason,currentCboHistory,subscribeSeason} from './liveSeason.js'
import {canonicalName,identityName,fixedIdentityKey} from './playerNames.js'
import {sharedRows,identityTeam} from './affiliates.js'
import {useSyncExternalStore,useEffect} from 'react'
import registry from './data/player-ids.json'
import base from './data/vbo-players.json'
import cboRecords from './data/cbo-records1.json'
const canon=t=>({nike:'seureopge',kfc:'seureopge',adidas:'ks',knightx:'ks'})[t]||t
const keys={vbo:'vbo-roster-live-v1',cbo:'cbo-roster-live-v1'},listeners=new Set();let pending;
const sources={vbo:{rosters:base.rosters.filter(r=>r.season==='vbo5'),status:'snapshot',updatedAt:null},cbo:{rosters:[],status:'snapshot',updatedAt:null}};
for(const k of Object.keys(keys)){try{const c=JSON.parse(localStorage.getItem(keys[k])||'null');if(c?.rosters?.length&&c.updatedAt)sources[k]={...c,status:'cached'}}catch{}}
function merge(){
 const conflicts=new Set(base.conflicts),teamsByName=new Map();
 let rows=sharedRows(sources.vbo.rosters.map(r=>({...r,name:canonicalName(r.name)})),sources.cbo.rosters.filter(r=>r.name!=='박건우').map(r=>({...r,name:canonicalName(r.name)})));
 // Confirmed duplicate: retain the current 스럽게 registration over the stale CJ row.
 if(rows.some(r=>r.name==='최동빈'&&r.season==='vbo5'&&identityTeam(r.team)==='seureopge'))rows=rows.filter(r=>!(r.name==='최동빈'&&r.season==='vbo5'&&identityTeam(r.team)==='cj'));
 if(rows.some(r=>r.name==='홍삼각'&&identityTeam(r.team)==='ks'))rows=rows.filter(r=>!(r.name==='홍삼각'&&identityTeam(r.team)==='dmrt'));
 for(const r of rows){if(!teamsByName.has(r.name))teamsByName.set(r.name,new Set());teamsByName.get(r.name).add(identityTeam(r.team))}
 for(const [name,teams] of teamsByName)if(teams.size>1&&!['홍삼각','최동빈','이종빈','백예찬','엄','박준우','이선우','박성훈'].includes(name))conflicts.add(name);
 const keyFor=(name,team,season,position)=>fixedIdentityKey(name,team,season,position)??(conflicts.has(name)?name+'|'+identityTeam(team):name);
 const profiles=Object.create(null);
 for(const [id,p] of Object.entries(base.profiles))profiles[id]={...p,rosters:p.rosters.filter(r=>r.season!=='vbo5'),records:[...p.records],awards:[...p.awards]};
 const ensure=(id,name)=>profiles[id]||(profiles[id]={name,rosters:[],records:[],awards:[]});
 const rosters=rows.map(r=>({...r,id:keyFor(r.name,r.team,r.season,r.position)}));
 for(const r of rosters)ensure(r.id,r.name).rosters.push(r);
 for(const kind of ['bat','pitch'])for(const r of (currentCboHistory().records||cboRecords)[kind].league){const t=r.latestTeam||r.team;const name=identityName(r.name,t,'CBO');const id=keyFor(name,t,'cbo1',r.position);ensure(id,name).records.push({...r,season:'cbo1',kind,stage:'regular'})}
 const live=currentSeason().records; if(live)for(const kind of ['bat','pitch'])for(const r of live[kind].league){const name=identityName(r.name,r.team,'VBO');const current=rosters.filter(x=>x.season==='vbo5'&&x.name===name);const team=r.team==='transfer'?(current.length===1?current[0].team:r.stintTeams?.length===1?r.stintTeams[0]:null):r.team;if(!team)continue;const id=keyFor(name,team,'vbo5',r.position);ensure(id,name).records.push({...r,latestTeam:team,season:'vbo5',kind,stage:'regular'})}
 const cboLive=currentCboSeason().records;if(cboLive)for(const kind of ['bat','pitch'])for(const r of cboLive[kind].league){const name=identityName(r.name,r.team,'CBO');const id=keyFor(name,r.team,'cbo2',r.position);ensure(id,name).records.push({...r,season:'cbo2',kind,stage:'regular'})}
 const ids=Object.fromEntries(Object.keys(profiles).map(k=>[k,registry[k]||'NEW:'+encodeURIComponent(k)]));
 const byId=Object.fromEntries(Object.entries(profiles).map(([k,p])=>[ids[k],{...p,identityKey:k,rosters:p.rosters.map(r=>({...r,id:ids[k]}))}]));
 const legacy={...ids};for(const old of ['홍삼각|dmrt','홍삼각|ks','홍삼각|nxt'])legacy[old]=ids['홍삼각'];
 for(const name of ['박준우','이선우']){for(const team of ['ks','nxt','knightx','adidas','nike','seureopge','cj','dmrt','lu','ydp'])legacy[name+'|'+team]=ids[name];for(const team of ['ks','nxt','rode']){const key=fixedIdentityKey(name,team);if(ids[key])legacy['NEW:'+encodeURIComponent(name+'|'+team)]=ids[key];}}
 legacy['탐 슨']=ids['탐슨|cbo'];legacy['탐슨|swings']=ids['탐슨|cbo'];legacy['NEW:'+encodeURIComponent('탐 슨')]=ids['탐슨|cbo'];legacy['NEW:'+encodeURIComponent('탐슨|swings')]=ids['탐슨|cbo'];legacy['탐슨|cj']=ids['탐슨'];legacy['박성훈|ks']=ids['박성훈|current'];legacy['박성훈|nxt']=ids['박성훈|current'];legacy['하예찬']=ids['백예찬'];legacy['박건우|cj']=ids['박건우'];
 const all=[...rosters,...base.rosters.filter(r=>r.season!=='vbo5')].map(r=>({...r,id:ids[r.id]||legacy[r.id]||r.id}));
 return {profiles:byId,identityKeys:legacy,conflicts:[...conflicts],rosters:all};
}
const makeState=()=>({players:buildEntries(applyAdminExtras(applyIdentityRules(merge(),currentAdminContent().identityRules),currentAdminContent()),currentAdminContent(),currentMoves().seasons,teamId,playerMoves,isRetired),status:sources.vbo.status,updatedAt:sources.vbo.updatedAt,cboStatus:sources.cbo.status,cboUpdatedAt:sources.cbo.updatedAt});let state=makeState();
const emit=()=>{state=makeState();listeners.forEach(f=>f())};
let rebuildTimer;
subscribeSeason(()=>{if(rebuildTimer)return;rebuildTimer=setTimeout(()=>{rebuildTimer=null;emit()},50)});
subscribeAdminContent(emit);
subscribeMoves(emit);
export const currentPlayers=()=>state.players;
async function read(k){try{const d=await trackedJson('/api/'+k+'-roster',{cache:'no-store',signal:AbortSignal.timeout(35000)});if(!Array.isArray(d.rosters)||!d.rosters.length||!d.updatedAt)throw Error();sources[k]={...d,status:'live'};try{localStorage.setItem(keys[k],JSON.stringify(d))}catch{}}catch{sources[k].status=sources[k].updatedAt?'cached':'snapshot'}}
export async function refreshRoster(){if(pending)return pending;pending=Promise.all([read('vbo'),read('cbo')]).then(emit).finally(()=>pending=null);return pending}
function subscribe(f){listeners.add(f);return()=>listeners.delete(f)}
export function useRosterData(){return useSyncExternalStore(subscribe,()=>state)}
export function useRosterRefresh(){useEffect(()=>{refreshRoster();const timer=setInterval(refreshRoster,300000);return()=>clearInterval(timer)},[])}
