// Public, read-only LIVE schedule connection. Never updates official scores or player records.
export const LIVE_API="https://vbo-live-api.woohyun081024.workers.dev/api/live";
const STATUSES=["live","pending_final","final"];
const ID=/^(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;
const TEAMS=new Set(["ks","cj","bal","lu","dmrt","seureopge"]);
const key=(round,away,home)=>[round,away,home].join(":");
function valid(g,season,status){
 return g&&g.league==="VBO"&&g.season===season&&g.stage==="regular"&&g.status===status&&ID.test(g.gameId||"")
  &&Number.isInteger(g.scheduleNumber)&&g.scheduleNumber>0&&Number.isSafeInteger(g.revision)&&g.revision>0
  &&TEAMS.has(g.away?.teamId)&&TEAMS.has(g.home?.teamId)&&g.away.teamId!==g.home.teamId
  &&Number.isSafeInteger(g.away.score)&&g.away.score>=0&&Number.isSafeInteger(g.home.score)&&g.home.score>=0;
}
export async function loadLiveGameLinks(season,{fetcher=fetch,signal}={}){
 if(season!=="vbo5")return new Map();
 const groups=await Promise.all(STATUSES.map(async status=>{
  const games=[];let offset=0;
  for(let page=0;page<30;page++){
   const url=new URL(LIVE_API+"/games");
   for(const [k,v] of Object.entries({season,status,limit:100,offset}))url.searchParams.set(k,String(v));
   const response=await fetcher(url.href,{method:"GET",cache:"no-store",credentials:"omit",signal});
   if(!response.ok)throw new Error("LIVE HTTP "+response.status);
   const data=await response.json();
   if(data.schemaVersion!=="vbo-live-v1"||data.league!=="VBO"||data.season!==season||data.status!==status||!Array.isArray(data.games))throw new Error("Invalid LIVE list");
   // Postseason round numbers have not been verified against the portal's series-local numbers.
   for(const g of data.games)if(valid(g,season,status))games.push(g);
   if(data.nextOffset==null)return games;
   if(!Number.isSafeInteger(data.nextOffset)||data.nextOffset<=offset)throw new Error("Invalid LIVE pagination");
   offset=data.nextOffset;
  }
  throw new Error("LIVE pagination exceeded");
 }));
 // Polls for different statuses can straddle a transition. Keep newest revision per UUID.
 const byId=new Map();
 for(const g of groups.flat()){
  const old=byId.get(g.gameId);
  if(!old||g.revision>old.revision || (g.revision===old.revision&&STATUSES.indexOf(g.status)>STATUSES.indexOf(old.status)))byId.set(g.gameId,g);
 }
 const byKey=new Map(),rounds=new Map();
 for(const g of byId.values()){
  const k=key(g.scheduleNumber,g.away.teamId,g.home.teamId);
  const count=rounds.get(g.scheduleNumber)||0;rounds.set(g.scheduleNumber,count+1);
  byKey.set(k,byKey.has(k)?null:g);
 }
 // A different UUID claiming the same official round is ambiguous even if its teams differ.
 for(const [k,g] of byKey)if(!g||rounds.get(g.scheduleNumber)>1)byKey.delete(k);
 return byKey;
}
export function matchLiveGame(index,game){
 if(!index||!game||!Number.isSafeInteger(Number(game.round))||Number(game.round)<=0)return null;
 const g=index.get(key(Number(game.round),game.away,game.home));
 if(!g)return null;
 const completed=game.awayScore!=null&&game.homeScore!=null;
 // Never silently attach a mismatching scorebook to an official result.
 if(completed&&(g.status!=="final"||!Number.isSafeInteger(game.awayScore)||!Number.isSafeInteger(game.homeScore)||game.awayScore!==g.away.score||game.homeScore!==g.home.score))return null;
 return g;
}
export function liveGameHref(g,schedulePage){
 if(!g||!ID.test(g.gameId||""))return null;
 const params=new URLSearchParams({game:g.gameId,from:"schedule"});
 if(Number.isInteger(schedulePage)&&schedulePage>0&&schedulePage<=999)params.set("page",String(schedulePage));
 return "/live/index.html?"+params.toString();
}

export function scheduleView(season,index){
 if(season.id!=="vbo5")return season;
 const canonical=id=>String(id).toLowerCase()==="ydp"?"bal":id;
 return {...season,games:(season.games||[]).map(raw=>{
  const game={...raw,away:canonical(raw.away),home:canonical(raw.home)};
  for(const field of ["awayScore","homeScore"]){
   const value=game[field];
   if(typeof value==="string" && /^\d+$/.test(value.trim()))game[field]=Number(value);
   else if(typeof value==="string" && ["","-"].includes(value.trim()))game[field]=null;
  }
  const match=matchLiveGame(index,game);
  if(match?.status==="final" && game.awayScore==null && game.homeScore==null){
   game.awayScore=match.away.score;
   game.homeScore=match.home.score;
  }
  return game;
 })};
}
