import {Children} from 'react'
import './SeasonNavigator.css'

// All season lists are newest-first. Special filters remain available in the dropdown.
export default function SeasonNavigator({children,value,onChange,navValue=value,skip=[],...props}){
 const options=Children.toArray(children).filter(o=>o?.type==='option'&&!o.props.disabled&&!skip.includes(o.props.value));
 const ids=options.map(o=>o.props.value);
 const index=ids.indexOf(navValue);
 const older=index<0?ids[0]:ids[index+1];
 const newer=index>0?ids[index-1]:undefined;
 const change=id=>onChange({target:{value:id}});
 return <span className="season-navigator" role="group" aria-label={props['aria-label']||'시즌 이동'}>
  <button type="button" aria-label="이전 시즌" title="이전 시즌" disabled={older===undefined} onClick={()=>change(older)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
  <select title="시즌을 직접 선택할 수 있습니다" {...props} aria-label={props['aria-label']||'시즌 선택'} value={value} onChange={onChange}>{children}</select>
  <button type="button" aria-label="다음 시즌" title="다음 시즌" disabled={newer===undefined} onClick={()=>change(newer)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
 </span>
}
