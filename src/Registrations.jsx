import {useRef,useState} from 'react';
import {useLiveRegistrations,refreshRegistrations} from './liveRegistrations.js';
import {useRosterData} from './liveRoster.js';
import {resolveRegistration,registrationTeams,registrationStart} from './registrationData.mjs';
import './Registrations.css';
const issueLabels={invalid_slot:'등록 위치 오류',invalid_name:'선수명 오류',over_limit:'32명 초과',duplicate_name:'중복 이름'};
export default function Registrations({season,current,selectedTeam}){
 const dialog=useRef(null),trigger=useRef(null);
 const [round,setRound]=useState(1),[team,setTeam]=useState('all'),[open,setOpen]=useState(false);
 const {data,status,updatedAt}=useLiveRegistrations(),{players}=useRosterData();
 const entries=data?.rounds||[];
 const entry=open?entries.find(r=>r.round===round&&r.team===team):null;
 const r=entry?resolveRegistration(entry,players):null;
 const club=season.teams.find(t=>t.id===team);
 const unresolved=r?.players.filter(p=>!p.playerId).length||0;
 const clubName=id=>season.teams.find(t=>t.id===id)?.name||id;
 function show(){
  const groups=current?.groups||[];
  const visible=groups.flat().flatMap(g=>[g.home,g.away]);
  const initial=registrationTeams.includes(selectedTeam)?selectedTeam:registrationTeams.find(t=>visible.includes(t))||registrationTeams[0];
  setTeam(initial);setRound(registrationStart(season.games,groups,initial));
  dialog.current.showModal();setOpen(true);
 }
 function close(){dialog.current?.close();}
 function onClose(){setOpen(false);trigger.current?.focus({preventScroll:true});}
 return <>
  <button ref={trigger} className="registration-trigger" type="button" aria-haspopup="dialog" onClick={show}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 10h6M9 14h6M9 18h4"/></svg>1군 등록명단</button>
  <dialog ref={dialog} className="registration-dialog" aria-labelledby="registration-dialog-title" onClose={onClose} onClick={e=>{if(e.target===e.currentTarget)close()}}>
   <div className="registration-dialog-inner">
    <div className="registration-dialog-head"><h2 id="registration-dialog-title">차전별 1군 등록명단</h2><button className="registration-close" type="button" aria-label="등록명단 닫기" onClick={close} autoFocus>×</button></div>
    <div className="registration-dialog-body">
     <div className="registration-round"><button type="button" aria-label="이전 차전" disabled={round===1} onClick={()=>setRound(v=>v-1)}>‹</button><select aria-label="등록 차전" value={round} onChange={e=>setRound(+e.target.value)}>{Array.from({length:35},(_,i)=><option key={i+1} value={i+1}>{i+1}차전</option>)}</select><button type="button" aria-label="다음 차전" disabled={round===35} onClick={()=>setRound(v=>v+1)}>›</button></div>
     <div className="registration-clubs" role="group" aria-label="등록 구단 선택">{registrationTeams.map(t=>{const c=season.teams.find(x=>x.id===t);return <button type="button" key={t} aria-pressed={team===t} className={team===t?'active':''} onClick={()=>setTeam(t)}>{c?.logo&&<img src={c.logo} alt=""/>}<span>{clubName(t)}</span></button>})}</div>
     <article className="registration-card"><div className="registration-card-head">{club?.logo&&<img src={club.logo} alt=""/>}<strong>{club?.name||clubName(team)}</strong><small aria-live="polite">{!r||r.status==='pending'?'미확정':r.status==='invalid'?'검수 필요':r.names.length+'/32명'}</small></div>
      {!r?<p className="registration-note">아직 확보된 등록 자료가 없습니다.</p>:r.status==='invalid'?<p className="registration-note">명단 검수 필요 · {r.issues.map(k=>issueLabels[k]||k).join(', ')}</p>:r.status==='pending'?<p className="registration-note">등록명단 미입력 · 미확정</p>:<><ol>{r.players.map((p,i)=><li key={i}>{p.playerId?<a className="player-link" onClick={close} href={'#VBO/'+encodeURIComponent('선수 프로필')+'/'+encodeURIComponent(p.playerId)}>{p.name}</a>:<>{p.name} <small>식별 확인 필요</small></>}</li>)}</ol>{unresolved>0&&<p className="registration-note">선수 식별 미확정 {unresolved}명</p>}</>}
     </article>
     <div className="registration-sync" role="status"><small>{status==='live'?'시트 연동 완료':status==='cached'?'마지막 확보 자료':status==='failed'?'연동 실패 · 미확정':'연동 대기 · 미확정'}{updatedAt?' · '+new Date(updatedAt).toLocaleString('ko-KR'):''}</small>{status==='failed'&&<button type="button" className="text-button" onClick={refreshRegistrations}>다시 시도</button>}</div>
     <p className="registration-note registration-disclaimer">등록 차전은 구단별 경기 순번 기준으로 조회합니다. 연전에서는 첫 경기 순번을 기본으로 엽니다. 빈 명단은 미확정이며, 명단 입력은 경기 진행 또는 FA 인정 확정을 의미하지 않습니다.</p>
    </div>
   </div>
  </dialog>
 </>
}
