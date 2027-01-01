"use strict";
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const paths = {
  time: "M3 4v16h18 M7 7h10 M11 12h10 M7 17h7",
  list: "M3 6l2 2 4-5M12 6h9M3 13l2 2 4-5m3 3h9M4 20h4m4 0h9",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  save: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3h.01",
  calendar: "M4 5h16v16H4zM4 10h16M8 3v4m8-4v4",
  prev: "M15 6l-6 6 6 6",
  next: "M9 6l6 6-6 6",
  down: "M6 9l6 6 6-6",
  x: "M6 6l12 12M6 18 18 6",
  aim: "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v5m0 10v5M2 12h5m10 0h5M12 12h.01",
  drag: "M2 12h20M6 8l-4 4 4 4m12-8 4 4-4 4",
  ok: "M5 12l5 5L20 6",
  unit: "M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z M19 2v5m-2.5-2.5h5",
  weapon: "M8 12 18 2h4v4L12 16M5 10l9 9M9 15l-6 6M3 18l3 3",
  gift: "M3 8h18v5H3zM5 13v8h14v-8M12 8v13M12 8C0 8 6-4 12 8c12 0 6-12 0 0",
  game: "M3 8l6-4 6 4 6-4v13l-6 4-6-4-6 4zM9 4v13M15 8v13",
  collab: "M3 10v5h5l11 5V4L8 10H3zm3 5 2 6h3l-2-6m13-5v4",
};
const icon = (id) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  paths[id] +
  '"/></svg>';
$$("[data-i]").forEach((el) => (el.innerHTML = icon(el.dataset.i)));
const sc = $("#scroller"),
  slider = $("#range"),
  dialog = $("#dialog"),
  inside = $("#inside"),
  board = $("#board"),
  list = $("#checklist");
// Current and on-demand historical archives use the same China civil time schema.
const DAY = 86400000;
const parseDate = value => Date.parse(value.length === 10 ? value + "T00:00:00Z" : value + "Z");
const epoch = parseDate(calendarData.rangeStart);
const dayCount = Math.round((parseDate(calendarData.rangeEnd) - epoch) / DAY) + 1;
const dateIndex = value => (parseDate(value) - epoch) / DAY;
const days = Array.from({length:dayCount},(_,i)=>new Date(epoch+i*DAY));
const nowCN = Date.now() + 8 * 3600000;
const indexToday = Math.floor((nowCN - epoch) / DAY);
const startIndex = Math.max(0, Math.min(dayCount-1,indexToday-1));
const historyVersions = calendarData.versions;
const versionDays = new Set(historyVersions.map(v=>Math.floor(dateIndex(v.start))));
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateLabel = x => x ? x.replace("T"," ") : "";
function prepareEvent(e){
  const expired = e.end ? nowCN >= parseDate(e.end)+60000 : !!e.start && nowCN >= parseDate(e.start)+DAY;
  const checkable = !expired && e.checklist && !!e.end;
  return {...e,rawTitle:e.title,title:escapeHtml(e.title),a:escapeHtml(e.summary),b:escapeHtml(e.note||""),
    date:escapeHtml(e.window || (dateLabel(e.start)+(e.end?" — "+dateLabel(e.end):" · 仅开启节点"))),
    archive:expired,checkable,noArt:!e.art,links:[[e.sourceLabel||"官方公告",e.source],...(e.link?[[e.linkLabel||"活动入口",e.link]]:[])]};
}
const events=calendarData.events.map(prepareEvent);
const historyArt = Object.fromEntries(events.filter(e=>e.art).map(e=>[e.id,{file:e.art,source:e.artSource,kind:e.artLabel}]));
const currentEvents = events.filter(e=>e.checkable);
const root = document.documentElement, db=Object.fromEntries(events.map(e=>[e.id,e]));
const names = ["全部","寻访","兑换","福利","玩法","时装/其他"];
const ikey = ["","unit","gift","gift","game","collab"];
const palettes = {
 red:["#891424","#ffb7b9"],wine:["#6f1021","#ffc6af"],green:["#07544f","#a2f4c7"],
 amber:["#90501c","#ffe568"],blue:["#174b92","#b9e4ff"],night:["#283446","#bbd4ff"],
 violet:["#4a3368","#ebc4ff"],gold:["#745124","#ffe083"],cyan:["#075974","#77eff9"]
};
const categoryColors={1:"red",2:"cyan",3:"gold",4:"blue",5:"violet"};
const tracks=[null,[],[],[],[],[]];
const visualBand=raw=>raw;
const shortDate=x=>x.slice(5).replace("T"," ").replace("-",".");
function rebuildTracks(){
 for(let i=1;i<tracks.length;i++)tracks[i]=[];
 const ordered=events.filter(e=>e.start).map(e=>{
  const start=Math.max(0,dateIndex(e.start)),left=e.end?start-1:Math.floor(start)-1;
  const right=e.end?Math.min(dayCount,dateIndex(e.end)+1/1440)-1:Math.floor(start);
  const sub=escapeHtml(shortDate(e.start)+(e.end?" — "+shortDate(e.end):" · 开启"));
  return [e,[e.id,left,right,escapeHtml(e.shortTitle)||e.title,sub,categoryColors[e.category],e.end?"":"开启",e.art,e.end?undefined:1]];
 }).sort((a,b)=>a[1][1]-b[1][1]||a[1][2]-b[1][2]);
 for(const [e,b] of ordered){
  const rows=tracks[e.category];let row=rows.find(r=>!r.length||b[1]>=r[r.length-1][2]);
  if(!row){row=[];rows.push(row)}row.push(b);
 }
 for(const rows of tracks.slice(1))if(!rows.length)rows.push([]);
}
rebuildTracks();
const matches=(e,g)=>!g||e.category===g;
const pendingEvents=events.filter(e=>!e.start);
const hero=calendarData.hero;
$("#heroTitle").textContent=hero.title;
$("#heroTag").textContent=hero.tag;
$("#heroSubtitle").textContent=hero.subtitle;
$("#heroStart").textContent=hero.start.replace("T"," ").replaceAll("-",".");
$("#heroStart").dateTime=hero.start+"+08:00";
$("#coverageStart").textContent=calendarData.rangeStart.replaceAll("-",".");
$("#coverageEnd").textContent=calendarData.rangeEnd.replaceAll("-",".");
const mobileArtwork=()=>matchMedia("(max-width:740px)").matches;
const mobileThumbs=new Set(["0782-0","0782-1","0782-2","2804-1","2804-2","2804-3","2804-4","3025-0","4912-0","4912-1","4912-2","4912-3","4913-0","4913-1","4913-11","4913-2","4913-4","4913-7","5192-0","5192-1","5192-10","5192-2","5192-3","5192-4","5192-5","5192-6","5192-7","5192-8","5192-9","7359-0","7359-1","7359-2","7359-3","7359-4","7359-5"]);
const mobileAtlasSheets=new Set(["archive-2026/atlas-001","archive-2026/atlas-002","archive-2026/atlas-003","archive-2026/atlas-004","archive-2026/atlas-005","archive-2026/atlas-006","archive-2026/atlas-007","archive-2026/atlas-008","archive-2026/atlas-009","archive-2026/atlas-010","archive-2026/atlas-011","archive-2026/atlas-012","archive-2026/atlas-013","archive-2026/atlas-014","archive-2026/atlas-015","archive-2026/atlas-016","archive-2026/atlas-017","archive-2026/atlas-018","archive-2026/atlas-019","archive-2026/atlas-020","archive-2026/atlas-021","archive-2026/atlas-022","archive-2026/atlas-023","archive-2026/atlas-024","archive-2026/atlas-025","archive-2026/atlas-026","archive-2026/atlas-027","archive-2026/atlas-028","archive-2026/atlas-029","archive-2026/atlas-030","archive-2026/atlas-031","archive-2026/atlas-032","archive-2026/atlas-033","archive-2026/atlas-034","archive-2026/atlas-035","archive-2026/atlas-036","archive-2026/atlas-037","archive-2026/atlas-038","archive-2026/atlas-039","archive-2026/atlas-040","archive-2026/atlas-041","archive-2026/atlas-042","archive-2026/atlas-043"]);
const heroSource=$("#heroMobile");
if(heroSource){
  if(mobileThumbs.has(hero.art))heroSource.srcset="art/thumbs/"+hero.art+".webp";
  else heroSource.removeAttribute("srcset");
}
$("#heroArt").src="art/"+hero.art+".webp";
$("#heroSource").href=hero.source;
$("#updated").textContent=calendarData.updated;
root.style.setProperty("--days", String(dayCount));
let active = 0,
  checking = false,
  space = 1,
  step = 76,
  saved = startIndex,
  completed = new Set(),
  storageOk = true;
const storeKey = "arknights-calendar-checks-v1";
try {
  completed = new Set(
    JSON.parse(localStorage.getItem(storeKey) || "[]").filter((id) => db[id] && db[id].checkable),
  );
} catch {
  storageOk = false;
}
const fmt = (i) => {
  const d = days[i];
  return String(d.getUTCMonth() + 1).padStart(2, "0") + "." + String(d.getUTCDate()).padStart(2, "0");
};
const classDay = (i) =>
  (i === indexToday ? " current" : "") +
  (versionDays.has(i) ? " versionBoundary" : "") +
  ([0, 6].includes(days[i].getUTCDay()) ? " weekend" : "") +
  (versionDays.has(i) ? " important" : "");
// Also support the previously deployed HTML during a CDN cache transition.
if (!$("#versions")) {
  const strip = document.createElement("div");
  strip.id = "versions";
  strip.setAttribute("aria-label", "版本区间");
  $("#dates").before(strip);
}
const versionsEl=$("#versions"),versionNodes=new Map();
const phaseRanges=historyVersions.map((v,i)=>{
 const first=Math.floor(dateIndex(v.start)),next=historyVersions[i+1];
 return {first,end:next?Math.floor(dateIndex(next.start)):dayCount,label:v.label,i};
});
function phaseHTML(p){
 return '<div class="versionSegment '+(p.i%2?'phase-even':'')+(p.i===phaseRanges.length-1?' phase-last':'')+'" style="--i:'+p.first+';--duration:'+(p.end-p.first)+'" title="'+escapeHtml(p.label)+'"><span>'+escapeHtml(p.label)+'</span></div>';
}
function renderPhases(from,to){
 const items=phaseRanges.filter(p=>p.first<=to&&p.end>from),wanted=new Set(items.map(p=>p.i));
 for(const [i,n] of versionNodes)if(!wanted.has(i)){n.remove();versionNodes.delete(i);}
 for(const p of items)if(!versionNodes.has(p.i)){const node=createNode(phaseHTML(p));versionsEl.append(node);versionNodes.set(p.i,node);}
}
const datesEl = $("#dates");
const dateHTML = (i) => {
  const d=days[i];
  return '<button class="date'+classDay(i)+'" data-day="'+i+
    '" style="--i:'+i+'" aria-label="查看 '+fmt(i)+' 的活动"><b>'+
    (i===0||d.getUTCDate()===1?fmt(i):fmt(i).slice(-2))+'</b><small>'+
    (i===indexToday?"今天":"周"+"日一二三四五六"[d.getUTCDay()])+'</small></button>';
};
$("#filters").innerHTML = names
  .map((n, i) => '<button data-g="' + i + '">' + n + "</button>")
  .join("");
// Decode a shared atlas only when one of its historical images enters the viewport.
// Only mount artwork near the visible viewport; retain a bounded decoded atlas cache.
const atlasPromises=new Map(), cropPromises=new Map();
const cropLimit=100, atlasLimit=12;
function archivedArt(key) {
  const region=archiveArt2026[key];
  if(!region) return Promise.resolve("art/"+key+".webp");
  if(cropPromises.has(key)) {
    const hit=cropPromises.get(key);cropPromises.delete(key);cropPromises.set(key,hit);
    return hit;
  }
  const [sheet,x,y,w,h]=region;
  if(!atlasPromises.has(sheet)){
    atlasPromises.set(sheet,new Promise((resolve,reject)=>{
      const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{atlasPromises.delete(sheet);reject(new Error("图集加载失败"));};im.src="art/"+sheet+".webp";
    }));
    if(atlasPromises.size>atlasLimit)atlasPromises.delete(atlasPromises.keys().next().value);
  }
  const result=atlasPromises.get(sheet).then(im=>new Promise((resolve,reject)=>{
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    canvas.getContext("2d").drawImage(im,x,y,w,h,0,0,w,h);
    canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("图片裁切失败")),"image/webp",.85);
  })).catch(err=>{cropPromises.delete(key);throw err;});
  cropPromises.set(key,result);
  if(cropPromises.size>cropLimit)cropPromises.delete(cropPromises.keys().next().value);
  // Blob cache owns the bytes, each mounted image owns its URL.
  return result;
}
function setArtwork(img,key) {
  archivedArt(key).then(value=>{
    if(!img.isConnected)return;
    if(typeof value==="string"){img.src=value;return;}
    const url=URL.createObjectURL(value);
    img.addEventListener("load",()=>URL.revokeObjectURL(url),{once:true});
    img.addEventListener("error",()=>URL.revokeObjectURL(url),{once:true});
    img.src=url;
  }).catch(()=>{img.hidden=true;});
}
const atlasHeights=new Map();
for(const [sheet,x,y,w,h,fullH] of Object.values(archiveArt2026)){
  atlasHeights.set(sheet,Math.max(atlasHeights.get(sheet)||0,fullH||Math.ceil((y+h)/260)*260));
}
function loadArtwork(img) {
  if(img.dataset.loading||img.getAttribute("src"))return;
  img.dataset.loading="1";
  if(img.namespaceURI==="http://www.w3.org/2000/svg"){
    const sheet=archiveArt2026[img.dataset.art][0];
    const url=mobileArtwork()&&mobileAtlasSheets.has(sheet)?"art/archive-2026/thumbs/"+sheet.split("/").pop()+".webp":"art/"+sheet+".webp";
    img.firstElementChild.setAttribute("href",url);
  }else if(img.classList.contains("art")&&mobileArtwork()&&mobileThumbs.has(img.dataset.art)){
    img.src="art/thumbs/"+img.dataset.art+".webp";
  }else setArtwork(img,img.dataset.art);
}
function bandArt(art) {
  const region=archiveArt2026[art];
  if(!region)return '<img class="art" alt="" loading="lazy" decoding="async" draggable="false" '+lazy(art)+'>';
  // Native SVG viewBox crops the shared image without decoding, drawing and
  // recompressing a separate bitmap on the scroll thread for each event.
  const [sheet,x,y,w,h]=region;
  return '<svg class="art" aria-hidden="true" viewBox="'+[x,y,w,h].join(" ")+'" preserveAspectRatio="xMidYMid slice" '+lazy(art)+'><image width="960" height="'+atlasHeights.get(sheet)+'"/></svg>';
}
const artwork="IntersectionObserver" in window
  ? new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){loadArtwork(entry.target);artwork.unobserve(entry.target);}},
  {rootMargin:"120px 140px"}) : null;
function lazy(art) {return 'data-art="'+art+'"';}
function watch(scope=document) {
  scope.querySelectorAll("[data-art]:not([src]):not([data-loading]):not([data-observed])").forEach(img=>{
    img.dataset.observed="1";artwork?artwork.observe(img):loadArtwork(img);
  });
}
function unwatch(element) {
  if(artwork)element.querySelectorAll("[data-art]").forEach(img=>artwork.unobserve(img));
}
function band(raw) {
  const [id, start, end, title, sub, color, tag, defaultArt = id, mode] = visualBand(raw);
  const info = historyArt[id], art = info?.file || defaultArt;
  const hasArt = !!info;
  let [c, a] = palettes[color];
  return (
    '<div class="band ' +
    (mode ? "pin " : "") +
    (db[id].archive ? "historical " : "") +
    (info ? "hasArchiveArt " : "") +
    (info?.kind === "版本示意配图" ? "versionArt " : "") +
    (mode === 2 ? "flipped" : "") +
    '" data-id="' +
    id +
    '" style="--l:' +
    (start + 1) +
    ";--n:" +
    (end - start) +
    ";--c:" +
    c +
    ";--accent:" +
    a +
    '"><div class="eventText"><b>' +
    title +
    (tag ? "<em>" + tag + "</em>" : "") +
    "</b><small>" +
    sub +
    '</small></div>' +
    (hasArt ? bandArt(art) : "") +
    '<button data-open="' +
    id +
    '" aria-label="' +
    db[id].title +
    "，" +
    sub +
    '，查看详情"></button>' +
    (!db[id].checkable ? "" : '<span class="finishMark">' + icon("ok") + '</span>') +
    "</div>"
  );
}
const lanesEl=$("#lanes"),dateNodes=new Map(),gridNodes=new Map();
const gridEl=document.createElement("div");gridEl.className="grid";lanesEl.append(gridEl);
let laneRows=[], selectedDay=-1, lastWindowStart=-1,lastWindowEnd=-1,lastVisibleLeft=-1,lastVisibleRight=-1;
function rebuildLaneDOM(){
 for(const lane of laneRows){for(const row of lane.rows)unwatch(row);lane.el.remove();}
 const markup=tracks.slice(1).map((rows,i)=>
  '<section class="lane" data-type="'+(i+1)+'"><div class="cat"><i>'+icon(ikey[i+1])+'</i>'+names[i+1]+
  '</div><div class="tracks">'+rows.map((row,ri)=>'<div class="row'+(ri>1?' extra':'')+'" data-track="'+ri+'"></div>').join("")+'</div></section>').join("");
 lanesEl.insertAdjacentHTML("beforeend",markup);
 laneRows=$$(".lane").map((el,i)=>{const rows=Array.from(el.querySelectorAll(".row"));el.hidden=active!==0&&active!==i+1;return {el,rows,data:tracks[i+1],nodes:rows.map(()=>new Map())};});
 lastWindowStart=lastWindowEnd=lastVisibleLeft=lastVisibleRight=-1;
}
rebuildLaneDOM();
const bandBounds = b=>[b[1]+1,b[2]+1];
function createNode(html) {
  const t=document.createElement("template");t.innerHTML=html;return t.content.firstElementChild;
}
function updateRangeNodes(map,parent,from,to,html) {
  for(const [i,node] of map)if((i<from||i>to)&&!node.contains(document.activeElement)){node.remove();map.delete(i);}
  for(let i=from;i<=to;i++)if(!map.has(i)){
    const node=createNode(html(i));
    const next=[...map.keys()].filter(n=>n>i).sort((a,b)=>a-b)[0];
    parent.insertBefore(node,map.get(next)||null);map.set(i,node);
  }
}
function visibleBands(row,from,to){
 let lo=0,hi=row.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(row[mid][2]+1<=from)lo=mid+1;else hi=mid;}
 const result=[];for(let i=lo;i<row.length&&row[i][1]+1<to;i++)result.push(row[i]);return result;
}
function renderWindow(left,right,force=false) {
  // Three-day overscan avoids flashing on fast touch scroll while bounding DOM.
  const from=Math.max(0,left-2),to=Math.min(dayCount-1,right+2);
  if(force||left!==lastVisibleLeft||right!==lastVisibleRight){
    lastVisibleLeft=left;lastVisibleRight=right;
    for(const lane of laneRows){
      const shown=lane.data.map(row=>visibleBands(row,left-1,right+2).length>0);
      if(!shown.some(Boolean))shown[0]=true;
      lane.rows.forEach((row,i)=>{if(row.hidden===shown[i])row.hidden=!shown[i];});
    }
  }
  if(!force&&lastWindowStart>=0&&left>=lastWindowStart+1&&right<=lastWindowEnd-1)return;
  if(!force&&from===lastWindowStart&&to===lastWindowEnd)return;
  lastWindowStart=from;lastWindowEnd=to;
  renderPhases(from,to);
  updateRangeNodes(dateNodes,datesEl,from,to,dateHTML);
  updateRangeNodes(gridNodes,gridEl,from,to,i=>'<span class="'+classDay(i)+'" style="--i:'+i+'"></span>');
  dateNodes.forEach((n,i)=>n.classList.toggle("selectedDay",i===selectedDay));
  gridNodes.forEach((n,i)=>n.classList.toggle("selectedDay",i===selectedDay));
  for(const lane of laneRows){
    lane.rows.forEach((row,index)=>{
      const nodes=lane.nodes[index], wanted=visibleBands(lane.data[index],from,to+1),ids=new Set(wanted.map(b=>b[0]));
      for(const [id,node] of nodes)if(!ids.has(id)&&!node.contains(document.activeElement)){unwatch(node);node.remove();nodes.delete(id);}
      for(const b of wanted)if(!nodes.has(b[0])){
        const node=createNode(band(b));node.classList.toggle("done",completed.has(b[0]));
        row.append(node);watch(node);nodes.set(b[0],node);
      }
    });
  }
}
const archiveYears=[2019,2020,2021,2022,2023,2024,2025],loadedYears=new Set(),yearPromises=new Map();
const archiveRequestVersion="20270101-poolfix";
let archiveDirty=false,archiveRequestToken=0;
function mergeArchive(data){
 for(const [key,region] of Object.entries(data.art||{})){
  archiveArt2026[key]=region;
  const [sheet,x,y,w,h,fullH]=region;
  atlasHeights.set(sheet,Math.max(atlasHeights.get(sheet)||0,fullH||Math.ceil((y+h)/260)*260));
 }
 let added=0;
 for(const raw of data.events||[]){
  if(db[raw.id])continue;
  const e=prepareEvent(raw);events.push(e);db[e.id]=e;
  if(e.art)historyArt[e.id]={file:e.art,source:e.artSource,kind:e.artLabel};
  added++;
 }
 if(added)archiveDirty=true;
}
function flushArchive(){
 if(!archiveDirty)return;
 archiveDirty=false;const keep=checking?saved:sc.scrollLeft/step;
 rebuildTracks();rebuildLaneDOM();
 if(!checking)layout(keep);
}
function loadYear(y){
 if(!archiveYears.includes(y)||loadedYears.has(y))return Promise.resolve();
 if(yearPromises.has(y))return yearPromises.get(y);
 const promise=fetch("history-"+y+".json?v="+archiveRequestVersion).then(r=>{
  if(!r.ok)throw Error("档案加载失败 "+r.status);return r.json();
 }).then(data=>{if(data.year!==y||!Array.isArray(data.events))throw Error("档案格式不正确");mergeArchive(data);loadedYears.add(y);})
 .finally(()=>yearPromises.delete(y));
 yearPromises.set(y,promise);return promise;
}
async function ensureYears(years){
 const unique=[...new Set(years)].filter(y=>archiveYears.includes(y)&&!loadedYears.has(y));
 if(!unique.length){flushArchive();return;}
 await Promise.all(unique.map(loadYear));flushArchive();
}
const archiveStatus=$("#archiveStatus")||(()=>{const el=document.createElement("div");el.id="archiveStatus";el.hidden=true;el.setAttribute("role","status");sc.before(el);return el;})();
let lastArchiveRequest="";
function ensureWindow(left,right){
 const years=[days[Math.max(0,left-2)].getUTCFullYear(),days[Math.min(dayCount-1,right+2)].getUTCFullYear()];
 const needed=years.filter(y=>archiveYears.includes(y)&&!loadedYears.has(y));
 if(!needed.length){archiveStatus.hidden=true;lastArchiveRequest="";return;}
 const key=[...new Set(needed)].join(",");
 if(lastArchiveRequest===key)return;
 lastArchiveRequest=key;const token=++archiveRequestToken;
 archiveStatus.hidden=false;archiveStatus.textContent="正在加载 "+key.replaceAll(",","、")+" 年历史活动…";
 ensureYears(needed).then(()=>{if(token===archiveRequestToken){archiveStatus.hidden=true;lastArchiveRequest="";}}).catch(()=>{
  if(token!==archiveRequestToken)return;
  archiveStatus.hidden=false;archiveStatus.textContent="历史档案加载失败，点击重试。";lastArchiveRequest="";
 });
}
archiveStatus.onclick=()=>{lastArchiveRequest="";sync(true);};
function renderCards(arr) {
  return arr.length
    ? '<div class="cards">' +
        arr
          .map(
            (e) => !e.checkable
              ? '<div class="itemline historicalCard" data-id="' + e.id +
                '"><button class="listRow" data-open="' + e.id +
                '">' + (historyArt[e.id] ? '<img loading="lazy" alt="" ' + lazy(historyArt[e.id].file) + '>' : '') + '<span><b>' + e.title + '</b><small>' + e.date +
                '</small></span></button><span class="archiveBadge">' + (e.archive?'已结束':e.window?'待定':'信息') + '</span></div>'
              : '<div class="itemline" data-id="' +
              e.id +
              '"><button class="listRow" data-open="' +
              e.id +
              '">' + (historyArt[e.id] ? '<img loading="lazy" alt="" ' + lazy(historyArt[e.id].file) + '>' : e.noArt ? '' : '<img loading="lazy" alt="" ' + lazy(e.id) + '>') +
              "<span><b>" +
              e.title +
              "</b><small>" +
              e.date +
              '</small></span></button><label class="tick" title="标记已核对"><input type="checkbox" data-check="' +
              e.id +
              '" aria-label="已核对 ' +
              e.title +
              '"></label></div>',
          )
          .join("") +
        "</div>"
    : '<p class="empty">没有符合条件的活动</p>';
}
function updateChecks() {
  watch();
  $("#count").textContent = currentEvents.filter(e => completed.has(e.id)).length + "/" + currentEvents.length;
  $$("[data-id]").forEach((el) =>
    el.classList.toggle("done", completed.has(el.dataset.id)),
  );
  $$("[data-check]").forEach(
    (el) => (el.checked = completed.has(el.dataset.check)),
  );
  let b = $("[data-toggle]");
  if (b) {
    let done = completed.has(b.dataset.toggle);
    b.setAttribute("aria-pressed", done);
    b.innerHTML = icon("ok") + (done ? "已核对 · 点击撤销" : "标记已核对");
  }
}
function toggle(id) {
  if(!db[id]?.checkable)return;
  if (completed.has(id)) completed.delete(id);
  else completed.add(id);
  try {
    localStorage.setItem(storeKey, JSON.stringify([...completed]));
  } catch {
    storageOk = false;
  }
  if (checking && $("#pending").checked) drawList();
  updateChecks();
  $("#status").textContent =
    (completed.has(id) ? "已核对" : "已撤销") + db[id].title;
}
function drawList() {
  let arr = currentEvents.filter(
    (e) =>
      matches(e, active) && (!$("#pending").checked || !completed.has(e.id)),
  );
  unwatch(list);
  list.innerHTML =
    "<h2>" +
    names[active] +
    "活动 · " +
    arr.length +
    "</h2>" +
    renderCards(arr) +
    '<p class="empty">' +
    (storageOk
      ? "核对记录保存在当前浏览器。"
      : "当前浏览器无法保存记录，进度仅本次有效。") +
    "</p>";
  updateChecks();
}
function render() {
  $$("#filters button").forEach((el, i) =>
    el.setAttribute("aria-pressed", i === active),
  );
  $("#tasks").setAttribute("aria-pressed", checking);
  $("#timeline").setAttribute("aria-pressed", !checking);
  [board, $(".controls"), $("#calendarHead"), $(".positioner")].forEach(
    (el) => (el.hidden = checking),
  );
  list.hidden = $(".remaining").hidden = !checking;
  if (checking) {
    drawList();
    return;
  }
  $$(".lane").forEach(
    (el) => (el.hidden = active !== 0 && +el.dataset.type !== active),
  );
  const more = pendingEvents.filter(e=>matches(e,active));
  unwatch($("#unscheduled"));
  $("#unscheduled").innerHTML = more.length
    ? "<h2>后续预告 · 日期待定</h2><p class='empty'>仅记录制作组公布的时间范围，正式公告发布后再补上准确日期。</p>" + renderCards(more)
    : "";
  $("#notes").innerHTML =
    '<span>活动时段</span><span>仅标开启日或阶段</span><span>活动阶段标线 · 国服 UTC+8</span><span>收录范围不等于活动期限</span>';
  updateChecks();
  layout(saved);
}
function show(content) {
  unwatch(inside);
  inside.innerHTML = '<div class="inner">' + content + "</div>";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  updateChecks();
}
function detail(id, origin) {
  const e=db[id];
  if(!e)return;
  const art=origin?.closest(".band")?.querySelector(".art");
  const text=(e.archive?'<p class="archiveBadge">历史活动 · 已结束</p>':e.window?'<p class="archiveBadge">预计档期 · 正式日期待定</p>':'')+
    '<div class="meta">'+icon("calendar")+e.date+'</div><h2 id="title">'+e.title+'</h2><p>'+e.a+'</p>'+
    (e.b?'<p>'+e.b+'</p>':'')+'<div class="links">'+e.links.map(([label,url])=>'<a href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(label)+'</a>').join("")+
    '</div>'+(e.checkable?'<button class="do" data-toggle="'+e.id+'"></button>':'');
  show(text);
  const info = historyArt[id];
  if (!info && (e.archive || e.noArt)) { $("#close").focus({ preventScroll: true }); return; }
  const pic = new Image();
  pic.className = "detailPic";
  pic.alt = "";
  if(info) setArtwork(pic,info.file);
  else pic.src=art?.src || "art/"+id+".webp";
  if (info) {
    const caption = document.createElement("div");
    caption.className = "archiveArtCaption";
    const link = document.createElement("a");
    link.href = info.source;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = info.kind + " · 图片来源";
    caption.append(link);
    inside.prepend(pic, caption);
  } else inside.prepend(pic);
  $("#close").focus({ preventScroll: true });
}
async function forDay(i) {
  const year=days[i].getUTCFullYear();
  if(archiveYears.includes(year)&&!loadedYears.has(year)){
    show('<h2 id="title">'+days[i].toISOString().slice(0,10)+'</h2><p id="dayLoading">正在读取历史活动…</p>');
    try{await ensureYears([year]);}catch{if(dialog.open&&$("#dayLoading"))$("#dayLoading").textContent="历史档案加载失败，请关闭后重试。";return;}
    if(!dialog.open||!$("#dayLoading"))return;
  }
  const ids = new Set();
  tracks.slice(1).forEach((rows, k) => {
    if (active && active !== k + 1) return;
    for (const [id, start, end, , , , , , mode] of rows.flat()) {
      if (
        mode
          ? mode === 2
            ? i === end
            : i === Math.floor(start) + 1
          : i > start && i - 1 < end
      )
        ids.add(id);
    }
  });
  show(
    '<h2 id="title">' +
      days[i].toISOString().slice(0,10) +
      " · " +
      names[active] +
      "日程</h2><p>包含当日处于活动时段的项目和当日开启节点。仅预告起始日的活动不在后续日期重复列出。</p>" +
      renderCards([...ids].map((id) => db[id])),
  );
}
function search() {
  show(
    '<h2 id="title">搜索全部活动</h2><input type="search" aria-label="搜索活动" placeholder="查找干员、活动、时装或日期" id="query"><p id="searchLoading" class="empty"></p><div id="results"></div>',
  );
  let input = $("#query");
  let found=[], displayed=0;
  function more(reset=false){
    const results=$("#results");if(!results)return;
    if(reset){unwatch(results);results.innerHTML="";displayed=0;}
    results.querySelector('[data-more-results]')?.remove();
    const batch=found.slice(displayed,displayed+40);displayed+=batch.length;
    results.insertAdjacentHTML("beforeend",renderCards(batch));
    if(displayed<found.length)results.insertAdjacentHTML("beforeend",'<button class="moreResults" data-more-results>继续显示（'+displayed+'/'+found.length+'）</button>');
    updateChecks();
  }
  $("#results").onclick=e=>{if(e.target.closest("[data-more-results]"))more();};
  input.oninput=()=>{
    const q=input.value.trim().toLowerCase();
    found=events.filter(e=>[e.title,e.a,e.b,e.date].join(" ").toLowerCase().includes(q)).sort((a,b)=>(b.start||"").localeCompare(a.start||""));
    more(true);
  };
  input.oninput();
  input.focus();
  const loading=$("#searchLoading");
  if(archiveYears.some(y=>!loadedYears.has(y))){
    loading.textContent="正在加载全部历史档案，当前结果会自动补全…";
    ensureYears(archiveYears).then(()=>{
      if(!input.isConnected||!dialog.open)return;
      loading.textContent="已搜索 2019 年开服至今全部档案";input.oninput();
    }).catch(()=>{if(loading.isConnected)loading.textContent="部分历史档案读取失败，请重新打开搜索重试。";});
  }else loading.textContent="已搜索 2019 年开服至今全部档案";
}
function view(on) {
  if (!checking) saved = sc.scrollLeft / step;
  checking = on;
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}
function layout(index) {
  if (checking || !sc.clientWidth) return;
  measuredWidth=sc.clientWidth;
  space = measuredWidth - $(".corner").offsetWidth;
  const mobile = window.innerWidth < 741;
  let ideal = (mobile ? [58, 49, 84] : [77, 54, 106])[+$("#zoom").value || 0];
  step = Math.max(ideal, Math.ceil(space / 33));
  root.style.setProperty("--day", step + "px");
  root.style.setProperty("--space", space + "px");
  root.style.setProperty(
    "--thumb",
    Math.min(100, (100 * space) / (dayCount * step)) + "%",
  );
  sc.scrollLeft = index * step;
  sync(true);
}
const clip = $(".clip"),
  prev = $("#prev"),
  next = $("#next"),
  month = $("#month");
let lastHeaderX=0, lastBodyX=0, syncingFrame=0, scrollSource=sc;
function sync(force=false,source=sc) {
  if(checking)return;
  const x=source.scrollLeft,max=Math.max(0,dayCount*step-space);
  saved=x/step;
  // Keep programmatic synchronization from feeding back into the native scrollers.
  if(Math.abs(clip.scrollLeft-x)>.5)clip.scrollLeft=x;
  if(Math.abs(sc.scrollLeft-x)>.5)sc.scrollLeft=x;
  lastHeaderX=clip.scrollLeft;lastBodyX=sc.scrollLeft;
  slider.value=max>0?(1000*x)/max:0;
  const left=Math.max(0,Math.min(dayCount-1,Math.floor(saved+.001))),
    right=Math.max(left,Math.min(dayCount-1,Math.ceil((x+space)/step)-1));
  const m=days[left].getUTCFullYear()===new Date(nowCN).getUTCFullYear()?(days[left].getUTCMonth()+1)+" 月":String(days[left].getUTCFullYear()).slice(-2)+"年"+(days[left].getUTCMonth()+1)+"月";
  if(month.textContent!==m)month.textContent=m;
  const mt=days[left].getUTCFullYear()+"年"+(days[left].getUTCMonth()+1)+"月";if(month.title!==mt)month.title=mt;
  const label=fmt(left)+" 至 "+fmt(right);
  if(slider.getAttribute("aria-valuetext")!==label)slider.setAttribute("aria-valuetext",label);
  if(prev.disabled!==(x<1))prev.disabled=x<1;
  if(next.disabled!==(x>=max-1))next.disabled=x>=max-1;
  renderWindow(left,right,force);
  ensureWindow(left,right);
}
function queueSync(source) {
  scrollSource=source;
  if(syncingFrame)return;
  syncingFrame=requestAnimationFrame(()=>{syncingFrame=0;sync(false,scrollSource);});
}
function scroll(x, instant = false, defer = false) {
  const max = Math.max(0, dayCount * step - space);
  const left = Math.max(0, Math.min(max, x));
  sc.scrollTo({
    left,
    behavior: instant || matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
  if (instant) {if(defer)queueSync(sc);else {if(syncingFrame){cancelAnimationFrame(syncingFrame);syncingFrame=0;}sync();}}
}
// Jump directly instead of animating across hundreds of dates. The visible row
// count changes by version; an interrupted smooth scroll can otherwise stop early.
function jumpToDay(value) {
  const i = +value;
  if (!Number.isInteger(i) || i < 0 || i >= dayCount) return;
  selectedDay=i;
  lastWindowStart=-1;
  // Closing a modal restores focus to the opener; scroll only after this is done.
  dialog.close();
  scroll(i * step, true);
  $("#status").textContent = "已定位到 " + days[i].toISOString().slice(0,10);
}
const turn = (dir) =>
  scroll(
    sc.scrollLeft + dir * step * Math.max(1, Math.floor(space / step) - 1),
  );
sc.addEventListener("scroll",()=>{if(!checking&&Math.abs(sc.scrollLeft-lastBodyX)>.5)queueSync(sc);},{passive:true});
clip.addEventListener("scroll",()=>{if(!checking&&Math.abs(clip.scrollLeft-lastHeaderX)>.5)queueSync(clip);},{passive:true});
slider.oninput = () => {
  scroll((Math.max(0, dayCount * step - space) * slider.value) / 1000, true);
};
prev.onclick = () => turn(-1);
next.onclick = () => turn(1);
$("#zoom").onchange = () => layout(saved);
function renderPicker(year){
 const years=[...new Set(days.map(d=>d.getUTCFullYear()))];
 const ys=year||days[Math.max(0,Math.min(dayCount-1,Math.floor(saved)))].getUTCFullYear();
 const controls='<div class="yearPicker" aria-label="选择年份">'+years.map(y=>'<button data-pick-year="'+y+'" aria-pressed="'+(ys===y)+'">'+y+'</button>').join("")+'</div>';
 const phases=historyVersions.filter(v=>+v.start.slice(0,4)===ys).map(v=>'<button data-jump="'+Math.floor(dateIndex(v.start))+'">'+escapeHtml(v.label)+'</button>').join("");
 const cells=days.map((d,i)=>d.getUTCFullYear()===ys?'<button class="'+classDay(i)+'" data-jump="'+i+'">'+String(ys).slice(-2)+"."+fmt(i)+'</button>':"").join("");
 show('<h2 id="title">跳转到日期 / 活动阶段</h2>'+controls+'<div class="shortcuts">'+phases+'</div><div class="calendarPicker">'+cells+'</div>');
}
$("#jump").onclick=()=>renderPicker();
$("#today").onclick = () => {
  selectedDay=-1;lastWindowStart=-1;
  scroll(Math.max(0, indexToday - 1) * step, true);
};
if (indexToday < 0 || indexToday >= dayCount) {
  $("#today span").textContent = "版本日";
  $("#today").onclick = () => scroll(Math.max(0,Math.min(dayCount-1,dateIndex(hero.start))) * step, true);
}
$("#timeline").onclick = () => view(false);
$("#tasks").onclick = () => view(true);
$("#pending").onchange = drawList;
$("#find").onclick = search;
$("#help").onclick = () =>
  show(
    '<h2 id="title">使用日历</h2><p>拖动日期栏、版本栏或下方活动时间轴，也可滑动触控板或使用上方滑轨翻阅。点击日期查看当天项目，点色条查奖励和官方链接。已扩展自 2019 年开服起的国服活动与轮换档案，历史年份按需加载，跨年仍有效的活动保留真实截止时间。常驻寻访及部分档案补充来自 PRTS，具体以详情来源为准。当前收录范围不是单一版本持续时间。点月份可按活动阶段跳转。仅公布档期的项目列于待定预告，不假设具体日期；已结束或仅作信息提示的项目不计入待办。明确至几点结束的活动按官方北京时间展示。</p><p>把焦点放到时间轴后，用左右方向键移动一天，Page Up 和 Page Down 翻页，Home 和 End 到达两端。按 / 搜索，Esc 关闭弹窗。</p><p>清单只保存在当前浏览器。点击右上角“下载月图”可保存从今天起未来 30 天的 PNG 时间轴（最多 30 天，末尾不足按实际天数导出，不受当前筛选影响）。国服时间为 UTC+8，资料为非官方整理，请以游戏内及官方公告为准。</p>',
  );
$("#back").onclick = () => window.scrollTo(0, 0);
$("#close").onclick = () => dialog.close();
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    let r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
});
let drag = null,
  suppress = false;
for (const area of [sc, clip])
  area.addEventListener("pointerdown", (e) => {
    if (
      e.pointerType !== "mouse" ||
      e.button !== 0 ||
      (area === sc &&
        e.clientY >= sc.getBoundingClientRect().top + sc.clientHeight)
    )
      return;
    suppress = false;
    drag = { id: e.pointerId, x: e.clientX, start: sc.scrollLeft, area };
  });
window.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const delta = e.clientX - drag.x;
  if (!suppress && Math.abs(delta) < 5) return;
  if (!suppress) {
    drag.area.setPointerCapture(e.pointerId);
    drag.area.classList.add("drag");
    suppress = true;
  }
  e.preventDefault();
  scroll(drag.start - delta, true, true);
});
function stopDrag() {
  drag = null;
  sc.classList.remove("drag");
  clip.classList.remove("drag");
  setTimeout(() => (suppress = false), 0);
}
for (let type of ["pointerup", "pointercancel", "blur"])
  window.addEventListener(type, stopDrag);
document.addEventListener("click", (e) => {
  if (suppress) return;
  let b = e.target.closest("button");
  if (!b) return;
  let d = b.dataset;
  if(d.pickYear!==undefined){renderPicker(+d.pickYear);return;}
  if (d.jump !== undefined) {
    jumpToDay(d.jump);
    return;
  }
  if (d.open) detail(d.open, b);
  if (d.day !== undefined) forDay(+d.day);
  if (d.toggle) toggle(d.toggle);
  if (d.g !== undefined) {
    active = +d.g;
    render();
    const y = $("#tools").getBoundingClientRect().top;
    if (y === 0)
      window.scrollTo(
        0,
        $(".hero").getBoundingClientRect().bottom + window.scrollY,
      );
  }
});
window.addEventListener("storage", (e) => {
  if (e.key !== storeKey) return;
  try {
    completed = new Set(JSON.parse(e.newValue || "[]").filter((id) => db[id] && db[id].checkable));
    if (checking) drawList();
    updateChecks();
  } catch {}
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.check) toggle(e.target.dataset.check);
});
document.addEventListener("keydown", (e) => {
  if (dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "/") {
    e.preventDefault();
    search();
    return;
  }
  if (checking || !sc.contains(e.target)) return;
  const x = sc.scrollLeft;
  let pos = {
    ArrowLeft: x - step,
    ArrowRight: x + step,
    PageUp: x - space + step,
    PageDown: x + space - step,
    Home: 0,
    End: dayCount * step,
  }[e.key];
  if (pos !== undefined) {
    e.preventDefault();
    scroll(pos);
  }
});
$("#dates").addEventListener("focusin", (e) => {
  if (
    e.target.matches(":focus-visible") &&
    e.target.dataset.day !== undefined
  ) {
    let x = +e.target.dataset.day * step;
    if (x < sc.scrollLeft || x + step > sc.scrollLeft + space)
      sc.scrollLeft = x;
    sync();
  }
});
let measuredWidth = 0;
new ResizeObserver(() => {
  if (checking || !sc.clientWidth) return;
  // Row counts vary while scrolling; a height-only change is not a resize of
  // the timeline viewport and must never reset or interrupt its scroll position.
  if (sc.clientWidth === measuredWidth) return;
  measuredWidth = sc.clientWidth;
  layout(saved);
}).observe(sc);
render();
