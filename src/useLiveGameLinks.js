import {useEffect,useState} from "react";
import {loadLiveGameLinks} from "./liveGameLinks.mjs";
const EMPTY=new Map();
export default function useLiveGameLinks(season,enabled){
 const [state,setState]=useState({season:null,links:EMPTY});
 useEffect(()=>{
  if(!enabled||season!=="vbo5"){setState(old=>old.season===null?old:{season:null,links:EMPTY});return;}
  let closed=false,controller=null,busy=false;
  const refresh=async()=>{
   if(closed||busy||document.hidden)return;
   busy=true;controller=new AbortController();
   const timer=setTimeout(()=>controller?.abort(),12000);
   try{
    const links=await loadLiveGameLinks(season,{signal:controller.signal});
    if(!closed)setState({season,links});
   }catch{
    // Failure degrades to the existing schedule, never stale or misleading status.
    if(!closed)setState({season,links:EMPTY});
   }finally{clearTimeout(timer);controller=null;busy=false;}
  };
  const visibility=()=>{if(!document.hidden)void refresh();};
  void refresh();
  const timer=setInterval(refresh,15000);
  document.addEventListener("visibilitychange",visibility);
  return()=>{closed=true;clearInterval(timer);controller?.abort();document.removeEventListener("visibilitychange",visibility);};
 },[season,enabled]);
 return enabled&&state.season===season?state.links:EMPTY;
}
