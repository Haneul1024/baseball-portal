export const cboColumns={'네이버가디언즈':'naver','AX위너스':'ax','방망이스윙스':'swings','GS브레이커스':'gs','로데핑거팁스':'rode','크라운비어스':'crown','한진거너스':'hanjin','르노마스터즈':'renault','로얄피닉스':'royal','성북트리아나':'sb','SB트리아나':'sb','SB라베가':'sb','NXT나이츠':'nxt'};
export function parseCboRoster(rows){
 const clean=v=>String(v??'').trim(), headers=rows[1]||[], columns=headers.map((v,i)=>[i,cboColumns[clean(v).replace(/\s/g,'')]]).filter(([,id])=>id);
 if(!columns.length)throw Error('Unexpected CBO roster header');
 const result=[], seen=new Set();
 for(const [i,team] of columns){let category='';for(const row of rows.slice(2)){
 const name=clean(row[i]),position=clean(row[i+1]),raw=clean(row[i+2]);
 if(['국내 선수','외국인 선수','아시안쿼터'].includes(name)){category=name;continue}
 if(!name||name==='-'||name==='이름'||position==='합계'||cboColumns[name.replace(/\s/g,'')])continue;
 const key=team+'|'+name;if(seen.has(key))continue;seen.add(key);
 const n=Number(raw.replace(/,/g,''));result.push({season:'cbo2',team,name,position:position||'-',salary:raw&&Number.isFinite(n)&&n>=0?n:null,development:false,category});
 }}return result;
}
