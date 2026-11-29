// Preserve source names and identifiers; display overrides never change source matching.
export function applyAdminExtras(players,content){
 const profiles={...players.profiles};const lookup=id=>profiles[id]?id:players.identityKeys[id];
 for(const [id,v] of Object.entries(content.playerInfo||{})){const k=lookup(id);if(!profiles[k])continue;const p=profiles[k];profiles[k]={...p,displayName:v.name||p.name,adminStatus:v.status||''};}
 for(const a of content.awards||[]){const k=lookup(a.playerId);if(!profiles[k])continue;const p=profiles[k];if(p.awards.some(x=>x.season===a.season&&x.team===a.team&&x.label===a.label))continue;profiles[k]={...p,awards:[...p.awards,{season:a.season,team:a.team,label:a.label,admin:true}]};}
 return {...players,profiles,rosters:players.rosters.map(r=>({...r,displayName:profiles[r.id]?.displayName}))};
}
export function adminRetired(p,automatic){return p?.adminStatus==='은퇴'||(p?.adminStatus!=='현역 복귀'&&p?.adminStatus!=='군보류'&&automatic);}
export function currentLogo(team,content){return content.logos?.[team.id]?{...team,logo:content.logos[team.id]}:team;}
