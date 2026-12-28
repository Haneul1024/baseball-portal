import {seasonFinished,postseasonStatus} from './seasonStatus.mjs';
import Registrations from './Registrations.jsx'
import {useRegistrationRefresh} from './liveRegistrations.js'
import SeasonNavigator from './SeasonNavigator.jsx'
import portalBrandLogo from './portal-brand.webp'
import './PortalBrand.css'
import {installTableDrag} from './tableDrag.js'
import {CareerRecords} from './Career.jsx'
import {clubStatus} from './clubStatus.js'
import {useSyncActivity} from './syncActivity.js'
import {currentLogo} from './adminExtras.mjs'
import Admin from './Admin.jsx'

import {useAdminRefresh,useAdminContent} from './adminContent.js'
import {useLiveSeason,useLiveCboSeason,useSeasonRefresh,refreshSeason,refreshCboSeason,useLiveCboHistory,refreshCboHistory} from './liveSeason.js'
import {useRosterRefresh} from './liveRoster.js'
import Moves,{MoveTeam} from './Moves.jsx'
import {useMoves,useMovesRefresh,teamId,refreshMoves} from './liveMoves.js'
import {PlayerProfile,PlayerLink} from './Players.jsx'
import { Component, useState, useEffect } from 'react'
import './Polish.css'
import './App.css'
import './Mobile.css'
import './Usability.css'
import './LivePortalEntry.css'
import useLiveGameLinks from './useLiveGameLinks.js'
import {matchLiveGame,liveGameHref,scheduleView} from './liveGameLinks.mjs'
import Records from './Records.jsx'
import {PortalPlayerSearch,PlayerSearchPage} from './PortalPlayerSearch.jsx'
import ClubDetail from './ClubDetail.jsx'
import LeagueHistory from './LeagueHistory.jsx'
import old_adidas from './assets/vbo/adidas.webp'
import old_knightx from './assets/vbo/knightx.webp'
import old_ks_old from './assets/vbo/ks-old.png'
import old_nike from './assets/vbo/nike.png'
import old_nike_champions from './assets/vbo/nike-champions.webp'
import old_kfc from './assets/vbo/kfc.png'
import old_lu_old from './assets/vbo/lu-old.png'
import vboRecords from './data/vbo-records.json'
import vboSeasons from './data/vbo-seasons.json'
import season1 from './data/cbo-season1.json'
import v_league from './assets/vbo/league.webp'
import v_wordmark from './assets/vbo/wordmark.png'
import v_cj from './assets/vbo/cj.png'
import v_dmrt from './assets/vbo/dmrt.png'
import v_ks from './assets/vbo/ks.png'
import v_lu from './assets/vbo/lu.webp'
import v_bal from './assets/vbo/bal.webp'
import old_ydp from './assets/vbo/ydp-old.webp'
import old_sb from './assets/cbo/sb-old.webp'
import v_seureopge from './assets/vbo/seureopge.webp'
import cboLogo from './assets/cbo/league.webp'
import logo_ax from './assets/cbo/ax.webp'
import logo_naver from './assets/cbo/naver.webp'
import logo_rode from './assets/cbo/rode.webp'
import logo_swings from './assets/cbo/swings.webp'
import logo_crown from './assets/cbo/crown.webp'
import logo_sb from './assets/cbo/sb.webp'
import logo_hanjin from './assets/cbo/hanjin.webp'
import logo_renault from './assets/cbo/renault.webp'
import logo_royal from './assets/cbo/royal.webp'
import logo_gs from './assets/cbo/gs.webp'
import logo_nxt from './assets/cbo/nxt.webp'
import logo_tva from './assets/cbo/tva.webp'
import logo_ul from './assets/cbo/ul.webp'
const compareTeams = (a, b) => {
  const group = name => /^[A-Za-z]/.test(name) ? 0 : 1
  return group(a.name) - group(b.name) || a.name.localeCompare(b.name, group(a.name) === 0 ? 'en' : 'ko')
}
const cboTeams = [
{id:"ax",name:"AX 위너스",short:"AX",color:"#111111",accent:"#D4AF37",logo:logo_ax,roster:[]},
{id:"naver",name:"네이버 가디언즈",short:"네이버",color:"#111111",accent:"#65CF00",logo:logo_naver,roster:[]},
{id:"rode",name:"로데 핑거팁스",short:"로데",color:"#111111",accent:"#FFFFFF",logo:logo_rode,roster:[]},
{id:"swings",name:"방망이 스윙스",short:"방망이",color:"#04162D",accent:"#CDA363",logo:logo_swings,roster:[]},
{id:"crown",name:"크라운 비어스",short:"크라운",color:"#081E38",accent:"#CDA434",logo:logo_crown,roster:[]},
{id:"sb",name:"SB 트리아나",short:"SB",color:"#CF4691",accent:"#F47DB3",logo:logo_sb,roster:[]},
{id:"hanjin",name:"한진 거너스",short:"한진",color:"#06264F",accent:"#42B5EE",logo:logo_hanjin,roster:[]},
{id:"renault",name:"르노 마스터즈",short:"르노",color:"#071B35",accent:"#A50829",logo:logo_renault,roster:[]},
{id:"royal",name:"로얄 피닉스",short:"로얄",color:"#8D1026",accent:"#F4B23C",logo:logo_royal,roster:[]},
{id:"gs",name:"GS 브레이커스",short:"GS",color:"#00666B",accent:"#FFA500",logo:logo_gs,roster:[]}
]

const menus = ['홈','일정·결과','순위','기록실','구단','선수이동현황','역사관']
// 실제 데이터가 준비되면 리그별 시즌 객체에 입력하세요.
const vboTeams = [
 ['cj','CJ위치스','CJ','#8000FF','#A5F542',v_cj],['dmrt','DMRT 플러스','DMRT','#0085FF','#FF007F',v_dmrt],['ks','KS 나이츠','KS','#00CCD7','#004347',v_ks],['lu','LU Stars','LU','#8060BB','#FFC400',v_lu],['bal','북악 라베가','BAL','#315288','#FDBF00',v_bal],['seureopge','스럽게 처음처럼','스럽게','#101010','#808080',v_seureopge]
].map(([id,name,short,color,accent,logo])=>({id,name,short,color,accent,logo,roster:[]}))
const historicalTeams = [...cboTeams.filter(t=>!['royal','renault','hanjin'].includes(t.id)).map(t=>t.id==='sb'?{...t,logo:old_sb,color:'#D10A69'}:t), ...[['tva','TVA 타임스','TVA','해체'],['ul','UL 스미이치몬즈','UL','해체'],['nxt','NXT 나이츠','NXT','참가 중단']].map(([id,name,short,status])=>({id,name,short,status,logo:({tva:logo_tva,ul:logo_ul,nxt:logo_nxt})[id]}))]
const emptySeason = {games:[],standings:[],series:[],batters:[],pitchers:[],moves:[],news:[],history:[],rules:[]}
const historicVboNames={adidas:'아디다스 러너즈',knightx:'KnightX',nike:'나이키 드래곤즈',kfc:'KFC 드래곤즈'}
const oldSeasons=['wbo2','wbo3','vbo1','vbo2'];
const historicLogo=(id,t)=>({adidas:old_adidas,knightx:old_knightx,kfc:old_kfc,nike:id==='vbo4'?old_nike_champions:old_nike,ks:oldSeasons.includes(id)?old_ks_old:v_ks,lu:oldSeasons.includes(id)?old_lu_old:v_lu})[t];
const vboHistory=Object.entries(vboRecords).reverse().map(([id,r])=>({...emptySeason,...vboSeasons[id],id,label:id==='wbo0'?'제1회 WBO':id.startsWith('wbo')?'WBO 23-'+id.slice(3)+'시즌':'VBO '+id.slice(3)+'시즌',teams:r.teams.map(t=>{const base=vboTeams.find(x=>x.id===t)||{id:t,name:t==='nike'&&id==='vbo4'?'나이키 챔피언스':historicVboNames[t]||t,short:t==='adidas'?'아디다스':t==='knightx'?'KnightX':t==='kfc'?'KFC':'나이키'};return t==='bal'?{...base,name:'YDP 라베가',short:'YDP',logo:old_ydp,color:'#274980',accent:'#080C15'}:{...base,logo:historicLogo(id,t)||base.logo}})}))
const leagues = {
 CBO:{name:'CBO',teams:cboTeams,seasons:[{...emptySeason,id:'2',label:'CBO 2시즌',teams:cboTeams},{...emptySeason,...season1,id:'1',label:'CBO 1시즌',teams:historicalTeams}]},
 VBO:{name:'VBO',teams:vboTeams,seasons:[{...emptySeason,id:'vbo5',label:'VBO 5시즌',teams:vboTeams},...vboHistory]}
}
function TeamLabel({id,short=false,teams=historicalTeams,name}){const t=teams.find(x=>x.id===id)||[...historicalTeams,...vboTeams].find(x=>x.id===id);return <span className="team-label">{t?.logo&&<img decoding="async" src={t.logo} alt=""/>}<span>{id==='bal'?(short?t?.short:t?.name)||name||id:name||(short?t?.short:t?.name)||id}</span></span>}

function GameTable({games,post=false,teams,liveLinks,schedulePage}){
 return <div className="table-scroll" tabIndex={0} role="region" aria-label="가로 스크롤 가능한 기록표"><table className="game-table"><thead><tr>{post&&<th>경기</th>}<th>원정팀</th><th>결과 (원정 : 홈)</th><th>홈팀</th><th>경기장</th></tr></thead><tbody>{games.map((g,i)=>{
  const linked=post?null:matchLiveGame(liveLinks,g),href=linked&&liveGameHref(linked,schedulePage);
  return <tr key={i}>{post&&<td>{g.round}차전</td>}<td className={g.awayScore>g.homeScore?'winner':''}><TeamLabel id={g.away} teams={teams} name={g.awayName}/></td>
  <td className="result">{(g.awayScore==null||g.homeScore==null)&&!href?<small className="game-state">경기 예정</small>:null}<span className={g.awayScore>g.homeScore?'winner':''}>{g.awayScore??'-'}</span> : <span className={g.homeScore>g.awayScore?'winner':''}>{g.homeScore??'-'}</span>
  {href&&<div className="live-game-entry"><a className={'live-game-link '+(linked.status==='live'?'is-live':'')} href={href} aria-label={`${g.round}차전 ${linked.away.name} 대 ${linked.home.name} ${linked.status==='live'?'실시간 중계':'경기 기록'}`}>{linked.status==='live'?'LIVE':linked.status==='pending_final'?'결과 확인 중':'경기 기록'} <span aria-hidden="true">›</span></a></div>}</td>
  <td className={g.homeScore>g.awayScore?'winner':''}><TeamLabel id={g.home} teams={teams} name={g.homeName}/></td><td>{g.venue}</td></tr>
 })}</tbody></table>{!games.length&&<Empty>등록된 경기 일정 및 결과가 없습니다.</Empty>}</div>
}
function regularPages(season){
 const games=season.games||[];
 // CBO already stores simultaneous matchdays as shared round numbers.
 if(games.some((g,i)=>i>0&&g.round===games[i-1].round)){
  const pages=[]; for(const g of games){let page=pages[pages.length-1];if(!page||page.round!==g.round){page={round:g.round,label:`${g.round}차전`,groups:[]};pages.push(page)}page.groups.push([g])}return pages;
 }
 const series=[];for(const g of games){const last=series[series.length-1];const prev=last?.[last.length-1];const tb=g.label==='타이브레이커';if(prev&&!tb&&prev.label!=='타이브레이커'&&prev.home===g.home&&prev.away===g.away&&g.round===prev.round+1)last.push(g);else series.push([g]);}
 const pages=[];let groups=[],used=new Set();const flush=()=>{if(groups.length){pages.push({label:`${pages.filter(p=>p.label!=='타이브레이커').length+1}차전`,groups});groups=[];used=new Set()}};
 for(const group of series){const g=group[0];if(g.label==='타이브레이커'){flush();pages.push({label:'타이브레이커',groups:[group]});continue}if(used.has(g.home)||used.has(g.away))flush();groups.push(group);used.add(g.home);used.add(g.away)}flush();return pages;
}
function Schedule({season,seasonControl,initialRound=1}){const [mode,setMode]=useState('regular'),[round,setRound]=useState(initialRound),[team,setTeam]=useState('all'),[seriesIndex,setSeriesIndex]=useState(0);const liveLinks=useLiveGameLinks(season.id,mode==='regular');const pages=regularPages(scheduleView(season,liveLinks));const max=Math.max(1,pages.length);const current=pages[round-1];useEffect(()=>{if(pages.length&&round>max)setRound(max)},[pages.length,round,max]);const availableSeries=season.series.map((item,index)=>({item,index})).filter(({item})=>team==='all'||[item.winner,item.loser].includes(team));const selectedSeries=availableSeries.find(x=>x.index===seriesIndex)||availableSeries[0];const series=selectedSeries?.item;const matches=g=>team==='all'||[g.away,g.home].includes(team);return <Panel title="경기 일정 및 결과" action={seasonControl}><div className="toolbar"><div className="tabs">{[['regular','정규시즌'],['post','포스트시즌']].map(([k,v])=><button key={k} className={mode===k?'active':''} onClick={()=>setMode(k)}>{v}</button>)}</div><select aria-label="구단 필터" value={team} onChange={e=>{setTeam(e.target.value);setSeriesIndex(0)}}><option value="all">전체 구단</option>{[...season.teams].sort(compareTeams).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div>{mode==='regular'?<>{season.id==='vbo5'?<div className="registration-schedule-row"><div className="round-nav"><button aria-label="이전 경기" disabled={round<=1} onClick={()=>setRound(r=>r-1)}>‹</button><select aria-label="경기 선택" value={round} onChange={e=>setRound(+e.target.value)}>{Array.from({length:max},(_,i)=><option key={i} value={i+1}>{pages[i]?.label||`${i+1}차전`}</option>)}</select><button aria-label="다음 경기" disabled={round>=max} onClick={()=>setRound(r=>r+1)}>›</button></div><Registrations season={season} current={current} selectedTeam={team}/></div>:<div className="round-nav"><button aria-label="이전 경기" disabled={round<=1} onClick={()=>setRound(r=>r-1)}>‹</button><select aria-label="경기 선택" value={round} onChange={e=>setRound(+e.target.value)}>{Array.from({length:max},(_,i)=><option key={i} value={i+1}>{pages[i]?.label||`${i+1}차전`}</option>)}</select><button aria-label="다음 경기" disabled={round>=max} onClick={()=>setRound(r=>r+1)}>›</button></div>}{current?.groups.some(group=>group.some(matches))?current.groups.map((group,i)=>group.some(matches)&&<section className="regular-match-group" key={i}><h3>{i+1}경기</h3><GameTable teams={season.teams} games={group.filter(matches)} liveLinks={liveLinks} schedulePage={round}/></section>):<Empty>등록된 경기 일정 및 결과가 없습니다.</Empty>}</>:series?<><div className="toolbar"><select aria-label="시리즈 선택" value={selectedSeries.index} onChange={e=>setSeriesIndex(+e.target.value)}>{availableSeries.map(({item,index})=><option key={index} value={index}>{item.title}</option>)}</select></div><div className="series-summary"><small>{series.title}</small><div><TeamLabel id={series.winner} teams={season.teams}/><strong>{series.wins} : {series.losses}</strong><TeamLabel id={series.loser} teams={season.teams}/></div><b>{season.teams.find(t=>t.id===series.winner)?.name} {(series.isFinal||series.title.includes('카프시리즈'))?'우승':'시리즈 승리'}</b></div><GameTable post teams={season.teams} games={series.games}/><div className="series-mvp">시리즈 MVP <b>{series.mvp&&series.mvp!=='미등록'?series.mvp:'-'}</b></div></>:<div className="empty"><span>◇</span><p>{season.series.length&&team!=='all'?'선택한 구단은 포스트시즌에 진출하지 않았습니다.':'등록된 포스트시즌 기록이 없습니다.'}</p></div>}</Panel>}
function Rankings({season,seasonControl}){const [mode,setMode]=useState('regular');const rows=season.standings.map(t=>({...t,team:<TeamLabel id={t.id} teams={season.teams}/>,gb:t.rank===1?'-':t.gb==null?'-':Number(t.gb).toFixed(1),ps:postseasonStatus(season,t)}));const final=rows.filter(t=>t.final!=null).sort((a,b)=>a.final-b.final).map(t=>({...t,regular:t.rank+'위',result:t.result||(t.final===1?'우승':t.final===2?'준우승':t.final<=4?'4강 탈락':t.final<=6?'6강 탈락':'PS 진출 실패')}));return <Panel title="팀 순위" action={seasonControl}><div className="toolbar"><div className="tabs">{[['regular','정규시즌 순위'],['post','포스트시즌 순위']].map(([k,v])=><button key={k} className={mode===k?'active':''} onClick={()=>setMode(k)}>{v}</button>)}</div></div><DataTable columns={mode==='regular'?[...rankCols,...(season.source&&!season.id?.match(/^\d+$/)?[['note','비고']]:[['streak','연속'],['runs','득점'],['allowed','실점']]),['ps','PS']]:[['final','최종 순위'],['team','구단'],['regular','정규 순위'],['result','결과']]} rows={mode==='regular'?rows:final}/></Panel>}
const moveTypes = ['전체','FA','트레이드','재계약','외국인 선수','드래프트','방출·은퇴']
function safeDecode(value){try{return decodeURIComponent(value)}catch{return value}}
function readRoute(){ const params=new URLSearchParams(location.search);if(!location.hash&&params.has('playerSearch'))return {league:params.get('league')==='CBO'?'CBO':'VBO',page:'선수 검색',searchQuery:(params.get('playerSearch')||'').slice(0,100)}; const [l,p,t,sub] = location.hash.slice(1).split('/'); let page; try {page=decodeURIComponent(p||'홈')} catch {page='홈'}; return { league:l==='VBO'?'VBO':'CBO', page:menus.includes(page)||page==='선수 프로필'||page==='선수 검색'||page==='관리자'?page:'홈', searchQuery:page==='선수 검색'?safeDecode(t||'').slice(0,100):null, teamId:page==='구단'?(t==='ydp'?'bal':t)||null:null, clubTab:page==='구단'&&['roster','roster-first','roster-second','roster-rehab'].includes(sub)?'선수단':null, clubEntry:page==='구단'&&['roster-first','roster-second','roster-rehab'].includes(sub)?sub.slice(7):null, playerId:page==='선수 프로필'?safeDecode(t||''):null, schedulePage:l==='VBO'&&page==='일정·결과'&&/^[1-9]\d{0,2}$/.test(t||'')?Number(t):null } }
function Empty({children='등록된 데이터가 없습니다.'}){return <div className="empty"><span aria-hidden="true">◇</span><p>{children}</p></div>}
function Panel({title,action,children}){return <section className="panel"><div className="panel-head"><h2>{title}</h2>{action}</div>{children}</section>}
function DataTable({columns,rows}){return <div className="table-scroll" tabIndex={0} role="region" aria-label="가로 스크롤 가능한 기록표"><table><thead><tr>{columns.map(([k,label])=><th key={k}>{label}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.id||i}>{columns.map(([k])=><td key={k}>{r[k]??'-'}</td>)}</tr>)}</tbody></table>{!rows.length&&<Empty/>}</div>}
const rankCols=[['rank','순위'],['team','구단'],['games','경기'],['wins','승'],['losses','패'],['draws','무'],['pct','승률'],['gb','게임차']]
const battingCols=[['name','선수'],['team','구단'],['avg','타율'],['hits','안타'],['hr','홈런'],['rbi','타점'],['ops','OPS']]
const pitchingCols=[['name','선수'],['team','구단'],['era','ERA'],['wins','승'],['so','삼진'],['sv','세이브'],['hold','홀드']]
function Portal(){
 const [careerMode,setCareerMode]=useState(false);
 const syncing=useSyncActivity()
 useAdminRefresh()
 const adminContent=useAdminContent()
 useRosterRefresh()
 useMovesRefresh()
 useSeasonRefresh()
 useRegistrationRefresh()
 const vboLiveSeason=useLiveSeason(),cboLiveSeason=useLiveCboSeason(),cboHistory=useLiveCboHistory()
 const liveMoves=useMoves()
 const [route,setRoute]=useState(readRoute), [season,setSeason]=useState(()=>readRoute().league==='VBO'?'vbo5':'2'), [tab,setTab]=useState('타자'), [move,setMove]=useState('전체'), [query,setQuery]=useState('')
 const [clubSeason,setClubSeason]=useState('all');
 const [homeSeason,setHomeSeason]=useState({});
 const {league,page}=route; const liveSeason=league==='CBO'?cboLiveSeason:vboLiveSeason; const logoMap=t=>currentLogo(t,adminContent); const updatedLeague=l=>({...leagues[l],teams:leagues[l].teams.map(logoMap),seasons:leagues[l].seasons.map((x,i)=>i===0?{...x,teams:x.teams.map(logoMap)}:x)}); const baseData=updatedLeague(league); const data=liveSeason.season?{...baseData,seasons:baseData.seasons.map(x=>x.id===(league==='CBO'?'2':'vbo5')?{...x,...liveSeason.season,teams:x.teams}:x)}:baseData; const s=data.seasons.find(x=>x.id===season)||data.seasons[0]; const teams=[...data.teams].sort(compareTeams); const profileTeams=[...teams,...(league==='CBO'?historicalTeams.filter(t=>['nxt','ul','tva'].includes(t.id)).map(t=>({...logoMap(t),color:'#17243B',accent:'#CBD5E1'})):[])].map(t=>({...t,status:clubStatus(t.id,adminContent)})); const team=profileTeams.find(t=>t.id===route.teamId); const selectedClubSeason=data.seasons.find(x=>x.id===clubSeason); const clubSeasonId=selectedClubSeason?.id||'all'; const canonicalClubId=id=>league==='VBO'?({adidas:'ks',knightx:'ks',nike:'seureopge',kfc:'seureopge'}[id]||id):id; const seasonClubs=(selectedClubSeason?.teams||[]).map(t=>{const profile=profileTeams.find(p=>p.id===canonicalClubId(t.id));return profile?{...profile,...t,profileId:profile.id,color:t.color||profile.color,status:profile.status}:null}).filter(Boolean).sort(compareTeams); const activeClubs=profileTeams.filter(t=>t.status==='활동 중').sort(compareTeams); const archivedClubs=profileTeams.filter(t=>t.status!=='활동 중').sort(compareTeams); const clubCard=t=><button className="team-card" style={{borderTop:`4px solid ${t.color}`}} key={t.id} onClick={()=>go(league,'구단',t.profileId||t.id)}>{t.logo&&<img decoding="async" src={t.logo} alt=""/>}<strong>{t.name}</strong><small>{t.status==='활동 중'?'구단 정보 →':t.status+' · 구단 정보 →'}</small></button>
 useEffect(()=>{const update=()=>{setRoute(readRoute());setQuery('')};window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update)},[])
 useEffect(()=>{document.title=`${page} · ${league} | VBO & CBO 공식 포털`;let icon=document.querySelector('link[rel="icon"]');if(!icon){icon=document.createElement('link');icon.rel='icon';document.head.appendChild(icon)}icon.type='image/webp';icon.href=league==='CBO'?cboLogo:v_league;document.documentElement.lang='ko'},[league,page])
 useEffect(()=>{window.scrollTo(0,0)},[league,page,route.teamId,route.playerId])
 useEffect(()=>{setClubSeason('all')},[league,page])
 function go(l,p='홈',teamId=null){if(p==='구단'&&!teamId&&(page!=='구단'||!route.teamId||l!==league))setClubSeason('all');if(l!==league)setSeason(l==='CBO'?'2':'vbo5');setQuery('');setRoute({league:l,page:p,teamId});location.hash=`${l}/${encodeURIComponent(p)}${teamId?'/'+teamId:''}`;window.scrollTo(0,0)}
 const completedSeasons=data.seasons;
 const homeRankSeason=completedSeasons.find(x=>x.id===homeSeason[league])||completedSeasons.find(x=>x.standings.some(t=>t.games>0||t.final===1))||completedSeasons[0];
 const seasonControl=<SeasonNavigator skip={["career"]} aria-label="시즌 선택" value={page==='기록실'&&careerMode?'career':s.id} onChange={e=>{if(e.target.value==='career'){setCareerMode(true)}else{setCareerMode(false);setSeason(e.target.value)}}}>{page==='기록실'&&<option value="career">통산</option>}{data.seasons.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</SeasonNavigator>;
 const clubSeasonControl=<SeasonNavigator skip={["all"]} aria-label="구단 참가 시즌 선택" value={clubSeasonId} onChange={e=>setClubSeason(e.target.value)}><option value="all">전체</option>{data.seasons.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</SeasonNavigator>;
 const homeSeasonControl=homeRankSeason&&<SeasonNavigator aria-label="홈 순위 시즌 선택" value={homeRankSeason.id} onChange={e=>setHomeSeason(old=>({...old,[league]:e.target.value}))}>{completedSeasons.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</SeasonNavigator>;
 const more=p=><button className="text-button" onClick={()=>go(league,p)}>전체보기 ↗</button>
 const filter=rows=>rows.filter(r=>[r.name,r.team,r.from,r.to].some(v=>String(v||'').toLowerCase().includes(query.toLowerCase())))

 return <div className={`portal ${league.toLowerCase()}`}><a className="skip-link" href="#portal-main" onClick={e=>{e.preventDefault();document.getElementById("portal-main")?.focus()}}>본문 바로가기</a><header><div className="top shell"><a className="brand" href="#CBO/홈" onClick={e=>{e.preventDefault();go('CBO')}}><img className="portal-mark portal-brand-logo" src={portalBrandLogo} alt="" aria-hidden="true"/><span>VBO &amp; CBO <b>공식 포털</b><small>VBO X CBO Official Portal Site</small></span></a><div className="league-switch">{['CBO','VBO'].map(l=><button key={l} className={l===league?'active':''} aria-pressed={l===league} onClick={()=>go(l)}>{l}</button>)}</div></div><div className="nav-wrap"><div className="shell portal-nav-row"><nav aria-label="주 메뉴">{(league==='VBO'?[...menus.slice(0,2),'LIVE',...menus.slice(2)]:menus).map(p=>p==='LIVE'?<a key={p} className="live-portal-nav" href="/live/index.html">LIVE</a>:<button key={p} className={p===page?'selected':''} aria-current={p===page?'page':undefined} onClick={()=>go(league,p)}>{p}</button>)}</nav><PortalPlayerSearch league={league}/></div></div></header>{<div className="club-strip"><div className="shell club-strip-inner"><button className="league-emblem" onClick={()=>go(league)} aria-label={`${league} 홈`}><img decoding="async" src={league==='CBO'?cboLogo:v_league} alt={league}/></button>{teams.map(t=><button key={t.id} className={`club-link ${team?.id===t.id?'chosen':''}`} onClick={()=>go(league,'구단',t.id)} title={t.name} aria-label={t.name}><img decoding="async" src={t.logo} alt=""/></button>)}</div></div>}
 <main className="shell" id="portal-main" tabIndex={-1}><div className="context"><div><span className="dot"/> {league} LEAGUE <span className="slash">/</span> {page}</div></div>
 
 {syncing>0&&!liveSeason.records&&!liveSeason.season&&['일정·결과','순위','기록실'].includes(page)&&s.id===data.seasons[0].id&&<div className="sync-notice" role="status">데이터를 불러오는 중입니다.</div>}
 {syncing===0&&!liveSeason.season&&!liveSeason.records&&['일정·결과','순위','기록실'].includes(page)&&s.id===data.seasons[0].id&&liveSeason.syncFailed&&<div className="sync-warning" role="status">데이터를 불러오지 못했습니다. <button className="text-button" onClick={()=>{(league==='CBO'?refreshCboSeason:refreshSeason)();if(league==='CBO')refreshCboHistory();refreshMoves()}}>다시 시도</button></div>}
 {page==='홈'&&<><section className="hero"><div className="field-art" aria-hidden="true"><div className="diamond"/></div><div className="hero-content"><h1>{league} LEAGUE</h1>{league==='VBO'?<div className="hero-actions-live"><button className="primary" onClick={()=>go(league,'구단')}>구단 둘러보기 <span>→</span></button><a className="live-home-entry" href="/live/index.html">실시간 중계 <span>→</span></a></div>:<button className="primary" onClick={()=>go(league,'구단')}>구단 둘러보기 <span>→</span></button>}</div>{league==='CBO'?<img decoding="async" className="hero-logo" src={cboLogo} alt="CBO 공식 로고"/>:<img decoding="async" className="hero-logo vbo-wordmark" src={v_wordmark} alt="VBO LEAGUE"/>}</section><div className="quick-grid">{[['01','일정·결과','경기 일정과 스코어'],['02','기록실','선수별 시즌 성적'],['03','구단','로스터와 구단 정보'],['04','선수이동현황','계약 및 이적 소식']].map(([n,p,d])=><button key={p} className="quick" onClick={()=>go(league,p)}><small>{n}</small><strong>{p}</strong><span>{d}</span><b>↗</b></button>)}</div><div className="dashboard"><Panel title={seasonFinished(homeRankSeason)?"최종 순위":"팀 순위"} action={<div className="season-panel-actions">{homeSeasonControl}<button className="text-button" disabled={!homeRankSeason} onClick={()=>{if(homeRankSeason){setSeason(homeRankSeason.id);go(league,'순위')}}}>전체보기 ↗</button></div>}><DataTable columns={seasonFinished(homeRankSeason)?[['final','최종 순위'],['team','구단']]:[['rank','순위'],['team','구단'],['pct','승률']]} rows={[...(homeRankSeason?.standings||[])].filter(t=>seasonFinished(homeRankSeason)?t.final!=null:t.rank!=null).sort((a,b)=>seasonFinished(homeRankSeason)?a.final-b.final:a.rank-b.rank).map(t=>({...t,team:<TeamLabel id={t.id} teams={homeRankSeason.teams}/>}))}/></Panel><Panel title={league==='CBO'?'CBO 1시즌 카프시리즈':'VBO 4시즌 FINALS'} action={<button className="text-button" onClick={()=>{if(league==='CBO')setSeason('1');if(league==='VBO')setSeason('vbo4');go(league,'일정·결과')}}>전체보기 ↗</button>}>{league==='CBO'?<div className="champion"><img decoding="async" src={logo_crown} alt="크라운 비어스"/><small>1시즌 우승 구단</small><h2>크라운 비어스</h2><p>시리즈 4승 1패</p></div>:<div className="champion"><img decoding="async" src={v_bal} alt="북악 라베가"/><small>VBO 4시즌 우승 구단</small><h2>북악 라베가</h2><p>시리즈 4승 3패</p></div>}</Panel></div><div className="dashboard"><Panel title="리그 소식">{[...adminContent.notices.filter(n=>n.league==='ALL'||n.league===league).map(n=>({...n,date:new Date(n.date).toLocaleDateString('ko-KR')})),...data.seasons[0].news].length?[...adminContent.notices.filter(n=>n.league==='ALL'||n.league===league).map(n=>({...n,date:new Date(n.date).toLocaleDateString('ko-KR')})),...data.seasons[0].news].map((n,i)=><article className="news" key={i}><small>{n.date}</small><h3>{n.title}</h3><p>{n.body}</p></article>):<Empty>등록된 공지 및 뉴스가 없습니다.</Empty>}</Panel><Panel title="최근 선수이동" action={more('선수이동현황')}><DataTable columns={[[ 'name','선수'],['type','구분'],['to','소속팀']]} rows={(liveMoves.seasons.find(x=>x.id.startsWith(league.toLowerCase()))?.rows||[]).slice(0,5).map(r=>({...r,name:<PlayerLink name={r.name} league={league} season={r.season} team={teamId(r.to)||teamId(r.from)}/>,to:<MoveTeam name={r.to} data={data} season={r.season}/>}))}/></Panel></div></>}
 {page!=='홈'&&<div className="page-title"><div className="eyebrow">{league} / LEAGUE CENTER</div><h1>{page}</h1></div>}
 {page==='일정·결과'&&<Schedule key={league+s.id+(s.id==='vbo5'?(route.schedulePage||''):'')} season={s} seasonControl={seasonControl} initialRound={s.id==='vbo5'?(route.schedulePage||1):1}/>} 
 {page==='순위'&&<Rankings key={league} season={s} seasonControl={seasonControl}/>}
 {page==='선수 검색'&&<PlayerSearchPage league={league} query={route.searchQuery||''}/>}
 {page==='선수 프로필'&&<PlayerProfile key={route.playerId} league={league} id={route.playerId} data={{teams:[...vboTeams.map(logoMap),...cboTeams.map(logoMap),{...logoMap(historicalTeams.find(t=>t.id==='nxt')),color:'#17243B',accent:'#CBD5E1'},...historicalTeams],seasons:[...updatedLeague('VBO').seasons,...updatedLeague('CBO').seasons.map(s=>({...s,id:"cbo"+s.id}))]}}/>}
 {page==='기록실'&&(careerMode?<CareerRecords key={league} league={league} data={data} seasonControl={seasonControl}/>:<Records key={league+s.id} league={league} season={s} teams={[...s.teams].sort(compareTeams)} seasonControl={seasonControl}/>)}
 {page==='구단'&&<Panel title={team?team.name:clubSeasonId==='all'?'전체 구단':`${selectedClubSeason.label} 참가 구단`} action={team?<button className="text-button" onClick={()=>go(league,'구단')}>← 전체 구단</button>:clubSeasonControl}>{team?<ClubDetail key={league+team.id+(route.clubTab||'')+(route.clubEntry||'')} team={team} league={league} data={data} initialTab={route.clubTab} initialEntry={route.clubEntry} linkedClub={league==='VBO'&&['ks','bal'].includes(team.id)?logoMap([...cboTeams,...historicalTeams].find(t=>t.id===(team.id==='ks'?'nxt':'sb'))):league==='CBO'&&['nxt','sb'].includes(team.id)?logoMap(vboTeams.find(t=>t.id===(team.id==='nxt'?'ks':'bal'))):null}/>:clubSeasonId!=='all'?<div className="team-grid">{seasonClubs.map(clubCard)}</div>:<><div className="team-grid">{activeClubs.map(clubCard)}</div>{archivedClubs.length>0&&<section><div className="panel-head" style={{borderTop:"1px solid var(--line)"}}><h2>역대 구단 · 휴단 구단</h2></div><div className="team-grid">{archivedClubs.map(clubCard)}</div></section>}</>}</Panel>}
 {page==='선수이동현황'&&<Moves key={league} data={data} league={league}/>}
 {page==='관리자'&&<Admin/>}
 {page==='역사관'&&<LeagueHistory key={league} league={league} data={data} allTeams={[...vboTeams,...cboTeams,...historicalTeams]}/>}
 </main><footer><div className="shell footer"><div className="footer-brand"><img decoding="async" src={league==='CBO'?cboLogo:v_league} alt={league}/><div><b>VBO & CBO 공식 포털</b></div></div><div><small className="portal-version">© VBO &amp; CBO</small> <a className="admin-footer" href={'#'+league+'/관리자'}>관리자</a></div></div></footer></div>
}

class PortalErrorBoundary extends Component {
 constructor(props){super(props);this.state={failed:false,attempt:0}}
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(error){console.error('Portal render error',error)}
 render(){if(this.state.failed)return <main className="portal-error" role="alert"><h1>화면을 표시하지 못했습니다.</h1><p>잠시 후 다시 시도해 주세요. 저장된 관리자 설정과 원본 기록은 삭제하지 않습니다.</p><div><button onClick={()=>this.setState(s=>({failed:false,attempt:s.attempt+1}))}>다시 시도</button><button onClick={()=>{location.hash='#CBO/홈';this.setState(s=>({failed:false,attempt:s.attempt+1}))}}>홈으로 이동</button></div></main>;return <Portal key={this.state.attempt}/>}
}
export default function App(){useEffect(()=>installTableDrag(),[]);return <PortalErrorBoundary/>}

/* PORTAL_FEATURES_V1 */
