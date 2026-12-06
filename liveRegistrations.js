import {useSyncExternalStore,useEffect} from 'react';
import {trackedJson} from './syncActivity.js';
import {validRegistrationData} from './registrationData.mjs';
const key='vbo5-registration-live-v1',listeners=new Set();let pending,state={data:null,status:'snapshot',updatedAt:null};
try{const d=JSON.parse(localStorage.getItem(key)||'null');if(validRegistrationData(d))state={data:d,status:'cached',updatedAt:d.updatedAt}}catch{}
const subscribe=f=>{listeners.add(f);return()=>listeners.delete(f)};
export const useLiveRegistrations=()=>useSyncExternalStore(subscribe,()=>state);
export async function refreshRegistrations(){if(pending)return pending;pending=(async()=>{try{const d=await trackedJson('/api/vbo-registrations',{cache:'no-store',signal:AbortSignal.timeout(45000)});if(!validRegistrationData(d))throw Error('Invalid registrations');state={data:d,status:'live',updatedAt:d.updatedAt};try{localStorage.setItem(key,JSON.stringify(d))}catch{}}catch{state={...state,status:state.data?'cached':'failed'}}listeners.forEach(f=>f())})().finally(()=>pending=null);return pending}
export function useRegistrationRefresh(){useEffect(()=>{refreshRegistrations();const t=setInterval(refreshRegistrations,300000);return()=>clearInterval(t)},[])}
