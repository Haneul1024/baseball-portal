const normalize=value=>String(value??'').normalize('NFKC').toLocaleLowerCase('ko').replace(/\s+/g,'');
const seasonRank=s=>{const m=String(s||'').match(/^(cbo|vbo|wbo)(\d+)$/);return m?({wbo:0,vbo:100,cbo:100}[m[1]]+Number(m[2])):0;};
const leagueOf=s=>String(s||'').startsWith('cbo')?'CBO':'VBO';
const canonical=t=>({nike:'seureopge',kfc:'seureopge',adidas:'ks',knightx:'ks',ydp:'bal'})[t]||t;
export const clubNames={cj:'CJ위치스',dmrt:'DMRT 플러스',ks:'KS 나이츠',lu:'LU Stars',bal:'북악 라베가',seureopge:'스럽게 처음처럼',ax:'AX 위너스',gs:'GS 브레이커스',sb:'SB 트리아나',naver:'네이버 가디언즈',rode:'로데 핑거팁스',royal:'로얄 피닉스',renault:'르노 마스터즈',swings:'방망이 스윙스',crown:'크라운 비어스',hanjin:'한진 거너스',nxt:'NXT 나이츠',tva:'TVA 타임스',ul:'UL 스미이치몬즈'};
export const clubLabel=t=>clubNames[canonical(t)]||t||'소속 기록 없음';
export const searchHref=(league,q)=>'#'+league+'/'+encodeURIComponent('선수 검색')+'/'+encodeURIComponent(q.trim());
export const profileHref=(league,id)=>'#'+league+'/'+encodeURIComponent('선수 프로필')+'/'+encodeURIComponent(id);
export function searchPlayers(profiles,query,preferred='VBO'){
 const q=normalize(query);if(!q)return [];
 const matches=[];
 for(const [id,p] of Object.entries(profiles||{})){
  const aliases=[p.displayName,p.name,id,p.identityKey,...(p.sourceIdentities||[]).map(x=>x.name)].map(normalize).filter(Boolean);
  const rank=aliases.some(x=>x===q)?0:aliases.some(x=>x.startsWith(q))?1:aliases.some(x=>x.includes(q))?2:99;if(rank===99)continue;
  const rows=[...(p.rosters||[]),...(p.records||[]),...(p.recordAffiliations||[])].filter(r=>r.team||r.latestTeam);
  const active=(p.rosters||[]).filter(r=>['vbo5','cbo2'].includes(r.season)&&!r.recordOnly);
  const ordered=[...rows].sort((a,b)=>seasonRank(b.season)-seasonRank(a.season)||Number(leagueOf(b.season)===preferred)-Number(leagueOf(a.season)===preferred));
  const current=active.find(r=>leagueOf(r.season)===preferred)||active[0];
  const last=current||ordered.find(r=>leagueOf(r.season)===preferred)||ordered[0];
  const leagues=[...new Set(rows.map(r=>leagueOf(r.season)))];
  const league=current?leagueOf(current.season):leagues.includes(preferred)?preferred:leagueOf(last?.season||preferred.toLowerCase());
  const teams=[...new Set((current?active:ordered.slice(0,1)).map(r=>clubLabel(r.latestTeam||r.team)))];
  matches.push({id,name:p.displayName||p.name||id,league,leagues,teams,position:last?.position||'',current:!!current,rank});
 }
 return matches.sort((a,b)=>a.rank-b.rank||Number(b.league===preferred)-Number(a.league===preferred)||Number(b.current)-Number(a.current)||a.name.localeCompare(b.name,'ko')||a.id.localeCompare(b.id));
}
