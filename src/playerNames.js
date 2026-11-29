export const canonicalName=name=>name==='하예찬'?'백예찬':name==='탐 슨'?'탐슨':name;
export const matchesName=(name,query)=>String(name).includes(query)|| (name==='엄'&&'박건우'.includes(query))||(['백예찬','하예찬'].includes(name)&&['백예찬','하예찬'].some(n=>n.includes(query)));

// Confirmed distinct identities: VBO 박건우 and CBO 박건우 (now 엄).
const cboTeams=new Set(['ax','naver','rode','swings','crown','sb','hanjin','renault','royal','gs','nxt','tva','ul']);
export const isCboTeam=team=>cboTeams.has(team);
export const identityName=(name,team,league)=>name==='박건우'&&(isCboTeam(team)||(!team&&league==='CBO'))?'엄':canonicalName(name);
export const previousName=name=>({'백예찬':'하예찬','엄':'박건우'})[name];

// Confirmed identities: KS/NXT 박준우 and historical VBO 박준우 are one player.
// The 로데 players with the same names are distinct.
// Confirmed distinct 박성훈 identities: historical VBO 2B/3B vs current KS/NXT 1B.
export const fixedIdentityKey=(name,team,season,position,league)=>{
 // Keep the existing Hanjin ID; Naver military player has a separate identity.
 if(name==='홍성민'&&team==='naver')return '홍성민|naver';
 if(name==='홍성민'&&team==='hanjin')return '홍성민';
 if(canonicalName(name)==='탐슨')return (team&&team!=='transfer'?isCboTeam(team):String(season||'').startsWith('cbo')||league==='CBO')?'탐슨|cbo':'탐슨';
 if(name==='박성훈'){
  if(String(season||'').startsWith('cbo')||isCboTeam(team)||league==='CBO')return '박성훈|current';
  if(String(season||'').startsWith('wbo')||/^vbo[1-4]$/.test(season||''))return '박성훈';
  if(/^vbo[5-9]$|^vbo[1-9]\d+$/.test(season||''))return '박성훈|current';
  if(/2B|3B|2루수|3루수/.test(position||''))return '박성훈';
  if(/1B|1루수/.test(position||''))return '박성훈|current';
  if(['nike','kfc'].includes(team))return '박성훈';
  return null;
 }
 return ['이선우','박준우'].includes(name)?(team==='rode'?name+'|rode':name):null;
};
