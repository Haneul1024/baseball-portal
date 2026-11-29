import {STATIC_PREVIEW} from './previewMode.js';
import {useSyncExternalStore,useEffect} from 'react';
let state={notices:[],photos:{},clubs:{},identityRules:[],logos:{},playerInfo:{},awards:[],revision:0},listeners=new Set(),pending,loaded=false;
const emit=d=>{loaded=true;state={clubs:{},identityRules:[],logos:{},playerInfo:{},awards:[],...d};listeners.forEach(f=>f())};
const subscribe=f=>{listeners.add(f);return()=>listeners.delete(f)};
export const useAdminContent=()=>useSyncExternalStore(subscribe,()=>state);
export async function adminRequest(path,data){if(STATIC_PREVIEW)throw Error("공개 미리보기에서는 관리자 기능을 사용할 수 없습니다.");const r=await fetch('/api/portal-admin/'+path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'요청 실패');return d}
export async function loadAdminContent(){if(STATIC_PREVIEW)return;if(pending)return pending;pending=adminRequest('content').then(d=>{if(!loaded||d.revision!==state.revision)emit(d)}).catch(()=>{}).finally(()=>pending=null);return pending}
export async function changeAdminContent(data){const d=await adminRequest('change',{...data,revision:state.revision});emit(d);return d}
export function useAdminRefresh(){useEffect(()=>{loadAdminContent();const t=setInterval(loadAdminContent,60000);return()=>clearInterval(t)},[])}

export const currentAdminContent=()=>state;
export const subscribeAdminContent=subscribe;
