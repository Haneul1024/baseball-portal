import {useSyncExternalStore,useEffect} from 'react';
let state={notices:[],photos:{},clubs:{},clubStatuses:{},entries:{},identityRules:[],idPromotions:{},logos:{},mascots:{},catchphraseImages:{},catchphrases:{},playerInfo:{},awards:[],revision:0},listeners=new Set(),pending,loaded=false;
const emit=d=>{loaded=true;state={clubs:{},clubStatuses:{},entries:{},identityRules:[],idPromotions:{},logos:{},mascots:{},catchphraseImages:{},catchphrases:{},playerInfo:{},awards:[],...d};listeners.forEach(f=>f())};
const subscribe=f=>{listeners.add(f);return()=>listeners.delete(f)};
export const useAdminContent=()=>useSyncExternalStore(subscribe,()=>state);
let adminToken=null;
const api='https://baseball-portal-api.woohyun081024.workers.dev/api/portal-admin/';
export async function adminRequest(path,data){
 const headers=data===undefined?{}:{'Content-Type':'application/json'};
 if(adminToken&&path!=='content'&&path!=='login')headers.Authorization='Bearer '+adminToken;
 const r=await fetch(api+path,{method:data===undefined?'GET':'POST',headers,body:data===undefined?undefined:JSON.stringify(data),cache:'no-store',...(data===undefined?{signal:AbortSignal.timeout(30000)}:{})});
 const d=await r.json();if(r.status===401&&path!=='login')adminToken=null;if(!r.ok)throw Error(d.error||'요청 실패');
 if(path==='login'){adminToken=d.token;return {authenticated:d.authenticated,expiresAt:d.expiresAt};}if(path==='logout')adminToken=null;return d;
}
export async function loadAdminContent(){if(pending)return pending;pending=adminRequest('content').then(d=>{if(Number.isSafeInteger(d?.revision)&&d.revision>=0&&(!loaded||d.revision>state.revision))emit(d)}).catch(()=>{}).finally(()=>pending=null);return pending}
export async function changeAdminContent(data){const d=await adminRequest('change',{...data,revision:state.revision});emit(d);return d}
export function useAdminRefresh(){useEffect(()=>{loadAdminContent();const t=setInterval(loadAdminContent,60000);return()=>clearInterval(t)},[])}

export const currentAdminContent=()=>state;
export const subscribeAdminContent=subscribe;
