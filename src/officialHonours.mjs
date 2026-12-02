// Historical source snapshots: CBO 1 awards and VBO/WBO + CBO drafts.
// Bind to existing post-identity-rule profiles, never create or reassign IDs.
export const sameTeam=(a,b)=>!!a&&!!b&&({nike:'seureopge',kfc:'seureopge',adidas:'ks',knightx:'ks',nxt:'ks',sb:'ydp'}[a]||a)===({nike:'seureopge',kfc:'seureopge',adidas:'ks',knightx:'ks',nxt:'ks',sb:'ydp'}[b]||b);
const league=s=>String(s||'').startsWith('cbo')?'CBO':'VBO';
const norm=n=>String(n||'').replace(/\s+/g,'').normalize('NFC');
const alias=n=>({'하예찬':'백예찬','탐 슨':'탐슨'})[n]||n;
const families=p=>{const t=String(p||'').toUpperCase();const s=new Set();if(/TWP|투타겸업/.test(t))return new Set(['P','C','IF','OF','DH']);if(/UTIL|\bUT\b|유틸/.test(t))return new Set(['C','IF','OF','DH']);if(/\b(?:SP|RP|CP|P)\b|투수/.test(t))s.add('P');if(/\bC\b|포수/.test(t))s.add('C');if(/\b(?:IF|1B|2B|3B|SS)\b|루수|유격수|내야수/.test(t))s.add('IF');if(/\b(?:OF|LF|RF|CF)\b|외야수/.test(t))s.add('OF');if(/\bDH\b|지명타자/.test(t))s.add('DH');return s;};
const matchesPosition=(a,b)=>{const x=families(a),y=families(b);return !x.size||!y.size||[...x].some(v=>y.has(v));};
const evidence=p=>[...(p.rosters||[]),...(p.recordAffiliations||[]),...(p.records||[]).flatMap(r=>[r,...(r.stintTeams||r.teams||[]).map(team=>({...r,team}))])];
const nameMatches=(p,event)=>[p.name,...(p.sourceIdentities||[]).map(x=>x.name)].some(n=>norm(alias(n))===norm(alias(event.name)) || (league(event.season)==='CBO'&&event.name==='박건우'&&n==='엄'));
const unique=a=>a.length===1?a[0]:null;
export function resolveOfficialOwner(players,event,{draft=false,strict=false}={}){
 const candidates=Object.entries(players.profiles||{}).filter(([,p])=>nameMatches(p,event)).map(([id,p])=>({id,rows:evidence(p).filter(r=>league(r.season)===league(event.season))})).filter(x=>x.rows.length);
 const sameSeason=candidates.filter(c=>c.rows.some(r=>r.season===event.season));
 const compatible=r=>draft?matchesPosition(event.position,r.position):event.kind==='title'?(r.kind?(!event.recordKind||r.kind===event.recordKind):!event.position||matchesPosition(event.position,r.position)):true;
 const exact=sameSeason.filter(c=>c.rows.some(r=>r.season===event.season&&sameTeam(r.team,event.team)&&compatible(r)));
 if(exact.length)return unique(exact)?.id||null;
 if(draft&&strict)return null;
 // For awards, a named team can refer to a subsequent registration (e.g. GG after transfer).
 // Do not choose among multiple same-season owners by name alone.
 if(!draft){
  const eligible=sameSeason.filter(c=>c.rows.some(r=>r.season===event.season&&compatible(r)));
  if(!event.team)return unique(eligible)?.id||null;
  const corroborated=eligible.filter(c=>c.rows.some(r=>sameTeam(r.team,event.team)));
  if(corroborated.length)return unique(corroborated)?.id||null;
  // A unique same-season source identity is sufficient only for a named honour
  // whose published team can differ from the season club; no cross-league fallback.
  return event.kind==='honour'&&candidates.length===1?unique(eligible)?.id||null:null;
 }
 const teamHistory=candidates.filter(c=>c.rows.some(r=>sameTeam(r.team,event.team)&&compatible(r)));
 if(teamHistory.length)return unique(teamHistory)?.id||null;
 // A draft may precede the first roster entry or an immediate trade. Require
 // a unique league identity and compatible position before attaching it.
 const pos=candidates.filter(c=>c.rows.some(compatible));
 return candidates.length===1&&sameSeason.length===1?unique(pos)?.id||null:null;
}
export const draftLabel=d=>`${d.season.startsWith('wbo')?'WBO 2023-'+d.season.slice(3)+'시즌':d.season.slice(0,3).toUpperCase()+' '+d.season.slice(3)+'시즌'} ${d.special?'특별지명'+(d.round?' ':''):''}${d.round?d.round+'라운드':''} (${d.teamName})`;
export function applyOfficialHonours(players,source){
 const profiles={...players.profiles};const audit={draftLinked:0,awardLinked:0,unlinkedDrafts:[],unlinkedAwards:[]};
 // Distinct picks of the same name in one draft must be resolved separately.
 const draftKey=d=>d.season+'|'+norm(d.name);
 const counts=new Map();for(const d of source.drafts)counts.set(draftKey(d),(counts.get(draftKey(d))||0)+1);
 const resolved=source.drafts.map(d=>({d,id:resolveOfficialOwner(players,d,{draft:true,strict:counts.get(draftKey(d))>1})}));
 for(const {d,id} of resolved){
  if(!id||resolved.some(x=>x.d!==d&&x.id===id&&draftKey(x.d)===draftKey(d))){audit.unlinkedDrafts.push(d);continue;}
  const p=profiles[id],drafts=p.drafts||[];
  if(!drafts.some(x=>x.season===d.season&&x.team===d.team&&x.round===d.round&&x.special===d.special))profiles[id]={...p,drafts:[...drafts,d]};
  audit.draftLinked++;
 }
 // Keep official metadata separate from administrative awards and move ownership.
 for(const a of source.awards){const id=resolveOfficialOwner(players,a);if(!id){audit.unlinkedAwards.push(a);continue;}const p=profiles[id],officialAwards=p.officialAwards||[];if(!officialAwards.some(x=>x.season===a.season&&x.team===a.team&&x.label===a.label))profiles[id]={...p,officialAwards:[...officialAwards,{...a,official:true}]};audit.awardLinked++;}
 return {...players,profiles,officialHonoursAudit:audit};
}
