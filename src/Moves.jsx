import SeasonNavigator from './SeasonNavigator.jsx'
import {useAdminContent} from './adminContent.js'
import logo_ax from "./assets/cbo/ax.webp"
import logo_naver from "./assets/cbo/naver.webp"
import logo_rode from "./assets/cbo/rode.webp"
import logo_swings from "./assets/cbo/swings.webp"
import logo_crown from "./assets/cbo/crown.webp"
import logo_sb from "./assets/cbo/sb.webp"
import logo_hanjin from "./assets/cbo/hanjin.webp"
import logo_renault from "./assets/cbo/renault.webp"
import logo_royal from "./assets/cbo/royal.webp"
import logo_gs from "./assets/cbo/gs.webp"
import logo_nxt from "./assets/cbo/nxt.webp"
import logo_tva from "./assets/cbo/tva.webp"
import logo_ul from "./assets/cbo/ul.webp"
import logo_cj from "./assets/vbo/cj.png"
import logo_dmrt from "./assets/vbo/dmrt.png"
import logo_ks from "./assets/vbo/ks.png"
import logo_lu from "./assets/vbo/lu.webp"
import old_ydp from './assets/vbo/ydp-old.webp'
import old_sb from './assets/cbo/sb-old.webp'
import logo_bal from "./assets/vbo/bal.webp"
import logo_seureopge from "./assets/vbo/seureopge.webp"
const crossLeagueLogos={ax:logo_ax,naver:logo_naver,rode:logo_rode,swings:logo_swings,crown:logo_crown,sb:logo_sb,hanjin:logo_hanjin,renault:logo_renault,royal:logo_royal,gs:logo_gs,nxt:logo_nxt,tva:logo_tva,ul:logo_ul,cj:logo_cj,dmrt:logo_dmrt,ks:logo_ks,lu:logo_lu,bal:logo_bal,seureopge:logo_seureopge}
import {useState} from 'react'
import {useMoves,refreshMoves,teamId} from './liveMoves.js'
import {PlayerLink} from './Players.jsx'
import {moveIdentity,moveOwner} from './playerStatus.js'
import {useRosterData} from './liveRoster.js'
import {isCboTeam} from './playerNames.js'
export function MoveTeam({name,data,season}){const content=useAdminContent();const id=teamId(name);const t=data.seasons.find(s=>s.id===(season==='cbo1'?'1':season==='cbo2'?'2':season))?.teams.find(t=>t.id===id||teamId(t.name)===id)||data.teams.find(t=>t.id===id);const logo=id==='bal'&&(/YDP/i.test(name)||/^vbo[1-4]$/.test(season))?old_ydp:id==='sb'&&season==='cbo1'?old_sb:((['vbo5','cbo2'].includes(season)?content.logos?.[id]:null)||t?.logo||crossLeagueLogos[id]);return <span className="team-label">{logo&&<img decoding="async" loading="lazy" src={logo} alt=""/>}{name||'-'}</span>}
export function MoveTable({rows,data,showSeason=false,link=true}){const {players}=useRosterData();return <div className="table-scroll" tabIndex={0} role="region" aria-label="가로 스크롤 가능한 기록표"><table><thead><tr>{[...(showSeason?['시즌']:[]),'날짜','구분','선수','이전 구단','이동 구단','계약 내용'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.season+':'+r.no+':'+i}>{showSeason&&<td>{r.season.slice(0,3).toUpperCase()+' '+r.season.slice(3)+'시즌'}</td>}<td>{r.date}</td><td style={{color:r.type==='영입'?'#237950':['방출','은퇴','방출·은퇴'].includes(r.type)?'#808080':undefined}}>{r.type}</td><td>{link?<PlayerLink moveOwnerId={moveOwner(players,r,teamId)} name={r.name} league={r.season.startsWith('cbo')?'CBO':'VBO'} season={r.season} team={moveIdentity(r,teamId).fixed==='홍성민|naver'?'naver':r.name==='박건우'&&isCboTeam(teamId(r.from))?teamId(r.from):teamId(r.to)||teamId(r.from)}/>:r.name}</td><td><MoveTeam name={r.from} data={data} season={r.season}/></td><td><MoveTeam name={r.to} data={data} season={r.season}/></td><td>{r.contract}</td></tr>)}</tbody></table>{!rows.length&&<div className="empty"><span>◇</span><p>등록된 데이터가 없습니다.</p></div>}</div>}
export default function Moves({data,league}){const {seasons:allSeasons,status,updatedAt}=useMoves();const seasons=allSeasons.filter(s=>s.id.startsWith(league.toLowerCase()));const [sid,setSid]=useState('latest'),[type,setType]=useState('전체'),[q,setQ]=useState('');const selected=sid==='latest'?seasons[0]?.id:sid;const all=seasons.filter(s=>selected==='all'||s.id===selected).flatMap(s=>s.rows);const types=['전체','FA','트레이드','재계약','외국인 선수','드래프트','영입','방출·은퇴',...new Set(all.map(r=>r.type).filter(t=>!['FA','트레이드','재계약','외국인 선수','외국인선수','드래프트','영입','방출','은퇴','방출·은퇴'].includes(t)))];const rows=all.filter(r=>(type==='전체'||r.type===type||type==='외국인 선수'&&r.type==='외국인선수'||type==='방출·은퇴'&&['방출','은퇴'].includes(r.type))&&[r.name,r.from,r.to].some(x=>String(x).toLowerCase().replace(/\s/g,'').includes(q.toLowerCase().replace(/\s/g,''))));return <section className="panel"><div className="panel-head"><h2>선수이동 내역</h2><SeasonNavigator skip={["latest","all"]} navValue={sid==="latest"?seasons[0]?.id:sid} aria-label="이동 시즌" value={sid} onChange={e=>setSid(e.target.value)}><option value="latest">최신 시즌{seasons[0]?' · '+seasons[0].label:''}</option><option value="all">전체 시즌</option>{seasons.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</SeasonNavigator></div><div className="toolbar"><div className="tabs">{types.map(t=><button key={t} className={type===t?'active':''} onClick={()=>setType(t)}>{t}</button>)}</div><input placeholder="선수 또는 구단 검색" value={q} onChange={e=>setQ(e.target.value)}/></div><MoveTable rows={rows} data={data} showSeason={selected==='all'}/><div className="toolbar"><small>총 {rows.length}건 · {status==='live'?'구글 시트 연동 완료':status==='cached'?'연동 실패 · 마지막 갱신 자료':'연동 대기 또는 실패 · 초기 자료'}{updatedAt?' · '+new Date(updatedAt).toLocaleString('ko-KR'):''}</small></div></section>}
