import {useEffect,useMemo,useRef,useState} from 'react';
import {useRosterData} from './liveRoster.js';
import {searchPlayers,searchHref,profileHref} from './playerSearch.mjs';
import './PortalFeatures.css';
function Result({row,onClick}){return <a className="portal-search-result" href={profileHref(row.league,row.id)} onClick={onClick}><span><strong>{row.name}</strong><small>{row.league} · {row.teams.join(' / ')||'소속 기록 없음'}{row.position?' · '+row.position:''}{row.current?'':' · 과거 기록'}</small></span><small className="portal-search-id">{row.id.startsWith('NEW:')?'임시 ID':row.id}</small></a>}
export function PortalPlayerSearch({league}){
 const {players}=useRosterData();const [q,setQ]=useState(''),[open,setOpen]=useState(false);const root=useRef(null);
 const results=useMemo(()=>searchPlayers(players.profiles,q,league),[players,q,league]);
 useEffect(()=>{const close=e=>{if(!root.current?.contains(e.target))setOpen(false)};const reset=()=>{setOpen(false);setQ('')};document.addEventListener('pointerdown',close);window.addEventListener('hashchange',reset);return()=>{document.removeEventListener('pointerdown',close);window.removeEventListener('hashchange',reset)}},[]);
 return <form className="portal-player-search" role="search" ref={root} onSubmit={e=>{e.preventDefault();if(!q.trim())return;location.hash=searchHref(league,q).slice(1);setOpen(false)}} onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
 <input aria-label="양대 리그 선수 검색" placeholder="선수명 검색" maxLength={100} value={q} onFocus={()=>setOpen(true)} onChange={e=>{setQ(e.target.value);setOpen(true)}}/><button type="submit" aria-label="검색" title="검색"><span className="portal-search-icon" aria-hidden="true"/></button>
 {open&&q.trim()&&<div className="portal-search-popover">{results.slice(0,7).map(row=><Result key={row.id} row={row} onClick={()=>setOpen(false)}/>)}{!results.length&&<p>일치하는 선수가 없습니다.</p>}{results.length>0&&<a className="portal-search-all" href={searchHref(league,q)}>검색 결과 {results.length}명 전체 보기 →</a>}</div>}
 </form>
}
export function PlayerSearchPage({league,query}){
 const {players}=useRosterData();const [filter,setFilter]=useState('ALL');const [limit,setLimit]=useState(60);
 useEffect(()=>{setLimit(60);setFilter('ALL')},[query,league]);
 const results=useMemo(()=>searchPlayers(players.profiles,query,league),[players,query,league]);
 const rows=results.filter(r=>filter==='ALL'||r.leagues.includes(filter)||r.league===filter);
 return <section className="panel portal-search-page"><div className="panel-head"><h2>{query?'“'+query+'” 검색 결과':'선수 검색'} · {rows.length}명</h2><div className="tabs">{['ALL','VBO','CBO'].map(x=><button key={x} className={x===filter?'active':''} onClick={()=>{setFilter(x);setLimit(60)}}>{x==='ALL'?'전체':x}</button>)}</div></div>{rows.slice(0,limit).map(row=><Result key={row.id} row={row}/>)}{!rows.length&&<p className="data-note">일치하는 선수가 없습니다. 다른 이름으로 검색하세요.</p>}{rows.length>limit&&<button className="portal-search-more" onClick={()=>setLimit(n=>n+60)}>더 보기</button>}</section>
}
