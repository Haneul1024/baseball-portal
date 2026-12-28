import {useEffect,useRef,useState} from 'react';
import {adminRequest} from './adminContent.js';
import {clubNames} from './playerSearch.mjs';
const BASE='https://baseball-portal-api.woohyun081024.workers.dev/api/portal-admin/';
const MAX=5_000_000;
const audioUrl=id=>BASE+'cheers/audio/'+id;
const categoryName=c=>c==='player'?'선수 응원가':'팀 응원가';
const blank={id:'',title:'',category:'team',player:''};
const cheerCollator=new Intl.Collator('ko',{numeric:true,sensitivity:'base'});
const cheerName=x=>String((x.category==='player'&&x.player)||x.title||'').trim().normalize('NFC');
const cheerTitle=x=>String(x.title||'').trim().normalize('NFC');
const sortCheerTracks=(rows,order)=>order==='registered'?rows:[...rows].sort((a,b)=>
 Number(a.category==='player')-Number(b.category==='player')||
 cheerCollator.compare(cheerName(a),cheerName(b))||
 cheerCollator.compare(cheerTitle(a),cheerTitle(b)));
function CheerSort({value,onChange}){
 return <label style={{display:'flex',justifyContent:'flex-end',alignItems:'center',gap:8,fontSize:13}}>정렬<select aria-label="응원가 정렬" value={value} onChange={e=>onChange(e.target.value)} style={{padding:'6px 10px',border:'1px solid var(--line,#ddd)',borderRadius:5,background:'#fff',color:'#17243a'}}><option value="name">가나다순</option><option value="registered">등록순</option></select></label>
}
const readFile=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('음원 파일을 읽을 수 없습니다.'));reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(file)});
export function ClubCheers({team}){
 const [state,setState]=useState({loading:true,rows:[]});const [order,setOrder]=useState('name');const root=useRef(null);
 useEffect(()=>{const c=new AbortController();setState({loading:true,rows:[]});fetch(BASE+'cheers?team='+encodeURIComponent(team.id),{signal:c.signal,cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok||!Array.isArray(d.tracks))throw Error(d.error||'응원가 조회 실패');setState({rows:d.tracks,loading:false})}).catch(e=>{if(e.name!=='AbortError')setState({rows:[],error:true,loading:false})});return()=>c.abort()},[team.id]);
 return <div className="cheer-section" ref={root}>{state.loading?<p className="cheer-message">응원가를 불러오는 중입니다.</p>:state.error?<p role="status" className="cheer-message">응원가를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.</p>:!state.rows.length?<p className="cheer-message">등록된 응원가가 없습니다.</p>:<><CheerSort value={order} onChange={setOrder}/>{['team','player'].map(cat=>{const rows=sortCheerTracks(state.rows.filter(x=>x.category===cat),order);return rows.length?<section key={cat}><h3>{categoryName(cat)}</h3><div className="cheer-list">{rows.map(x=><div className="cheer-track" key={x.id}><div><strong>{x.title}</strong>{x.player&&<small>{x.player}</small>}</div><audio controls preload="none" src={audioUrl(x.id)} aria-label={x.title+' 재생'} onPlay={e=>root.current?.querySelectorAll('audio').forEach(a=>{if(a!==e.currentTarget)a.pause()})}/></div>)}</div></section>:null})}</>}</div>
}
export function CheerAdmin(){
 const [team,setTeam]=useState('ks'),[form,setForm]=useState(blank),[file,setFile]=useState(null),[rows,setRows]=useState([]),[busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[usage,setUsage]=useState(null);const input=useRef(null);const [order,setOrder]=useState('name');
 const refresh=async()=>{const d=await adminRequest('cheers-admin');setRows(d.tracks);setUsage(d.usage)};
 useEffect(()=>{refresh().catch(e=>setMsg(e.message))},[]);
 const reset=()=>{setForm(blank);setFile(null);if(input.current)input.current.value=''};
 const run=async fn=>{setBusy(true);setMsg('');try{await fn();await refresh();setMsg('저장 완료')}catch(e){setMsg(e.message)}finally{setBusy(false)}};
 const save=e=>{e.preventDefault();run(async()=>{const payload={...form,team,player:form.category==='player'?form.player:''};if(form.id){await adminRequest('cheers-update',payload)}else{if(!file||file.size<1||file.size>MAX)throw Error('MP3 또는 M4A 음원, 5MB 이하를 선택하세요.');const extension=file.name.split('.').pop().toLowerCase(),mime=extension==='mp3'?'audio/mpeg':extension==='m4a'?'audio/mp4':null;if(!mime)throw Error('MP3 또는 M4A만 등록 가능합니다.');await adminRequest('cheers-upload',{...payload,mime,base64:await readFile(file)})}reset()})};
 return <section className="cheer-admin"><h3>응원가 관리</h3><p className="data-note">직접 제작했거나 게시 권한이 있는 음원만 등록하세요. MP3/M4A · 곡당 5MB 이하. {usage&&('저장 '+(usage.bytes/1e6).toFixed(1)+' / '+usage.limit/1e6+' MB')}</p><form className="admin-form" onSubmit={save}><label>구단<select disabled={busy} value={team} onChange={e=>{setTeam(e.target.value);reset()}}>{Object.entries(clubNames).map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></label><label>구분<select value={form.category} disabled={busy} onChange={e=>setForm(f=>({...f,category:e.target.value}))}><option value="team">팀 응원가</option><option value="player">선수 응원가</option></select></label><label>응원가 제목<input required maxLength={100} disabled={busy} value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></label>{form.category==='player'&&<label>선수 이름<input required maxLength={80} disabled={busy} value={form.player} onChange={e=>setForm(f=>({...f,player:e.target.value}))}/></label>}{!form.id&&<label>음원 파일<input required ref={input} type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4" disabled={busy} onChange={e=>setFile(e.target.files?.[0]||null)}/></label>}<div className="tabs"><button disabled={busy}>{busy?'처리 중…':form.id?'정보 수정':'응원가 등록'}</button><button type="button" disabled={busy} onClick={reset}>취소</button></div></form>{msg&&<p role="status" className="admin-message">{msg}</p>}{rows.some(x=>x.team===team)&&<CheerSort value={order} onChange={setOrder}/>} {sortCheerTracks(rows.filter(x=>x.team===team),order).map(x=><div className="cheer-admin-track" key={x.id}><span><strong>{x.title}</strong><small> · {categoryName(x.category)} {x.player}</small></span><div><button disabled={busy} onClick={()=>{setForm({id:x.id,title:x.title,category:x.category,player:x.player});setFile(null)}}>수정</button> <button disabled={busy} onClick={()=>{if(window.confirm('이 음원을 삭제할까요?'))run(async()=>{await adminRequest('cheers-delete',{id:x.id});if(form.id===x.id)reset()})}}>삭제</button></div></div>)}</section>
}
