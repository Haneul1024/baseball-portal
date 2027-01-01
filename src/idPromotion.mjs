// Permanent promotion is deliberately separate from merge/split identity rules.
// A short ID is P + five digits. Legacy split IDs and NEW: IDs are promotion sources.
export const longSplitId=id=>typeof id==='string'&&id.length<=512&&/^P\d{6,}$/.test(id);
export const temporaryId=id=>longSplitId(id)||(typeof id==='string'&&/^NEW:[A-Za-z0-9%_.!~*'()\-]+$/.test(id)&&id.length<=512);
const permanentId=id=>typeof id==='string'&&/^P\d{5}$/.test(id);
const own=(o,k)=>Object.hasOwn(o,k);
export function referencedIds(d){return [...Object.keys(d.photos||{}),...Object.keys(d.playerInfo||{}),...Object.values(d.entries||{}).flatMap(e=>Object.keys(e)),...(d.awards||[]).map(a=>a.playerId),...(d.identityRules||[]).flatMap(r=>[r.from,r.to])];}
export function validatePromotions(map,reserved){if(!map||typeof map!=='object'||Array.isArray(map)||Object.keys(map).length>20000)throw Error('정식 ID 매핑 형식 오류');const used=new Set(reserved);for(const [old,id] of Object.entries(map)){if(!temporaryId(old)||!permanentId(id)||used.has(id))throw Error('정식 ID 매핑 중복 또는 형식 오류: '+old);used.add(id)}return map;}
export function promoteContent(d,map){
 const id=x=>own(map,x)?map[x]:x;
 const rekey=o=>{const result={};for(const [k,v] of Object.entries(o||{})){const next=id(k);if(own(result,next))throw Error('관리자 데이터 충돌: '+next);result[next]=v;}return result;};
 return {...d,idPromotions:{...map},photos:rekey(d.photos),playerInfo:rekey(d.playerInfo),entries:Object.fromEntries(Object.entries(d.entries||{}).map(([k,v])=>[k,rekey(v)])),awards:(d.awards||[]).map(a=>({...a,playerId:id(a.playerId)})),identityRules:(d.identityRules||[]).map(r=>({...r,from:id(r.from),to:id(r.to)}))};
}
function nextShortId(used,reserved){
 let next=Math.max(0,...reserved.filter(permanentId).map(id=>Number(id.slice(1))))+1;
 return ()=>{while(next<=99999){const id='P'+String(next++).padStart(5,'0');if(!used.has(id)){used.add(id);return id;}}throw Error('정식 ID 번호 범위를 모두 사용했습니다.');};
}
export function planPromotions(d,ids,reserved){
 if(!Array.isArray(ids)||ids.length>20000||ids.some(x=>!temporaryId(x)))throw Error('임시/긴 ID 목록 오류');
 const previous=validatePromotions(d.idPromotions||{},reserved);const map={...previous};const used=new Set([...reserved,...Object.values(map),...referencedIds(d).filter(permanentId)]);
 const all=[...new Set([...ids,...referencedIds(d).filter(temporaryId)])].sort();
 const allocate=nextShortId(used,reserved);
 for(const old of all){if(own(map,old))continue;map[old]=allocate();}
 validatePromotions(map,reserved);return {added:Object.fromEntries(Object.entries(map).filter(([k])=>!own(previous,k))),map,content:promoteContent(d,map)};
}
// Reserve a newly created split ID without migrating any other pending IDs.
// The reservation is kept even when the split is undone, so the ID is never reused.
export function reserveSplitId(d,reserved,old){
 const previous=validatePromotions(d.idPromotions||{},reserved);
 if(!longSplitId(old)||own(previous,old)||referencedIds(d).includes(old))throw Error('새 분리 ID 충돌. 다시 시도하세요.');
 const used=new Set([...reserved,...Object.values(previous),...referencedIds(d).filter(permanentId)]);
 const id=nextShortId(used,reserved)();
 d.idPromotions=validatePromotions({...previous,[old]:id},reserved);
 return id;
}
export function combinePromotions(current,incoming,reserved){validatePromotions(current,reserved);validatePromotions(incoming,reserved);for(const [k,v] of Object.entries(incoming))if(own(current,k)&&current[k]!==v)throw Error('백업의 정식 ID 매핑이 현재 매핑과 충돌합니다.');return validatePromotions({...current,...incoming},reserved);}

// FRONTEND_ONLY
export function withPromotionAliases(players,map){
 const identityKeys={...players.identityKeys};
 for(const [old,id] of Object.entries(map)){
  const resolved=identityKeys[id]||(players.profiles[id]?id:null);
  if(resolved){identityKeys[old]=resolved;if(longSplitId(old)&&!own(identityKeys,'NEW:'+encodeURIComponent(old)))identityKeys['NEW:'+encodeURIComponent(old)]=resolved;}
 }
 return {...players,identityKeys};
}
// Normalize only identity-bearing fields; keep all actual record/roster data in the comparison.
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
export function identitySnapshot(p,map={}){
 const id=x=>map[x]||x;
 const row=r=>({...r,...(r.id?{id:id(r.id)}:{})});
 const profiles=Object.fromEntries(Object.entries(p.profiles).map(([k,v])=>[id(k),{...v,...(v.identityKey?{identityKey:id(v.identityKey)}:{}),...(v.splitFrom?{splitFrom:id(v.splitFrom)}:{}),...(v.sourceKeys?{sourceKeys:v.sourceKeys.map(id)}:{}),...(v.sourceIdentities?{sourceIdentities:v.sourceIdentities.map(x=>({...x,key:id(x.key)}))}:{}),rosters:v.rosters.map(row)}]));
 return JSON.stringify(stable({profiles,rosters:p.rosters.map(row),entryBase:Object.fromEntries(Object.entries(p.entryBase||{}).map(([k,v])=>[k,v.map(row)])),warnings:p.identityWarnings||[]}));
}
export function compareIdentityPromotion(before,after,map){
 const mismatches=[];
 if(JSON.stringify(before.identityWarnings||[])!==JSON.stringify(after.identityWarnings||[]))mismatches.push('식별 규칙의 충돌 상태가 변경되었습니다.');
 if(identitySnapshot(before,map)!==identitySnapshot(after))mismatches.push('전환 전후 선수·기록·엔트리 데이터가 일치하지 않습니다.');
 for(const [old,prior] of Object.entries(before.identityKeys)){if(prior&&after.identityKeys[old]!== (map[prior]||prior))mismatches.push('기존 주소 연결 충돌: '+old);}
 for(const [key,value] of Object.entries(before.adminRoutes||{})){const [source,group]=JSON.parse(key);const next=JSON.stringify([map[source]||source,group]);if(after.adminRoutes?.[next]!== (map[value]||value))mismatches.push('분리 경로 연결 충돌: '+source);}
 return mismatches;
}
