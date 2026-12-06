export const careerSeason=id=>id!=='wbo0';
export const canonicalClub=id=>({adidas:'ks',knightx:'ks',nike:'seureopge',kfc:'seureopge'})[id]||id;
export const fields={bat:[['games','경기'],['pa','타석'],['ab','타수'],['avg','타율'],['hits','안타'],['doubles','2루타'],['triples','3루타'],['hr','홈런'],['rbi','타점'],['runs','득점'],['sb','도루'],['walks','사사구'],['so','삼진'],['obp','출루율'],['slg','장타율'],['ops','OPS']],pitch:[['games','경기'],['ip','이닝'],['era','ERA'],['wins','승'],['losses','패'],['sv','세이브'],['hold','홀드'],['so','탈삼진'],['hits','피안타'],['hr','피홈런'],['er','자책점'],['runs','실점'],['walks','사사구'],['whip','WHIP']]};
export const ratio=new Set(['avg','obp','slg','ops','era','whip']);
export const finite=v=>typeof v==='number'&&Number.isFinite(v);
export const total=(rs,k)=>rs.length&&rs.every(r=>finite(r[k]))?rs.reduce((a,r)=>a+r[k],0):null;
export const observedTotal=(rs,k)=>{const known=rs.filter(r=>finite(r[k]));return known.length?known.reduce((a,r)=>a+r[k],0):null;};
export function career(rs,k,league){rs=rs.filter(r=>careerSeason(r.season));const o={};for(const [f] of fields[k])if(!ratio.has(f))o[f]=total(rs,f);if(k==='bat'&&o.ab>0&&o.hits!=null){o.avg=o.hits/o.ab;if([o.doubles,o.triples,o.hr].every(finite))o.slg=(o.hits+o.doubles+2*o.triples+3*o.hr)/o.ab;}if(k==='bat'&&o.pa>0&&finite(o.walks)&&finite(o.hits)&&o.pa===o.ab+o.walks+(total(rs,'sf')??0)&&rs.every(r=>finite(r.sf)||(finite(r.obp)&&r.pa===r.ab+r.walks&&Math.abs(r.obp-(r.hits+r.walks)/r.pa)<0.00051))){o.obp=(o.hits+o.walks)/o.pa;if(finite(o.slg))o.ops=o.obp+o.slg;}if(k==='pitch'&&o.ip>0){if(finite(o.er))o.era=o.er*27/o.ip;if(finite(o.walks)&&finite(o.hits))o.whip=(o.walks+o.hits)*3/o.ip;}if(league==='VBO'||(league==null&&rs.length&&rs.every(r=>!String(r.season).startsWith('cbo')))){
 // Each ratio uses the same observed seasons for numerator and denominator; missing values never become zero.
 const calc=(keys,den,fn)=>{const rows=rs.filter(r=>keys.every(f=>finite(r[f]))&&r[den]>0);return rows.length?fn(Object.fromEntries(keys.map(f=>[f,observedTotal(rows,f)]))):undefined;};
 if(k==='bat'){
 o.avg=calc(['hits','ab'],'ab',a=>a.hits/a.ab);
 o.slg=calc(['hits','ab','doubles','triples','hr'],'ab',a=>(a.hits+a.doubles+2*a.triples+3*a.hr)/a.ab);
 o.obp=calc(['hits','walks','pa'],'pa',a=>(a.hits+a.walks)/a.pa);
 o.ops=finite(o.obp)&&finite(o.slg)?o.obp+o.slg:undefined;
 }else{ o.era=calc(['er','ip'],'ip',a=>a.er*27/a.ip);o.whip=calc(['walks','hits','ip'],'ip',a=>(a.walks+a.hits)*3/a.ip); }
 }const partial=[];for(const [f] of fields[k])if(!ratio.has(f)&&o[f]==null){const v=observedTotal(rs,f);if(v!=null){o[f]=v;partial.push(f);}}return {...o,partial};}
export function format(k,v){if(!finite(v))return '—';if(k==='ip')return Math.floor(v/3)+['','⅓','⅔'][v%3];if(['era','whip'].includes(k))return v.toFixed(2);if(ratio.has(k)||k==='pct')return v.toFixed(3).replace(/^0\./,'.');return String(v);}
export const formatCareer=(k,r)=>format(k,r?.[k]);
export function playerTotals(profiles,league,stage,kind){return Object.entries(profiles).flatMap(([id,p])=>{const rs=p.records.filter(r=>careerSeason(r.season)&&(league==='CBO'?r.season.startsWith('cbo'):!r.season.startsWith('cbo'))&&r.stage===stage&&r.kind===kind);return rs.length?[{id,name:p.displayName||p.name,...career(rs,kind,league),seasons:rs.length}]:[]});}
export function teamTotals(seasons,stage,id){let rows=[];for(const s of seasons){if(!careerSeason(s.id))continue;if(stage==='regular'){const r=s.standings?.find(x=>canonicalClub(x.id)===id);if(!r)continue;const gs=(s.games||[]).filter(g=>[g.home,g.away].some(t=>canonicalClub(t)===id)&&finite(g.homeScore)&&finite(g.awayScore));const scores=gameTotals(gs,id);const complete=scores.games===r.games&&scores.wins===r.wins&&scores.losses===r.losses&&scores.draws===r.draws;rows.push({...r,runs:finite(r.runs)?r.runs:complete?scores.runs:null,allowed:finite(r.allowed)?r.allowed:complete?scores.allowed:null});}else{const gs=(s.series||[]).flatMap(x=>x.games||[]).filter(g=>[g.home,g.away].some(t=>canonicalClub(t)===id)&&finite(g.homeScore)&&finite(g.awayScore));if(gs.length)rows.push(gameTotals(gs,id));}}const o=Object.fromEntries(['games','wins','losses','draws','runs','allowed'].map(k=>[k,total(rows,k)]));if(finite(o.wins)&&finite(o.losses)&&o.wins+o.losses>0)o.pct=o.wins/(o.wins+o.losses);if(finite(o.runs)&&finite(o.allowed))o.diff=o.runs-o.allowed;return {...o,seasons:rows.length};}
function gameTotals(gs,id){const o={games:gs.length,wins:0,losses:0,draws:0,runs:0,allowed:0};for(const g of gs){const home=canonicalClub(g.home)===id;const a=home?g.homeScore:g.awayScore,b=home?g.awayScore:g.homeScore;o.runs+=a;o.allowed+=b;o[a>b?'wins':a<b?'losses':'draws']++;}return o;}

// Official team total rows, not player totals (traded players and incomplete profiles).
export function clubStatTotals(sources,id,kind){
  const rows=[];
  for(const [season,data] of sources){
    if(!careerSeason(season))continue;
    for(const r of data?.[kind]?.team||[]){
      if(canonicalClub(r.team)!==canonicalClub(id))continue;
      rows.push({...r,season});
    }
  }
  return {...career(rows,kind),seasons:new Set(rows.map(r=>r.season)).size};
}
