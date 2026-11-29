// Mouse-only horizontal drag; native touch, scrollbar and keyboard remain intact.
export function installTableDrag(root=document) {
  let active=null, blocked=null, hover=null;
  const clearHover=()=>{if(hover){hover.style.cursor=hover.dataset.dragOldCursor||'';delete hover.dataset.dragOldCursor;hover=null;}};
  function find(e){
    let el=e.target instanceof Element?e.target:null;
    if(!el||el.closest('input,select,textarea,[contenteditable],label'))return null;
    for(;el&&el!==document.body;el=el.parentElement){
      if(el.scrollWidth>el.clientWidth+2&&/auto|scroll/.test(getComputedStyle(el).overflowX)&&el.querySelector('table')){
        const r=el.getBoundingClientRect();
        if(e.clientY>=r.top+el.clientTop+el.clientHeight||e.clientX>=r.left+el.clientLeft+el.clientWidth)return null;
        return el;
      }
    }
    return null;
  }
  function down(e){
    blocked=null;
    if(e.pointerType!=='mouse'||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const el=find(e);if(!el)return;
    active={el,id:e.pointerId,x:e.clientX,y:e.clientY,left:el.scrollLeft,drag:false};
  }
  function move(e){
    if(e.pointerType!=='mouse')return;
    if(!active){const el=find(e);if(el!==hover){clearHover();if(el){hover=el;el.dataset.dragOldCursor=el.style.cursor;el.style.cursor='grab';}}return;}
    const a=active;if(e.pointerId!==a.id)return;
    if(!(e.buttons&1)){stop(e);return;}
    const dx=e.clientX-a.x,dy=e.clientY-a.y;
    if(!a.drag){if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx)){stop(e);return;}if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(dy))return;
      a.drag=true;clearHover();a.cursor=a.el.style.cursor;a.select=a.el.style.userSelect;a.el.style.cursor='grabbing';a.el.style.userSelect='none';window.getSelection()?.removeAllRanges();try{a.el.setPointerCapture(a.id)}catch{};
    }
    e.preventDefault();a.el.scrollLeft=a.left-dx;
  }
  function stop(e){const a=active;if(!a||(e?.pointerId!=null&&e.pointerId!==a.id))return;active=null;if(a.drag){a.el.style.cursor=a.cursor;a.el.style.userSelect=a.select;blocked={until:Date.now()+500,el:a.el};try{if(a.el.hasPointerCapture(a.id))a.el.releasePointerCapture(a.id)}catch{}}}
  function click(e){if(blocked&&Date.now()<=blocked.until&&e.detail!==0&&blocked.el.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}blocked=null;}
  function nativeDrag(e){if(active)e.preventDefault();}
  const handlers=[['pointerdown',down],['pointermove',move],['pointerup',stop],['pointercancel',stop],['lostpointercapture',stop],['click',click],['dragstart',nativeDrag]];
  for(const [name,fn] of handlers)root.addEventListener(name,fn,{capture:true,passive:false});
  window.addEventListener('blur',stop);return()=>{stop();clearHover();for(const [name,fn] of handlers)root.removeEventListener(name,fn,true);window.removeEventListener('blur',stop);};
}
