import {canonicalName,identityName,isCboTeam,fixedIdentityKey} from './playerNames.js'
import {identityTeam} from './affiliates.js'
const clean=s=>String(s??'').trim().replace(/\s+/g,'');
const leagueOf=r=>r.season.startsWith('cbo')?'CBO':'VBO';
export function moveIdentity(r,teamId){
 const from=teamId(r.from),to=teamId(r.to),team=r.name==='박건우'&&isCboTeam(from)?from:to||from;
 const name=identityName(r.name,team,leagueOf(r));
 if(name==='홍성민'&&!team&&r.season==='cbo2'&&r.date==='26.11.25'&&clean(r.type)==='군보류')return {name,from:'naver',to:undefined,fixed:'홍성민|naver'};
 return {name,from,to,fixed:fixedIdentityKey(name,team,r.season,undefined,leagueOf(r))};
}
export function dedupeMoves(rows,teamId,preferred='VBO'){
 const key=r=>{const {name,from,to}=moveIdentity(r,teamId);return JSON.stringify([clean(r.date),clean(r.type),name,identityTeam(from)||clean(r.from),identityTeam(to)||clean(r.to),clean(r.contract)]);};
 const groups=new Map();for(const r of rows){const k=key(r);if(!groups.has(k))groups.set(k,{VBO:[],CBO:[]});groups.get(k)[leagueOf(r)].push(r);}
 const result=[];for(const g of groups.values()){const a=g[preferred],b=g[preferred==='VBO'?'CBO':'VBO'];result.push(...a,...b.slice(a.length));}
 return result.sort((a,b)=>b.date.localeCompare(a.date,undefined,{numeric:true})||(leagueOf(a)===leagueOf(b)?Number(b.no)-Number(a.no):0));
}
export function playerMoves(seasons,name,id,teamId,preferred='VBO'){
 const team=id?.includes('|')?id.split('|')[1]:null;
 const rows=seasons.flatMap(s=>s.rows).filter(r=>{const m=moveIdentity(r,teamId);if(m.name!==canonicalName(name))return false;if(m.fixed)return m.fixed===(id||canonicalName(name));return !team||[m.from,m.to].map(identityTeam).includes(identityTeam(team));});
 return dedupeMoves(rows,teamId,preferred);
}
export function isRetired(rows){const status=rows.find(r=>['은퇴','은퇴취소','현역복귀','은퇴복귀'].includes(clean(r.type)));return clean(status?.type)==='은퇴';}
export function isMilitary(rows){const status=rows.find(r=>['군보류','군보류해제','군복귀','현역복귀','영입','트레이드','방출','은퇴','웨이버공시','FA'].includes(clean(r.type)));return clean(status?.type)==='군보류';}

// Resolve ownership on the final, manually edited identity graph, not by name alone.
const ownerIndexes=new WeakMap();
function ownerIndex(players){
 let index=ownerIndexes.get(players);if(index)return index;
 index=new Map();for(const [id,p] of Object.entries(players.profiles||{})){
  const names=new Set([p.name,...(p.sourceIdentities||[]).map(x=>x.name)].map(canonicalName));
  const rows=[...(p.rosters||[]),...(p.records||[]),...(p.recordAffiliations||[]),...(p.awards||[])];
  const evidence=rows.flatMap(r=>[r.team,r.latestTeam,...(r.stintTeams||r.teams||[])].filter(t=>t&&t!=='transfer').map(t=>({season:r.entrySourceSeason||r.season,team:identityTeam(t)})));
  for(const name of names){const a=index.get(name)||[];a.push({id,p,evidence});index.set(name,a);}
 }
 ownerIndexes.set(players,index);return index;
}
export function moveOwner(players,r,teamId){
 const m=moveIdentity(r,teamId), league=leagueOf(r), teams=[m.from,m.to].filter(Boolean).map(identityTeam);
 const candidates=ownerIndex(players).get(m.name)||[];
 const sameLeague=e=>leagueOf(e)===league;
 // Explicitly confirmed distinct Tyler identities. Until the administrator splits
 // Naver records, do not show Naver transactions on the original VBO profile.
 let eligible=candidates.filter(c=>!(m.name==='타일러'&&teams.includes('naver')&&c.id==='P00556'));
 if(m.fixed){const target=players.identityKeys?.[m.fixed];const fixed=eligible.filter(c=>c.id===target||c.p.identityKey===m.fixed||c.p.sourceKeys?.includes(m.fixed));if(fixed.length)eligible=fixed;else return null;}
 const ranked=eligible.map(c=>({id:c.id,score:c.evidence.some(e=>e.season===r.season&&teams.includes(e.team))?3:c.evidence.some(e=>sameLeague(e)&&teams.includes(e.team))?2:!teams.length&&c.evidence.some(e=>e.season===r.season)?1:0}));
 const max=Math.max(0,...ranked.map(c=>c.score));const best=ranked.filter(c=>c.score===max&&max>0);
 if(best.length===1)return best[0].id;
 if(best.length>1)return null;
 // Team-less confirmed events and unambiguous historical names can use league evidence.
 if(eligible.length===1&&(m.fixed||(!teams.length&&eligible[0].evidence.some(sameLeague))))return eligible[0].id;
 return null;
}
export function ownedPlayerMoves(players,seasons,id,teamId,preferred='VBO'){
 if(!id)return [];const resolved=players.profiles[id]?id:players.identityKeys?.[id];
 return dedupeMoves(seasons.flatMap(s=>s.rows||[]).filter(r=>moveOwner(players,r,teamId)===resolved),teamId,preferred);
}
