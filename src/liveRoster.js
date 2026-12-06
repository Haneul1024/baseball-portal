import {temporaryId,planPromotions} from './idPromotion.mjs'
import {applyOfficialHonours} from './officialHonours.mjs'
import officialHonours from './data/honours-draft.json'
import {reconcileRecords} from './recordProfiles.mjs'
import vboRecords from './data/vbo-records.json'
import vbo4Post from './data/vbo4-post.json'
import {buildEntries} from './entryRoster.mjs'
import {currentMoves,subscribeMoves,teamId} from './liveMoves.js'
import {ownedPlayerMoves,isRetired} from './playerStatus.js'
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
function merge(content){
 const promotions=content.idPromotions||{};
 const conflicts=new Set(base.conflicts),teamsByName=new Map();
 let rows=sharedRows(sources.vbo.rosters.map(r=>({...r,name:canonicalName(r.name)})),sources.cbo.rosters.filter(r=>r.name!=='박건우').map(r=>({...r,name:canonicalName(r.name)})));
 // Confirmed duplicate: retain the current 스럽게 registration over the stale CJ row.
 if(rows.some(r=>r.name==='최동빈'&&r.season==='vbo5'&&identityTeam(r.team)==='seureopge'))rows=rows.filter(r=>!(r.name==='최동빈'&&r.season==='vbo5'&&identityTeam(r.team)==='cj'));
 if(rows.some(r=>r.name==='홍삼각'&&identityTeam(r.team)==='ks'))rows=rows.filter(r=>!(r.name==='홍삼각'&&identityTeam(r.team)==='dmrt'));
 for(const r of rows){if(!teamsByName.has(r.name))teamsByName.set(r.name,new Set());teamsByName.get(r.name).add(identityTeam(r.team))}
 for(const [name,teams] of teamsByName)if(teams.size>1&&!['홍삼각','최동빈','이종빈','백예찬','엄','박준우','이선우','박성훈'].includes(name))conflicts.add(name);
 const registeredKey=(name,team)=>{const scoped=name+'|'+(identityTeam(team)||'unresolved');if(Object.hasOwn(registry,scoped))return scoped;if(Object.hasOwn(registry,name))return name;
  // A promoted scoped identity keeps its number even when the other same-name
  // player leaves the active roster. Never guess across a new ambiguity.
  if(promotions['NEW:'+encodeURIComponent(scoped)]&&(conflicts.has(name)||!promotions['NEW:'+encodeURIComponent(name)]))return scoped;
  return null;};
 const keyFor=(name,team,season,position)=>fixedIdentityKey(name,team,season,position)??registeredKey(name,team)??(conflicts.has(name)?name+'|'+(identityTeam(team)||'unresolved'):name);
 // A live roster conflict must not split an established identity. Explicit fixed
 // identities and registered scoped keys still take precedence.
 for(const name of [...conflicts])if(Object.hasOwn(registry,name)&&!base.conflicts.includes(name))conflicts.delete(name);
 const profiles=Object.create(null);
 for(const [id,p] of Object.entries(base.profiles))profiles[id]={...p,rosters:p.rosters.filter(r=>r.season!=='vbo5'),records:[...p.records],awards:[...p.awards]};
 const ensure=(id,name)=>profiles[id]||(profiles[id]={name,rosters:[],records:[],awards:[]});
 const rosters=rows.map(r=>({...r,id:keyFor(r.name,r.team,r.season,r.position)}));
 for(const r of rosters)ensure(r.id,r.name).rosters.push(r);
 reconcileRecords(profiles,[...Object.entries(vboRecords).map(([sid,d])=>[sid,'regular',d]),['vbo4','post',vbo4Post],['cbo1','regular',currentCboHistory().records||cboRecords],['vbo5','regular',currentSeason().records],['cbo2','regular',currentCboSeason().records]],{keyFor,nameFor:identityName,ensure});
 for(const [id,p] of Object.entries(profiles)){p.rosters.push(...(p.recordAffiliations||[]).filter(r=>!['vbo5','cbo2'].includes(r.season)).map(r=>({...r,id,development:false,salary:null})));p.recordAffiliations=(p.recordAffiliations||[]).filter(r=>['vbo5','cbo2'].includes(r.season));}
 const rawIds=Object.keys(profiles).map(k=>registry[k]||'NEW:'+encodeURIComponent(k));
 const ids=Object.fromEntries(Object.keys(profiles).map(k=>{const raw=registry[k]||'NEW:'+encodeURIComponent(k);return [k,promotions[raw]||raw]}));
 const byId=Object.fromEntries(Object.entries(profiles).map(([k,p])=>[ids[k],{...p,identityKey:k,rosters:p.rosters.map(r=>({...r,id:ids[k]}))}]));
 const legacy={...ids};
 for(const [key,id] of Object.entries(ids)){const old='NEW:'+encodeURIComponent(key);legacy[old]=id;if(promotions[old])legacy[promotions[old]]=id;}
 // Redirect obsolete generated routes without adding duplicate profiles or stats.
 const aliasTeams=new Set([...rows.map(r=>identityTeam(r.team)),...base.rosters.map(r=>identityTeam(r.team)),'ks','cj','seureopge','nxt','nike','adidas','knightx','unresolved']);
 for(const [key,id] of Object.entries(ids)){if(!Object.hasOwn(registry,key)||key.includes('|')||Object.keys(registry).some(k=>k.startsWith(key+'|'))||key==='홍성민')continue;for(const team of aliasTeams){if(!team)continue;const scoped=key+'|'+team;if(keyFor(key,team)===key&&!ids[scoped]){legacy[scoped]=id;legacy['NEW:'+encodeURIComponent(scoped)]=id}}}
 for(const old of ['홍삼각|dmrt','홍삼각|ks','홍삼각|nxt'])legacy[old]=ids['홍삼각'];
 for(const name of ['박준우','이선우']){for(const team of ['ks','nxt','knightx','adidas','nike','seureopge','cj','dmrt','lu','bal'])legacy[name+'|'+team]=ids[name];for(const team of ['ks','nxt','rode']){const key=fixedIdentityKey(name,team);if(ids[key])legacy['NEW:'+encodeURIComponent(name+'|'+team)]=ids[key];}}
 legacy['탐 슨']=ids['탐슨|cbo'];legacy['탐슨|swings']=ids['탐슨|cbo'];legacy['NEW:'+encodeURIComponent('탐 슨')]=ids['탐슨|cbo'];legacy['NEW:'+encodeURIComponent('탐슨|swings')]=ids['탐슨|cbo'];legacy['탐슨|cj']=ids['탐슨'];legacy['박성훈|ks']=ids['박성훈|current'];legacy['박성훈|nxt']=ids['박성훈|current'];legacy['하예찬']=ids['백예찬'];legacy['박건우|cj']=ids['박건우'];
 const historicalEvidence=Object.entries(profiles).flatMap(([id,p])=>p.rosters.filter(r=>r.recordOnly&&!['vbo5','cbo2'].includes(r.season)&&!base.rosters.some(x=>x.id===id&&x.season===r.season&&x.team===r.team)).map(r=>({...r,id,development:false,salary:null})));
 const all=[...rosters,...base.rosters.filter(r=>r.season!=='vbo5'),...historicalEvidence].map(r=>({...r,id:ids[r.id]||legacy[r.id]||r.id}));
 return {profiles:byId,identityKeys:legacy,conflicts:[...conflicts],rosters:all,rawIds};
}
function makePlayers(content){
 const raw=merge(content);
 const result=buildEntries(applyAdminExtras(applyOfficialHonours(applyIdentityRules(raw,content.identityRules),officialHonours),content),content,currentMoves().seasons,teamId,ownedPlayerMoves,isRetired);
 const identityKeys={...result.identityKeys};
 for(const [old,id] of Object.entries(content.idPromotions||{})){const resolved=identityKeys[id]|| (result.profiles[id]?id:null);if(resolved)identityKeys[old]=resolved;}
 return {...result,identityKeys};
}
const makeState=()=>({players:makePlayers(currentAdminContent()),status:sources.vbo.status,updatedAt:sources.vbo.updatedAt,cboStatus:sources.cbo.status,cboUpdatedAt:sources.cbo.updatedAt});let state=makeState();
// Compare the complete visible player graph, roster, and entry data after normalizing only IDs.
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
function snapshot(p,map={}){
 const id=x=>map[x]||x;
 const row=r=>({...r,...(r.id?{id:id(r.id)}:{})});
 const profiles=Object.fromEntries(Object.entries(p.profiles).map(([k,v])=>[id(k),{...v,rosters:v.rosters.map(row)}]));
 return JSON.stringify(stable({profiles,rosters:p.rosters.map(row),entryBase:Object.fromEntries(Object.entries(p.entryBase||{}).map(([k,v])=>[k,v.map(row)])),warnings:p.identityWarnings||[]}));
}
export function previewIdPromotion(content){
 const before=makePlayers(content);const candidates=[...new Set([...before.rawIds,...Object.keys(before.profiles)].filter(id=>id.startsWith('NEW:')))];if(candidates.some(id=>!temporaryId(id)))throw Error('허용 형식을 벗어난 임시 ID를 먼저 검수하세요.');const ids=candidates;
 const plan=planPromotions(content,ids,Object.values(registry));
 const after=makePlayers(plan.content);
 const mismatches=[];
 if(before.identityWarnings?.length||after.identityWarnings?.length)mismatches.push('기존 식별 규칙 충돌을 먼저 해결하세요.');
 if(snapshot(before,plan.map)!==snapshot(after))mismatches.push('전환 전후 선수·기록·엔트리 데이터가 일치하지 않습니다.');
 for(const [old,prior] of Object.entries(before.identityKeys)){if(prior&&after.identityKeys[old]!== (plan.map[prior]||prior))mismatches.push('기존 주소 연결 충돌: '+old);}
 for(const [key,value] of Object.entries(before.adminRoutes||{})){const [source,group]=JSON.parse(key);const next=JSON.stringify([plan.map[source]||source,group]);if(after.adminRoutes?.[next]!== (plan.map[value]||value))mismatches.push('분리 경로 연결 충돌: '+source);}
 const dormant=Object.keys(plan.added).filter(k=>!ids.includes(k));
 return {ids,added:plan.added,mismatches,dormant,signature:snapshot(before),profileCount:Object.keys(before.profiles).length,remaining:Object.keys(after.profiles).filter(id=>id.startsWith('NEW:')).length};
}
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
