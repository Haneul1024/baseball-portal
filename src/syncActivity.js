import {useSyncExternalStore} from 'react'
const listeners=new Set();let active=0;
const subscribe=f=>{listeners.add(f);return()=>listeners.delete(f)};
const notify=()=>listeners.forEach(f=>f());
export const useSyncActivity=()=>useSyncExternalStore(subscribe,()=>active);
export async function trackedJson(...args){active++;notify();try{const r=await fetch(...args);if(!r.ok)throw Error('Sync failed');return await r.json()}finally{active--;notify()}}
