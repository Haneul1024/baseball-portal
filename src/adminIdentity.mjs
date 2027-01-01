export const validPlayerId=id=>typeof id==='string'&&(/^P\d{5,}$/.test(id)||(/^NEW:[A-Za-z0-9%_.!~*'()\-]+$/.test(id)&&id.length<=512));
// Reversible overlay: source sheets and bundled player records are never mutated.
const blocks=['rosters','records','awards','recordAffiliations'];
export function undoBlocked(r,rules){const i=rules.findIndex(x=>x.id===r.id);return i>=0&&rules.slice(i+1).some(x=>[x.from,x.to].some(id=>id===r.from||id===r.to));}
export function splitGroupsConflict(r,rules){return rules.some(x=>x.type==='split'&&x.from===r.from&&x.groups.some(k=>r.groups.includes(k)));}
export const rowKey=r=>JSON.stringify([r.season||'',r.latestTeam||r.team||'']);
export function identityMergeConflict(from,to,rules){
 if(rules.some(r=>r.from===to||r.to===to))return true;
 const involved=rules.filter(r=>r.from===from||r.to===from);
 return involved.length>0&&!(involved.length===1&&involved[0].type==='split'&&involved[0].to===from&&involved[0].from!==to);
}
export function applyIdentityRules(original,rules=[]){
 const p=Object.fromEntries(Object.entries(original.profiles).map(([id,v])=>[id,{...v,sourceKeys:[v.identityKey],sourceIdentities:[{name:v.name,key:v.identityKey}],...Object.fromEntries(blocks.map(k=>[k,(v[k]||[]).slice()]))}]));
 const aliases={...original.identityKeys};const routes={};let rosters=original.rosters.slice();const warnings=[];
 for(const r of rules){const a=p[r.from],b=p[r.to];if(!a||(r.type==='merge'&&!b)||r.from===r.to){warnings.push(r.id);continue;}
 if(r.type==='merge'){
 // Reject overlapping record segments rather than guessing which total is authoritative.
 const sig=x=>JSON.stringify([x.season,x.stage,x.kind]);
 if(a.records.some(x=>b.records.some(y=>sig(x)===sig(y)))){warnings.push(r.id);continue;}
 for(const k of blocks)b[k].push(...a[k].map(x=>k==='rosters'?{...x,id:r.to}:x));
 b.sourceKeys.push(...a.sourceKeys);b.sourceIdentities.push(...a.sourceIdentities);for(const k of Object.keys(aliases))if(aliases[k]===r.from)aliases[k]=r.to;aliases[r.from]=r.to;
 for(const k of Object.keys(routes))if(routes[k]===r.from)routes[k]=r.to;
 rosters=rosters.map(x=>x.id===r.from?{...x,id:r.to}:x);delete p[r.from];
 }else if(r.type==='split'){
 if(b||!r.groups?.length||new Set(r.groups).size!==r.groups.length){warnings.push(r.id);continue;}const selected=x=>r.groups.includes(rowKey(x));
 const moved=blocks.reduce((n,k)=>n+a[k].filter(selected).length,0),total=blocks.reduce((n,k)=>n+a[k].length,0);
 if(!moved||moved===total||r.groups.some(key=>!blocks.some(k=>a[k].some(x=>rowKey(x)===key)))){warnings.push(r.id);continue;}
 p[r.to]={...a,identityKey:r.to,sourceKeys:[...a.sourceKeys],sourceIdentities:[...a.sourceIdentities],splitFrom:a.identityKey,splitGroups:r.groups};
 for(const k of blocks){p[r.to][k]=a[k].filter(selected).map(x=>k==='rosters'?{...x,id:r.to}:x);a[k]=a[k].filter(x=>!selected(x));}
 for(const key of r.groups)routes[JSON.stringify([r.from,key])]=r.to;
 aliases[r.to]=r.to;
 rosters=rosters.map(x=>x.id===r.from&&selected(x)?{...x,id:r.to}:x);
 }}return {...original,profiles:p,identityKeys:aliases,rosters,adminRoutes:routes,identityWarnings:warnings};
}
export function resolveAdminRoute(players,id,season,team){const seen=new Set();while(id&&!seen.has(id)){seen.add(id);const next=players.adminRoutes?.[JSON.stringify([id,rowKey({season,team})])];if(!next||next===id)break;id=next;}return id}
