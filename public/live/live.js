(() => {
  "use strict";
  const API = "https://vbo-live-api.woohyun081024.workers.dev/api/live";
  const PORTAL = "/#VBO/";
  const SCHEDULE_API = "https://baseball-portal-api.woohyun081024.workers.dev/api/ai/games";
  const assets = document.querySelector("link[rel=icon]").getAttribute("href").replace(/league\.webp$/, "");
  const TEAMS = {
    cj: {short:"CJ",color:"#8000ff",logo:"cj.png"},
    ks: {short:"KS",color:"#00ccd7",logo:"ks.png"},
    lu: {short:"LU",color:"#8060bb",logo:"lu.webp"},
    dmrt: {short:"DMRT",color:"#0085ff",logo:"dmrt.png"},
    bal: {short:"BAL",color:"#315288",logo:"bal.webp"},
    seureopge: {short:"스럽게",color:"#101010",logo:"seureopge.webp"},
  };
  const isPreview = document.body.dataset.preview === "true" && Array.isArray(window.VBO_LIVE_PREVIEW);
  const preview = isPreview ? window.VBO_LIVE_PREVIEW : [];
  const $ = id => document.getElementById(id);
  const idValid = id => typeof id === "string" && /^(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.test(id);
  const visibleStatus = new Set(["live","pending_final","final"]);
  const text = (node, value) => {node.textContent = value == null ? "–" : String(value);};
  const el=(name,cls,value)=>{const node=document.createElement(name);if(cls)node.className=cls;if(value!==undefined)text(node,value);return node;};
  const args = new URLSearchParams(location.search);
  const requestedId = idValid(args.get("game")) ? args.get("game") : null;
  if(args.get("from")==="schedule"){
    const back=$("portal-back-link"),page=args.get("page");
    const suffix=page&&/^[1-9]\d{0,2}$/.test(page)?"/"+page:"";
    back.setAttribute("href",PORTAL+encodeURIComponent("일정·결과")+suffix);
    back.textContent="← 일정·결과";
  }
  const state = {live:[],pending:[],final:[],season:"",selected:requestedId,detail:null,ready:false,historyReady:false,error:false,historyError:false,detailError:false,loading:false,liveAt:0,recentAt:0,sequence:0,detailBusy:false};
  let timer=null;
  // Official VBO 5 schedule snapshot, verified 2026-12-28. Only number, teams and venue.
  // Display on a matching regular-season game while the live schedule is fetched.
  const VBO5_VENUE_SNAPSHOT = [[1,"lu","bal","영등포"],[2,"lu","bal","영등포"],[3,"ks","seureopge","하남"],[4,"ks","seureopge","하남"],[5,"cj","dmrt","가리봉"],[6,"cj","dmrt","가리봉"],[7,"bal","cj","청덕"],[8,"bal","cj","청덕"],[9,"seureopge","dmrt","가리봉"],[10,"seureopge","dmrt","가리봉"],[11,"lu","ks","구창"],[12,"lu","ks","구창"],[13,"bal","seureopge","하남"],[14,"bal","seureopge","하남"],[15,"dmrt","ks","구창"],[16,"dmrt","ks","구창"],[17,"cj","lu","서성"],[18,"cj","lu","서성"],[19,"ks","bal","영등포"],[20,"ks","bal","영등포"],[21,"cj","seureopge","하남"],[22,"cj","seureopge","하남"],[23,"lu","dmrt","가리봉"],[24,"lu","dmrt","가리봉"],[25,"dmrt","bal","영등포"],[26,"dmrt","bal","영등포"],[27,"seureopge","lu","서성"],[28,"seureopge","lu","서성"],[29,"ks","cj","청덕"],[30,"ks","cj","청덕"],[31,"bal","ks","구창"],[32,"bal","ks","구창"],[33,"bal","ks","구창"],[34,"seureopge","cj","청덕"],[35,"seureopge","cj","청덕"],[36,"seureopge","cj","청덕"],[37,"dmrt","lu","서성"],[38,"dmrt","lu","서성"],[39,"dmrt","lu","서성"],[40,"cj","bal","영등포"],[41,"cj","bal","영등포"],[42,"cj","bal","영등포"],[43,"lu","seureopge","하남"],[44,"lu","seureopge","하남"],[45,"lu","seureopge","하남"],[46,"ks","dmrt","가리봉"],[47,"ks","dmrt","가리봉"],[48,"ks","dmrt","가리봉"],[49,"bal","lu","서성"],[50,"bal","lu","서성"],[51,"bal","lu","서성"],[52,"dmrt","seureopge","하남"],[53,"dmrt","seureopge","하남"],[54,"dmrt","seureopge","하남"],[55,"cj","ks","구창"],[56,"cj","ks","구창"],[57,"cj","ks","구창"],[58,"bal","dmrt","가리봉"],[59,"bal","dmrt","가리봉"],[60,"bal","dmrt","가리봉"],[61,"seureopge","ks","구창"],[62,"seureopge","ks","구창"],[63,"seureopge","ks","구창"],[64,"lu","cj","청덕"],[65,"lu","cj","청덕"],[66,"lu","cj","청덕"],[67,"seureopge","bal","영등포"],[68,"seureopge","bal","영등포"],[69,"seureopge","bal","영등포"],[70,"dmrt","cj","청덕"],[71,"dmrt","cj","청덕"],[72,"dmrt","cj","청덕"],[73,"ks","lu","서성"],[74,"ks","lu","서성"],[75,"ks","lu","서성"],[76,"dmrt","bal","영등포"],[77,"dmrt","bal","영등포"],[78,"ks","seureopge","하남"],[79,"ks","seureopge","하남"],[80,"cj","lu","서성"],[81,"cj","lu","서성"],[82,"bal","cj","청덕"],[83,"bal","cj","청덕"],[84,"seureopge","dmrt","가리봉"],[85,"seureopge","dmrt","가리봉"],[86,"lu","ks","구창"],[87,"lu","ks","구창"],[88,"ks","bal","영등포"],[89,"ks","bal","영등포"],[90,"seureopge","lu","서성"],[91,"seureopge","lu","서성"],[92,"cj","dmrt","가리봉"],[93,"cj","dmrt","가리봉"],[94,"lu","bal","영등포"],[95,"lu","bal","영등포"],[96,"cj","seureopge","하남"],[97,"cj","seureopge","하남"],[98,"dmrt","ks","구창"],[99,"dmrt","ks","구창"],[100,"bal","seureopge","하남"],[101,"bal","seureopge","하남"],[102,"lu","dmrt","가리봉"],[103,"lu","dmrt","가리봉"],[104,"ks","cj","청덕"],[105,"ks","cj","청덕"]];
  const canonicalTeamId = id => id==="ydp"?"bal":id;
  const venueKey = (round,away,home) => [round,canonicalTeamId(away),canonicalTeamId(home)].join(":");
  function venueIndex(rows){
    const byKey=new Map(),roundCounts=new Map();
    for(const [round,away,home,venue] of rows){
      if(!Number.isInteger(round)||round<1||!Object.hasOwn(TEAMS,canonicalTeamId(away))||!Object.hasOwn(TEAMS,canonicalTeamId(home))||canonicalTeamId(away)===canonicalTeamId(home))continue;
      roundCounts.set(round,(roundCounts.get(round)||0)+1);
      if(typeof venue==="string"&&venue.trim())byKey.set(venueKey(round,away,home),{round,venue:venue.trim()});
    }
    for(const [key,entry] of byKey)if(roundCounts.get(entry.round)!==1)byKey.delete(key);
    return byKey;
  }
  let venues=venueIndex(VBO5_VENUE_SNAPSHOT),venueRefreshAt=0,venuePending=false;
  function venueFor(g){
    if(g.season!=="vbo5"||g.stage!=="regular")return "";
    return venues.get(venueKey(g.scheduleNumber,g.away?.teamId,g.home?.teamId))?.venue||"";
  }
  async function refreshVenues(season){
    if(isPreview||season!=="vbo5"||venuePending||Date.now()-venueRefreshAt<300000)return;
    venuePending=true;venueRefreshAt=Date.now();
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),15000);
    try{
      const rows=[];let offset=0,total=null;
      for(let page=0;page<20;page++){
        const url=new URL(SCHEDULE_API);
        for(const [key,value] of Object.entries({league:"VBO",season,stage:"regular",limit:100,offset}))url.searchParams.set(key,String(value));
        const response=await fetch(url.href,{cache:"no-store",credentials:"omit",signal:ctrl.signal});
        if(!response.ok)throw Error("Schedule HTTP "+response.status);
        const data=(await response.json()).data;
        if(!data||!Array.isArray(data.rows)||!Number.isSafeInteger(data.total)||data.total<1||data.offset!==offset||(total!==null&&total!==data.total))throw Error("Invalid schedule page");
        total=data.total;
        for(const row of data.rows){
          if(row.league!=="VBO"||row.season!==season||row.stage!=="regular")throw Error("Wrong schedule");
          rows.push([row.round,row.away,row.home,row.venue]);
        }
        if(data.nextOffset==null){
          if(rows.length!==total)throw Error("Incomplete schedule");
          venues=venueIndex(rows);render();return;
        }
        if(!Number.isSafeInteger(data.nextOffset)||data.nextOffset<=offset)throw Error("Invalid schedule pagination");
        offset=data.nextOffset;
      }
    }catch{/* Schedule unavailability must never interrupt LIVE or scorebooks. */}
    finally{clearTimeout(timeout);venuePending=false;}
  }

  function teamInfo(team){return TEAMS[team?.teamId] || {short:team?.teamId||"–",color:"#8893a1",logo:"league.webp"};}
  function logo(team){const img=el("img");img.src=assets+teamInfo(team).logo;img.alt="";img.draggable=false;img.decoding="async";img.onerror=()=>{img.onerror=null;img.src=assets+"league.webp";};return img;}
  function teamName(team){return team?.name||"–";}
  function seasonName(season){const m=/^vbo(\d+)$/.exec(season||"");return m?"VBO "+m[1]+"시즌":"VBO";}
  function stageName(g){return g.stage==="post"?"포스트시즌 "+g.scheduleNumber+"차전":"정규시즌 "+g.scheduleNumber+"차전";}
  function innings(g){return g.inning+"회"+(g.half==="bottom"?"말":"초");}
  function statusName(g){return g.status==="live"?"LIVE":g.status==="pending_final"?"결과 확인 중":"경기 종료";}
  function meta(g){const venue=venueFor(g);return seasonName(g.season)+" · "+stageName(g)+(venue?" · "+venue:"");}
  function pitcherIP(outs){return Number.isInteger(outs)&&outs>=0?Math.floor(outs/3)+"."+(outs%3):"–";}
  const POSITION_NAMES={P:"투수",SP:"선발투수",RP:"구원투수",CP:"마무리투수",C:"포수","1B":"1루수","2B":"2루수","3B":"3루수",SS:"유격수",LF:"좌익수",CF:"중견수",RF:"우익수",DH:"지명타자",PH:"대타",PR:"대주자",DEF:"대수비"};
  function positionName(value){const code=String(value||"").trim();return Object.hasOwn(POSITION_NAMES,code.toUpperCase())?POSITION_NAMES[code.toUpperCase()]:code;}
  function substitutionLabel(p){
    const type=String(p.subType||"").trim();
    if(type)return positionName(type);
    // Archived rows carry a substitute flag and original notes, rather than subType.
    if(p.isSubstitute)return String(p.note||"").match(/대타|대주자|대수비/)?.[0]||"";
    return "";
  }
  function battingPosition(p){
    const role=substitutionLabel(p),position=positionName(p.position);
    return role&&position&&role!==position?role+"·"+position:role||position;
  }
  function cardSide(team){const d=el("div","match-side");d.append(logo(team),el("span","",teamInfo(team).short));return d;}
  function summaryGood(g) {
    return g && idValid(g.gameId) && visibleStatus.has(g.status) && Number.isSafeInteger(g.revision)
      && g.league==="VBO" && g.home && g.away && TEAMS[g.home.teamId] && TEAMS[g.away.teamId]
      && Number.isSafeInteger(g.home.score) && Number.isSafeInteger(g.away.score);
  }
  function detailGood(g){return summaryGood(g)&&["home","away"].every(k=>Array.isArray(g[k].batting)&&Array.isArray(g[k].pitching));}
  function sorting(list){return [...list].sort((a,b)=>(Date.parse(b.receivedAt||b.updatedAt)||0)-(Date.parse(a.receivedAt||a.updatedAt)||0)||b.scheduleNumber-a.scheduleNumber);}
  function allGames(){
    const map=new Map();
    for(const g of [...state.final,...state.pending,...state.live]){
      const old=map.get(g.gameId);
      if(!old||g.revision>=old.revision)map.set(g.gameId,g);
    }
    if(state.detail){const old=map.get(state.detail.gameId);if(old&&state.detail.revision>old.revision)map.set(state.detail.gameId,state.detail);}
    return [...map.values()];
  }
  function findSummary(id){return allGames().find(g=>g.gameId===id);}
  const activeGames=()=>sorting(allGames().filter(g=>g.status==="live"));
  const pastGames=()=>allGames().filter(g=>g.status!=="live").sort((a,b)=>
    Number(b.season.slice(3))-Number(a.season.slice(3))
    || Number(b.stage==="post")-Number(a.stage==="post")||b.scheduleNumber-a.scheduleNumber
    || (Date.parse(b.receivedAt||b.updatedAt)||0)-(Date.parse(a.receivedAt||a.updatedAt)||0));
  function updateUrl(id){
    try{
      const url = new URL(location.href);
      if(id)url.searchParams.set("game",id);else url.searchParams.delete("game");
      history.replaceState(null,"",url.href);
    }catch{/* file preview: browser can disallow rewriting URL */}
  }
  function choose(id,write=true){
    if(id===state.selected&&state.detail?.gameId===id)return;
    state.sequence++;
    state.selected=id;
    state.detail=null;
    state.detailBusy=false;
    state.detailError=false;
    if(write)updateUrl(id);
    render();
    if(id)void loadDetail(id);
  }
  function card(g){
    const b=el("button","match-item"+(state.selected===g.gameId?" selected":""));
    b.type="button";b.dataset.gameId=g.gameId;b.setAttribute("aria-pressed",String(state.selected===g.gameId));
    b.setAttribute("aria-label",teamName(g.away)+" "+g.away.score+" 대 "+g.home.score+" "+teamName(g.home)+", "+stageName(g)+", "+statusName(g));
    const top=el("div","match-top");top.append(el("span","",stageName(g)),el("span","match-status "+g.status,g.status==="live"?innings(g)+" · LIVE":statusName(g)));
    const sides=el("div","match-sides"),s=el("div","match-score");
    s.append(el("span","",g.away.score),el("b","",":"),el("span","",g.home.score));
    sides.append(cardSide(g.away),s,cardSide(g.home));
    b.append(top,sides);
    b.addEventListener("click",()=>choose(g.gameId));
    return b;
  }
  function renderList(id,emptyId,games,message) {
    const container=$(id),empty=$(emptyId);
    // Preserve keyboard focus and horizontal position across polling refreshes.
    const focusId=container.contains(document.activeElement)?document.activeElement.dataset.gameId:null,scroll=container.scrollLeft;
    const signature=JSON.stringify(games.map(g=>[g.gameId,g.revision,g.status,g.away.name,g.home.name,g.inning,g.half,g.away.score,g.home.score,state.selected===g.gameId]));
    if(container.dataset.signature!==signature){
      container.replaceChildren(...games.map(card));container.dataset.signature=signature;container.scrollLeft=scroll;
      if(focusId){const focus=[...container.children].find(x=>x.dataset.gameId===focusId);if(focus)focus.focus({preventScroll:true});}
    }
    container.hidden=games.length===0;empty.hidden=games.length!==0;if(!games.length)text(empty,message);
  }
  function renderTeam(target,team,side){
    target.replaceChildren();target.className="score-team "+side;
    const info=el("div","team-info");
    info.style.setProperty("--team-color",teamInfo(team).color);
    info.append(el("small","",side==="away"?"원정":"홈"),el("strong","",teamName(team)),el("div","team-line"));
    target.append(logo(team),info);
  }
  function renderScore(g){
    text($("match-meta"),meta(g));void refreshVenues(g.season);const pill=$("status-pill");pill.className="status "+g.status;text(pill,statusName(g));
    renderTeam($("away-team"),g.away,"away");renderTeam($("home-team"),g.home,"home");
    text($("away-score"),g.away.score);text($("home-score"),g.home.score);
    $("away-score").classList.toggle("behind",g.away.score<g.home.score);
    $("home-score").classList.toggle("behind",g.home.score<g.away.score);
    text($("inning-label"),g.status==="live"?innings(g):g.status==="pending_final"?"경기 종료 · 결과 확인 중":"경기 종료");
    // finalReason is optional and may describe an actual special ending; do not invent text.
    const show=g.status==="final"&&typeof g.finalReason==="string"&&g.finalReason.trim()&&!["정상 종료","경기 종료"].includes(g.finalReason);
    $("score-bottom").hidden=!show;if(show)text($("score-bottom"),g.finalReason);
  }
  function player(target,label,team,name,description,stats){
    target.replaceChildren();const role=el("div","player-role");
    role.append(logo(team),el("span","",label));const title=el("div","player-name",name||"–");
    const info=el("div","player-meta",description||"");target.append(role,title,info);
    if(stats.length){const row=el("div","player-stats");
      for(const [k,v] of stats){const s=el("div","player-stat");s.append(el("small","",k),el("strong","",v));row.append(s);}
      target.append(row);
    }
  }
  function renderSituation(g,detail){
    $("situation").hidden=g.status!=="live";if(g.status!=="live")return;
    const offense=g.half==="top"?g.away:g.home,defense=g.half==="top"?g.home:g.away;
    const offenseDetail=detail?.[g.half==="top"?"away":"home"],defenseDetail=detail?.[g.half==="top"?"home":"away"];
    const batter=g.currentBatter;
    const bat=offenseDetail?.batting?.find(x=>x.name===batter?.name && x.order===batter?.order);
    const pit=defenseDetail?.pitching?.find(x=>x.name===g.currentPitcher);
    player($("current-batter"),"현재 타자",offense,batter?.name,batter?batter.order+"번 타자"+(bat?.position?" · "+positionName(bat.position):""):"",
      bat?[["안타/타수",bat.H+"/"+bat.AB],["홈런",bat.HR],["타점",bat.RBI]]:[]);
    player($("current-pitcher"),"현재 투수",defense,g.currentPitcher,pit?teamName(defense):"",
      pit?[["이닝",pitcherIP(pit.ipOuts)],["탈삼진",pit.SO],["자책",pit.ER]]:[]);
    const baseNames=[];
    for(const k of ["1","2","3"]){
      const runner=g.bases?.[k];$("base-"+k).classList.toggle("occupied",!!runner);
      text($("runner-"+k),runner?.name||"");$("runner-"+k).title=runner?.name||"";
      baseNames.push(k+"루 "+(runner?.name||"비어 있음"));
    }
    $("diamond").setAttribute("aria-label",baseNames.join(", "));
    const outs=Math.max(0,Math.min(3,g.outs||0));$("out-lights").replaceChildren(...Array.from({length:3},(_,i)=>el("span","out-light"+(i<outs?" on":""))));
    $("out-lights").setAttribute("aria-label",outs+"아웃");
    $("play-tag").hidden=!g.hitAndRun;if(g.hitAndRun)text($("play-tag"),"히트앤드런");
  }
  const BAT_COLS=[["name","타자명"],["AB","타수"],["H","안타"],["2B","2B"],["3B","3B"],["HR","홈런"],["RBI","타점"],["R","득점"],["BB","볼넷"],["HBP","사구"],["SO","삼진"],["SB","도루"],["CS","도실"],["GDP","병살"],["SF","희플"],["SH","희번"]];
  const PIT_COLS=[["name","선수"],["ipOuts","이닝"],["H","피안타"],["R","실점"],["ER","자책"],["BB","볼넷"],["HBP","사구"],["SO","삼진"],["HR","피홈런"],["W","승"],["L","패"],["SV","세"],["HLD","홀드"],["BS","BS"]];
  function recordTeam(g,team,side,mode){
    const wrap=el("section","record-team");wrap.style.setProperty("--team-color",teamInfo(team).color);
    const title=el("div","record-team-title");title.append(logo(team),el("span","",teamName(team)),el("small","",side==="away"?"원정":"홈"));wrap.append(title);
    const rows=Array.isArray(team[mode])?team[mode]:[];
    if(!rows.length){wrap.append(el("div","record-empty","기록이 없습니다."));return wrap;}
    const cols=mode==="batting"?BAT_COLS:g.recordSource==="historical_scorebook"
      ?PIT_COLS.flatMap(c=>c[0]==="BB"?[["BBHBP","사사구"]]:c[0]==="HBP"?[]:[c]):PIT_COLS;
    const viewport=el("div","table-scroll");viewport.tabIndex=0;viewport.setAttribute("role","region");viewport.setAttribute("aria-label",teamName(team)+" "+(mode==="batting"?"타격":"투구")+" 기록");
    const table=el("table",mode==="batting"?"batting-table":""),head=el("thead"),row=el("tr");
    for(const [key,label] of cols){const th=el("th",key==="name"?"name-cell"+(mode==="batting"?" batter-name-cell":""):"",label);th.scope="col";row.append(th);}
    head.append(row);table.append(head);
    const tbody=el("tbody");const offense=g.half==="top"?"away":"home";
    for(const p of rows){
      const current=g.status==="live"&&(mode==="batting"?side===offense&&p.name===g.currentBatter?.name&&p.order===g.currentBatter?.order:side!==offense&&p.name===g.currentPitcher);
      const substitute=mode==="batting"&&Boolean(p.subType||p.isSubstitute);
      const tr=el("tr",(current?"current-row ":"")+(substitute?"sub-row":""));
      for(const [key] of cols){
        const td=el("td",key==="name"?"name-cell"+(mode==="batting"?" batter-name-cell":""):"");
        if(key==="name"){
          if(mode==="batting"){
            const line=el("div","batter-line");
            const order=el("span","batter-order"+(substitute?" substitute-order":""),substitute?"↑":p.order??"–");
            order.title=p.order?p.order+"번 타순"+(substitute?" 교체":""):"타순 미확인";
            order.setAttribute("aria-label",order.title);
            const name=el("span","batter-name",p.name||"–");
            name.title=p.name||"";
            line.append(order,name);
            if(p.decisiveHit){
              const mark=el("span","decisive-hit","★");mark.title="결승타";mark.setAttribute("aria-label","결승타");line.append(mark);
            }
            const position=battingPosition(p);
            if(position){
              const label=el("span","batter-position",position);label.title=position;line.append(label);
            }
            td.append(line);
            // Retain original substitution/defense timing, without repeating the role as a separate tag.
            if(p.note)td.append(el("span","player-sub",p.note));
          }else td.append(document.createTextNode(p.name||"–"));
          if(mode==="pitching"&&g.status==="final"){
            for(const [key,short,label] of [["W","승","승리투수"],["L","패","패전투수"],["SV","세","세이브"],["HLD","홀","홀드"]]){
              if(!(Number(p[key])>0))continue;
              const badge=el("span","pitch-decision decision-"+key,short);
              badge.title=label;badge.setAttribute("aria-label",label);td.append(badge);
            }
          }
          if(current)td.setAttribute("aria-current","true");
        }else text(td,key==="ipOuts"?pitcherIP(p[key]):p[key]);
        tr.append(td);
      }
      tbody.append(tr);
    }
    table.append(tbody);viewport.append(table);wrap.append(viewport);return wrap;
  }
  function renderRecords(g,detail){
    const container=$("record-grids");
    const signature=detail?[detail.gameId,detail.revision].join(":"):"";
    if(!detail){
      $("record-loading").hidden=false;
      text($("record-loading"),state.detailError?"경기 기록을 불러오지 못했습니다.":"경기 기록을 불러오는 중입니다.");
      if(container.childNodes.length)container.replaceChildren();delete container.dataset.signature;
      return;
    }
    $("record-loading").hidden=true;
    if(container.dataset.signature===signature)return;
    // Defer a table rebuild while the user is actively dragging it; the next render
    // will apply the latest snapshot and keep each of the four scroll offsets.
    if(dragState && container.contains(dragState.target))return;
    const old=[...container.querySelectorAll(".table-scroll")].map(x=>x.scrollLeft),focusIndex=[...container.querySelectorAll(".table-scroll")].findIndex(x=>x===document.activeElement);
    const groups=["batting","pitching"].map(mode=>{
      const section=el("section","record-group");
      section.append(el("h3","record-group-label",mode==="batting"?"타격 기록":"투구 기록"));
      const grid=el("div","record-grids");
      grid.append(recordTeam(g,detail.away,"away",mode),recordTeam(g,detail.home,"home",mode));
      section.append(grid);return section;
    });
    container.replaceChildren(...groups);container.dataset.signature=signature;
    [...container.querySelectorAll(".table-scroll")].forEach((x,i)=>{x.scrollLeft=old[i]||0;if(i===focusIndex)x.focus({preventScroll:true});});
  }
  function render(){
    const live=activeGames(),past=pastGames();
    $("demo-notice").hidden=!isPreview;
    const notice=$("connection-notice");notice.hidden=!(state.error||state.historyError||state.detailError);
    if(!notice.hidden)text($("connection-text"),state.detailError?"경기 상세 갱신이 지연되고 있습니다.":state.error?(state.ready?"실시간 연결이 일시적으로 끊겼습니다. 마지막 수신 기록을 표시합니다.":"경기 데이터를 불러올 수 없습니다."):"최근 종료 경기 갱신이 지연되고 있습니다.");
    $("live-count").hidden=!state.ready||live.length===0;text($("live-count"),live.length);
    text($("season-label"),state.season?seasonName(state.season):"");
    renderList("live-list","live-empty",live,state.error&&!state.ready?"경기 목록을 불러오지 못했습니다.":state.ready?"현재 진행 중인 경기가 없습니다.":"경기 데이터를 불러오는 중입니다.");
    renderList("finished-list","finished-empty",past,state.historyError&&!state.historyReady?"종료 경기 목록을 불러오지 못했습니다.":state.historyReady?"종료 경기 중계 기록이 없습니다.":"종료 경기 기록을 불러오는 중입니다.");
    const summary=findSummary(state.selected);
    const detail=state.detail?.gameId===state.selected?state.detail:null;
    // Keep the selected detail snapshot internally consistent; do not mix old records with a newer score.
    const g=detail||summary;
    $("game-content").hidden=!g;
    $("no-selection").hidden=!!g||!state.ready||!state.historyReady||state.error||state.historyError||state.detailBusy;
    if(!$("no-selection").hidden)$("live-empty").hidden=true;
    $("finished-section").hidden=state.historyReady&&past.length===0&&!state.historyError;
    if(!g){updateDragHints();return;}
    renderScore(g);renderSituation(g,detail);renderRecords(g,detail);updateDragHints();
  }
  async function get(path){
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),8000);
    try{
      const res=await fetch(API+path,{cache:"no-store",signal:ctrl.signal,credentials:"omit"});
      if(!res.ok){const e=new Error("HTTP "+res.status);e.status=res.status;throw e;}
      return await res.json();
    }finally{clearTimeout(timeout);}
  }
  async function listRequest(status,limit){
    if(isPreview)return {season:preview[0]?.season||"vbo5",games:preview.filter(g=>g.status===status)};
    // Final history can exceed a single API page; retain the complete season.
    let season,offset=0;const games=[];
    for(let page=0;page<30;page++){
      const data=await get("/games?status="+status+"&limit="+limit+"&offset="+offset+(season?"&season="+encodeURIComponent(season):""));
      if(!Array.isArray(data.games)||data.status!==status||data.schemaVersion!=="vbo-live-v1"||(season&&data.season!==season))throw new Error("Invalid list");
      season=data.season;games.push(...data.games.filter(summaryGood));
      if(data.nextOffset==null)return {season,games};
      if(!Number.isSafeInteger(data.nextOffset)||data.nextOffset<=offset)throw new Error("Invalid pagination");
      offset=data.nextOffset;
    }
    throw new Error("Too many pages");
  }
  async function loadDetail(id){
    if(!id||state.selected!==id||state.detailBusy)return;
    const seq=state.sequence;state.detailBusy=true;render();
    try{
      const detail=isPreview?preview.find(g=>g.gameId===id):await get("/games/"+encodeURIComponent(id));
      if(!detailGood(detail))throw new Error("Invalid detail");
      if(seq!==state.sequence||id!==state.selected)return;
      if(!state.detail||detail.revision>=state.detail.revision)state.detail=detail;
      state.detailError=false;
    }catch(e){
      if(seq!==state.sequence||id!==state.selected)return;
      if(e.status===404){
        // Aborted or cancelled games are intentionally hidden by the public API.
        state.live=state.live.filter(g=>g.gameId!==id);state.pending=state.pending.filter(g=>g.gameId!==id);state.final=state.final.filter(g=>g.gameId!==id);state.detail=null;
        state.selected=null;updateUrl(null);state.detailError=false;
        const next=activeGames()[0]||pastGames()[0];if(next)choose(next.gameId);
      }else state.detailError=true;
    }finally{
      if(seq===state.sequence&&id===state.selected){state.detailBusy=false;render();}
      else if(state.selected===null){state.detailBusy=false;render();}
    }
  }
  let ticking=false;
  async function refresh(force=false){
    if(ticking||(!force&&document.hidden))return;
    ticking=true;
    try{
      const previous=new Set(state.live.map(g=>g.gameId));
      try{
        const data=await listRequest("live",100);state.live=data.games;state.season=data.season||state.season;state.ready=true;state.error=false;state.liveAt=Date.now();
      }catch{state.error=true;}
      const finishedTransition=state.ready&&!state.error&&[...previous].some(id=>!state.live.some(g=>g.gameId===id));
      if(force||finishedTransition||!state.recentAt||Date.now()-state.recentAt>=30000){
        const results=await Promise.allSettled([listRequest("pending_final",30),listRequest("final",100)]);
        if(results[0].status==="fulfilled")state.pending=results[0].value.games;
        if(results[1].status==="fulfilled")state.final=results[1].value.games;
        state.historyError=results.some(r=>r.status==="rejected");
        if(!state.historyError){state.historyReady=true;state.recentAt=Date.now();}
      }
      if(!state.selected){
        const next=activeGames()[0]||pastGames()[0];if(next)choose(next.gameId);
      }else{
        const summary=findSummary(state.selected);
        if(!state.detail||state.detailError||(!summary&&state.detail.status==="live")||summary&&summary.revision>state.detail.revision||finishedTransition&&previous.has(state.selected)){
          await loadDetail(state.selected);
        }
      }
      render();
    }finally{ticking=false;}
  }
  // Mouse drag for horizontally overflowing tables / match strips.
  // Phones and tablets retain normal native touch scrolling. Keyboard, scrollbar,
  // and a normal click on a game card continue to work.
  let dragState=null,suppressClick=null;
  const isOverflow=target=>target.scrollWidth>target.clientWidth+1;
  function updateDragHints(){
    for(const target of document.querySelectorAll(".table-scroll, .match-list")){
      target.classList.toggle("can-drag",isOverflow(target));
    }
  }
  function beginDrag(e){
    if(e.pointerType!=="mouse"||e.button!==0)return;
    suppressClick=null;
    const target=e.target?.closest?.(".table-scroll, .match-list");
    if(!target||!isOverflow(target))return;
    // Let the browser's actual scrollbar work normally.
    if(e.target===target&&target.offsetHeight>target.clientHeight&&
      e.clientY>=target.getBoundingClientRect().top+target.clientTop+target.clientHeight)return;
    if(dragState)endDrag(null,true);
    dragState={target,id:e.pointerId,x:e.clientX,y:e.clientY,left:target.scrollLeft,dragging:false};
    target.classList.add("drag-ready");
  }
  function moveDrag(e){
    const d=dragState;
    if(!d||e.pointerId!==d.id)return;
    if(e.buttons===0){endDrag(e,true);return;}
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!d.dragging){
      if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx)){endDrag(e,true);return;}
      if(Math.abs(dx)<6)return;
      d.dragging=true;d.target.classList.add("dragging");
      try{d.target.setPointerCapture(e.pointerId);}catch{}
      window.getSelection?.()?.removeAllRanges();
    }
    e.preventDefault();
    d.target.scrollLeft=d.left-dx;
  }
  function endDrag(e,cancelled=false){
    const d=dragState;if(!d||(e&&e.pointerId!==d.id))return;
    dragState=null;
    if(d.dragging&&!cancelled)suppressClick=d.target;
    d.target.classList.remove("drag-ready","dragging");
    try{if(d.target.hasPointerCapture(d.id))d.target.releasePointerCapture(d.id);}catch{}
    if(d.dragging)render();
  }
  document.addEventListener("pointerdown",beginDrag);
  window.addEventListener("pointermove",moveDrag,{passive:false});
  window.addEventListener("pointerup",endDrag);
  window.addEventListener("pointercancel",e=>endDrag(e,true));
  window.addEventListener("blur",()=>endDrag(null,true));
  window.addEventListener("resize",updateDragHints);
  document.addEventListener("click",e=>{
    if(e.detail!==0&&suppressClick&&suppressClick.contains(e.target)){
      e.preventDefault();e.stopImmediatePropagation();
    }
    suppressClick=null;
  },true);
  $("retry").addEventListener("click",()=>void refresh(true));
  if(isPreview){
    state.ready=true;state.historyReady=true;state.season=preview[0]?.season||"vbo5";
    state.live=preview.filter(g=>g.status==="live"&&detailGood(g));state.pending=preview.filter(g=>g.status==="pending_final"&&detailGood(g));state.final=preview.filter(g=>g.status==="final"&&detailGood(g));
    const next=findSummary(requestedId)||activeGames()[0]||pastGames()[0];if(next)choose(next.gameId,false);else render();
  }else{
    void refresh(true);
    timer=setInterval(()=>void refresh(),5000);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)void refresh(true);});
    window.addEventListener("pagehide",()=>{clearInterval(timer);timer=null;});
    window.addEventListener("pageshow",()=>{if(timer===null){timer=setInterval(()=>void refresh(),5000);void refresh(true);}});
  }
})();
