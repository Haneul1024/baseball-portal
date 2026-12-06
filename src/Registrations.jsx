import {useState} from 'react';
import {useLiveRegistrations,refreshRegistrations} from './liveRegistrations.js';
import {useRosterData} from './liveRoster.js';
import {resolveRegistration,registrationTeams} from './registrationData.mjs';
import './Registrations.css';
const issueLabels={invalid_slot:'등록 위치 오류',invalid_name:'선수명 오류',over_limit:'32명 초과',duplicate_name:'중복 이름'};
export default function Registrations({season}){
 const [round,setRound]=useState(1),[team,setTeam]=useState('all');
 const {data,status,updatedAt}=useLiveRegistrations(),{players}=useRosterData();
 const entries=(data?.rounds||[]).filter(r=>r.round===round&&(team==='all'||r.team===team)).map(r=>resolveRegistration(r,players));
 return <section className="panel registration-panel"><div className="panel-head"><h2>차전별 1군 등록명단</h2><span className="registration-round"><button type="button" aria-label="이전 차전" disabled={round===1} onClick={()=>setRound(r=>r-1)}>‹</button><select aria-label="등록 차전" value={round} onChange={e=>setRound(+e.target.value)}>{Array.from({length:35},(_,i)=><option key={i+1} value={i+1}>{i+1}차전</option>)}</select><button type="button" aria-label="다음 차전" disabled={round===35} onClick={()=>setRound(r=>r+1)}>›</button></span></div><div className="toolbar"><select aria-label="등록 구단" value={team} onChange={e=>setTeam(e.target.value)}><option value="all">전체 구단</option>{registrationTeams.map(t=><option key={t} value={t}>{season.teams.find(x=>x.id===t)?.name||t}</option>)}</select><small>{status==='live'?'시트 연동 완료':status==='cached'?'마지막 확보 자료':status==='failed'?'연동 실패 · 미확정':'연동 대기 · 미확정'}{updatedAt?' · '+new Date(updatedAt).toLocaleString('ko-KR'):''}</small>{status==='failed'&&<button className="text-button" onClick={refreshRegistrations}>다시 시도</button>}</div>
 <p className="data-note">구단별 1~35차전 원본 등록명단 · 최대 32명 · 빈 명단은 미확정입니다. 명단 입력은 경기 진행 또는 FA 인정 확정을 의미하지 않습니다.</p>
 {!data?<p className="data-note">아직 확보된 등록 자료가 없습니다.</p>:<div className="registration-grid">{entries.map(r=>{const club=season.teams.find(t=>t.id===r.team),unresolved=r.players.filter(p=>!p.playerId).length;return <article key={r.team} className="registration-card"><div className="registration-card-head">{club?.logo&&<img src={club.logo} alt="" loading="lazy"/>}<strong>{club?.name||r.team}</strong><small>{r.status==='pending'?'미확정':r.names.length+'/32명'}</small></div>{r.status==='invalid'?<p className="data-note">명단 검수 필요 · {r.issues.map(k=>issueLabels[k]||k).join(', ')}</p>:r.status==='pending'?<p className="data-note">등록명단 미입력 · 미확정</p>:<><ol>{r.players.map((p,i)=><li key={i}>{p.playerId?<a className="player-link" href={'#VBO/'+encodeURIComponent('선수 프로필')+'/'+encodeURIComponent(p.playerId)}>{p.name}</a>:<>{p.name} <small>식별 확인 필요</small></>}</li>)}</ol>{unresolved>0&&<p className="data-note">선수 식별 미확정 {unresolved}명</p>}</>}</article>})}</div>}
 </section>
}
