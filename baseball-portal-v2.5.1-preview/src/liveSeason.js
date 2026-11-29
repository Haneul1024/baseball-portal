import {STATIC_PREVIEW} from './previewMode.js';
import {trackedJson} from './syncActivity.js'
import {useSyncExternalStore,useEffect} from 'react'
const key='vbo5-season-live-v1', listeners=new Set();let pending,state={season:null,records:null,status:'snapshot',updatedAt:null};
try{const c=JSON.parse(localStorage.getItem(key)||'null');if(c?.season?.games?.length===105&&c.records&&c.updatedAt)state={...c,status:'cached'}}catch{}
export const currentSeason=()=>state;
export function subscribeSeason(f){listeners.add(f);return()=>listeners.delete(f)}
export function useLiveSeason(){return useSyncExternalStore(subscribeSeason,currentSeason)}
export async function refreshSeason(){if(STATIC_PREVIEW)return;if(pending)return pending;pending=(async()=>{try{const d=await trackedJson('/api/vbo-season',{cache:'no-store',signal:AbortSignal.timeout(45000)});if(d.season?.games?.length!==105||!d.records?.bat||!d.records?.pitch||!d.updatedAt)throw Error();state={...d,status:'live',syncFailed:false};try{localStorage.setItem(key,JSON.stringify(d))}catch{}}catch{state={...state,status:state.updatedAt?'cached':'snapshot',syncFailed:true}}listeners.forEach(f=>f())})().finally(()=>pending=null);return pending}
export function useSeasonRefresh(){useEffect(()=>{refreshSeason();refreshCboSeason();refreshCboHistory();const timer=setInterval(()=>{refreshSeason();refreshCboSeason();refreshCboHistory()},300000);return()=>clearInterval(timer)},[])}

const cboKey='cbo2-season-live-v1';let cboPending,cboState={season:null,records:null,status:'snapshot',updatedAt:null};
try{const c=JSON.parse(localStorage.getItem(cboKey)||'null');if(c?.season?.games?.length===180&&c.records&&c.updatedAt)cboState={...c,status:'cached'}}catch{}
export const currentCboSeason=()=>cboState;
export function useLiveCboSeason(){return useSyncExternalStore(subscribeSeason,currentCboSeason)}
export async function refreshCboSeason(){if(STATIC_PREVIEW)return;if(cboPending)return cboPending;cboPending=(async()=>{try{const d=await trackedJson('/api/cbo-season',{cache:'no-store',signal:AbortSignal.timeout(45000)});if(d.season?.games?.length!==180||!d.records?.bat||!d.records?.pitch||!d.updatedAt)throw Error();cboState={...d,status:'live',syncFailed:false};try{localStorage.setItem(cboKey,JSON.stringify(d))}catch{}}catch{cboState={...cboState,status:cboState.updatedAt?'cached':'snapshot',syncFailed:true}}listeners.forEach(f=>f())})().finally(()=>cboPending=null);return cboPending}

const historyKey='cbo1-history-live-v1';let historyPending,historyState={records:null,status:'snapshot',updatedAt:null};
try{const c=JSON.parse(localStorage.getItem(historyKey)||'null');if(c?.records?.bat?.league&&c?.records?.pitch?.league&&c.updatedAt)historyState={...c,status:'cached'}}catch{}
export const currentCboHistory=()=>historyState;
export const useLiveCboHistory=()=>useSyncExternalStore(subscribeSeason,currentCboHistory);
export async function refreshCboHistory(){if(STATIC_PREVIEW)return;if(historyPending)return historyPending;historyPending=(async()=>{try{const d=await trackedJson('/api/cbo-history',{cache:'no-store',signal:AbortSignal.timeout(45000)});if(!d.records?.bat?.league||!d.records?.pitch?.league||!d.updatedAt)throw Error();historyState={...d,status:'live',syncFailed:false};try{localStorage.setItem(historyKey,JSON.stringify(d))}catch{}}catch{historyState={...historyState,status:historyState.updatedAt?'cached':'snapshot',syncFailed:true}}listeners.forEach(f=>f())})().finally(()=>historyPending=null);return historyPending}
