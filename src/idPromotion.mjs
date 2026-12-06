// Permanent promotion is deliberately separate from merge/split identity rules.
export const temporaryId=id=>typeof id==='string'&&/^NEW:[A-Za-z0-9%_.!~*'()\-]+$/.test(id)&&id.length<=512;
const permanentId=id=>typeof id==='string'&&/^P\d{5,}$/.test(id);
const own=(o,k)=>Object.hasOwn(o,k);
export function referencedIds(d){return [...Object.keys(d.photos||{}),...Object.keys(d.playerInfo||{}),...Object.values(d.entries||{}).flatMap(e=>Object.keys(e)),...(d.awards||[]).map(a=>a.playerId),...(d.identityRules||[]).flatMap(r=>[r.from,r.to])];}
export function validatePromotions(map,reserved){if(!map||typeof map!=='object'||Array.isArray(map)||Object.keys(map).length>20000)throw Error('정식 ID 매핑 형식 오류');const used=new Set(reserved);for(const [old,id] of Object.entries(map)){if(!temporaryId(old)||!permanentId(id)||used.has(id))throw Error('정식 ID 매핑 중복 또는 형식 오류: '+old);used.add(id)}return map;}
export function promoteContent(d,map){
 const id=x=>own(map,x)?map[x]:x;
 const rekey=o=>{const result={};for(const [k,v] of Object.entries(o||{})){const next=id(k);if(own(result,next))throw Error('관리자 데이터 충돌: '+next);result[next]=v;}return result;};
 return {...d,idPromotions:{...map},photos:rekey(d.photos),playerInfo:rekey(d.playerInfo),entries:Object.fromEntries(Object.entries(d.entries||{}).map(([k,v])=>[k,rekey(v)])),awards:(d.awards||[]).map(a=>({...a,playerId:id(a.playerId)})),identityRules:(d.identityRules||[]).map(r=>({...r,from:id(r.from),to:id(r.to)}))};
}
export function planPromotions(d,ids,reserved){
 if(!Array.isArray(ids)||ids.length>20000||ids.some(x=>!temporaryId(x)))throw Error('임시 ID 목록 오류');
 const previous=validatePromotions(d.idPromotions||{},reserved);const map={...previous};const used=new Set([...reserved,...Object.values(map),...referencedIds(d).filter(permanentId)]);
 const all=[...new Set([...ids,...referencedIds(d).filter(temporaryId)])].sort();
 let next=Math.max(0,...reserved.map(id=>Number(id.slice(1))).filter(Number.isSafeInteger))+1;
 for(const old of all){if(own(map,old))continue;let p;do{p='P'+String(next++).padStart(5,'0')}while(used.has(p));map[old]=p;used.add(p);}
 validatePromotions(map,reserved);return {added:Object.fromEntries(Object.entries(map).filter(([k])=>!own(previous,k))),map,content:promoteContent(d,map)};
}
export function combinePromotions(current,incoming,reserved){validatePromotions(current,reserved);validatePromotions(incoming,reserved);for(const [k,v] of Object.entries(incoming))if(own(current,k)&&current[k]!==v)throw Error('백업의 정식 ID 매핑이 현재 매핑과 충돌합니다.');return validatePromotions({...current,...incoming},reserved);}
