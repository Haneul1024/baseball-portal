export const parentTeam=t=>({sb:'ydp',nxt:'ks'})[t]||t;
export const affiliateTeam=t=>({ydp:'sb',ks:'nxt',sb:'ydp',nxt:'ks'})[t];
export const identityTeam=t=>parentTeam(({nike:'seureopge',kfc:'seureopge',adidas:'ks',knightx:'ks'})[t]||t);
export const isCurrent=r=>['vbo5','cbo2'].includes(r.season);
export const rosterLeague=r=>r.season.startsWith('cbo')?'CBO':'VBO';
export function sharedRows(vbo,cbo){
 const rows=[...vbo,...cbo].filter(r=>!affiliateTeam(r.team));
 const pairs=new Map();
 for(const r of [...vbo,...cbo].filter(r=>affiliateTeam(r.team))){const key=parentTeam(r.team)+'|'+r.name;const a=pairs.get(key)||[];a.push(r);pairs.set(key,a)}
 for(const a of pairs.values()){
  const v=a.find(r=>r.season==='vbo5'),c=a.find(r=>r.season==='cbo2');
  const source=v||c,team=parentTeam(source.team),salary=v?.salary??c?.salary??null;
  rows.push({...source,season:'vbo5',team,salary,shared:!v}, {...source,season:'cbo2',team:affiliateTeam(team),salary,shared:!c});
 }
 return rows;
}
export function profileDestination(p,league,team){
 const current=(p?.rosters||[]).filter(isCurrent);if(!current.length)return league;
 if(current.some(r=>affiliateTeam(r.team))&&current.some(r=>rosterLeague(r)===league))return league;
 return rosterLeague(current.find(r=>identityTeam(r.team)===identityTeam(team))||current[0]);
}
