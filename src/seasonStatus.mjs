export const seasonFinished=s=>!!s?.standings?.some(t=>t.final===1);
export function postseasonStatus(s,t){
 const explicit=String(t.ps??'').trim();if(explicit&&explicit!=='-'&&explicit!=='—')return explicit;
 const participated=(s.series||[]).some(x=>[x.winner,x.loser].includes(t.id)||(x.games||[]).some(g=>[g.home,g.away].includes(t.id)));
 if(participated)return '진출 확정';
 if(['진출','진출 확정','탈락','진출 실패'].includes(t.note))return t.note;
 if(s.id==='vbo5'&&s.games?.length===105&&s.games.every(g=>Number.isFinite(g.homeScore)&&Number.isFinite(g.awayScore))&&s.standings?.length===6&&s.standings.every(x=>Number.isInteger(x.rank))&&new Set(s.standings.map(x=>x.rank)).size===6)return t.rank<=4?'진출 확정':'탈락';
 if(seasonFinished(s)&&/^vbo[45]$/.test(s.id)&&Number.isInteger(t.rank))return t.rank<=4?'진출 확정':'탈락';
 if(seasonFinished(s)&&s.series?.length)return '탈락';
 return '-';
}
