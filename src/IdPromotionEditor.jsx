import {useState} from 'react';
import {previewIdPromotion,currentPlayers} from './liveRoster.js';
import {currentAdminContent,adminRequest} from './adminContent.js';
import {downloadBackup} from './adminMedia.js';
import {temporaryId,longSplitId} from './idPromotion.mjs';
const planKey=p=>JSON.stringify([p.ids,p.added,p.dormant,p.existingWarnings,p.signature]);
export default function IdPromotionEditor({content,ready,busy,run,change}){
 const [preview,setPreview]=useState(null),[backupRevision,setBackupRevision]=useState(null),[confirmed,setConfirmed]=useState(false),[message,setMessage]=useState('');
 const completed=Object.keys(content.idPromotions||{}).length;
 const ids=Object.keys(currentPlayers().profiles);const remaining=ids.filter(temporaryId).length;const longCount=ids.filter(longSplitId).length;
 const blocked=!ready||!preview||preview.revision!==content.revision||preview.mismatches.length>0||preview.remaining>0;
 const calculate=()=>run(async()=>{
  const manifest=await adminRequest('backup-manifest');const d=currentAdminContent();
  if(manifest.content.revision!==d.revision)throw Error('관리자 데이터가 갱신되었습니다. 페이지를 다시 불러오세요.');
  const p=previewIdPromotion(d);setPreview({...p,revision:d.revision});setBackupRevision(null);setConfirmed(false);setMessage('');
 });
 const backup=()=>run(async()=>{const r=await downloadBackup(setMessage);if(r!==preview.revision)throw Error('백업 중 데이터가 변경되었습니다. 다시 미리보기를 실행하세요.');setBackupRevision(r);setConfirmed(false);setMessage('백업 다운로드를 시작했습니다. 실제 저장된 JSON 파일을 확인하세요.');});
 const commit=()=>run(async()=>{
  if(blocked||!confirmed||backupRevision!==preview.revision)throw Error('미리보기 및 백업을 먼저 완료하세요.');
  const d=currentAdminContent();const p=previewIdPromotion(d);
  if(d.revision!==preview.revision||p.mismatches.length||p.remaining||planKey(p)!==planKey(preview))throw Error('원본 선수 데이터가 변경되었거나 검증에 실패했습니다. 다시 미리보기를 실행하세요.');
  if(!window.confirm('기존 정식 ID는 유지하고 '+Object.keys(p.added).length+'개 임시/긴 ID를 6글자 정식 ID로 전환할까요?'))return;
  await change({action:'id-promote',ids:p.ids,expected:p.added});
  const left=Object.keys(currentPlayers().profiles).filter(temporaryId).length;
  setPreview(null);setBackupRevision(null);setConfirmed(false);setMessage(left?'전환 저장 완료 · 임시/긴 ID '+left+'개가 남아 있습니다. 연동 자료를 다시 검수하세요.':'전환 저장 완료 · 현재 표시되는 임시/긴 선수 ID 0개. 새로고침 후 프로필과 데이터를 확인하세요.');
 });
 return <div className="admin-form"><h3>정식 선수 ID 일괄 전환</h3><p>기존 6글자 정식 ID와 동명이인 분리·통합 규칙을 유지합니다. NEW: 임시 ID와 긴 분리 ID를 P + 숫자 5자리로 확정하고 사진, 선수 정보, 수상, 엔트리 및 기존 주소 연결을 함께 이전합니다. 서로 다른 선수를 자동으로 합치지 않습니다.</p><p>누적 전환 매핑 {completed}개 · 현재 표시된 전환 대상 {remaining}개 (NEW: {remaining-longCount}개, 긴 분리 ID {longCount}개)</p>{!ready&&<p className="admin-warning">선수 명단·시즌 기록·이동 내역의 실시간 연동이 모두 성공해야 전환할 수 있습니다. 데이터 연동 탭에서 강제 새로고침을 실행하세요.</p>}
 <button disabled={busy||!ready} onClick={calculate}>1. 전환 대상 및 데이터 보존 미리보기</button>
 {preview&&<><p>선수 프로필 {preview.profileCount}개 · 새 정식 ID {Object.keys(preview.added).length}개 · 전환 후 임시/긴 프로필 {preview.remaining}개</p>{preview.mismatches.length>0&&<div className="admin-warning">전환 차단: {preview.mismatches.join(' / ')}</div>}{preview.existingWarnings.length>0&&<p className="admin-warning">기존 미적용 식별 규칙 {preview.existingWarnings.length}개는 상태가 바뀌지 않은 경우에만 그대로 보존합니다. 선수 식별 탭의 경고도 확인해 주세요.</p>}{preview.revision!==content.revision&&<p className="admin-warning">관리자 데이터가 변경되었습니다. 다시 미리보기를 실행하세요.</p>}{preview.dormant.length>0&&<p className="admin-warning">현재 프로필에 나타나지 않는 관리자/분리·통합 이력 ID {preview.dormant.length}개도 별도 번호로 보존합니다. 전환표에서 확인하세요.</p>}
 <div className="table-scroll admin-results"><table><thead><tr><th>기존 ID</th><th>새 정식 ID</th><th>구분</th></tr></thead><tbody>{Object.entries(preview.added).map(([old,id])=><tr key={old}><td>{old}</td><td>{id}</td><td>{preview.dormant.includes(old)?'이력/관리자 보존':longSplitId(old)?'분리 ID':'NEW: 임시 ID'}</td></tr>)}</tbody></table></div>
 <button disabled={busy||blocked||!Object.keys(preview.added).length} onClick={backup}>2. 전환 전 전체 관리자 백업 다운로드</button>
 {backupRevision===preview.revision&&<label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> 백업 JSON 파일을 실제로 저장했고 전환표와 경고 내용을 확인했습니다.</label>}
 <button disabled={busy||blocked||!confirmed||backupRevision!==preview.revision||!Object.keys(preview.added).length} onClick={commit}>3. 정식 ID 일괄 전환 및 저장</button></>}
 {message&&<p role="status" className="admin-message">{message}</p>}
 </div>;
}
