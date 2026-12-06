import {adminRequest,changeAdminContent,currentAdminContent,loadAdminContent} from './adminContent.js';
const base='https://baseball-portal-api.woohyun081024.workers.dev/api/portal-admin/media/';
const isRef=v=>typeof v==='string'&&v.startsWith(base)&&/^[a-f0-9]{64}$/.test(v.slice(base.length));
const isInline=v=>typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(v);
const fileData=f=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('파일을 읽을 수 없습니다.'));r.readAsDataURL(f)});
export async function compressPhoto(file,max=512){
 if(!file||file.size>2_000_000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('PNG/JPEG/WebP, 2MB 이하만 가능합니다.');
 const url=URL.createObjectURL(file);try{
 const img=new Image();img.src=url;await img.decode();const ratio=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('이미지 압축을 지원하지 않는 브라우저입니다.');ctx.drawImage(img,0,0,canvas.width,canvas.height);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.85));if(!blob||blob.type!=='image/webp')throw Error('WebP 압축을 지원하지 않는 브라우저입니다.');
 return fileData(blob);
 }finally{URL.revokeObjectURL(url)}
}
export async function migrateMedia(progress){
 await loadAdminContent();const initial=currentAdminContent();const jobs=[...Object.entries(initial.photos).filter(([,v])=>isInline(v)).map(([id,v])=>['photo-save',id,v,512]),...Object.entries(initial.logos).filter(([,v])=>isInline(v)).map(([id,v])=>['logo-save',id,v,768]),...Object.entries(initial.mascots||{}).filter(([,v])=>isInline(v)).map(([id,v])=>['mascot-save',id,v,768]),...Object.entries(initial.catchphraseImages||{}).filter(([,v])=>isInline(v)).map(([id,v])=>['catchphrase-image-save',id,v,1024])];
 let i=0;for(const [action,id,v,max] of jobs){const current=currentAdminContent()[action==='photo-save'?'photos':action==='logo-save'?'logos':action==='mascot-save'?'mascots':'catchphraseImages'][id];if(current!==v)throw Error('사진 정보가 변경되었습니다. 다시 이전하세요.');const blob=await (await fetch(v)).blob();const photo=await compressPhoto(blob,max);await changeAdminContent({action,id,photo});progress(`${++i}/${jobs.length}장 이전 완료`);}return i;
}
export async function downloadBackup(progress){
 const manifest=await adminRequest('backup-manifest'),d=manifest.content;const {photos,logos,mascots={},catchphraseImages={},...rest}=d;const parts=['{"format":"portal-admin-v1","content":',JSON.stringify(rest).slice(0,-1),',"photos":{'];
 let done=0;const total=Object.keys(photos).length+Object.keys(logos).length+Object.keys(mascots).length+Object.keys(catchphraseImages).length;
 for(const [index,map] of [photos,logos,mascots,catchphraseImages].entries()){
 if(index)parts.push('},'+JSON.stringify(['photos','logos','mascots','catchphraseImages'][index])+':{');let first=true;
 for(const [key,value] of Object.entries(map)){let data=value;if(isRef(value)){const r=await fetch(value,{cache:'no-store'});if(!r.ok)throw Error('이미지를 읽을 수 없습니다. 변경이 없는 상태에서 다시 백업하세요.');data=await fileData(await r.blob());}if(!isInline(data))throw Error('백업 이미지 형식 오류');parts.push(first?'':',',JSON.stringify(key),':',JSON.stringify(data));first=false;progress(`${++done}/${total}장 백업 중`);}
 }
 const latest=await adminRequest('backup-manifest');if(latest.content.revision!==d.revision)throw Error('백업 중 관리자 데이터가 변경되었습니다. 다시 백업하세요.');
 parts.push('}}}');const url=URL.createObjectURL(new Blob(parts,{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='portal-admin-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);return d.revision;
}
export async function restoreBackup(file,progress){
 if(file.size>145_000_000)throw Error('백업 파일은 145MB 이하만 가능합니다.');const backup=JSON.parse(await file.text());if(backup?.format!=='portal-admin-v1'||!backup.content||!Number.isInteger(backup.content.revision))throw Error('백업 파일을 확인하세요.');
 const initialRevision=currentAdminContent().revision;const d=backup.content;const jobs=[];for(const key of ['photos','logos','mascots','catchphraseImages']){const map=d[key]??{};if(!map||typeof map!=='object'||Array.isArray(map))throw Error('백업 이미지 목록 오류');d[key]=map;for(const [id,v] of Object.entries(map)){if(!isInline(v))throw Error('이미지 원본이 포함된 백업 파일만 복원 가능합니다.');jobs.push([key,id,v]);}}
 let count=0;for(const [key,id,photo] of jobs){const result=await adminRequest('media-stage',{photo});d[key][id]=result.url;progress(`${++count}/${jobs.length}장 복원 준비 중`);}
 // The final change is a single atomic pointer swap; staged images cannot alter the live state.
 if(currentAdminContent().revision!==initialRevision)throw Error('복원 중 다른 변경이 발생했습니다. 다시 시도하세요.');await changeAdminContent({action:'restore',backup});
}
