import {useState,useEffect} from 'react';
import {entryLabels,entryTeams,affiliates} from './entryRoster.mjs';
const names={ks:'KS 나이츠',bal:'북악 라베가',cj:'CJ 위치스',dmrt:'DMRT 플러스',lu:'LU 스타즈',seureopge:'스럽게 처음처럼',ax:'AX 위너스',gs:'GS 브레이커스',naver:'네이버 가디언즈',rode:'로데 핑거팁스',royal:'로얄 피닉스',renault:'르노 마스터즈',swings:'방망이 스윙스',crown:'크라운 비어스',hanjin:'한진 거너스',nxt:'NXT 나이츠 (독립 등록)',sb:'SB 트리아나 (독립 등록)'};
const choices=['first','second','rehab','military','unassigned'];
export default function EntryEditor({players,content,change,busy,run,ready}){
 const [team,setTeam]=useState('ks'),[draft,setDraft]=useState({}),[query,setQuery]=useState('');
 const rows=players.entryBase?.[team]||[];
 const value=r=>draft[r.id]||r.entry;
 const counts=Object.fromEntries(Object.keys(entryLabels).map(k=>[k,rows.filter(r=>value(r)===k).length]));
 useEffect(()=>{setDraft({});setQuery('')},[team,content.revision]);
 const save=()=>run(async()=>{if(!ready)throw Error('최신 선수명단과 이동현황을 먼저 연동하세요.');if(counts.first>32)throw Error('1군은 32명까지 등록할 수 있습니다.');await change({action:'entry-save',id:team,entries:Object.fromEntries(rows.filter(r=>!r.releaseStamp||value(r)!=='military').map(r=>[r.id,r.releaseStamp?'release:'+r.releaseStamp+':'+value(r):value(r)]))});});
 return <div className="admin-form"><h3>선수단 엔트리 관리</h3><p>1군 최대 32명 · 2군 및 재활군 제한 없음 · 자동 군보류도 등록 구분을 바꿔 해제할 수 있습니다. 다음 군보류 기록은 다시 자동 적용됩니다. 원본 시트는 수정하지 않습니다.</p><label>구단<select value={team} onChange={e=>setTeam(e.target.value)}>{entryTeams.map(t=><option key={t} value={t}>{names[t]}</option>)}</select></label>{affiliates[team]&&<p>2군·재활군은 {names[affiliates[team]]?.replace(' (독립 등록)','')} 선수단에 표시됩니다.</p>}
 <div className="career-metrics">{Object.entries(counts).filter(([k,n])=>n||['first','second'].includes(k)).map(([k,n])=><div key={k}><small>{entryLabels[k]}</small><strong>{n}{k==='first'?'/32':''}</strong></div>)}</div>
 {!ready&&<p className="admin-warning">최신 선수명단·이동현황이 연동되어야 저장할 수 있습니다.</p>}{counts.first>32&&<p className="admin-warning">1군 정원 초과: {counts.first-32}명</p>}
 <input placeholder="선수명 검색" value={query} onChange={e=>setQuery(e.target.value)}/><div className="table-scroll admin-results"><table><thead><tr><th>선수</th><th>포지션</th><th>등록 구분</th></tr></thead><tbody>{rows.filter(r=>(r.displayName||r.name).includes(query.trim())||r.name.includes(query.trim())).map(r=><tr key={r.id}><td>{r.displayName||r.name}{r.development?' (육성)':''}</td><td>{r.position}</td><td><select aria-label={`${r.name} 등록 구분`} value={value(r)} onChange={e=>setDraft(d=>({...d,[r.id]:e.target.value}))}>{choices.map(k=><option key={k} value={k}>{entryLabels[k]}</option>)}</select>{r.releaseStamp&&<small>{value(r)==='military'?' · 자동':' · 수동 해제'}</small>}</td></tr>)}</tbody></table></div><button disabled={busy||!ready||counts.first>32||!rows.length} onClick={save}>엔트리 변경 저장</button><button disabled={busy} onClick={()=>setDraft({})}>변경 취소</button><p className="data-note">구분 없는 원본은 32명 이하일 경우 임시 1군, 육성선수는 임시 2군으로 표시합니다. 32명 초과 또는 신규 등록 선수는 미분류 상태에서 직접 지정하세요.</p></div>
}

/* PORTAL_FEATURES_V1 */
