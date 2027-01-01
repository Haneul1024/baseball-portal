export const entryLabels={first:'1군',second:'2군',rehab:'재활군',military:'군보류',unassigned:'미분류'};
export const affiliates={ks:'nxt',bal:'sb'};
export const entryTeams=['ks','bal','cj','dmrt','lu','seureopge','ax','gs','naver','rode','royal','renault','swings','crown','hanjin','nxt','sb'];
const current=r=>['vbo5','cbo2'].includes(r.season);
const clean=s=>String(s||'').replace(/\s/g,'');
const transitions=new Set(['군보류','군보류해제','군복귀','현역복귀','영입','트레이드','방출','은퇴','웨이버공시','FA','복귀']);
function militaryStamp(m,team){
 const text=JSON.stringify([team,m.season,m.date,m.no,m.name,m.from,m.to]);
 let h=14695981039346656037n;
 for(const c of text)h=BigInt.asUintN(64,(h^BigInt(c.codePointAt(0)))*1099511628211n);
 return h.toString(16).padStart(16,'0');
}
const militarySeed=new Set(['박진우','신민재','홍성민','오동건']);
export function buildEntries(players,content,moveSeasons,teamId,playerMoves,isRetired){
 const profiles={...players.profiles}, history=players.rosters.filter(r=>!current(r)), groups={};
 const add=(r)=>{const a=groups[r.team]??=[];if(!a.some(x=>x.id===r.id))a.push(r)};
 for(const r of players.rosters.filter(current)){
  if(r.shared)continue; // synthetic shared rows are never independent registrations
  const p=profiles[r.id];if(!p||['이신동','정운홍'].includes(p.name)||p.adminStatus==='은퇴')continue;
  const events=playerMoves(players,moveSeasons,r.id,teamId,r.season==='cbo2'?'CBO':'VBO');
  if(p.adminStatus!=='현역 복귀'&&isRetired(events))continue;
  // A real CBO registration with the same identity and parent registration is represented only once.
  if(['nxt','sb'].includes(r.team)&&players.rosters.some(x=>current(x)&&!x.shared&&x.id===r.id&&affiliates[x.team]===r.team))continue;
  add({...r,entryOrigin:r.team});
 }
 // Military entries may be absent from the current sheet. Resolve each identity from previous team history,
 // or the four known team-less Naver events confirmed for CBO season 2.
 const events=moveSeasons.flatMap(s=>s.rows||[]).filter(r=>transitions.has(clean(r.type))).sort((a,b)=>String(b.date).localeCompare(String(a.date),undefined,{numeric:true})||Number(b.no)-Number(a.no));
 for(const m of events.filter(x=>clean(x.type)==='군보류')){
  let team=teamId(m.to)||teamId(m.from);const name=m.name;
  const candidates=Object.entries(profiles).filter(([,p])=>p.name===name||p.sourceIdentities?.some(x=>x.name===name));
  if(!team&&m.season==='cbo2'&&m.date==='26.11.25'&&militarySeed.has(name))team='naver';
  if(!team){const found=new Set(candidates.flatMap(([,p])=>[...p.rosters,...p.records].filter(r=>String(r.season).startsWith(m.season.slice(0,3))).map(r=>r.latestTeam||r.team)).filter(t=>entryTeams.includes(t)));if(found.size===1)team=[...found][0];}
  if(!team||!entryTeams.includes(team))continue;
  const matches=candidates.filter(([id,p])=>!(name==='홍성민'&&team==='naver'&&p.identityKey!=='홍성민|naver')).filter(([id,p])=>(groups[team]||[]).some(r=>r.id===id)||[...p.rosters,...p.records].some(r=>(r.latestTeam||r.team)===team));
  if(matches.length>1||(!matches.length&&candidates.length&&!(name==='홍성민'&&team==='naver')))continue;
  let [id,p]=matches[0]||[];if(!id){const oldId='NEW:'+encodeURIComponent(name+'|'+team);id=content.idPromotions?.[oldId]||oldId;p={name,identityKey:name+'|'+team,rosters:[],records:[],awards:[]};}
  const later=events.find(x=>x.name===name&&x.season.slice(0,3)===m.season.slice(0,3)&&([teamId(x.to),teamId(x.from)].includes(team)||(!teamId(x.to)&&!teamId(x.from)&&(name!=='홍성민'||(x===m&&team==='naver')))));
  if(clean(later?.type)!=='군보류'||p.adminStatus==='은퇴')continue;
  profiles[id]=p;
  const old=(groups[team]||[]).find(r=>r.id===id);const source=[...p.rosters,...p.records].filter(r=>(r.latestTeam||r.team)===team).at(-1);
  const stamp=militaryStamp(later,team);
  if(old){old.military=true;old.releaseStamp=stamp;}else add({releaseStamp:stamp,id,name:p.name,displayName:p.displayName,team,season:m.season,position:source?.position||'-',salary:null,development:false,entryOrigin:team,military:true});
 }
 const base={},display=[];
 for(const [team,rows] of Object.entries(groups)){
  const saved=content.entries?.[team];
  const config=saved?{...saved}:null;
  for(const r of rows){
   const v=config?.[r.id];
   if(v?.startsWith('release:')){
    const [,stamp,choice]=v.split(':');
    if(r.releaseStamp===stamp){r.military=false;config[r.id]=choice;}
    else if(!r.military)config[r.id]=choice;
    else delete config[r.id];
   }
  }
  const ordinary=rows.filter(r=>!r.military&&config?.[r.id]!=='military'&&!r.development);const oversized=ordinary.length>32;
  base[team]=rows.map(r=>({...r,entry:r.military?'military':config?.[r.id]|| (config?'unassigned':r.development?'second':oversized?'unassigned':'first')}));
  for(const r of base[team]){
   const destination=affiliates[team]&&['second','rehab'].includes(r.entry)?affiliates[team]:team;
   display.push({...r,team:destination,entrySourceSeason:r.season,season:destination!==team?'cbo2':r.season,entryAffiliate:destination!==team});
  }
 }
 const byId=new Map();for(const r of display){const a=byId.get(r.id)||[];a.push(r);byId.set(r.id,a);}
 for(const [id,p] of Object.entries(profiles)){profiles[id]={...p,rosters:[...p.rosters.filter(r=>!current(r)),...(byId.get(id)||[])]};}
 const identityKeys={...players.identityKeys};for(const [id,p] of Object.entries(profiles)){if(!identityKeys[p.identityKey])identityKeys[p.identityKey]=id;const old='NEW:'+encodeURIComponent(p.identityKey);if(!identityKeys[old])identityKeys[old]=id;}
 return {...players,profiles,identityKeys,rosters:[...history,...display],entryBase:base};
}

/* PORTAL_FEATURES_V1 */
