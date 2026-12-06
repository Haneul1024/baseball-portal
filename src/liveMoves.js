import {trackedJson} from './syncActivity.js'
import {useSyncExternalStore,useEffect} from 'react'
const key='vbo-moves-v2',listeners=new Set()
const seed={seasons:[{id:'vbo5',label:'VBO 5시즌',rows:[['4','26.08.29','영입','넌대체','북악 라베가','KS 나이츠','-'],['3','26.08.29','방출','석고','북악 라베가','-','-'],['2','26.08.29','방출','우현인','북악 라베가','-','-'],['1','26.08.29','방출','넌대체','북악 라베가','-','-']].map(([no,date,type,name,from,to,contract])=>({no,date,type,name,from,to,contract,season:'vbo5'}))}],updatedAt:null}
let state={...seed,status:'snapshot'},pending
try{const c=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(c?.seasons)&&c.updatedAt)state={...c,status:'cached'}}catch{}
const subscribe=f=>{listeners.add(f);return()=>listeners.delete(f)}
const emit=s=>{state=s;listeners.forEach(f=>f())}
export const currentMoves=()=>state;
export const subscribeMoves=subscribe;
export function useMoves(){return useSyncExternalStore(subscribe,()=>state)}
export async function refreshMoves(){if(pending)return pending;pending=(async()=>{try{const d=await trackedJson('/api/vbo-moves',{cache:'no-store',signal:AbortSignal.timeout(45000)});if(!Array.isArray(d.seasons)||!d.updatedAt)throw Error();try{localStorage.setItem(key,JSON.stringify(d))}catch{}emit({...d,seasons:d.seasons.map(s=>({...s,rows:s.rows.map(r=>({...r,from:String(r.from??'').replace(/YDP\s*라베가/g,'북악 라베가').replace(/SB\s*트리아나/g,'성북 트리아나'),to:String(r.to??'').replace(/YDP\s*라베가/g,'북악 라베가').replace(/SB\s*트리아나/g,'성북 트리아나')}))})),status:'live',syncFailed:false})}catch{emit({...state,status:state.updatedAt?'cached':'snapshot',syncFailed:true})}})().finally(()=>{pending=null});return pending}
export function useMovesRefresh(){useEffect(()=>{refreshMoves();const t=setInterval(refreshMoves,300000);return()=>clearInterval(t)},[])}
export const teamId=n=>({'AX위너스':'ax','네이버가디언즈':'naver','로데핑거팁스':'rode','방망이스윙스':'swings','성남방망이스윙스':'swings','크라운비어스':'crown','성북트리아나':'sb','SB트리아나':'sb','SB라베가':'sb','한진거너스':'hanjin','르노마스터즈':'renault','로얄피닉스':'royal','GS브레이커스':'gs','NXT나이츠':'nxt','TVA타임스':'tva','UL스미이치몬즈':'ul','CJ위치스':'cj','KS나이츠':'ks','LU스타즈':'lu','LUStars':'lu','DMRT플러스':'dmrt','북악라베가':'bal','YDP라베가':'bal','BAL라베가':'bal','스럽게처음처럼':'seureopge','나이키챔피언스':'seureopge','나이키드래곤즈':'seureopge','KFC드래곤즈':'seureopge','KnightX':'ks','아디다스러너즈':'ks'})[String(n||'').replace(/\s/g,'')]
