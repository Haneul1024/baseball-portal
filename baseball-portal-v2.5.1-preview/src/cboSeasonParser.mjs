const txt=v=>String(v??'').trim();
const num=v=>{let s=txt(v).replaceAll(',','');if(s.endsWith('%'))return num(s.slice(0,-1))/100;return s!==''&&s!=='-'&&Number.isFinite(Number(s))?Number(s):null};
const aliases=[['크라운','crown'],['SB','sb'],['로데','rode'],['네이버','naver'],['성남','swings'],['방망이','swings'],['AX','ax'],['GS','gs'],['로얄','royal'],['르노','renault'],['한진','hanjin']];
const team=v=>aliases.find(([a])=>txt(v).toLowerCase().startsWith(a.toLowerCase()))?.[1];
export const cboTabs=['로얄','AX','르노 ','네이버','GS','한진','성남','크라운','SB','로데'];
const score=v=>{const n=num(v);return Number.isInteger(n)&&n>=0?n:null};
export function parseCboRegular(rows){
 if(txt(rows[2]?.[1])!=='순위'||txt(rows[17]?.[2])!=='원정팀')throw Error('Unexpected CBO schedule layout');
 const standings=rows.slice(3,13).map(r=>({id:team(r[2]),rank:num(r[1]),games:num(r[3]),pct:num(r[4])?.toFixed(3).replace(/^0\./,'.'),gb:num(r[5]),wins:num(r[6]),losses:num(r[7]),draws:num(r[8]),streak:txt(r[9]),runs:num(r[10]),allowed:num(r[11]),ps:'-'}));
 if(standings.some(r=>!r.id)||new Set(standings.map(r=>r.id)).size!==10)throw Error('Incomplete CBO standings');
 const games=[];for(const r of rows.slice(18))for(const [i,start] of [1,9,16,23,30].entries()){const round=num(r[start]),away=team(r[start+1]),home=team(r[start+2]);if(!round||!away||!home)continue;const a=score(r[start+(i===0?5:4)]),h=score(r[start+(i===0?7:6)]);games.push({round,away,home,venue:txt(r[start+3]),awayScore:a!==null&&h!==null?a:null,homeScore:a!==null&&h!==null?h:null});}
 if(games.length!==180||new Set(games.map(g=>g.round+'|'+g.home+'|'+g.away)).size!==180)throw Error('Incomplete CBO schedule');
 return {games,standings,series:[],source:'CBO 2시즌 · 정규시즌'};
}
const pitch=['games','ip','era','wins','losses','sv','hold','cg','sho','so','hits','hr','er','runs','walks','whip','fip','baa','wpct'];
const bat=['games','ab','avg','hits','doubles','triples','hr','rbi','runs','sf','gdp','sb','cs','walks','so','obp','slg','ops','sbpct'];
function outs(v){const n=num(v);if(n===null)return null;const f=n-Math.floor(n);return Math.abs(f-.1)<1e-7?Math.floor(n)*3+1:Math.abs(f-.2)<1e-7?Math.floor(n)*3+2:Math.round(n*3)}
export function parseCboRecords(sheets){const result={teams:cboTabs.map(team),qualification:{pa:100,ip:108,games:36,estimated:false},file:'CBO 2시즌 · Google Sheets',bat:{club:[],league:[],team:[]},pitch:{club:[],league:[],team:[]}};
 for(const tab of cboTabs){const rows=sheets[tab];if(!Array.isArray(rows)||!rows.some(r=>txt(r[1])==='이름/포지션'))throw Error('Missing CBO headers: '+tab);let kind=null,ready=false;for(const r of rows){const raw=txt(r[1]);if(raw==='투수'||raw==='타자'){kind=raw==='투수'?'pitch':'bat';ready=false;continue}if(raw==='이름/포지션'){ready=true;continue}if(!kind||!ready||!raw||raw==='-')continue;const id=team(tab),total=raw==='합계',split=raw.indexOf('/');if(!total&&split<1)continue;const o={team:id,name:total?id:raw.slice(0,split).trim(),position:total?'':raw.slice(split+1).trim()};for(const [j,key] of (kind==='bat'?bat:pitch).entries()){let n=key==='ip'?outs(r[j+2]):num(r[j+2]);if(n!==null)o[key]=n}if(kind==='bat'&&[o.ab,o.walks,o.sf].every(v=>v!=null))o.pa=o.ab+o.walks+o.sf;if(total){result[kind].team.push(o);ready=false}else if(o.games>0)result[kind].club.push(o)}}
 for(const k of ['bat','pitch'])result[k].league=[...result[k].club];return result;
}
