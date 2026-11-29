import {useSyncExternalStore} from 'react'
const listeners=new Set();let active=0;
const subscribe=f=>{listeners.add(f);return()=>listeners.delete(f)};
const notify=()=>listeners.forEach(f=>f());
export const useSyncActivity=()=>useSyncExternalStore(subscribe,()=>active);
export async function trackedJson(...args){active++;notify();try{const r=await fetch(typeof args[0]==='string'&&args[0].startsWith('/api/')?'https://baseball-portal-api.woohyun081024.workers.dev'+args[0]:args[0],args[1]);if(!r.ok)throw Error('Sync failed');return await r.json()}finally{active--;notify()}}
