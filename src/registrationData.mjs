// A registration is independent of the current roster and of appearances in a game.
// Never turn an empty column, invalid list, unresolved identity or future game into FA credit.
export const registrationTeams=['bal','seureopge','dmrt','cj','ks','lu'];
export function validRegistrationData(d){
 return d?.season==='vbo5'&&d.roundCount===35&&d.limit===32&&typeof d.updatedAt==='string'&&Number.isFinite(Date.parse(d.updatedAt))&&Array.isArray(d.rounds)&&d.rounds.length===210&&new Set(d.rounds.map(r=>r.team+':'+r.round)).size===210&&d.rounds.every(r=>r.season==='vbo5'&&registrationTeams.includes(r.team)&&Number.isInteger(r.round)&&r.round>=1&&r.round<=35&&['submitted','pending','invalid'].includes(r.status)&&Array.isArray(r.names)&&r.names.every(n=>typeof n==='string'&&n.trim())&&Array.isArray(r.issues)&&(r.status==='pending'?r.names.length===0:r.status==='submitted'?r.names.length>0&&r.names.length<=32&&r.issues.length===0&&new Set(r.names.map(n=>n.normalize('NFC'))).size===r.names.length:r.issues.length>0));
}
const norm=n=>String(n||'').normalize('NFC').trim();
// Match only a unique known identity with evidence of association with this club.
// Keep source names unchanged and leave ambiguous or unknown names unresolved.
export function resolveRegistration(entry,players){
 const eligible=Object.entries(players?.profiles||{}).filter(([,p])=>[...(p.rosters||[]),...(p.records||[]),...(p.sourceIdentities||[])].some(r=>[r.team,r.entryOrigin,r.latestTeam].includes(entry.team)));
 const rows=entry.names.map(name=>{
  const found=eligible.filter(([,p])=>[p.name,p.displayName,...(p.sourceIdentities||[]).map(r=>r.name)].some(n=>norm(n)===norm(name)));
  return {name,playerId:found.length===1?found[0][0]:null,identityStatus:found.length===1?'resolved':found.length?'ambiguous':'unresolved'};
 });
 const duplicates=new Set(rows.filter(r=>r.playerId&&rows.filter(x=>x.playerId===r.playerId).length>1).map(r=>r.playerId));
 return {...entry,players:rows.map(r=>duplicates.has(r.playerId)?{...r,playerId:null,identityStatus:'ambiguous'}:r),creditStatus:'unconfirmed'};
}

// Schedule pages can contain a multi-game series; their page index is not a
// club's game number. Use the first match for that club as a starting point.
export function registrationStart(games,groups,team){
 const isClubGame=g=>g.home===team||g.away===team;
 const all=(games||[]).filter(g=>isClubGame(g)&&g.label!=='타이브레이커'&&Number.isInteger(g.round)).sort((a,b)=>a.round-b.round);
 const first=(groups||[]).flat().filter(g=>isClubGame(g)&&g.label!=='타이브레이커'&&Number.isInteger(g.round)).sort((a,b)=>a.round-b.round)[0];
 if(!first||all.length!==35||new Set(all.map(g=>g.round)).size!==35)return 1;
 const i=all.findIndex(g=>g.round===first.round);return i<0?1:i+1;
}
