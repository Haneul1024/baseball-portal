// The record ledger is independent of current registrations. Club rows provide
// membership evidence; league rows provide season totals, never both together.
import {career,finite} from './careerStats.mjs';
const distinct=a=>[...new Set(a.filter(Boolean))];
const teamOf=r=>r.team&&r.team!=='transfer'?r.team:null;
const counts=['games','pa','ab','hits','doubles','triples','hr','rbi','runs','sf','gdp','sb','cs','walks','so','gw','ip','wins','losses','sv','hold','bs','cg','sho','er'];
function combined(rows,kind){
 const o={...rows[0],team:'transfer'};
 for(const k of counts){delete o[k];if(rows.every(r=>finite(r[k])))o[k]=rows.reduce((s,r)=>s+r[k],0)}
 for(const k of ['avg','obp','slg','ops','era','whip','woba','wrc','war','fip','baa','erap','wpct','sbpct'])delete o[k];
 const {partial,...rates}=career(rows.map(r=>({...r,season:'aggregate'})),kind);
 for(const k of ['avg','obp','slg','ops','era','whip'])if(finite(rates[k]))o[k]=rates[k];
 return o;
}
export function reconcileRecords(profiles,sources,{keyFor,nameFor,ensure}){
 const audit={newProfiles:0,recordGroups:0,affiliations:0,ambiguous:[]};
 const obtain=(id,name)=>{if(!profiles[id])audit.newProfiles++;return ensure(id,name)};
 const addHistory=(p,r,season)=>{const t=teamOf(r);if(!t)return;const list=p.recordAffiliations||(p.recordAffiliations=[]);if(!p.rosters.some(x=>x.season===season&&x.team===t)&&!list.some(x=>x.season===season&&x.team===t)){list.push({season,team:t,name:p.name,position:r.position||'',recordOnly:true});audit.affiliations++}};
 for(const [season,stage,dataset] of sources){if(!dataset)continue;const league=season.startsWith('cbo')?'CBO':'VBO';
 for(const kind of ['bat','pitch']){
  const block=dataset[kind];if(!block)continue;
  const groups=new Map();const g=(id,name)=>{if(!groups.has(id))groups.set(id,{id,name,club:[],league:[]});return groups.get(id)};
  const identify=(r,t)=>{const name=nameFor(r.name,t,league);return {name,id:keyFor(name,t,season,r.position)}};
  for(const r of block.club||[]){const t=teamOf(r);if(!r.name||!t)continue;const {name,id}=identify(r,t);g(id,name).club.push(r);addHistory(obtain(id,name),r,season)}
  for(const r of block.league||[]){if(!r.name)continue;const t=teamOf(r);if(t){const {id,name}=identify(r,t);g(id,name).league.push(r);continue;}
   const candidates=(block.club||[]).filter(x=>teamOf(x)&&nameFor(x.name,x.team,league)===nameFor(r.name,x.team,league));
   const ids=distinct(candidates.map(x=>identify(x,x.team).id));
   if(ids.length>1){audit.ambiguous.push({season,stage,kind,name:r.name,teams:distinct(candidates.map(x=>x.team))});continue;}
   const hint=r.latestTeam||candidates[0]?.team||r.stintTeams?.[0]||r.teams?.[0];
   const {id,name}=identify(r,hint);g(ids[0]||id,name).league.push(r);
  }
  for(const {id,name,club,league:official} of groups.values()){
   const p=obtain(id,name);const old=p.records.filter(r=>r.season===season&&r.stage===stage&&r.kind===kind);
   // Existing manually curated final club has precedence; do not infer chronology from sheet order.
   const teams=distinct([...club.map(teamOf),...official.flatMap(r=>[...(r.stintTeams||r.teams||[]),teamOf(r),r.latestTeam])]);
   const verified=old.find(r=>r.team==='transfer'&&teams.includes(r.latestTeam))?.latestTeam||official.find(r=>teams.includes(r.latestTeam))?.latestTeam||null;
   let rows;
   const total=official.find(r=>r.team==='transfer');
   if(total&&official.length===1)rows=[{...total,...(teams.length?{stintTeams:verified?[...teams.filter(t=>t!==verified),verified]:teams}:{}),latestTeam:verified,stintOrderKnown:!!verified}];
   else if(teams.length>1&&club.length>1){rows=[{...combined(club,kind),stintTeams:verified?[...teams.filter(t=>t!==verified),verified]:teams,latestTeam:verified,stintOrderKnown:!!verified}];}
   else rows=official.length?official:club;
   if(!rows.length)continue;
   for(const r of rows){addHistory(p,r,season);for(const t of r.stintTeams||r.teams||[])addHistory(p,{...r,team:t},season)}
   // Preserve existing enriched fields when the same club or authoritative aggregate matches.
   p.records=p.records.filter(r=>!(r.season===season&&r.stage===stage&&r.kind===kind));
   for(const r of rows){const prior=old.find(x=>x.team===r.team);p.records.push({...prior,...r,season,stage,kind});}
   audit.recordGroups++;
  }
 }
 }
 return audit;
}
