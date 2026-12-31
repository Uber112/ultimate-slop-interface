const LEGACY_ID="dusk-pf2e",ID="ultimate-slop-interface", names={basic:"Actions",feat:"Abilities",spell:"Spells",gear:"Items",macro:"Macros"}
const featureGroups=[
 {
  "id": "general",
  "icon": "sliders",
  "keys": [
   "theme",
   "rollDialogs",
   "journal",
   "picker",
   "sheetLink",
   "undo"
  ]
 },
 {
  "id": "hud",
  "icon": "table-cells-large",
  "keys": [
   "hud",
   "hotbar",
   "tips",
   "dice",
   "pages",
   "layoutSync",
   "toggles"
  ]
 },
 {
  "id": "slots",
  "icon": "grip",
  "keys": [
   "section-basic",
   "section-feat",
   "section-spell",
   "section-gear",
   "macros"
  ]
 },
 {
  "id": "sheet",
  "icon": "address-card",
  "keys": [
   "character",
   "bag",
   "book",
   "level",
   "glow",
   "edit",
   "healthInput",
   "checks",
   "weaponSets",
   "search",
   "topics"
  ]
 },
 {
  "id": "tokens",
  "icon": "user-group",
  "keys": [
   "follow",
   "portraits",
   "frames",
   "pets"
  ]
 },
 {
  "id": "battle",
  "icon": "shield-halved",
  "keys": [
   "tracker",
   "rings",
   "turns",
   "counter",
   "map",
   "slots",
   "movement",
   "stances"
  ]
 },
 {
  "id": "gm",
  "icon": "crown",
  "keys": [
   "gm",
   "directories",
   "studio",
   "imageEditor"
  ]
 }
]
let disabledFeatures=new Set()
const enabled=key=>!disabledFeatures.has(key)
function availableTabs(){
 if(actor?.type==="vehicle")return Object.entries(vehicleTabs).filter(([k])=>enabled(k))
 if(actor?.type==="familiar")return Object.entries(familiarTabs).filter(([k])=>enabled(k))
 if(actor?.type==="npc")return Object.entries(npcTabs).filter(([k])=>enabled(k))
 return Object.entries(tabs).filter(([k])=>enabled(k))
}
function sectionEnabled(key){return enabled(key==="macro"?"macros":"section-"+key)}
function hasGMMenu(){return game.user?.isGM&&enabled("gm")&&(enabled("directories")||enabled("studio"))}
Hooks.once("init",()=>{
 game.settings.register(ID,"disabledFeatures",{scope:"client",config:false,type:Array,default:[]})
 disabledFeatures=new Set(game.settings.get(ID,"disabledFeatures")||[])
 const mod=game.modules.get(ID)
 mod.api={...mod.api,enabled}
 class FeatureSettings extends foundry.applications.api.ApplicationV2{
  static DEFAULT_OPTIONS={id:"usi-features",position:{width:760,height:610},window:{title:"USIOptions.title",icon:"fa-solid fa-sliders",resizable:true}}
  async _renderHTML(){
   const root=document.createElement("section")
   root.className="usi-settings"
   const tr=key=>game.i18n.localize("USIOptions."+key)
   const groups=featureGroups.filter(g=>g.id!=="gm"||game.user.isGM)
   const draft=new Set(disabledFeatures)
   let active=groups[0].id
   root.innerHTML='<div class="us-top"><input type="search" aria-label="'+esc(tr("search"))+'" placeholder="'+esc(tr("search"))+'"><button type="button" data-scale><i class="fa-solid fa-up-right-and-down-left-from-center"></i> '+esc(tr("scale"))+'</button></div><div class="us-columns"><nav></nav><section class="us-items"></section></div><div class="us-note" role="status"></div><footer><button type="button" data-reset></button><button type="button" data-cancel>'+esc(tr("cancel"))+'</button><button type="button" data-save>'+esc(tr("save"))+'</button></footer>'
   const find=key=>root.querySelector(key),search=find("input"),list=find(".us-items"),save=find("[data-save]"),reset=find("[data-reset]")
   for(const g of groups){
    const button=document.createElement("button")
    button.type="button";button.dataset.group=g.id
    button.innerHTML='<i class="fa-solid fa-'+g.icon+'"></i>'+esc(tr("groups."+g.id))+'<small></small>'
    button.onclick=()=>{active=g.id;search.value="";draw()}
    find("nav").append(button)
   }
   function sync(){
    const dirty=draft.size!==disabledFeatures.size||[...draft].some(k=>!disabledFeatures.has(k))
    save.disabled=!dirty
    find(".us-note").textContent=tr(dirty?"reload":"local")
    for(const g of groups){
     const b=find('[data-group="'+g.id+'"]')
     b.setAttribute("aria-pressed",String(g.id===active&&!search.value.trim()))
     b.lastElementChild.textContent=g.keys.filter(k=>!draft.has(k)).length+"/"+g.keys.length
    }
    reset.disabled=!!search.value.trim()||!groups.find(g=>g.id===active).keys.some(k=>draft.has(k))
    reset.textContent=tr("reset")
    for(const input of list.querySelectorAll("input")){
     const paused=draft.has("hud")&&["hotbar","frames","section-basic","section-feat","section-spell","section-gear"].includes(input.name)
     input.disabled=paused
     input.closest("label").querySelector("small").textContent=tr(paused?"needsHud":"items."+input.name+".hint")
    }
   }
   function draw(){
    const q=search.value.trim().toLowerCase()
    let html=""
    for(const g of groups){
     if(!q&&g.id!==active)continue
     const title=tr("groups."+g.id)
     let rows=""
     for(const key of g.keys){
      const label=tr("items."+key+".name"),hint=tr("items."+key+".hint")
      if(q&&!(title+" "+key+" "+label+" "+hint).toLowerCase().includes(q))continue
      rows+='<label><span>'+esc(label)+'<small>'+esc(hint)+'</small></span><input type="checkbox" role="switch" name="'+key+'" '+(!draft.has(key)?"checked":"")+'></label>'
     }
     if(rows)html+='<h3>'+esc(title)+'</h3>'+rows
    }
    list.innerHTML=html||'<p>'+esc(tr("empty"))+'</p>'
    list.scrollTop=0;sync()
   }
   list.onchange=e=>{const box=e.target;if(box.checked)draft.delete(box.name);else draft.add(box.name);sync()}
   search.oninput=draw
   search.onkeydown=e=>{if(e.key==="Escape"&&search.value){e.preventDefault();e.stopPropagation();search.value="";draw()}}
   reset.onclick=()=>{for(const key of groups.find(g=>g.id===active).keys)draft.delete(key);draw()}
   find("[data-scale]").onclick=openSizes
   find("[data-cancel]").onclick=()=>this.close()
   save.onclick=async()=>{
    if(save.disabled)return
    root.inert=true
    try{
     await game.settings.set(ID,"disabledFeatures",[...draft])
     window.location.reload()
    }catch(error){root.inert=false;find(".us-note").textContent=tr("error");console.error(ID,error)}
   }
   draw()
   return root
  }
  _replaceHTML(root,content){content.replaceChildren(root)}
 }
 game.settings.registerMenu(ID,"features",{name:"USIOptions.name",label:"USIOptions.label",hint:"USIOptions.hint",icon:"fas fa-sliders",type:FeatureSettings,restricted:false})
})
function bindTokenPortrait(){
 const box=document.createElement("aside")
 box.id="usi-hover-portrait"
 box.setAttribute("aria-hidden","true")
 box.hidden=true
 document.body.append(box)
 let current=null,source=""
 function place(){
  if(!current)return
  const players=document.querySelector("#players")?.getBoundingClientRect()
  const dock=document.querySelector("#dusk-root .dock")?.getBoundingClientRect()
  const desired=Math.round(156*factor("portrait"))
  const gap=dock?.width?Math.floor(dock.left)-18:desired
  let bottom=players?.height&&players.left<180?Math.max(8,innerHeight-players.top+8):8
  if(gap<100)bottom=Math.max(bottom,innerHeight-dock.top+8)
  const size=Math.max(0,Math.min(desired,gap<100?desired:gap,innerHeight-bottom-8))
  box.style.bottom=bottom+"px"
  box.style.width=size+"px"
 }
 window.addEventListener("resize",place)
 Hooks.on("renderPlayers",place)
 Hooks.on("renderPlayerList",place)
 if(globalThis.ResizeObserver){
  const observer=new ResizeObserver(place)
  const observe=()=>{observer.disconnect();for(const el of document.querySelectorAll("#players,#dusk-root .dock"))observer.observe(el)}
  box.addEventListener("usi-position",observe)
 }
 box.addEventListener("usi-position",place)
 function hide(){current=null;source="";box.hidden=true;box.replaceChildren()}
 function show(t){
  if(!t?.visible||t.destroyed||!canvas.ready||t.document?.hidden&&!game.user.isGM)return hide()
  const token=t.document?.texture?.src||t.texture?.baseTexture?.resource?.url
  const portrait=t.actor?.img
  const src=portrait&&!/\/(?:mystery-man|mystery-person|unknown)\.svg/i.test(portrait)?portrait:token||portrait
  if(!src)return hide()
  if(t===current&&source===src)return
  hide();current=t;source=src
  function load(path){
   const image=document.createElement("img")
   image.alt=""
   image.onload=()=>{if(current===t&&box.firstChild===image){box.hidden=false;box.dispatchEvent(new Event("usi-position"))}}
   image.onerror=()=>{if(current!==t||box.firstChild!==image)return;if(token&&path!==token)load(token);else hide()}
   box.replaceChildren(image)
   image.src=path
  }
  load(src)
 }
 Hooks.on("hoverToken",(t,on)=>{if(on)show(t);else if(current===t)hide()})
 Hooks.on("refreshToken",t=>{if(current===t)show(t)})
 Hooks.on("destroyToken",t=>{if(current===t)hide()})
 Hooks.on("canvasTearDown",hide)
 window.addEventListener("blur",hide)
 document.addEventListener("visibilitychange",()=>{if(document.hidden)hide()})
}

const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")
function english(key){
 const i=game.i18n
 if(/^ru(?:-|$)/i.test(i.lang)&&/^(USI|EquipmentBrowser\.|RuneBrowser\.)/.test(key))return i.localize(key)
 const value=i.lang!=="en"&&typeof key==="string"?key.split(".").reduce((o,k)=>o?.[k],i._fallback):null
 return typeof value==="string"?value:i.localize(key)
}
const loc=k=>english(k||"")
const macroIcon="modules/"+ID+"/macro.svg"
const glyphs={
 palette:"M12 2a10 10 0 1 0 0 20c2 0 3-2 2-3.5S13 15 16 15h2a4 4 0 0 0 4-4C22 6 17 2 12 2ZM7 9a.8.8 0 1 1-1.6 0A.8.8 0 0 1 7 9Zm5-3a.8.8 0 1 1-1.6 0A.8.8 0 0 1 12 6Zm5 2a.8.8 0 1 1-1.6 0A.8.8 0 0 1 17 8ZM8 15a.8.8 0 1 1-1.6 0A.8.8 0 0 1 8 15Z",
 search:"M16 16l5 5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Z",
 prototype:"M12 2 21 7v10l-9 5-9-5V7Z M9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M7 17c0-5 10-5 10 0",
 hammer:"M3 19 14 8l2 2L5 21Z M9 5l3-3 10 10-3 3Z",
 ring:"M6 6 9 2h6l3 4-6 5Z M6 6h12 M9 2l3 9 3-9 M8 8a7.5 7.5 0 1 0 8 0",
 leftPalm:"M6 13V6a1.5 1.5 0 0 1 3 0v5-7.5a1.5 1.5 0 0 1 3 0V11 5a1.5 1.5 0 0 1 3 0v6-3.5a1.5 1.5 0 0 1 3 0V15l2-2q3-1 2 2l-4 5q-1 2-4 2h-3q-5 0-5-9Z",
 rightPalm:"M6 13V6a1.5 1.5 0 0 1 3 0v5-7.5a1.5 1.5 0 0 1 3 0V11 5a1.5 1.5 0 0 1 3 0v6-3.5a1.5 1.5 0 0 1 3 0V15l2-2q3-1 2 2l-4 5q-1 2-4 2h-3q-5 0-5-9Z",
 bothPalms:"M2 8v8q0 4 4 4h2l3-6q0-2-2-1l-1 1V6M4 5v6M6 4v7 M22 8v8q0 4-4 4h-2l-3-6q0-2 2-1l1 1V6M20 5v6M18 4v7",
 stow:"M12 2v10m-4-4 4 4 4-4M7 9H5l-3 6v6h20v-6l-3-6h-2M2 15h6l2 2h4l2-2h6",
 attune:"M12 2l5 8-5 7-5-7Z M3 12a9 9 0 0 0 18 0 M2 6h3 M19 6h3",
 pinItem:"M15 2l7 7-3 1-5 5v4l-9-9h4l5-5Z M10 14l-8 8",
 unpinItem:"M9 3h7v4l2 3v2 M14 14H5l3-6V5 M12 14v7 M3 3l18 18",
 chatItem:"M3 4h18v13H10l-6 4v-4H3Z M7 9h10 M7 13h6",

 conditionMark:"M7 17a8.6 8.6 0 1 1 10 0v4H7Z M10 21v-3 M14 21v-3 M12 14l-1 1h2Z M10 10a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0 M17.2 10a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0",
 bed:"M2 5v15 M22 11v9 M2 16h20 M2 12h20 M10 12V8h9q3 0 3 4 M7 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0",
 coffee:"M3 8h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z M17 9h2a3 3 0 0 1 0 6h-2 M6 2v3 M10 2v3 M14 2v3 M2 22h17",
 pencil:"M3 16 16 3l5 5-13 13H3Z M13 6l5 5",
 crack:"M10 3 3 6l1 7q1 5 8 9 7-4 8-9l1-7-6-3-4 7 4 1-4 6",
 key:"M10 9a6 6 0 1 1 5 5l-2 2h-3v3H7v3H2v-5Z M19 6a1 1 0 1 1-2 0 1 1 0 0 1 2 0",
 shop:"M3 9 5 3h14l2 6 M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0 M4 12v9h16v-9 M9 21v-6h6v6",
 reflex:"M14 2 4 14h7l-1 8 10-13h-7Z",
 will:"M12 2c1 6-5 7-3 12-2-1-3-3-3-5-6 10 2 13 6 13 7 0 11-7 5-15 0 4-2 5-2 5 1-4-1-8-3-10Z M12 22q-5-2 0-7 5 5 0 7Z",
 macro:"M7 7.5 2.5 12 7 16.5 M14 3.5 10 20.5 M17 7.5 21.5 12 17 16.5",
 armor:"M8 2 3 4 1 9l4 2 1 5-1 4 7 2 7-2-1-4 1-5 4-2-2-5-5-2q0 4-4 5Q8 6 8 2Z M3 4l4 4-2 3 M21 4l-4 4 2 3 M7 11l5 3 5-3 M6 16l6 2 6-2 M12 7v7",
 drop:"M12 2C10 6 4.8 11 4.8 15a7.2 7.2 0 0 0 14.4 0C19.2 11 14 6 12 2Z M8 15q0 3 3 4",
 crystal:"M12 2 20 9 12 22 4 9Z M4 9h16 M12 2 9 9l3 13 3-13Z",
 shield:"M12 2 21 5v6q0 7-9 11Q3 18 3 11V5Z M12 5v13 M7 8h10",
 heart:"M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5Z M5 12h4l2-3 2 6 2-3h4",
 wallet:"M3 11V6a2 2 0 0 1 2-2h13v4 M4 8h15a2 2 0 0 1 2 2v9a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6 M21 12h-5a2 2 0 0 0 0 4h5 M16 14h1",
 bag:"M8 6V4q4-4 8 0v2 M6 6h12l2 5v10H4V11Z M4 11l8 3 8-3 M11 12h2v4h-2Z M7 7v3 M17 7v3",
 book:"M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14 M5 8l4 1 M15 9l4-1 M5 12l4 1 M15 13l4-1",
 user:"M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8 M3 21v-3q9-10 18 0v3Z M9 15l3 4 3-4",
 star:"M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9Z M4 4l2 2 M20 4l-2 2 M4 20l2-2 M20 20l-2-2",
 sword:"M4 20 9 15 M5 12l7 7 M8 14 17 4l4-1-1 4-10 9 M2 19l3 3",
 steps:"M4 3q5-3 6 3l-1 6-5-1ZM4 14l5 1-1 3-4-1ZM15 7q5-3 5 4l-1 5-5-1ZM14 18l5 1-1 3-4-1Z",
 feather:"M3 21 16 8 M7 17Q5 3 21 3q0 6-3 9l-5 1 2 2-4 2Z",
 scroll:"M6 3h13a2 2 0 0 1 0 4h-2 M17 21H5q-4 0-3-4h11q0 4 4 4V6q0-3 2-3 M6 3Q4 3 4 6v11 M8 8h5 M8 12h5",
 dice:"M6 3H18Q21 3 21 6V18Q21 21 18 21H6Q3 21 3 18V6Q3 3 6 3Z M7.5 7.5h.3 M16.2 7.5h.3 M11.85 12h.3 M7.5 16.5h.3 M16.2 16.5h.3",
 crown:"M2 6 7 11 12 4 17 11 22 6 19 18H5Z M6 21h12 M12 12v2",
 up:"M6 11l6-7 6 7 M6 18l6-7 6 7 M12 11v11",
 out:"M12 4h8v8 M20 4 9 15 M10 6H4v14h14v-6",
 undo:"M9 4 3 10l6 6 M4 10h10q7 0 7 6t-7 5",
 lock:"M5 10h14v11H5Z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
 unlock:"M5 10h14v11H5Z M8 10V7a4 4 0 0 1 8 0 M12 14v3",
 settings:"M12 2l3 3 4 0 0 4 3 3-3 3v4h-4l-3 3-3-3H5v-4l-3-3 3-3V5h4Z M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8",
 minus:"M5 12h14",plus:"M5 12h14 M12 5v14",
 sort:"M6 4v16l-3-4 M6 20l3-4 M12 5h9 M12 10h7 M12 15h5",
 time:"M5 3h14 M5 21h14 M7 3v4l10 10v4 M17 3v4L7 17v4 M10 18h4",
 flag:"M5 22V3h15l-4 5 4 5H5",
 down:"M4 9l8 7 8-7",
 eye:"M2 12q10-14 20 0-10 14-20 0Z M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6",
 flask:"M9 3h6 M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3 M8 14h8"
}
function glyph(name){
 if(!Object.hasOwn(glyphs,name))return ""
 return '<svg class="dusk-icon icon-'+name+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[name]+'"/></svg>'
}
const buttonArt={
 "open:basic":"steps","open:feat":"sword","open:spell":"book","open:gear":"bag","open:all":"scroll",
 "tab:famLibrary":"book","tab:effects":"star","tab:notes":"feather","tab:character":"user","tab:bag":"bag","tab:book":"book","tab:level":"up","tab:macros":"macro","open:macro":"macro",newMacro:"macro",
 "sub:abilities":"star","sub:overview":"scroll","sub:class":"sword","sub:ancestry":"user","sub:background":"feather","sub:feat":"star","sub:skill":"dice","sub:boost":"up","sub:archetype":"crown",
 native:"out",refund:"undo",sort:"sort",sortActions:"sort",macro:"macro",bam:"macro",shop:"shop",invest:"crystal",load:"book",preview:"eye",learn:"feather",apply:"up",damage:"sword",crit:"star",end:"flag",delay:"time",resume:"up",toggle:"down"
}
function decorate(k,label,cls){
 if(cls==="usi-bag-up"||k.startsWith("rank:")||cls.startsWith("gear-command"))return label
 if(cls.startsWith("pc-value usi-shield")||cls==="gr-settings"||cls==="pc-speed-roll"||cls.startsWith("hero-link")||cls.startsWith("layout-control")||cls.startsWith("section-choice")||cls.startsWith("prep-")||cls.startsWith("adv-task")||cls.startsWith("adv-item")||cls.startsWith("spell-rank")||cls==="focus-meter"||cls==="portrait-level"||cls==="portrait"||k.startsWith("turn:"))return label
 const tool=({"rows:-1":"minus","rows:1":"plus",settings:"settings",lock:p?.locked?"lock":"unlock",gearLess:"minus",gearMore:"plus"})[k]
 if(tool)return glyph(tool)
 const name=buttonArt[k]||({attack:"sword",use:"star",folder:"bag",hand:"shield",pick:"scroll",assign:"book",prep:"feather",hide:"eye",rank:"drop"})[k.split(":")[0]]
 if(!name)return label
 if(label==="↑"||label==="↗"||label==="💾")return glyph(name)
 return glyph(name)+label.replace(/^↶ |^◇ | ➜$| ↗$/g,"")
}
function defenses(ac){
 if(actor.type==="vehicle")return '<div class="defenses"><div class="armor-value" data-tip="Armor Class">'+glyph("armor")+'<b>'+esc(ac?.value)+'</b></div><div class="shield-value" data-tip="Hardness">'+glyph("shield")+'<b>'+esc(actor.system.attributes.hardness)+'</b></div></div>'
 const data=actor.system.attributes.shield,held=actor.heldShield
 const equipped=!!(held||data?.itemId||data?.raised)
 const hp=held?.system?.hp??data?.hp
 const state=data?.destroyed?"Destroyed":data?.broken?"Broken":data?.raised?"Raised":"Lowered"
 const quality=!equipped?"empty":data?.broken||data?.destroyed?"broken":data?.raised?"raised":""
 const tip=equipped?[held?.name||data?.name||"Shield",state,"HP "+(hp?.value??0)+" / "+(hp?.max??0),"Hardness "+(data?.hardness??held?.system?.hardness??0)].join(" · "):"No shield equipped"
 return '<div class="defenses"><div class="armor-value" data-tip="Armor Class">'+glyph("armor")+'<span>AC</span><b>'+esc(ac?.value??"–")+'</b></div><div class="shield-value '+quality+'" data-tip="'+esc(tip)+'">'+glyph("shield")+'<b>'+esc(equipped?hp?.value??0:0)+'</b></div></div>'
}
const btn=(k,label,t="",cls="")=>`<button type="button" class="${cls}" data-k="${esc(k)}" data-tip="${esc(t)}" ${t?'aria-label="'+esc(t)+'"':""}>${decorate(k,label,cls)}</button>`
const img=x=>`<img src="${esc(x?.img||'icons/svg/item-bag.svg')}" alt="">`
const warn=t=>ui.notifications.warn(t)
const sign=x=>x>0?"+"+x:String(x??"–")
const tabs={character:"Character",bag:"Inventory",book:"Spellbook",level:"Advancement"}
const subs={bonusBrowse:"Browse bonus feats",abilities:"Abilities",overview:"Overview",class:"Class",ancestry:"Ancestry",background:"Background",feat:"Feats",skill:"Skills",boost:"Attributes",archetype:"Archetypes"}
const basic="stride step crawl leap escape interact release seek sense-motive hide sneak take-cover raise-a-shield delay ready aid avert-gaze balance climb swim tumble-through demoralize grapple shove trip disarm recall-knowledge treat-wounds administer-first-aid create-a-diversion feint force-open high-jump long-jump point-out drop-prone stand sustain take-cover".split(" ")
const actionLabels="Stride|Step|Crawl|Leap|Escape|Interact|Release|Seek|Sense Motive|Hide|Sneak|Take Cover|Raise a Shield|Delay|Ready|Aid|Avert Gaze|Balance|Climb|Swim|Tumble Through|Demoralize|Grapple|Shove|Trip|Disarm|Recall Knowledge|Treat Wounds|Administer First Aid|Create a Diversion|Feint|Force Open|High Jump|Long Jump|Point Out|Drop Prone|Stand|Sustain".split("|")
basic.pop()
basic.push("arrest-a-fall","burrow","dismiss","fly","grab-an-edge","mount","strike","reposition")
actionLabels.push("Arrest a Fall","Burrow","Dismiss","Fly","Grab an Edge","Mount","Strike","Reposition")
const artwork="fleet-step helpful-steps conditions/prone jump liberating-command mage-hand spectral-hand prying-eye diviners-sight conditions/hidden cloak-of-shadows interposing-earth actions/raise-a-shield time-stop foresight guidance darkened-eyes air-walk spider-climb water-breathing abundant-step fear conditions/grabbed hydraulic-push conditions/prone2 rusting-grasp detect-magic heal healing-plaster deceivers-cloak evil-eye forceful-hand wind-jump shadow-jump message conditions/flat-footed conditions/quickened time-beacon feather-fall grasping-earth dispel-magic fly hand-of-the-apprentice animal-form shielding-strike dimensional-step".split(" ")
const actionIcon=i=>"systems/pf2e/icons/"+(artwork[i].includes("/")?"":"spells/")+artwork[i]+".webp"
const common=new Set("aid arrest-a-fall avert-gaze burrow crawl delay drop-prone dismiss escape fly grab-an-edge interact leap mount point-out raise-a-shield release seek sense-motive stand step stride strike sustain take-cover".split(" "))
const slugOf=x=>x.system?.slug||x.name?.toLowerCase().replace(/[^a-z0-9]+/g,"-")
async function bam(){
 for(const pack of game.packs.filter(p=>p.documentName==="Macro"&&p.collection.startsWith("xdy-pf2e-workbench."))){
 const index=await pack.getIndex()
 const row=index.find(x=>/^(?:basic action macros?|basic actions|bam)(?:\s*\(bam\))?$/i.test(x.name.trim()))
 if(row){const macro=await pack.getDocument(row._id);open("");return macro.execute({actor,token:globalThis.canvas?.ready?canvas.tokens.controlled[0]:undefined})}
 }
 warn("BAM was not found in the compendiums Workbench. Built-in actions are available here.")
}
const actionGroups=[
 ["Movement","stride step leap crawl stand drop-prone tumble-through balance"],
 ["Defense","raise-a-shield take-cover escape avert-gaze"],
 ["Attacks and Maneuvers","strike grapple trip shove reposition disarm feint demoralize"],
 ["Perception and Stealth","seek sense-motive hide sneak point-out recall-knowledge create-a-diversion"],
 ["Interaction and Support","interact release force-open aid administer-first-aid treat-wounds"],
 ["Turn and Magic","delay ready sustain dismiss"],
 ["Special Movement","climb swim fly burrow mount high-jump long-jump grab-an-edge arrest-a-fall"]
].map(([title,slugs])=>[title,slugs.split(" ")])
const actionOrder=actionGroups.flatMap(([,slugs])=>slugs.map(s=>"b:"+s))
function defaultActions(m){
 if(!m||!Object.keys(m).length)return true
 const width=Object.keys(m).filter(k=>k.startsWith("0,")).length
 return width>0&&Object.keys(m).length===basic.length&&basic.every((s,i)=>m[Math.floor(i/width)+","+i%width]==="b:"+s)
}
const essentials="stride step stand raise-a-shield grapple trip shove escape".split(" ").map(slug=>"b:"+slug)
function initActions(){
 if(Array.isArray(p.pinnedActions))return
 p.pinnedActions=[...new Set([...essentials,...Object.keys(p.moves||{}).filter(key=>key.startsWith("b:"))])]
 const slots=p.slots.basic||{}
 for(const [pos,key] of Object.entries(slots))if(key.startsWith("b:")&&!p.moves?.[key])delete slots[pos]
 scrolls.basic=[0,0]
}
function actionChoice(c){
 const pinned=page()?page().parts.some(part=>Object.values(part.slots).includes(c.key)):p.pinnedActions.includes(c.key)
 const label=pinned?"Remove from HUD":"Add to HUD"
 const button=btn("pinAction:"+c.key,pinned?"−":"+",p.locked?"Unlock the HUD first":label+" · "+c.label,pinned?"pin-action pinned":"pin-action")
 return '<div class="action-choice">'+cell(c,"",true)+(p.locked?button.replace("<button ","<button disabled "):button)+'</div>'
}
let revealShortcut=""
function clearShortcut(place,key){
 if(p.locked)return
 const [k,pos]=place.split("/"),m=slotMap(k)
 if(!m||m[pos]!==key)return
 delete m[pos]
 if(k.startsWith("custom"))return
 p.autoWidth=false
 if(p.moves)delete p.moves[key]
 const kind=cards[key]?.kind
 if(kind==="basic")p.pinnedActions=p.pinnedActions.filter(v=>v!==key)
 else if(kind!=="gear"&&kind!=="macro"&&!p.hiddenCards?.includes(key))(p.hiddenCards??=[]).push(key)
}
function restoreShortcut(key){
 if(p.hiddenCards?.includes(key))p.hiddenCards=p.hiddenCards.filter(v=>v!==key)
 if(cards[key]?.kind==="basic"&&!p.pinnedActions.includes(key))p.pinnedActions.push(key)
}
function toggleAction(key){
 if(p.locked)return warn("Unlock the HUD first")
 if(cards[key]?.kind!=="basic")return
 const q=page()
 if(q&&!q.parts.length)q.parts.push({name:"Actions",width:1,slots:{}})
 const parts=q?q.parts.map((part,i)=>["custom"+i,part.slots,part.width]):[["basic",p.slots.basic??={},p.width.basic]]
 if(q?parts.some(([,m])=>Object.values(m).includes(key)):p.pinnedActions.includes(key)){
 for(const m of q?q.parts.map(part=>part.slots):Object.values(p.slots))for(const pos in m)if(m[pos]===key)delete m[pos]
 if(!q){
 p.pinnedActions=p.pinnedActions.filter(k=>k!==key)
 if(p.moves)delete p.moves[key]
 p.autoWidth=false
 }
 }else{
 const free=([k,m,w])=>{
 w=Math.max(1,w||1)
 let i=0,pos
 do{pos=columnSlot(i++)}while(m[pos])
 return {k,m,pos,visible:i<=w*p.rows}
 }
 const options=parts.map(free),{k,m,pos}=options.find(o=>o.visible)||options[0]
 if(!q){
 p.hide=p.hide.filter(v=>v!=="basic")
 if(p.moves)delete p.moves[key]
 p.autoWidth=false
 restoreShortcut(key)
 }
 if(q){const part=q.parts[Number(k.slice(6))];part.width=Math.max(part.width,Number(pos.split(",")[1])+1)}
 m[pos]=key
 revealShortcut=k+"/"+pos
 }
 save()
}
function revealAdded(){
 if(!revealShortcut)return
 const el=host.querySelector('[data-place="'+revealShortcut+'"]')
 revealShortcut=""
 if(!el)return
 const grid=el.closest(".cells"),strip=el.closest("main")
 for(const box of [grid,strip]){
 if(!box)continue
 const b=box.getBoundingClientRect(),r=el.getBoundingClientRect(),scale=box.offsetWidth/b.width||1
 box.scrollLeft+=(Math.min(0,r.left-b.left)+Math.max(0,r.right-b.right))*scale
 if(box===grid)box.scrollTop+=(Math.min(0,r.top-b.top)+Math.max(0,r.bottom-b.bottom))*scale
 }
 el.classList.add("new-shortcut")
}
function revealDescription(el,inline=false){
 if(!el?.isConnected||!el.animate||matchMedia("(prefers-reduced-motion: reduce)").matches)return
 const from={opacity:.65},to={opacity:1}
 if(inline){
 Object.assign(from,{height:"0px",paddingBlock:"0px",overflow:"clip"})
 Object.assign(to,{height:el.offsetHeight+"px",paddingBlock:getComputedStyle(el).paddingBlock,overflow:"clip"})
 }
 el.animate([from,to],{duration:inline?175:145,easing:"cubic-bezier(.2,.72,.26,1)"})
}
async function showActionInfo(c,side=false){
 clearTip()
 if(side){
 const same=reader?.action&&reader.key===c.key
 closeReader()
 if(same)return
 }
 const dialog=document.createElement(side?"aside":"dialog")
 dialog.className="dusk-reading usi-action-info"+(side?" rail":"")
 dialog.setAttribute("aria-label",c.label)
 dialog.innerHTML='<header>'+img({img:c.icon||c.x?.img})+'<div><strong>'+esc(c.label)+'</strong><small>'+esc(priceLabel(c))+'</small></div><button type="button" aria-label="Close">×</button></header><section>Loading…</section>'
 dialog.querySelector("img").onerror=e=>{e.currentTarget.outerHTML=glyph("steps")}
 if(side){
 dialog.querySelector("header").insertAdjacentHTML("afterend",btn("use:"+c.key,c.slug==="strike"?"Choose strike":"Use","","on apply-action"))
 dialog.querySelector("button").onclick=e=>{e.stopPropagation();closeReader()}
 const owner=actor
 reader={action:true,key:c.key,panel:dialog,valid:()=>actor===owner&&tab==="actions"&&filter==="basic"&&!!cards[c.key]}
 mountReader()
 revealDescription(dialog)
 }else{
 dialog.querySelector("button").onclick=()=>dialog.close()
 dialog.addEventListener("close",()=>dialog.remove(),{once:true})
 dialog.onclick=e=>{
 if(e.target!==dialog)return
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
 }
 document.body.append(dialog)
 dialog.showModal()
 }
 let doc=c.x
 if(c.kind==="basic"&&!doc?.system?.description?.value){
 try{
 const pack=game.packs?.get?.("pf2e.actionspf2e")
 const id=doc?._id||pack?.index?.find?.(x=>slugOf(x)===c.slug)?._id
 if(id)doc=await pack.getDocument(id)||doc
 }catch(err){console.warn(ID,err)}
 }
 if(side?reader?.panel!==dialog:!dialog.open)return
 const sys=doc?.system||{}
 const fallback=c.act?.description
 const text=typeof fallback==="string"?(loc(fallback)||fallback):""
 const source=sys.description?.value||!text?doc:{system:{...sys,description:{value:text}}}
 const content=dialog.querySelector("section")
 const tags=[c.rank?"Rank "+c.rank:"",sys.range?.value,...traitList(sys.traits?.value).map(ruleName)].filter(Boolean)
 dialog.dataset.rarity=itemRarity(doc)
 content.innerHTML=shopTags(doc,tags)+descriptionHTML(source,c)
 enrichRolls(content)
 const copy=content.querySelector(".dusk-copy")
 if(copy?.children.length&&copy.lastChild?.textContent==="No description available.")copy.lastChild.remove()
}
function dismissActionCatalog(){
 if(tab!=="actions")return
 // A PF2e action can await its own prompt. Release the raised layer before calling it.
 open("")
 host.classList.remove("dusk-raised")
 host.querySelector(".windowD")?.remove()
}
function basicMenu(){
 const contents=actionGroups.map(([title,slugs])=>{
 const cells=slugs.map(s=>cards["b:"+s]).filter(c=>c&&match(c.label+" "+c.slug)&&facetMatch("basic",c.x)).map(actionChoice).join("")
 return cells?'<section><h3>'+title+'</h3><div class="dusk-catalog">'+cells+'</div></section>':""
 }).join("")
 return '<div class="dusk-actions" data-scroll="catalog"><header>'+search()+facetButton("basic",basic.map(k=>cards["b:"+k]?.x))+btn("sortActions","Organize HUD","Only the Actions section")+btn("macro","Create Macro")+(game.modules.get("xdy-pf2e-workbench")?.active?btn("bam","Workbench BAM"):"")+btn("open:all","Compendium")+'</header>'+(contents||"No results")+'</div>'
}


let host,actor,p,tab="",sub="overview",query="",selected="",entry="",prep="",folder="",filter="",level=1,drag,tip,hover,busy=false,timer,epoch=0,marks,actionIndex=[],catalog=[],catalogKey="",turnKey="",spent=0,reaction=false
let cards={},groups=[],items=[],entries=[],sections=[],focus,scrolls={}
const storage=(scope=ID)=>[scope,game.world.id,game.user.id,actor.uuid].join(".")
const layoutFields=["width","rows","slots","hide","locked","macroGrid","groupedActions","hiddenCards","pinnedActions","manualItems","moves","pages","pageIndex","autoWidth","manualWidths","placedSections"]
const layoutKey=a=>"hud_"+encodeURIComponent(a.uuid).replaceAll(".","%2E").replaceAll("%","_")
const layoutWrites=new Map()
let layoutBaseline="",layoutImported=false
function layoutSnapshot(){
 const data={}
 for(const key of layoutFields)if(p[key]!==undefined)data[key]=p[key]
 return JSON.stringify(data)
}
function acceptLayout(value){
 if(typeof value!=="string")return false
 try{
 const obj=JSON.parse(value)
 if(!obj?.slots||!obj.width||!Array.isArray(obj.hide)||!Number.isInteger(obj.rows))return false
 for(const key of layoutFields){
 if(Object.hasOwn(obj,key))p[key]=obj[key]
 else delete p[key]
 }
 layoutBaseline=layoutSnapshot()
 layoutImported=true
 return true
 }catch{return false}
}
function saveLocal(){
 try{localStorage.setItem(storage(),JSON.stringify(p));return true}catch{return false}
}
async function sendLayout(key,job){
 try{
 for(;;){
 const value=job.value
 await job.user.setFlag(ID,key,value)
 if(value===job.value)break
 }
 }catch(err){
 if(actor&&layoutKey(actor)===key)layoutBaseline=""
 console.warn(ID,"HUD layout sync failed",err)
 warn("HUD sync failed. Check your connection before switching browsers.")
 }finally{layoutWrites.delete(key)}
}
function save(){
 if(!actor||!p)return
 saveLocal()
 if(!enabled("layoutSync"))return
 const user=game.user
 if(!user?.setFlag||!user.getFlag)return
 const value=layoutSnapshot()
 if(layoutBaseline===value)return
 const key=layoutKey(actor)
 layoutBaseline=value
 layoutImported=true
 const pending=layoutWrites.get(key)
 if(pending){pending.value=value;return pending.done}
 if(user.getFlag(ID,key)===value)return
 const job={user,value}
 layoutWrites.set(key,job)
 job.done=sendLayout(key,job)
 return job.done
}
function receiveLayout(user,changes){
 if(!enabled("layoutSync"))return
 if(!actor||!p||user.id!==game.user.id)return
 const key=layoutKey(actor)
 if(layoutWrites.has(key)||!Object.hasOwn(changes.flags?.[ID]||{},key))return
 const value=user.getFlag(ID,key)
 if(value===layoutBaseline||!acceptLayout(value))return
 drag=null;placingMacro="";scrolls={}
 saveLocal();refresh()
}
function referenceName(uuid){
 const id=uuid.split("#")[0].trim()
 const [,scope,pack]=id.split(".")
 const key=scope+"."+pack
 if(id.startsWith("Compendium.")){
  const entry=game.packs?.get?.(key)?.index?.get?.(id.split(".").pop())
  if(entry?.name)return entry.name
 }
 try{
  const doc=globalThis.fromUuidSync?.(id)
  if(doc?.name&&doc.visible!==false)return doc.name
 }catch{}
 return ({actionspf2e:"Action","spells-srd":"Spell","feats-srd":"Feat","equipment-srd":"Item","conditionitems":"Condition"})[pack]||"Reference"
}
function readableText(text,depth=0){
 if(depth>3)return text
 return text.replace(/@(\w+)\[([^\[\]]*(?:\[[^\]]*\][^\[\]]*)*)\](?:\{([^{}]*)\})?/g,(full,type,body,label)=>{
  if(label)return label
  if(type==="UUID")return referenceName(body)
  if(type==="Localize"){
   const value=loc(body)
   return value&&value!==body?readableText(value,depth+1):ruleName(body.split(".").pop())
  }
  if(type==="Compendium"){
   const [module,pack,id]=body.split(".")
   return referenceName("Compendium."+module+"."+pack+".Item."+id)
  }
  if(["Check","Damage","Template"].includes(type))return type+" "+body.replaceAll("|"," · ")
  return full
 })
}
const raw=x=>{const t=document.createElement("template");t.innerHTML=x?.system?.description?.value||"";return readableText(t.content.textContent).replace(/\s+/g," ").trim()}
function brief(x){return (raw(x).match(/[^.!?]+[.!?]?/g)||[]).slice(0,2).join("").slice(0,220)}
let closeQuestion=null
function bonusImageField(form,initial){
 const fallback="icons/svg/book.svg"
 const api=globalThis.foundry?.applications?.apps?.FilePicker
 form.querySelector("label").insertAdjacentHTML("beforebegin",'<div class="feat-image"><img alt="Feat icon"><div><label>Image path or URL<input name="imagePath" placeholder="icons/… or https://…" autocomplete="off"></label><div class="feat-image-buttons"><button type="button" data-upload>Upload</button><button type="button" data-files>Browse</button><button type="button" data-clear>Default</button></div></div><input hidden type="file" accept="image/png,image/webp,image/jpeg,image/gif"><div class="feat-gallery" hidden></div></div><small role="status"></small>')
 const area=form.querySelector(".feat-image"),preview=area.querySelector("img"),input=form.elements.imagePath
 const local=area.querySelector("[type=file]"),gallery=area.querySelector(".feat-gallery"),status=form.querySelector("[role=status]")
 let url="",file=null,serial=0
 const release=()=>{if(url)URL.revokeObjectURL(url);url="";file=null}
 const valid=value=>!value||!(/^[a-z][a-z0-9+.-]*:/i.test(value)&&!/^https?:\/\//i.test(value))
 function show(value){
 release();status.textContent=""
 input.value=value;input.placeholder="icons/… or https://…"
 preview.src=valid(value)?value||fallback:fallback
 if(!valid(value))status.textContent="Use a Foundry path or an HTTP(S) URL."
 }
 preview.onload=()=>{preview.style.visibility="visible"}
 preview.onerror=()=>{preview.style.visibility="hidden";status.textContent="Image preview unavailable. Check the path or choose another image."}
 show(initial||fallback)
 input.oninput=()=>show(input.value)
 area.querySelector("[data-clear]").onclick=()=>show(fallback)
 area.querySelector("[data-upload]").onclick=()=>local.click()
 local.onchange=()=>{
 const next=local.files?.[0];local.value=""
 if(!next)return
 if(!/^image\/(png|jpeg|webp|gif)$/.test(next.type)){status.textContent="Choose PNG, JPEG, WebP or GIF.";return}
 release();file=next;url=URL.createObjectURL(file);preview.src=url
 input.value="";input.placeholder=file.name
 status.textContent="Upload on save · "+file.name
 }
 async function browse(path=""){
 const id=++serial
 gallery.hidden=false;gallery.textContent="Loading…"
 try{
 const result=await api.browse("data",path)
 if(id!==serial)return
 gallery.replaceChildren()
 const button=(label,fn)=>{
 const b=document.createElement("button");b.type="button";b.textContent=label;b.title=label;b.onclick=fn;gallery.append(b);return b
 }
 if(path)button("↑ Back",()=>browse(path.split("/").slice(0,-1).join("/")))
 for(const dir of result.dirs||[])button("▸ "+dir.split("/").at(-1),()=>browse(dir))
 for(const src of result.files||[]){
 if(!/\.(webp|png|jpe?g|gif|svg|avif)$/i.test(src)||!valid(src))continue
 const b=button(src.split("/").at(-1),()=>{show(src);gallery.hidden=true})
 const image=new Image();image.loading="lazy";image.src=src;image.alt="";b.prepend(image)
 }
 if(!gallery.children.length)gallery.textContent="No images available."
 }catch{gallery.textContent="Cannot browse files. Paste an image path or URL instead."}
 }
 area.querySelector("[data-files]").onclick=()=>{if(gallery.hidden)browse();else gallery.hidden=true}
 async function save(){
 const value=input.value.trim()
 if(!valid(value))throw Error("Use a Foundry path or an HTTP(S) URL.")
 if(!file)return value||fallback
 if(!preview.complete||!preview.naturalWidth)throw Error("Wait for the preview or choose a valid image.")
 status.textContent="Uploading image…"
 const ext=file.type.split("/")[1].replace("jpeg","jpg")
 const upload=new File([file],"feat-"+Date.now()+"-"+Math.random().toString(36).slice(2,10)+"."+ext,{type:file.type})
 if(!api?.uploadPersistent)throw Error("Upload unavailable. Use an image URL or path.")
 const result=await api.uploadPersistent(ID,"",upload,{},{notify:false})
 if(!result?.path)throw Error("Upload failed. Check upload permissions or use an image URL.")
 show(result.path)
 return result.path
 }
 return {save,release,status}
}
function bonusText(doc){
 const template=document.createElement("template")
 template.innerHTML=doc?.system?.description?.value||""
 for(const br of template.content.querySelectorAll("br"))br.replaceWith("\n")
 for(const block of template.content.querySelectorAll("p,li,h1,h2,h3,h4,div"))block.append("\n")
 return template.content.textContent.trim()
}
const bonusHTML=value=>"<p>"+esc(value).replaceAll("\n","<br>")+"</p>"
async function editBonusFeat(pc,doc){
 if(!pc.isOwner||!doc||!isBonusFeat(doc,buildPlan(pc)))return
 const before=doc._source||doc
 const data=await askDusk("Feat name",before.name,doc,true)
 if(!data||actor!==pc||!pc.isOwner||pc.items.get(doc.id)!==doc||!isBonusFeat(doc,buildPlan(pc)))return
 const changes={}
 if(data.name!==data.originalName)changes.name=data.name
 if(data.img!==data.originalImg)changes.img=data.img
 if(data.level!==data.originalLevel)changes["system.level.value"]=data.level
 if(data.description!==data.originalDescription)changes["system.description.value"]=bonusHTML(data.description)
 if(data.cost!==data.originalCost){
 const n=Number(data.cost)||null
 changes["system.actionType.value"]=n?"action":data.cost
 changes["system.actions.value"]=n
 }
 if(Object.keys(changes).length)await recordEdit(pc,"Edit "+doc.name,()=>doc.update(changes))
}

function askDusk(message,initial=null,bonus=false,editing=false,override=false,loreAbility=""){
 if(closeQuestion)return Promise.resolve(null)
 const writing=initial!==null
 const pc=actor,atLevel=pc?.level,combat=game.combat
 const stamp=combat?.started?turnStamp(combat):null
 return new Promise((resolve,reject)=>{
 const box=document.createElement("dialog")
 box.id="dusk-question"
 box.setAttribute("aria-labelledby","dusk-question-title")
 box.setAttribute("aria-describedby","dusk-question-body")
 box.innerHTML='<form><h2 id="dusk-question-title">Ultimate Slop Interface</h2><p id="dusk-question-body"></p>'+
 (writing?'<input type="text" aria-labelledby="dusk-question-body" autocomplete="off" required>':"")+
 '<footer><button type="button">Cancel</button><button type="submit">'+(writing?"OK":"Confirm")+'</button></footer></form>'
 const form=box.querySelector("form"),field=box.querySelector("input"),cancel=box.querySelector('button[type="button"]')
 box.querySelector("p").textContent=message
 if(override){box.classList.add("usi-override");box.querySelector("h2").textContent="Requirements not met";form.querySelector('[type="submit"]').textContent="Take anyway"}
 let imageField,original={},saving=false
 if(bonus){
 box.className="bonus-editor"
 box.querySelector("h2").textContent="Create bonus feat"
 box.querySelector("footer").insertAdjacentHTML("beforebegin",'<label>Feat level<input name="featLevel" type="number" min="1" max="20" value="1" required></label><label>Action cost<select name="cost"><option value="passive">Passive</option><option value="free">Free action</option><option value="reaction">Reaction</option><option value="1">1 action</option><option value="2">2 actions</option><option value="3">3 actions</option></select></label><label>Description<textarea name="description" rows="5"></textarea></label>')
 if(bonus!==true){
 const src=editing?bonus._source||bonus:bonus,sys=src.system||{}
 form.elements.description.value=bonusText(src)
 form.elements.featLevel.value=Math.min(20,Math.max(1,Number(sys.level?.value)||1))
 const cost=sys.actionType?.value==="action"?String(sys.actions?.value||1):sys.actionType?.value
 form.elements.cost.value=["free","reaction","1","2","3"].includes(cost)?cost:"passive"
 box.querySelector("h2").textContent="Copy as bonus feat"
 box.querySelector("p").textContent="Name · Copies text and icon only"
 }
 if(editing){
 box.querySelector("h2").textContent="Edit bonus feat"
 box.querySelector("p").textContent="Feat name"
 }
 box.querySelector('[type="submit"]').textContent=editing?"Save changes":"Create feat"
 const img=(editing?bonus._source?.img:null)||bonus.img||"icons/svg/book.svg"
 imageField=bonusImageField(form,img)
 original={originalName:initial,originalImg:img,originalCost:form.elements.cost.value,originalLevel:+form.elements.featLevel.value,originalDescription:form.elements.description.value.trim()}
 if(editing&&/<(?:strong|a|ul|ol|table|em|span|b|i)\b/i.test((bonus._source||bonus).system?.description?.value||"")){
 form.elements.description.oninput=()=>{imageField.status.textContent="Changing the description replaces rich formatting with plain text."}
 }
 }
 if(loreAbility){
 const label=document.createElement("label")
 label.innerHTML='Key attribute<select name="loreAbility">'+attributes.map((k,i)=>'<option value="'+k+'">'+esc(abilityNames[i])+'</option>').join("")+'</select>'
 form.querySelector("footer").before(label)
 label.querySelector("select").value=loreAbility
 }
 if(field)field.value=String(initial)
 function cleanup(){
 imageField?.release()
 closeQuestion=null
 box.onclose=null
 if(box.open)box.close()
 box.remove()
 }
 function finish(value=null){
 if(closeQuestion!==finish)return
 cleanup()
 const live=game.combat
 const stale=actor!==pc||atLevel!==pc?.level||stamp!==(live?.started?turnStamp(live):null)
 resolve(stale?null:value)
 if(stale&&value!==null)warn("Character or turn changed. Please try again.")
 }
 cancel.onclick=()=>finish()
 box.oncancel=e=>{e.preventDefault();if(!saving)finish()}
 box.onclose=()=>finish()
 form.onsubmit=async e=>{
 e.preventDefault()
 if(saving)return
 if(field&&!field.value.trim()){field.focus();return}
 if(loreAbility)return finish({name:field.value.trim(),ability:form.elements.loreAbility.value})
 if(!bonus)return finish(field?field.value.trim():true)
 saving=true
 form.inert=true
 try{
 const img=await imageField.save()
 finish({...original,img,name:field.value.trim(),level:+form.elements.featLevel.value,cost:form.elements.cost.value,description:form.elements.description.value.trim()})
 }catch(err){
 saving=false;form.inert=false
 imageField.status.textContent=err?.message||"Upload failed. Check permissions or use an image URL."
 }
 }
 closeQuestion=finish
 try{
 document.body.append(box)
 box.showModal()
 if(field){field.focus();field.select()}else cancel.focus()
 }catch(err){cleanup();reject(err)}
 })
}
function setup(a){
 sideContext=""
 famPreview=null;famSearch=""
 ritualCatalog=null;craftData=null;craftSelection=""
 grRank="all"

 pcEditor=null
 revealShortcut=""
 resetBrowsers()
 closeQuestion?.()
 featMin=1;featMax=0;featDirection=1;placingMacro=popup=targetSlot="";dice={};bonus=0;spellTarget=taskKey="";archetypePath="";levelGlowStart=null;seenLevel=a?.level||0;actor=a;tab=query=selected=entry=prep=folder=filter="";level=a?.level||1;scrolls={};advPage=0;sub="overview";catalog=[];catalogKey=""
 p={width:{...initialWidths},rows:3,slots:{},bags:{},presets:{},hands:{},hide:[],locked:false}
 layoutBaseline="";layoutImported=false
 if(a){
 try{Object.assign(p,JSON.parse(localStorage.getItem(storage())??localStorage.getItem(storage(LEGACY_ID))))}catch{}
 const key=layoutKey(a)
 if(enabled("layoutSync")&&!acceptLayout(layoutWrites.get(key)?.value??game.user.getFlag?.(ID,key))&&acceptLayout(game.user.flags?.[LEGACY_ID]?.[key])){
 layoutBaseline="";layoutImported=false
 }
 }
 if(!p.macroGrid){p.macroGrid=true;p.width.macro=5;if(!p.hide.includes("macro"))p.hide.push("macro")}
}
let selectedHUDToken=null,manual=null,picker
const eligible=a=>!!a?.isOwner&&(["character","npc","vehicle"].includes(a.type)||enabled("pets")&&a.type==="familiar")
function selectHUDToken(token,on){
 if(!enabled("follow"))return
 if(on&&eligible(token.actor)){
 selectedHUDToken=token;manual=null
 }else if(!on&&token===selectedHUDToken)selectedHUDToken=null
 refresh()
}
function choose(){
 if(eligible(manual))return manual
 const controlled=enabled("follow")&&globalThis.canvas?.ready?canvas.tokens?.controlled??[]:[]
 const t=selectedHUDToken&&controlled.includes(selectedHUDToken)&&eligible(selectedHUDToken.actor)?selectedHUDToken.actor:controlled.find(token=>eligible(token.actor))?.actor
 if(eligible(t))return t
 if(eligible(game.user.character))return game.user.character
 const owned=game.actors?.filter(a=>a.type==="character"&&eligible(a))||[]
 return owned.length===1?owned[0]:null
}
function launch(a,t="character"){
 if(!eligible(a)){showPicker();return}
 manual=a
 if(a!==actor)setup(a)
 picker.hidden=true
 setHidden(false)
 open(t)
}
function showPicker(){
 if(!enabled("picker"))return
 picker.replaceChildren()
 const choices=game.actors.filter(eligible).sort((a,b)=>a.type.localeCompare(b.type)||a.name.localeCompare(b.name))
 if(!choices.length)picker.textContent="Create a character or ask your GM for owner permission."
 for(const a of choices){
 const button=document.createElement("button")
 button.type="button";button.textContent=a.name
 button.onclick=()=>launch(a)
 picker.append(button)
 }
 picker.hidden=false
}
function addPicker(){
 picker=document.createElement("div")
 picker.id="dusk-picker"
 picker.hidden=true
 document.body.append(picker)
}
function bindSheetShortcut(){
 // Foundry snapshots clickLeft2 when it activates each token, often before ready.
 const bound=new WeakSet()
 function attach(token){
 const callbacks=token?.mouseInteractionManager?.callbacks
 const original=callbacks?.clickLeft2
 if(typeof original!=="function"||bound.has(original))return
 function openToken(event,...args){
 const a=token.actor
 if(!enabled("character")||!eligible(a)||token.document?.isSecret||event?.altKey||event?.shiftKey)return original.call(token,event,...args)
 try{
 launch(a)
 event?.stopPropagation?.()
 return true
 }catch(err){console.error(ID,err);return original.call(token,event,...args)}
 }
 bound.add(openToken)
 callbacks.clickLeft2=openToken
 }
 function scan(){for(const token of globalThis.canvas?.tokens?.placeables??[])attach(token)}
 Hooks.on("canvasReady",scan)
 // drawToken fires just before activateListeners replaces the interaction manager.
 Hooks.on("drawToken",token=>queueMicrotask(()=>attach(token)))
 Hooks.on("controlToken",attach)
 Hooks.on("hoverToken",attach)
 scan()
}
function sheetButton(app,element){
 if(!enabled("sheetLink"))return
 const a=app.document??app.actor
 if(a?.documentName!=="Actor"||!eligible(a))return
 const el=element?.querySelector?element:element?.[0]
 const header=el?.querySelector(".window-header")||app.element?.querySelector?.(".window-header")
 if(!header||header.querySelector(".dusk-open"))return
 const b=document.createElement("button")
 b.type="button";b.className="dusk-open";b.innerHTML=glyph("user");b.title="Open Ultimate Slop Interface";b.setAttribute("aria-label",b.title);b.ondblclick=e=>e.stopPropagation()
 b.onclick=ev=>{ev.preventDefault();ev.stopPropagation();launch(a)}
 header.insertBefore(b,header.querySelector(':scope > [data-action="close"],:scope > .close'))
}
function register(kind,key,x,label=x?.name,extra={}){
 let c={kind,key,x,label,...extra};cards[key]=c;return c
}
function columnSlot(i){return (i%p.rows)+","+Math.floor(i/p.rows)}
function keepPlacement(k){
 if(Object.hasOwn(names,k))(p.placedSections??={})[k]=true
}
function hudGrid(k,keys){
 const old=p.slots[k]||{}
 // Keep manually placed shortcuts and fill the remaining cells vertically.
 if(p.placedSections?.[k]===undefined&&layoutImported&&Object.keys(old).length&&!old["0,0"]){
 keepPlacement(k)

 }
 if(Object.values(old).some(id=>id.startsWith("macro:")||p.moves?.[id]===k))keepPlacement(k)
 p.placedSections??={};p.placedSections[k]??=false
 const map=p.placedSections[k]?old:{}
 const valid=new Set(keys),taken=new Set()
 for(const [pos,id] of Object.entries(map)){
 if(valid.has(id))taken.add(id)
 else if(cards[id]||id.startsWith("m:")||!layoutImported)delete map[pos]
 }
 let i=0
 for(const id of keys)if(!taken.has(id)){
 while(map[columnSlot(i)])i++
 map[columnSlot(i++)]=id
 }
 p.width[k]=p.manualWidths?.[k]||initialWidths[k]
 return map
}
function bagLayout(map,keys){
 const valid=new Set(keys),taken=new Set()
 for(const [pos,id] of Object.entries(map))if(valid.has(id))taken.add(id);else delete map[pos]
 let i=0
 for(const id of keys)if(!taken.has(id)){
 while(map[i])i++
 map[i++]=id
 }
 return map
}
function swap(m,a,b){let v=m[a];if(m[b])m[a]=m[b];else delete m[a];m[b]=v}
function hudKind(kind){return kind==="strike"?"feat":kind}
function mergeStrikeLayout(){
 if(!Object.hasOwn(p.width,"strike")&&!p.slots.strike&&!p.hide.includes("strike")&&!Object.values(p.moves||{}).includes("strike"))return
 const left=p.width.strike||3,right=p.width.feat||4
 const merged={...p.slots.strike}
 for(const [pos,id] of Object.entries(p.slots.feat||{})){
 const [row,col]=pos.split(",").map(Number)
 let target=left+col
 while(merged[row+","+target])target++
 merged[row+","+target]=id
 }
 p.slots.feat=merged
 p.width.feat=left+right
 delete p.width.strike
 delete p.slots.strike
 for(const [id,k] of Object.entries(p.moves||{}))if(k==="strike")p.moves[id]="feat"
 const hidden=p.hide.includes("strike")&&p.hide.includes("feat")
 p.hide=p.hide.filter(k=>k!=="strike"&&(k!=="feat"||hidden))
}
function collectStrikes(a){
 const weapons=new Map(items.filter(x=>x.type==="weapon").map(x=>[x.id,x]))
 const found=new Set()
 for(const s of a.system.actions||[]){
 if(!s.item||!s.variants?.length)continue
 const id=s.item.id,w=weapons.get(id)
 found.add(id)
 const key="s:"+id+":"+s.slug
 if(w){
 const old="s:"+id+":bag"
 for(const slots of Object.values(p.slots))for(const pos in slots)if(slots[pos]===old)slots[pos]=key
 if(p.moves?.[old]){p.moves[key]=p.moves[old];delete p.moves[old]}
 }
 register("strike",key,s.item,s.label||s.item.name,{s,icon:w?.img||s.item.img,unready:s.ready===false})
 }
 if(a.type!=="npc")for(const [id,x] of weapons)if(!found.has(id))register("strike","s:"+id+":bag",x,x.name,{icon:x.img,unready:true})
}

let record=null,sequence=0
function turnRecord(){
 if(!enabled("map"))return null
 const combat=game.combat
 if(!combat?.started||!combat.combatant)return record=null
 const key=[ID,game.world?.id,game.user.id,"attacks",combat.id].join("/")
 const stamp=turnStamp(combat)
 if(record?.stamp!==stamp||record.key!==key){
 let saved
 try{saved=JSON.parse(sessionStorage.getItem(key)??sessionStorage.getItem(LEGACY_ID+key.slice(ID.length)))}catch{}
 record={key,stamp,count:saved?.stamp===stamp?mapStage(saved.count):0,seen:new Set()}
 }
 return record
}
function myRecord(){
 const t=ownTurnToken(game.combat,actor)
 return t&&t.id===game.combat.combatant?.id?turnRecord():null
}
function mapStage(n){return Number.isFinite(n)?Math.min(2,Math.max(0,Math.trunc(n))):0}
function attackCount(){return myRecord()?.count??0}
function changeCount(r,delta){
 if(!r||r!==turnRecord())return
 r.count=mapStage(r.count+delta)
 try{sessionStorage.setItem(r.key,JSON.stringify({stamp:r.stamp,count:r.count}))}catch{}
}
function actionShelf(){
 const log=btn("turnLog",glyph("time"),"Turn history","usi-turn-log")
 if(!enabled("counter")){const extra=log+mapControls()+spellShelf();return extra?'<div class="shelf-anchor"><div class="action-shelf">'+extra+'</div></div>':""}
 const diamond='<span aria-hidden="true"></span>'
 const budget=actor?.type==="familiar"?2:3
 const actions=(budget===2?[2,1]:[3,2,1]).map(i=>btn("ap:"+i,diamond,`${budget-spent} actions left · Adjust action ${i}`,i<=spent?"gem used":"gem")).join("")
 const counter=btn("reaction",glyph("undo")+(reaction?"<b>×</b>":""),reaction?"Reaction spent · Click to restore":"Reaction available · Click to spend",reaction?"react used":"react").replace("<button ",'<button aria-pressed="'+reaction+'" ')
 return `<div class="shelf-anchor"><div class="action-shelf">${actions}${counter}${log}${mapControls()}${spellShelf()}</div></div>`
}
function mapControls(){
 if(!enabled("map"))return ""
 const active=!!myRecord()
 const stage=attackCount()
 const step=n=>{
 if(!active)return ""
 const button=btn("map:"+n,n>0?"+":"−",n>0?"Increase MAP stage":"Decrease MAP stage","map-step")
 return stage+n<0||stage+n>2?button.replace("<button ","<button disabled "):button
 }
 const swords='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 2l4 1 11 12 2-2 1.5 1.5-2 2 3.5 3.5-2 2-3.5-3.5-2 2L13 19l2-2L3 6zm20 0-1 4-6.5 6-2-2L18 3zM9.5 12l2 2-3 3 2 2L9 20.5l-2-2L3.5 22l-2-2L5 16.5l-2-2L4.5 13l2 2z"/></svg>'
 return `<div class="map-dial">${step(-1)}<span data-tip="${active?"MAP "+stage+" · Standard penalty "+["0","−5","−10"][stage]+" · See each Strike for modifiers":"Multiple attack penalty · active on your turn"}">${swords}<b>${stage}</b></span>${step(1)}</div>`
}
function nextVariant(c){return Math.min(attackCount(),2,c.s.variants.length-1)}
function strikeTip(c){
 if(c.unready)return "Not ready · open equipment"
 return c.s?(queuedMove(actor)?.name?queuedMove(actor).name+" · ":"")+"Next attack · "+(c.s.variants[nextVariant(c)].label||""):""
}
function noteAttack(message){
 if(pending&&message.speaker?.actor===pending.a.id&&message.author?.id===game.user.id)pending.posted=true
 const t=game.combat?.combatant,ctx=message.flags?.pf2e?.context,who=message.speaker
 if(!ctx||ctx.isReroll||message.isReroll||!t?.actor||!who||who.actor!==t.actor.id||who.token&&t.tokenId&&who.token!==t.tokenId)return
 const options=Array.from(ctx.options||[])
 const maneuver=ctx.type==="skill-check"&&(ctx.traits?.some?.(x=>(x.name??x)==="attack")||options.some(x=>["action:trait:attack","item:trait:attack"].includes(x)))
 if(!maneuver&&!["attack-roll","spell-attack-roll"].includes(ctx.type))return
 const r=turnRecord(),tag=options.find(x=>x.startsWith("dusk:attack:"))
 if(!r||r.seen.has(message.id)||tag&&r.seen.has(tag))return
 r.seen.add(message.id)
 if(tag)r.seen.add(tag)
 if(!pending&&actor?.uuid===t.actor.uuid&&myRecord()===r){
 adjust("Attack",j=>{
 changeCount(r,1)
 if(ctx.type!=="spell-attack-roll"&&!options.includes("item:type:spell"))pay(j,1)
 })
 }else changeCount(r,1)
 refresh()
}
async function rollStrike(c,event,index){
 if(c.unready){
 if(cards["i:"+c.x.id]){folder=c.x.system?.containerId||"";return open("bag","i:"+c.x.id)}
 return warn("Strike unavailable")
 }
 const r=myRecord(),before=r?.count,tag="dusk:attack:"+game.user.id+":"+Date.now()+":"+(++sequence)
 const move=queuedMove(actor)
 const result=await c.s.variants[index??nextVariant(c)].roll({event,options:move?[tag,"action:"+moveSlug(move)]:[tag]})
 if(result&&r&&r===turnRecord()&&r.count===before&&!r.seen.has(tag)){
 r.seen.add(tag)
 changeCount(r,1)
 }
 return result
}
function actionableAbility(x){
 return ["feat","action"].includes(x?.type)&&(isReaction(x)||["action","free","reaction"].includes(x.system.actionType?.value)||isStance(x)||!!moveSlug(x))
}
function abilityCard(x){
 const key="f:"+x.id,reference=!actionableAbility(x)
 return register("feat",key,x,x.name,{reference,uses:x.system.frequency,off:!reference&&x.system.frequency?.value===0})
}
async function collect(a,n){
 if(tab==='daily'||tab==='bag'&&bagCategory==='craft')await collectRecipes(a)
 const es=Array.from(a.spellcasting?.contents??a.itemTypes?.spellcastingEntry??[]).filter(e=>e.getSheetData&&!e.isRitual)
 const data=await Promise.all(es.map(async e=>{try{const spells=a.spellcasting?.collections?.get?.(e.id);return (await e.getSheetData(spells?{spells}:{})).groups||[]}catch(err){console.error(ID,err);return []}}))
 if(n!==epoch)return false
 cards={};groups=[];entries=es;items=Array.from(a.inventory?.contents??[]);focus=a.system.resources?.focus
 basic.forEach((slug,i)=>{let act=game.pf2e?.actions?.get?.(slug),x=actionIndex.find(j=>slugOf(j)===slug);register("basic","b:"+slug,x||act,actionLabels[i],{act,slug,icon:actionIcon(i)})})
 for(let x of actionIndex)if(!basic.includes(slugOf(x)))register("all","a:"+x._id,x)
 mergeStrikeLayout()
 collectStrikes(a)
 if(a.type==="npc"&&tab==="character"){
 await Promise.all(Object.values(cards).filter(c=>c.s?.damage).map(async c=>{
 try{const formula=await c.s.damage({getFormula:true});if(typeof formula==="string")c.damageFormula=formula}catch(err){console.debug(ID,err)}
 }))
 if(n!==epoch)return false
 }
 const pinned=new Set([...Object.values(p.slots),...(p.pages||[]).flatMap(q=>(q.parts||[]).map(part=>part.slots))].flatMap(m=>Object.values(m||{})))
 for(const x of a.items)if(["action","feat","lore"].includes(x.type)&&(actionableAbility(x)||pinned.has("f:"+x.id)))abilityCard(x)
 for(const x of game.macros?.contents||[])if(x.visible!==false)register("macro","macro:"+x.id,x,x.name,{icon:!x.img||x.img==="icons/svg/d20.svg"?macroIcon:x.img})
 for(let x of items)register("gear","i:"+x.id,x,x.name,{count:x.quantity})
 es.forEach((e,i)=>{for(let g of data[i]){
 let can=g.id==="cantrips",fixed=e.isPrepared&&(!e.isFlexible||can),active=g.active||[],uses=g.uses
 if(!active.length&&!uses?.max)continue
 let pack={e,g,can,fixed,title:can?"Cantrips":e.isFocusPool?"Focus":"Rank "+g.id,list:[],meter:can?"":fixed?active.filter(v=>v&&!v.expended).length+"/"+active.length:uses?.max!=null?uses.value+"/"+uses.max:""}
 groups.push(pack)
 active.forEach((v,j)=>{
 let x=v?.spell,key="m:"+e.id+":"+g.id+":"+(fixed?j:x?.id)
 if(!x){pack.list.push({empty:true,key,j});return}
 let pool=v.uses||(!fixed?uses:null),cost=x.system?.cast?.focusPoints??(e.isFocusPool&&!can?1:0)
 const off=cost>0?(focus?.value??0)<cost:!can&&!x.atWill&&(v.expended||pool?.value===0)
 pack.list.push(register("spell",key,x,x.name,{e,g,j,fixed,rank:v.castRank||g.maxRank||x.rank,off,uses:pool,can}))
 })
 }})
 sections=Object.keys(names).filter(k=>sectionEnabled(k)&&!p.hide.includes(k)&&(k!=="spell"||groups.length))
 if(!p.groupedActions){
 if(!p.locked&&defaultActions(p.slots.basic))p.slots.basic={}
 p.groupedActions=true
 }
 initActions()
 if(!p.manualItems){
 for(const [pos,key] of Object.entries(p.slots.gear||{})){
 if(key.startsWith("i:")&&!p.moves?.[key]){
 if(p.autoWidth===false&&!p.moves?.[key]){p.moves??={};p.moves[key]="gear"}
 else delete p.slots.gear[pos]
 }
 }
 p.manualItems=true
 }
 for(let k of Object.keys(names)){
 const keys=Object.keys(cards).filter(key=>!p.hiddenCards?.includes(key)&&(!cards[key].reference||p.moves?.[key]||Object.values(p.slots[k]||{}).includes(key))&&cards[key].kind!=="macro"&&(cards[key].kind!=="gear"||p.moves?.[key])&&(cards[key].kind!=="basic"||p.pinnedActions.includes(key))&&(p.moves?.[key]||hudKind(cards[key].kind))===k)
 for(const id of Object.values(p.slots[k]||{}))if(cards[id]?.kind==="macro")keys.push(id)
 if(k==="basic")keys.sort((a,b)=>(p.pinnedActions.indexOf(a)+1||999)-(p.pinnedActions.indexOf(b)+1||999))
 p.slots[k]=hudGrid(k,keys)
 }
 return true
}
function cell(c,attr="",long=false){
 const ammo=c?.x?.type==="weapon"?ammoInfo(c.x):null
 if(c?.x&&!attr.includes("data-rarity=")&&["spell","gear","feat","strike"].includes(c.kind))attr+=rarityAttr(c.x)
 let count=c?.uses?.max?c.uses.value+"/"+c.uses.max:c?.count>1?c.count:""
 return `<button type="button" ${attr} class="slot ${c?.kind==="feat"&&moveSlug(c.x)&&actor&&queuedMove(actor)?.id===c.x?.id?"armed":""} ${long?'long':''} ${c?.off||c?.unready?'off':''} ${c&&selected===c.key?'on':''}" ${c?'draggable="true" data-card="'+esc(c.key)+'"':''}>${c?(c.icon?img({img:c.icon}):c.x?.img?img(c.x):'<b>'+esc(c.label.slice(0,2))+'</b>')+(long?'<span>'+esc(c.label)+'</span>':'')+(ammo?'<span class="usi-ammo'+(ammo.empty?' empty':'')+'">'+esc(ammo.short)+'</span>':'')+(count?'<small>'+esc(count)+'</small>':''):''}</button>`
}
let revealGear=false
function studyPending(plan){return plan.left>0||plan.needGift}
function bookPending(){
 if(actor.type==="npc"||actor.type==="vehicle"||actor.type==="familiar")return false
 return actor.isOwner&&(entries.some(e=>canStudy(e)&&studyPending(spellPlan(e)))||classBooks(actor).some(b=>{
 const e=existingBook(actor,b)
 return !e||Object.keys(bookDelta(e,b)).length
 }))
}
function sheetTabs(){
 if(actor.type==="familiar"){
 const left=famRemaining(actor)
 return availableTabs().map(([k,v])=>{
 const ready=k==="famLibrary"&&left>0
 return btn("tab:"+k,esc(v)+(ready?" · "+left:""),ready?famChoiceText(left):"",(k===tab?"on ":"")+(ready&&enabled("glow")?"pending-glow":""))
 }).join("")
 }
 const pending=enabled("glow")?{book:enabled("book")&&bookPending(),level:pendingCount(outstanding(buildPlan(actor)))}:{}
 return availableTabs().map(([k,v])=>btn("tab:"+k,esc(v),"",(k===tab||k==="book"&&tab==="study"?"on ":"")+(pending[k]?"pending-glow":""))).join("")+(actor.type==="character"&&actor.familiar?famLink(actor):"")
}
function healthColor(percent){
 const red=[244,61,57],gold=[251,201,57],green=[78,218,135]
 const [from,to,t]=percent<50?[red,gold,Math.max(0,(percent-15)/35)]:[gold,green,(percent-50)/50]
 return "rgb("+from.map((v,i)=>Math.round(v+(to[i]-v)*t)).join(",")+")"
}
let levelGlowStart=null
function noteLevel(n){
 if(n!==seenLevel)levelGlowStart=n>seenLevel?performance.now():null
 seenLevel=n
}
function portraitGlow(remaining){
 if(!enabled("glow"))return ""
 const now=performance.now(),elapsed=levelGlowStart===null?Infinity:now-levelGlowStart
 if(!remaining&&elapsed>=5600)return ""
 const phase=(Number.isFinite(elapsed)?elapsed:now)%2800
 const cycles=remaining?"infinite":elapsed<2800?2:1
 return '<span class="level-glints" aria-hidden="true" style="--phase:-'+phase+'ms;--cycles:'+cycles+'"></span>'
}
function heroPanel(remaining=actor.type==="familiar"?famRemaining(actor):pendingCount(outstanding(buildPlan(actor)))){
 const {hp={value:0,max:0},ac}=actor.system.attributes
 const tempRatio=hp.max?Math.min(100,Math.max(0,100*(Number(hp.temp)||0)/hp.max)):0
 const ratio=hp.max?Math.min(100,Math.max(0,100*hp.value/hp.max)):0
 const hpLabel="HP "+hp.value+" / "+hp.max+(hp.temp?" · +"+hp.temp+" temporary HP":"")
 const portrait=img(actor)+(enabled("frames")?'<span class="hp-frame" aria-hidden="true" style="--hp-color:'+healthColor(ratio)+';--temp:'+tempRatio+'%;--lost:'+(100-ratio)+'%"></span>':'')+'<span class="portrait-hp">'+(hp.temp?'<em>+'+esc(hp.temp)+'</em>':"")+'<b>'+esc(hp.value)+' / '+esc(hp.max)+'</b></span>'
 const pet=actor.type==="familiar"
 const levelTarget=remaining&&(pet||enabled("level"))&&enabled("glow")?btn(pet?"tab:famLibrary":"tab:level","",pet?famChoiceText(remaining):"Advancement · "+remaining+" choices remaining","portrait-level"):""
 return '<aside class="hero-panel">'+quickChecks()+'<div class="dusk-bio"><strong data-tip="'+esc(actor.name)+'">'+esc(actor.name)+'</strong></div><div class="hero-face">'+btn("tab:character",portrait,"Character sheet · "+hpLabel,"portrait")+portraitGlow(remaining)+levelTarget+'</div>'+defenses(ac)+'</aside>'
}
function heroNavigation(remaining){
 const shortcut=([key,name])=>{
 if(key==="famLibrary"&&remaining)return btn("tab:famLibrary","<span>"+name+" · "+remaining+"</span>",famChoiceText(remaining),"hero-link"+(tab===key?" on":"")+(enabled("glow")?" pending-glow":""))
 const pending=enabled("glow")&&(key==="level"?remaining:key==="book"&&bookPending())
 return btn("tab:"+key,"<span>"+name+"</span>",name+(pending?key==="book"?" · Spells pending":" · "+remaining+" choices remaining":""),"hero-link"+(tab===key?" on":"")+(pending?" pending-glow":""))
 }
 return '<div class="hero-links">'+availableTabs().map(shortcut).join("")+pageControls()+'</div>'
}
function spellShelf(){
 if(!enabled("book"))return ""
 if(!enabled("slots"))return ""
 const ranks=["","I","II","III","IV","V","VI","VII","VIII","IX","X"]
 const pools=new Map()
 for(const group of groups){
 if(group.e.isFocusPool||!group.meter||group.can||Number(group.g.id)===0)continue
 if(!pools.has(group.e.id))pools.set(group.e.id,[])
 pools.get(group.e.id).push(group)
 }
 function slots(left,total){
 if(total>5||left>total||!Number.isInteger(total))return '<span class="slot-number">'+esc(left+"/"+total)+'</span>'
 return '<span class="slot-pips">'+Array.from({length:total},(_,i)=>'<i'+(i<left?' class="lit"':'')+'></i>').join("")+'</span>'
 }
 let html=""
 for(const pool of pools.values()){
 const controls=pool.sort((a,b)=>a.g.id-b.g.id).map(({e,g,meter})=>{
 const [left,total]=meter.split("/").map(Number)
 if(!(total>0))return ""
 const rank='<span class="slot-rank">'+esc(ranks[g.id]||g.id)+'</span>'
 return btn("rank:"+e.id,rank+slots(left,total),e.name+" · Rank "+g.id+" · "+meter+" slots remaining","spell-rank"+(left?"":" rank-empty"))
 }).join("")
 if(controls)html+='<div class="casting-pool">'+controls+'</div>'
 }
 if(focus?.max>0)html+=btn("tab:book",glyph("crystal")+slots(focus.value,focus.max),"Focus · "+focus.value+"/"+focus.max,"focus-meter")
 return html?'<div class="spell-meters" data-scroll="casting-pools">'+html+'</div>':""
}
let popup="",targetSlot="",dice={},bonus=0
const diceFaces=[4,6,8,10,12,20]
function formula(){
 const parts=Object.keys(dice).filter(k=>dice[k]>0).map(k=>dice[k]+"d"+k)
 return parts.length?parts.join(" + ")+(bonus>0?" + "+bonus:bonus<0?" - "+Math.abs(bonus):""):""
}
let diceView="art",diceViewWrite=Promise.resolve()
function dicePreferenceKey(user){
 return [ID,"diceView",game.world.id,user.id].join(".")
}
function restoreDiceView(){
 const user=game.user
 let pending
 try{pending=localStorage.getItem(dicePreferenceKey(user))}catch{}
 diceView=(pending??user.getFlag(ID,"diceView"))==="live"?"live":"art"
}
function chooseDiceView(view){
 if(view!=="art"&&view!=="live"||view===diceView)return
 diceView=view
 const user=game.user,key=dicePreferenceKey(user)
 // Keep a pending choice through reloads until Foundry acknowledges the write.
 try{localStorage.setItem(key,view)}catch{}
 diceViewWrite=diceViewWrite.then(async()=>{
  await user.setFlag(ID,"diceView",view)
  try{if(localStorage.getItem(key)===view)localStorage.removeItem(key)}catch{}
 }).catch(error=>console.warn(ID,"Could not sync dice view",error))
}
const diePreviews=new Map()
function diceProvider(){
 const api=game.modules?.get?.("dice-so-nice")?.active?game.dice3d:null
 return typeof api?.createDiePreview==="function"&&(typeof api.isEnabled!=="function"||api.isEnabled())?api:null
}
let previewQueue=Promise.resolve()
function disposeDiePreview(item){
 try{item.handle?.dispose()}catch(error){console.warn(ID,"Dice So Nice cleanup",error)}
 item.handle=null
}
function hasDiePixels(canvas){
 if(!canvas?.width||!canvas.height)return false
 try{
 const w=canvas.width,h=canvas.height
 const pixels=canvas.getContext("2d").getImageData(Math.floor(w*.25),Math.floor(h*.25),Math.ceil(w*.5),Math.ceil(h*.5)).data
 for(let i=3;i<pixels.length;i+=40)if(pixels[i]>30)return true
 }catch(error){return error.name==="SecurityError"}
 return false
}
async function loadDiePreview(el,item){
 const {api,type}=item
 const current=()=>diePreviews.get(el)===item&&el.isConnected
 if(!current())return
 const mount=document.createElement("span")
 mount.className="usi-die-scene"
 el.replaceChildren(mount)
 // DSN shares a renderer. Start scenes in order, then let each animate independently.
 const job=previewQueue.then(()=>current()?api.createDiePreview(mount,type,{}, {idleSpin:true}):null)
 previewQueue=job.then(()=>{},()=>{})
 try{
 item.handle=await job
 if(!current()){disposeDiePreview(item);return}
 if(!item.handle)throw Error("3D dice disabled on this client")
 // A preview handle is returned even if the preset failed to create a mesh.
 for(let attempt=0;attempt<2;attempt++){
 if(attempt)await item.handle.update?.(type,{global:{system:"standard"},[type]:{system:"standard"}})
 for(let i=0;i<18;i++){
 if(!current())return
 if(hasDiePixels(mount.querySelector("canvas"))){
 el.classList.add("ready")
 return
 }
 await new Promise(resolve=>setTimeout(resolve,65))
 }
 }
 throw Error("No rendered frame")
 }catch(error){
 disposeDiePreview(item)
 if(!current())return
 console.warn(ID,"Dice So Nice preview",type,error)
 try{
 const src=await api.renderDieImage?.(type,{}, {size:144})
 if(src&&current()){
 const img=new Image()
 img.alt=""
 img.src=src
 await img.decode()
 if(!current())return
 const sample=document.createElement("canvas")
 sample.width=sample.height=32
 sample.getContext("2d").drawImage(img,0,0,32,32)
 if(hasDiePixels(sample)){
 mount.replaceChildren(img)
 el.classList.add("ready","still")
 el.title="Static Dice So Nice preview"
 return
 }
 }
 }catch(error){console.warn(ID,"Dice So Nice image",type,error)}
 if(current())el.classList.add("unavailable")
 }
}
function syncDiePreviews(){
 const api=diceProvider()
 const slots=api&&!host.hidden&&popup==="dice"&&diceView==="live"?Array.from(host.querySelectorAll("[data-dsn-die]")):[]
 for(const [el,item] of diePreviews){
 if(slots.includes(el)&&el.dataset.dsnDie===item.type&&item.api===api)continue
 diePreviews.delete(el)
 disposeDiePreview(item)
 el.classList.remove("ready","still","unavailable")
 el.replaceChildren()
 }
 for(const el of slots){
 if(diePreviews.has(el))continue
 const item={api,type:el.dataset.dsnDie}
 diePreviews.set(el,item)
 void loadDiePreview(el,item)
 }
}

function dieArt(n){
 const polys={
 4:["50,4 96,82 50,97 4,82","50,4 50,67 4,82","50,4 96,82 50,67","4,82 50,67 96,82"],
 6:["50,4 92,24 92,75 50,96 8,75 8,24","8,24 50,4 92,24 50,44","50,44 92,24 92,75 50,96","8,24 50,44 50,96 8,75"],
 8:["50,3 92,39 83,73 50,97 17,73 8,39","50,3 8,39 17,73","50,3 83,73 92,39","50,3 17,73 83,73","17,73 83,73 50,97"],
 10:["50,3 95,39 85,68 50,97 15,68 5,39","5,39 50,3 27,57 15,68","50,3 95,39 85,68 73,57","50,3 27,57 50,70 73,57","27,57 50,70 50,97 15,68","73,57 85,68 50,97 50,70"],
 12:["50,2 82,13 97,46 86,78 50,97 14,78 3,46 18,13","18,13 50,2 82,13 50,23","3,46 18,13 50,23 23,43 14,78","50,23 82,13 97,46 86,78 77,43","23,43 50,23 77,43 67,73 33,73","14,78 33,73 67,73 86,78 50,97"],
 20:["50,2 92,25 95,72 50,98 5,72 8,25","8,25 50,2 50,19","50,2 92,25 50,19","8,25 50,19 21,69","50,19 92,25 79,69","50,19 21,69 79,69","21,69 79,69 50,98","5,72 21,69 50,98","79,69 95,72 50,98"]
 }
 const pos={4:[35,53],6:[30,62],8:[50,52],10:[50,48],12:[50,51],20:[50,54]}[n]||[50,50]
 const shape=polys[n]||["50,3 90,26 90,74 50,97 10,74 10,26","50,12 82,31 82,69 50,88 18,69 18,31"]
 return '<svg class="usi-poly" viewBox="0 0 100 100" aria-hidden="true">'+shape.map((points,i)=>'<polygon points="'+points+'" fill="'+["#161415","#88704c","#37302a","#524436","#302b29","#51412e","#28201d","#433626","#332920"][i]+'"/>').join("")+'<text x="'+pos[0]+'" y="'+pos[1]+'" text-anchor="middle" dominant-baseline="central">'+n+'</text></svg>'
}
function dicePanel(){
 const faces=[...diceFaces,...Object.keys(dice).map(Number).filter(n=>!diceFaces.includes(n))]
 const api=diceProvider()
 const live=!!api&&diceView==="live"
 const views=api?'<div class="usi-die-tabs">'+btn("diceView:art","Illustrated","Show illustrated dice",live?"":"on")+btn("diceView:live","Dice So Nice · 3D","Show your 3D dice",live?"on":"")+'</div>':""
 const tiles=faces.map(n=>{
 const preview=live&&diceFaces.includes(n)?'<span data-dsn-die="d'+n+'"></span>':""
 return '<div class="usi-poly-cell'+(dice[n]?" chosen":"")+'">'+btn("die:"+n,preview+dieArt(n),"Add d"+n+" · Right-click to remove")+'<label>'+btn("lessDie:"+n,"−","Remove d"+n)+'<input type="number" aria-label="d'+n+' count" data-die="'+n+'" min="0" max="999" value="'+(dice[n]||0)+'">'+btn("die:"+n,"+","Add d"+n)+'</label></div>'
 }).join("")
 return views+'<div class="dice-list" data-scroll="dice-types">'+tiles+'</div>'+'<div class="dusk-row"><select data-extra-die aria-label="Other dice"><option value="">Other dice</option>'+Array.from({length:17},(_,i)=>i+4).filter(n=>!diceFaces.includes(n)).map(n=>'<option value="'+n+'">d'+n+'</option>').join("")+'</select><div class="bonus-step">Modifier '+btn("bonus:-1","−","Decrease modifier")+'<input aria-label="Modifier" type="number" data-die="bonus" value="'+bonus+'">'+btn("bonus:1","+","Increase modifier")+'</div></div><output>'+esc(formula()||"Choose dice")+'</output><div class="dusk-row dice-actions">'+btn("clearDice","Reset")+btn("rollDice",glyph("dice")+" Roll","Roll in chat","on")+'</div>'
}

async function rollDice(){
 const f=formula()
 if(!f)return warn("Choose at least one die.")
 const R=globalThis.Roll??foundry.dice.Roll,C=globalThis.ChatMessage??foundry.documents.ChatMessage
 const state=p,combo={dice:{...dice},bonus}
 const speaker=actor?C.getSpeaker({actor}):C.getSpeaker()
 const roll=await new R(f).evaluate()
 const posted=await roll.toMessage({speaker})
 if(state!==p||!posted)return
 if(p)p.lastRoll=combo
 if(formula()!==f)return
 dice={};bonus=0
 if(popup!=="dice")return
 popup=""
}
function page(){return enabled("pages")&&p.pages?.[p.pageIndex]}
function pageSections(){
 return ["Actions","Abilities","Spells","Items"].map(name=>({name,width:5,slots:{}}))
}
function splitPage(q){
 if(!q||q.parts.length!==1||p.locked)return
 const source=q.parts[0],parts=pageSections()
 const width=Math.max(4,source.width)
 if(source.name!=="Favorites")parts[0].name=source.name
 let start=0
 for(const [i,part] of parts.entries()){
 part.width=Math.floor(width/4)+(i<width%4?1:0)
 for(const [pos,key] of Object.entries(source.slots)){
 const [r,c]=pos.split(",").map(Number)
 if(c>=start&&(i===3||c<start+part.width))part.slots[r+","+(c-start)]=key
 }
 start+=part.width
 }
 q.parts=parts
 q.sectioned=true
}
function pageBar(){
 const pages=p.pages||[]
 return '<div class="dusk-row">'+btn("showPage:-1","Main","",""+(!page()?"on":""))+btn("addPage","+ Page")+'</div>'+pages.map((q,i)=>'<div class="dusk-row">'+btn("showPage:"+i,esc(q.name),"",page()===q?"on":"")+btn("namePage:"+i,"Rename")+btn("deletePage:"+i,"×","Delete page")+'</div>').join("")+(page()?'<h3>Sections</h3>'+page().parts.map((q,i)=>'<div class="dusk-row">'+btn("namePart:"+i,esc(q.name),"Rename section")+btn("partLess:"+i,"−","Narrow")+btn("partMore:"+i,"+","Widen")+btn("deletePart:"+i,"×","Remove section")+'</div>').join("")+btn("addPart","+ Section"):"")
}
async function pageCommand(op,v){
 const i=+v,q=page(),part=q?.parts[i]
 p.pages??=[]
 if(op==="showPage"){p.pageIndex=i;popup="";return}
 if(p.locked)return warn("Unlock the HUD to edit pages.")

 if(op==="addPage"){
 const name=await askDusk("Page name","Page "+(p.pages.length+1))
 if(name){p.pageIndex=p.pages.push({name,sectioned:true,parts:pageSections()})-1}
 }else if(op==="addPart"&&q){
 const name=await askDusk("Section name","Section "+(q.parts.length+1))
 if(name)q.parts.push({name,width:1,slots:{}})
 }else if(op==="namePage"||op==="namePart"){
 const obj=op==="namePart"?part:p.pages[i]
 if(obj)obj.name=await askDusk("New name",obj.name)||obj.name
 }else if(op==="deletePage"&&p.pages[i]&&await askDusk("Delete this page and its shortcuts?")){
 p.pages.splice(i,1);p.pageIndex=p.pages.indexOf(q)
 }else if(op==="deletePart"&&part&&await askDusk("Delete this section and its shortcuts?")){
 q.parts.splice(i,1);q.sectioned=true
 }else if(part&&(op==="partMore"||op==="partLess"))resizeSection("custom"+i,op==="partMore"?1:-1)
}
function widthControls(k,w){
 if(p.locked)return ""
 const cmd=delta=>k==="gear"?(delta>0?"gearMore":"gearLess"):"size:"+k+":"+delta
 const less=btn(cmd(-1),"−","Remove a column","column-step")
 return (w>1?less:less.replace("<button ","<button disabled "))+btn(cmd(1),"+","Add a column","column-step")
}
function resizeSection(k,delta){
 if(p.locked||![-1,1].includes(delta))return
 if(k.startsWith("custom")){
 const part=page()?.parts[Number(k.slice(6))]
 if(part){part.width=Math.max(1,part.width+delta);part.fixed=true;if(delta>0&&part===page().parts.at(-1))revealGear=true}
 }else if(Object.hasOwn(names,k)){
 p.autoWidth=false
 p.width[k]=Math.max(1,p.width[k]+delta)
 p.manualWidths??={};p.manualWidths[k]=p.width[k]
 if(delta>0&&sections.at(-1)===k)revealGear=true
 }
}
function layoutPanel(){
 if(tab==="macros"){
 const head='<div class="layout-head"><strong>Macros</strong>'+btn("settings",glyph("settings")+" HUD layout","HUD layout","layout-control")+'</div>'
 const library=Object.values(cards).filter(c=>c.kind==="macro"&&match(c.label)&&facetMatch("macros",c.x)).sort((a,b)=>a.label.localeCompare(b.label))
 return head+'<div class="macro-tools">'+search()+facetButton("macros",Object.values(cards).filter(c=>c.kind==="macro").map(c=>c.x))+btn("newMacro","Create macro")+btn("macro","All Actions macro")+'</div><p class="layout-hint">'+(p.locked?"Unlock the HUD to place macros.":"Drag to any HUD slot or click a macro, then an empty slot. Shift + right-click removes a shortcut.")+'</p><div class="macro-grid" data-scroll="macros">'+(library.map(c=>cell(c,"",true)).join("")||'<p>No matching macros.</p>')+'</div>'
 }
 const control=(key,label,title,disabled=false,extra="")=>btn(key,label,title,"layout-control "+extra).replace("<button ","<button "+(disabled?"disabled ":""))
 const stepper=(key,name,n)=>'<div class="layout-stepper">'+control(key+":-1","−","Decrease "+name,p.locked||n<=1)+"<b>"+n+"</b>"+control(key+":1","+","Increase "+name,p.locked||key==="rows"&&n>=6)+"</div>"
 const q=page()
 const rows=q?q.parts.map((part,i)=>{const key="custom"+i;return '<div class="layout-line"><span class="page-label">'+esc(part.name)+'</span>'+stepper("size:"+key,"columns",part.width)+control("autoColumns:"+key,"Auto","Fit available space",p.locked,"auto-columns"+(part.fixed?"":" on"))+"</div>"}).join(""):Object.entries(names).filter(([k])=>sectionEnabled(k)).map(([k,label])=>{
 const on=!p.hide.includes(k),auto=!p.manualWidths?.[k]
 const hint=k==="spell"&&!groups.length?"No spellcasting entries":on?"Hide "+label:"Show "+label
 const toggle=btn("hide:"+k,'<i></i>'+glyph(buttonArt["open:"+k])+'<span>'+label+'</span>',hint,"section-choice"+(on?" visible":"")).replace("<button ",'<button aria-pressed="'+on+'" ')
 return '<div class="layout-line">'+toggle+stepper("size:"+k,label+" columns",p.width[k])+control("autoColumns:"+k,"Default","Restore five columns",p.locked,"auto-columns"+(auto?" on":"")).replace("<button ",'<button aria-pressed="'+auto+'" ')+'</div>'
 }).join("")
 return '<div class="layout-head"><strong>'+glyph("settings")+' HUD layout</strong>'+prototypeButton()+btn("scale","Scale","Interface scale")+refundButton()+(enabled("macros")?btn("tab:macros","Macros","Browse macros"):"")+btn("close","×","Close","layout-close")+'</div>'+
 (q?.parts.length===1&&!p.locked?btn("splitPage","Split into four sections","Keep shortcuts and add three draggable dividers"):"")+
 '<div class="layout-labels"><span>'+(q?esc(q.name):'Main sections')+'</span><span>Columns</span><span>Width</span></div><div class="section-grid" data-scroll="layout-sections">'+rows+'</div>'+
 '<div class="layout-foot"><span>Rows</span>'+stepper("rows","rows",p.rows)+control("lock",glyph(p.locked?"lock":"unlock")+(p.locked?" Unlock":" Lock"),p.locked?"Unlock layout":"Lock layout",false,"layout-lock"+(p.locked?" on":""))+btn("reset",glyph("undo")+" Reset","Reset HUD grid")+'</div>'
}
function positionLayout(){
 const editor=host.querySelector(".hud-settings")
 if(!editor)return
 const dock=host.querySelector(".dock")
 if(!dock)return
 const top=Math.min(dock.getBoundingClientRect().top,dock.querySelector(".action-shelf")?.getBoundingClientRect().top??Infinity,dock.querySelector(".usi-quick")?.getBoundingClientRect().top??Infinity)
 editor.style.bottom=Math.ceil(innerHeight-top+12)+"px"
 editor.style.maxHeight=Math.max(150,(top-24)/(+host.style.getPropertyValue("--usi-sheet")||1))+"px"
}
let placingMacro=""
function placeMacro(place,key,source){
 if(p.locked||cards[key]?.kind!=="macro")return
 const [k,pos]=place.split("/"),m=slotMap(k)
 if(m?.[pos]&&!cards[m[pos]])delete m[pos]
 if(!m)return
 const [src,at]=(source||"").split("/")
 const from=src&&slotMap(src)
 if(from&&from[at]===key){
 if(m[pos]){
 from[at]=m[pos]
 if(!src.startsWith("custom")&&cards[m[pos]]?.kind!=="macro"){
 p.moves??={};p.moves[m[pos]]=src
 }
 }else delete from[at]
 }else if(m[pos])return warn("Choose an empty slot.")
 if(!k.startsWith("custom"))p.autoWidth=false
 keepPlacement(k);keepPlacement(src)
 m[pos]=key;popup=placingMacro=""
}
function pageHotkey(e){
 if(!enabled("pages")||!enabled("hud"))return
 if(e.target.closest?.(".dusk-reading,.usi-filters"))return
 if(!e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!actor||!p||host.hidden||busy||drag||closeQuestion)return
 if(e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox]'))return
 const digit=/^(?:Digit|Numpad)([0-9])$/.exec(e.code)?.[1]
 if(!digit)return
 const i=(Number(digit)||10)-2
 if(i>=0&&!p.pages?.[i])return
 e.preventDefault();e.stopImmediatePropagation()
 if(e.repeat)return
 p.pageIndex=i;popup=""
 save();refresh()
}
function gridCells(k,map,width){
 const rows=Math.max(p.rows,...Object.keys(map).map(pos=>Number(pos.split(",")[0])+1))
 const positions=Array.from({length:rows*width},(_,i)=>Math.floor(i/width)+","+i%width)
 // Keep saved coordinates intact when a section narrows.
 const overflow=Object.keys(map).filter(pos=>+pos.split(",")[1]>=width)
 // Display extra columns in blocks below the first rows, preserving drag targets.
 const blocks=new Map()
 for(const pos of overflow){
 const [r,c]=pos.split(",").map(Number),block=Math.floor(c/width)
 blocks.set(block,Math.max(blocks.get(block)||0,r+1))
 }
 for(const block of [...blocks.keys()].sort((a,b)=>a-b)){
 for(let r=0;r<blocks.get(block);r++)for(let c=0;c<width;c++)positions.push(r+","+(block*width+c))
 }
 return positions.map(pos=>cell(!enabled("macros")&&cards[map[pos]]?.kind==="macro"?null:cards[map[pos]],'data-place="'+k+'/'+pos+'"')).join("")
}
function fitPageColumns(q){
 const main=host.querySelector('.hud-center main'),grids=main?.querySelector(".grids")
 const auto=q.parts.filter(part=>!part.fixed)
 if(!main?.clientWidth||!auto.length||!grids)return
 const cell=grids.querySelector(".cells .slot")
 if(!cell?.offsetWidth)return
 const pitch=parseFloat(getComputedStyle(cell).width)+parseFloat(getComputedStyle(cell.parentElement).columnGap)
 if(!Number.isFinite(pitch)||pitch<=0)return
 const scale=main.getBoundingClientRect().width/main.offsetWidth
 const unused=main.clientWidth-grids.getBoundingClientRect().width/scale
 const budget=Math.max(auto.length,auto.reduce((n,part)=>n+part.width,0)+Math.floor((unused+.05)/pitch))
 let changed=false
 auto.forEach((part,i)=>{
 const width=Math.floor(budget/auto.length)+(i<budget%auto.length?1:0)
 if(width!==part.width){part.width=width;changed=true}
 })
 if(changed){
 grids.innerHTML=customGrid(q)
 const editor=host.querySelector(".hud-settings .section-grid")
 if(editor){const tmp=document.createElement("template");tmp.innerHTML=layoutPanel();editor.innerHTML=tmp.content.querySelector(".section-grid").innerHTML}
 }
}
function customGrid(q){
 return q.parts.map((part,i)=>{
 const cols=part.width,cells=gridCells("custom"+i,part.slots,cols)
 const grip=i===q.parts.length-1?"":p.locked?'<i class="section-divider" aria-hidden="true"></i>':'<i data-grip="'+i+'" data-tip="Drag to resize sections">⋮</i>'
 return '<section style="--w:'+part.width+'"><header>'+btn("namePart:"+i,esc(part.name),part.name+" · Rename section")+widthControls('custom'+i,part.width)+'</header><div class="cells" data-scroll="page-'+p.pageIndex+'-'+i+'" style="grid-template-columns:repeat('+cols+',var(--sz))">'+cells+'</div></section>'+grip
 }).join("")+btn("addPart",glyph("plus"),"Add section","add-section")
}
function slotMap(k){
 return k.startsWith("custom")?page()?.parts[Number(k.slice(6))]?.slots:p.slots[k]
}
function putShortcut(place,key,source){
 if(p.locked||!cards[key])return
 if(cards[key].kind==="macro")return placeMacro(place,key,source)
 const [k,pos]=place.split("/"),m=slotMap(k)
 if(m?.[pos]&&!cards[m[pos]])delete m[pos]
 if(!m)return
 if(k.startsWith("custom")){
 if(source?.startsWith("custom")){
 const [origin,at]=source.split("/"),other=slotMap(origin)
 if(other?.[at]===key){if(m[pos])other[at]=m[pos];else delete other[at]}
 }
 m[pos]=key
 }else{
 if(m[pos])return
 for(const map of Object.values(p.slots))for(const at in map)if(map[at]===key)delete map[at]
 restoreShortcut(key)
 p.autoWidth=false;p.moves??={};p.moves[key]=k;m[pos]=key;keepPlacement(k)
 }
 popup=""
}
function shortcutPicker(){
 const opts=Object.values(cards).filter(c=>targetSlot.startsWith("custom")||c.kind==="macro"||c.kind==="gear"||p.hiddenCards?.includes(c.key)||c.kind==="basic"&&!p.pinnedActions.includes(c.key))
 return '<input data-find-shortcut placeholder="Search shortcuts" aria-label="Search shortcuts">'+facetButton("shortcuts",opts.map(c=>c.x))+'<div class="dusk-palette">'+opts.filter(c=>facetMatch("shortcuts",c.x)).map(c=>btn("placeCard:"+c.key,img(c.icon?{img:c.icon}:c.x)+esc(c.label),c.label)).join("")+'</div>'
}
function gmMenu(){
 const tools=[["actors","user","Actors","F2"],["scenes","flag","Scenes","F3"],["items","bag","Items","F4"],["tokens","settings","Token Studio","Alt+Shift+T"],["maps","scroll","Map Studio",""]]
 return '<div class="usi-gm-menu"><header>GM Tools'+btn("gm:close","×","Close")+'</header>'+tools.filter(([key])=>enabled(["maps","tokens"].includes(key)?"studio":"directories")).map(([key,icon,label,shortcut])=>btn("gm:"+key,glyph(icon)+label+'<small>'+shortcut+'</small>',label)).join("")+'</div>'
}
function gmLauncher(){
 if(!hasGMMenu())return ""
 return '<div class="usi-gm-idle">'+btn("gm:menu",glyph("crown")+" GM","GM Tools")+(popup==="gm"?gmMenu():"")+'</div>'
}
function prepareGM(){
 clearTip()
 if(tab)open("")
 popup=""
 if(picker)picker.hidden=true
 releaseInterface()
 host?.classList.remove("dusk-raised")
 refresh()
}
function hudPopup(){
 if(popup==="gm")return game.user.isGM?gmMenu():""
 if(!popup)return ""
 const title={dice:"Dice",pages:"HUD pages",toggles:"Combat options",pick:/^(gear|custom[0-9]+)\//.test(targetSlot)?"Choose shortcut":"Choose macro",macros:"Macros"}[popup]
 const body=popup==="dice"?dicePanel():popup==="pages"?pageBar():popup==="pick"?shortcutPicker():popup==="toggles"?togglePanel():btn("tab:macros","Browse macros")+btn("newMacro","Create macro")+btn("macro","Create All Actions macro")
 return '<div class="hud-popup" data-popup="'+esc(popup)+'"><div class="dusk-row"><strong>'+title+'</strong>'+(popup==="dice"&&p?.lastRoll?btn("lastDice","Last"):"")+refundButton()+btn("popup:close","×","Close")+'</div>'+body+'</div>'
}
async function newMacro(){
 const M=globalThis.Macro??foundry.documents.Macro
 const name=await askDusk("Macro name","New macro")
 if(!name)return
 const doc=await M.create({name,type:"chat",command:"",img:macroIcon},{renderSheet:false})
 if(doc){popup="";if(tab==="macros")open("");await doc.sheet.render({force:true})}
}
function pageControls(){
 if(!enabled("pages"))return ""
 const n=p.pages?.length||0
 const arrow=(delta,label,title)=>btn("cycle:"+delta,label,title).replace("<button ",n?"<button ":"<button disabled ")
 return '<span class="page-switch">'+btn("popup:pages",glyph("book")+'<span>'+esc(page()?.name||"Main")+'</span>',"HUD pages · "+(page()?.name||"Main"),"page-control")+'<span>'+arrow(-1,"▲","Previous HUD page")+arrow(1,"▼","Next HUD page")+'</span></span>'
}
const techniques={
 "intimidating-strike":{cost:2,melee:true,hint:"Melee only. If the hit deals damage, apply frightened 1 or frightened 2 on a critical hit."},
 "snagging-strike":{cost:1,hint:"Keep one hand free. On a hit, apply off-guard until your next turn or until the target leaves hand reach."}
}
function moveSlug(x){
 if(!x||!["feat","action"].includes(x.type)||x.suppressed)return null
 const slug=x.sourceId?.endsWith(".lkcM4V3VDAtjlR9P")?"intimidating-strike":x.slug||slugOf(x)
 return Object.hasOwn(techniques,slug)?slug:null
}
function queuedMove(a){
 const id=journal(a).nextMove
 return id?a.items.find(x=>x.id===id&&moveSlug(x)):null
}
function chooseMove(x){
 if(!moveSlug(x)||!actor.isOwner)return
 const j=journal(actor)
 if(j.nextMove===x.id){delete j.nextMove;return}
 if(game.combat?.started&&!myRecord())return warn("Select a technique on your turn.")
 j.nextMove=x.id;popup=""
}
function traitModes(a){
 const result=[]
 for(const s of a.system.actions||[]){
 const w=s.item,t=w?.system?.traits?.toggles
 if(!t?.update||s.ready===false)continue
 if(w.traits?.has?.("double-barrel")&&w.isRanged&&!w.isThrown)result.push({item:w,trait:"double-barrel",on:t.doubleBarrel.selected,label:"Double Barrel"})
 for(const damage of t.versatile?.options||[]){
 if(damage===w.system.damage?.damageType)continue
 result.push({item:w,trait:"versatile",damage,on:t.versatile.selected===damage,label:"Versatile · "+damage})
 }
 }
 for(const x of a.items){
 if(!["feat","action"].includes(x.type)||!x.system?.traits?.value?.includes?.("mindshift"))continue
 const t=x.system.traits.toggles
 if(t?.update&&t.mindshift)result.push({item:x,trait:"mindshift",on:t.mindshift.selected,label:"Mindshift"})
 }
 return result
}
async function toggleTrait(i){
 const a=actor,m=traitModes(a)[i]
 if(!m||!a.isOwner)return
 const {trait,item,damage,on}=m
 const toggles=item.system.traits.toggles
 const old=damage?toggles.versatile.selected:on
 const value=damage?(on?null:damage):!on
 const j=journal(a),before=counters(a)
 if(await toggles.update({trait,selected:value})===false)return
 remember(a,j,m.label,before,async()=>{
 const live=traitModes(a).find(row=>row.item.id===item.id&&row.trait===trait&&row.damage===damage)
 if(!live||live.on===on)return false
 return (await live.item.system.traits.toggles.update({trait,selected:old}))!==false
 })
}
function rollToggles(a){
 return Object.values(a.synthetics?.toggles||{}).flatMap(d=>Object.values(d)).filter(t=>t?.option)
}
const isStance=x=>["feat","action"].includes(x?.type)&&x.system?.traits?.value?.includes?.("stance")&&x.system.actionType?.value!=="passive"
function stances(a){return a.items.filter(isStance)}
const stanceFlags=x=>x.flags?.[ID]??x.flags?.[LEGACY_ID]
function stanceEffects(a){
 const refs=stances(a).map(x=>x.system.selfEffect?.uuid).filter(Boolean)
 return a.items.filter(x=>x.type==="effect"&&!x.isExpired&&(stanceFlags(x)?.stance||slugOf(x)?.startsWith("stance-")||refs.includes(x.sourceId)))
}
function currentStance(a,x){
 return stanceEffects(a).find(e=>stanceFlags(e)?.stance===x.id||e.sourceId&&e.sourceId===x.system.selfEffect?.uuid||slugOf(e)==="stance-"+slugOf(x))
}
function toggleButton(){
 if(!enabled("toggles"))return ""
 const s=stances(actor),t=rollToggles(actor),e=stanceEffects(actor)
 const traits=traitModes(actor),move=queuedMove(actor)
 if(!s.length&&!t.length&&!e.length&&!traits.length&&!actor.items.some(moveSlug))return ""
 const active=e.length+t.filter(x=>x.checked).length+traits.filter(x=>x.on).length+(move?1:0)
 return btn("popup:toggles",(move?glyph("sword"):e[0]?.img?img(e[0]):glyph("shield"))+(active?" "+active:""),["Combat options",...(move?[move.name+" · next Strike"]:[]),...e.map(x=>x.name),...t.filter(x=>x.checked).map(x=>loc(x.label)||x.option)].join("\n"),active?"stance-control on":"stance-control")
}
function togglePanel(){
 const t=rollToggles(actor),s=stances(actor)
 const effects=stanceEffects(actor)
 const label=k=>esc(loc(k)||k)
 const move=queuedMove(actor),traits=traitModes(actor),moves=actor.items.filter(moveSlug)
 const mode=(key,title,on,hint)=>btn(key,'<span>'+esc(title)+'</span><i aria-hidden="true"></i>',hint,"mode switch"+(on?" on":"")).replace("<button ",'<button aria-pressed="'+!!on+'" ')
 return (moves.length?"<h3>Next Strike</h3>"+moves.map(x=>{
 const rule=techniques[moveSlug(x)]
 return mode("technique:"+x.id,x.name+" · "+rule.cost+" AP",move===x,rule.hint)
 }).join(""):"")+
 (traits.length?"<h3>Weapon & ability traits</h3>"+traits.map((m,i)=>mode("traitMode:"+i,m.item.name+" · "+m.label,m.on,m.label)).join(""):"")+
 (s.length||effects.length?"<h3>Stances</h3>":"")+effects.map(x=>btn("dismiss:"+x.id,img(x)+"Dismiss "+esc(x.name),"Dismiss stance","mode on")).join("")+
 s.filter(x=>!currentStance(actor,x)).map(x=>btn("stance:"+x.id,img(x)+esc(x.name),"Enter stance","mode")).join("")+
 (t.length?"<h3>Roll options</h3>":"")+t.map((x,i)=>{
 const b=mode("option:"+i,loc(x.label)||x.option,x.checked,x.option)
 const select=x.suboptions?.length?'<select aria-label="Mode" data-option="'+i+'" '+(!x.enabled?"disabled":"")+'>'+x.suboptions.map(o=>'<option value="'+esc(o.value)+'" '+(o.selected?"selected":"")+'>'+label(o.label)+'</option>').join("")+'</select>':""
 return '<div class="dusk-row">'+(!x.enabled||x.alwaysActive?b.replace("<button ","<button disabled "):b)+select+'</div>'
 }).join("")
}
async function setOption(i,choice=null){
 const a=actor,t=rollToggles(a)[i]
 if(!a.isOwner||!t?.enabled||t.alwaysActive&&!choice)return
 const prev=t.suboptions?.find(o=>o.selected)?.value??null
 const set=(on,sub)=>a.toggleRollOption(t.domain,t.option,t.itemId??null,on,sub)
 const j=journal(a),before=counters(a)
 const oldChecked=t.checked,enabled=choice?oldChecked:!oldChecked
 if(await set(enabled,choice??prev)===null)return
 remember(a,j,t.label||t.option,before,async()=>{
 const live=rollToggles(a).find(x=>x.itemId===t.itemId&&x.option===t.option&&x.domain===t.domain)
 if(!live||live.checked!==enabled)return false
 return (await set(oldChecked,prev))!==null
 })
}
async function findStanceEffect(x){
 const uuid=x.system.selfEffect?.uuid
 if(uuid){
 const doc=await fromUuid(uuid).catch(()=>null)
 if(doc?.type==="effect")return doc
 }
 const pack=game.packs.get("pf2e.feat-effects")
 if(!pack)return
 const index=await pack.getIndex({fields:["system.slug"]})
 const hit=index.find(i=>slugOf(i)==="stance-"+slugOf(x)||i.name===x.system.selfEffect?.name)
 if(hit)return pack.getDocument(hit._id)
}
async function stanceAction(x,dismiss=false){
 const a=actor,c=game.combat,j=journal(a),before=counters(a)
 if(!x||!a.isOwner)return
 const old=stanceEffects(a)
 const active=dismiss?old.find(e=>e.id===x.id):currentStance(a,x)
 if(!active&&!isStance(x))return
 if(!active&&x.system.frequency?.value===0)return warn("No uses remaining.")
 if(!c?.started||!myRecord())return warn("Use stances during your encounter turn.")
 if(a.hasCondition?.("unconscious")||a.hasCondition?.("dead"))return warn("You cannot use a stance while unconscious.")
 const last=a.getFlag(ID,"lastStance")??a.flags?.[LEGACY_ID]?.lastStance??null
 if(!active&&(last?.combat===c.id&&last.round===c.round||old.some(e=>stanceFlags(e)?.encounter===c.id&&stanceFlags(e)?.round===c.round)))return warn("Wait one round before entering another stance.")
 const replace=active?[active]:old
 const cost=active?1:price({kind:"feat",x})
 if(!Number.isInteger(cost)||j.ap+cost>3)return warn("Check remaining actions on the sheet.")
 let source
 if(!active){
 const effect=await findStanceEffect(x)
 if(!effect){warn("No linked effect. Resolve the stance on the PF2e sheet.");return x.toMessage?.()}
 source=effect.toObject()
 delete source._id
 source.flags??={}
 source.flags[ID]={stance:x.id,encounter:c.id,round:c.round}
 source._stats??={};source._stats.compendiumSource=effect.uuid
 }
 const requirement=slugOf(x)==="arcane-cascade"?"Your most recent action this turn must be Cast a Spell or Spellstrike.":x.system.requirements?.value||"Confirm the stance requirements are met."
 if(!await askDusk((active?"Dismiss ":"Enter ")+x.name+" ("+cost+" action)?"+(active?"":"\n"+requirement+(old.length?"\nReplace "+old.map(e=>e.name).join(", ")+"?":""))))return
 if(actor!==a||journal(a)!==j||!myRecord())return
 const prior=replace.map(e=>e.toObject())
 const [created]=source?await a.createEmbeddedDocuments("Item",[source]):[]
 if(source&&!created)return
 if(actor!==a||journal(a)!==j||!myRecord()){if(created)await created.delete();return}
 try{
 if(replace.length)await a.deleteEmbeddedDocuments("Item",replace.map(e=>e.id).filter(id=>a.items.has(id)))
 if(created)await a.setFlag(ID,"lastStance",{combat:c.id,round:c.round})
 }catch(err){
 if(created&&a.items.has(created.id))await created.delete()
 const missing=prior.filter(e=>!a.items.has(e._id))
 if(missing.length)await a.createEmbeddedDocuments("Item",missing,{keepId:true})
 throw err
 }
 pay(j,cost)
 remember(a,j,x.name,before,async()=>{
 if(created&&!a.items.has(created.id)||prior.some(e=>a.items.has(e._id)))return false
 if(created)await created.delete()
 if(prior.length)await a.createEmbeddedDocuments("Item",prior,{keepId:true})
 if(created){if(last)await a.setFlag(ID,"lastStance",last);else await a.unsetFlag(ID,"lastStance")}
 return true
 })
 popup=""
}
async function clearStances(a,encounter){
 if(!enabled("stances"))return
 if(!a?.isOwner||game.users?.activeGM&&game.users.activeGM.id!==game.user.id)return
 const ids=a.items.filter(x=>x.type==="effect"&&stanceFlags(x)?.stance&&(!encounter||stanceFlags(x).encounter===encounter)).map(x=>x.id)
 if(ids.length)await a.deleteEmbeddedDocuments("Item",ids)
}
function hudLaunchers(){
 const dice=enabled("dice")?btn("popup:dice",glyph("dice")+" Dice","Roll dice"):""
 const gm=hasGMMenu()?btn("gm:menu","GM","GM Tools"):""
 return dice&&gm?'<div class="usi-gm-dice">'+dice+gm+'</div>':dice+gm
}
function hud(){
 displayCounters()
 const q=page(),single=q?.parts[0]
 if(q&&!q.sectioned&&q.parts.length===1&&single.name==="Favorites"&&!single.fixed&&!Object.keys(single.slots).length)splitPage(q)
 const remaining=actor.type==="familiar"?famRemaining(actor):pendingCount(outstanding(buildPlan(actor)))
 let grids=page()?customGrid(page()):sections.map((k,i)=>{
 const w=p.width[k],cols=w,cells=gridCells(k,p.slots[k],w)
 return `<section style="--w:${w}"><header>${btn("open:"+k,names[k],k==="feat"?"Browse strikes and abilities":k==="basic"?"Browse actions · Use + or − to customize the HUD":"Open "+names[k])}${widthControls(k,w)}</header><div class="cells" data-scroll="${k}" style="grid-template-columns:repeat(${cols},var(--sz))">${cells}</div></section><i data-grip="${i}" data-tip="${i===sections.length-1?"Last section width":"Drag to resize sections"}">⋮</i>`
 }).join("")
 return `<div class="dock${!page()&&p.autoWidth?" auto-width":""}" style="--rows:${p.rows}">${heroPanel(remaining)}${actionShelf()}
 <div class="hud-center"><main data-scroll="${page()?"strip-"+p.pageIndex:"hud-strip"}"><div class="grids">${grids}</div></main><div class="resources">${heroNavigation(remaining)}<div class="hud-tools">${toggleButton()}${prototypeButton()}${enabled("macros")?btn("popup:macros",glyph("macro"),"Create macro"):""}${btn("native","↗","PF2e sheet")}${refundButton()}${layoutLock()}${btn("settings","⚙","Sections and layout")}</div></div></div>
 <div class="end">${hudLaunchers()}${turnButtons()}${btn("toggle","Hide","Restore with the button below or Alt+D")}</div>${hudPopup()}</div>`
}

const match=s=>String(s).toLowerCase().includes(query.toLowerCase())
const browseStates=new Map(),browseSources=new Map()
let mountedFilters=null
let filtersCollapsed=false
function resetBrowsers(){
 filtersCollapsed=false
 closeReader();languagePicks.clear()
 mountedFilters=null
 browseStates.clear();browseSources.clear()
 globalThis.document?.querySelector?.("dialog.usi-filters")?.close?.()
}
const elementTopics=["air","earth","fire","water","metal","wood","cold","electricity","acid","sonic","force","poison","vitality","void","mental","spirit"]
const saveTopics=["fortitude","reflex","will"]
function topicFacets(x){
 const r=searchRecord(x)
 if(r.facets)return r.facets
 const body=topicBody(r)
 const tags=new Set([...r.title.tags,...r.meta.tags,...body.tags])
 const explicit=x.system?.defense?.save?.statistic
 const saves=saveTopics.filter(k=>explicit===k||body.tags.has(k))
 const elements=elementTopics.filter(k=>tags.has(k))
 const effects=[...tags].filter(t=>!elementTopics.includes(t)&&!saveTopics.includes(t))
 return r.facets={effects,elements,saves}
}
const facetKeys=["saves","elements","effects","traits","category","skills","rarity","source","tradition","action","training","attribute"]
const facetTitles={saves:"Saving Throws",elements:"Elements & Damage",effects:"Effects & Keywords",traits:"Traits",category:"Categories",skills:"Skills",rarity:"Rarities",source:"Sources",tradition:"Traditions",action:"Action cost",training:"Proficiency",attribute:"Attributes"}
function browserRecord(x){
 const s=x?.system??{},feat=x?.type==="feat",magic=x?.type==="spell"
 const cats={ancestry:"Ancestry feat",class:"Class feat",skill:"Skill feat",general:"General feat",bonus:"Bonus feat",classfeature:"Class feature",ancestryfeature:"Ancestry feature"}
 const category=feat?(cats[s.category]||ruleName(s.category)||"Feat"):ruleName(x?.type||x?.kind||"Action")
 const prereq=(s.prerequisites?.value||[]).map(r=>r.value??r).join(" ").toLowerCase()
 const skillSet=new Set(traitList(s.trainedSkills?.value).map(ruleName))
 for(const [short,name] of Object.entries(skillNames)){
 const key=name.toLowerCase(),localized=actor?.skills?.[key]?.label||actor?.skills?.[short]?.label
 if(prereq.includes(key)||localized&&prereq.includes(localized.toLowerCase())||s.traits?.value?.includes(key)||s.skill===key)skillSet.add(name)
 }
 const cost=s.actionType?.value==="action"?s.actions?.value:s.actionType?.value??s.time?.value
 const source=s.publication?.title||s.source?.value||x?.packTitle
 const val=x?.filterLevel??(magic&&baseSpellRank(x)===0?0:s.level?.value??(feat?1:null))
 return {...((feat||magic)&&enabled("topics")?topicFacets(x):{effects:[],elements:[],saves:[]}),traits:traitList(s.traits?.value),category:[category],skills:[...skillSet],rarity:[s.traits?.rarity||(["feat","spell","ancestry","class","background","heritage","weapon","armor","equipment","consumable"].includes(x?.type)?"common":"")],source:[source],tradition:traitList(s.traits?.traditions??s.traditions),action:[cost!=null?(/^\d$/.test(String(cost))?cost+" action"+(+cost===1?"":"s"):String(cost)):""],training:[x?.training],attribute:[x?.attribute],level:val==null?null:Number(val)}
}
function testRecord(r,state){
 if(!state)return true
 if(state.low!=null&&(r.level==null||r.level<state.low||r.level>state.high))return false
 if(state.exclude?.some(t=>r.traits.includes(t)))return false
 return facetKeys.every(key=>{
 const want=state[key]
 if(!want?.length)return true
 return key==="traits"&&state.all?want.every(t=>r[key].includes(t)):want.some(t=>r[key].includes(t))
 })
}
function facetMatch(key,x){
 const state=browseStates.get(key)
 return !state||testRecord(browserRecord(x),state)
}
function facetButton(key,docs,mode=""){
 browseSources.set(key,{docs,mode})
 if(!["advance","skills","shortcuts","bag"].includes(key))return ""
 const state=browseStates.get(key)
 const count=state?[...facetKeys,"exclude"].reduce((n,k)=>n+(state[k]?.length||0),state.low==null?0:1):0
 if(key!=="shortcuts"&&key!=="bag")return btn("toggleRail:"+key,"Filters"+(count?" · "+count:""),"Show or hide filters","filter-btn rail-toggle")
 return btn("filters:"+key,"Filters"+(count?" · "+count:""),"Filter results","filter-btn"+(count?" on":""))+(count?btn("clearFilters:"+key,"×","Clear filters","filter-clear"):"")
}
function commitFilters(key,state,live=false){
 if(!live)mountedFilters=null
 if(state&&(state.low!=null||[...facetKeys,"exclude"].some(k=>state[k]?.length)))browseStates.set(key,state);else browseStates.delete(key)
 if(key==="advance"){advPage=0;selected=""}
 const main=host.querySelector?.(".adv>section>main")
 if(main)main.scrollTop=0
 refresh()
}
function filterRail(key){
 return '<div class="rail usi-filters" data-filter-rail="'+key+'"></div>'
}
function mountFilterRail(){
 mountFilters();mountReader();syncRailButton();if(tab==="bag")fitBagGrid();mountJournal()
}
function syncRailButton(){
 const control=host?.querySelector?.(".rail-toggle")
 if(!control)return
 const shown=!reader&&!filtersCollapsed
 control.setAttribute("aria-expanded",String(shown))
 control.closest(".adv").classList.toggle("filters-collapsed",filtersCollapsed)
}
function mountFilters(){
 const rail=host.querySelector?.("[data-filter-rail]")
 if(!rail)return
 const key=rail.dataset.filterRail,source=browseSources.get(key)
 if(!source)return emptyRail(rail)
 const stamp=[key,sub,taskKey,level,entry,includeUnmet,classArchetypes,source.mode,source.docs.length].join("/")
 if(mountedFilters?.stamp===stamp&&mountedFilters.docs.every((x,i)=>x===source.docs[i]||(key==="skills"&&JSON.stringify(browserRecord(x))===JSON.stringify(browserRecord(source.docs[i]))))){
 const previous=mountedFilters.rail
 if(rail!==previous)rail.replaceWith(previous);return
 }
 showFilters(key,rail)
 mountedFilters={stamp,rail,docs:source.docs}
}
function showFilters(key,rail=null){
 const source=browseSources.get(key)
 if(!source)return
 const records=source.docs.filter(Boolean).map(browserRecord)
 const state=structuredClone(browseStates.get(key)||{})
 const dialog=rail||document.createElement("dialog")
 if(!rail)dialog.className="usi-filters"
 dialog.setAttribute("aria-label","Filters")
 const options={},label=(k,v)=>k==="source"?v:ruleName(v)
 let body=""
 for(const k of facetKeys){
 const fixed=records.length&&enabled("topics")&&["feats","spells"].includes(source.mode)?k==="saves"?saveTopics:k==="elements"?elementTopics:k==="effects"?["speed"]:[]:[]
 const vals=options[k]=[...new Set([...fixed,...records.flatMap(r=>r[k]),...state[k]||[],...(k==="traits"?state.exclude||[]:[])].filter(v=>typeof v==="string"&&v))].sort((a,b)=>label(k,a).localeCompare(label(k,b)))
 if(!vals.length)continue
 if(k==="effects"&&vals.includes("speed"))vals.unshift(...vals.splice(vals.indexOf("speed"),1))
 const list=vals.map((v,i)=>'<label'+(k==="rarity"?rarityAttr({rarity:v}):"")+'><input type="checkbox" data-field="'+k+'" value="'+i+'" '+(state[k]?.includes(v)?"checked":"")+'><span>'+esc(label(k,v))+'</span>'+(k==="traits"?'<button type="button" data-exclude="'+i+'" aria-label="Exclude '+esc(v)+'">⊘</button>':"")+'</label>').join("")
 const search=k==="traits"||k!=="elements"&&vals.length>8?'<input type="search" placeholder="Search '+facetTitles[k].toLowerCase()+'" aria-label="Search '+facetTitles[k]+'">':""
 const tags=k==="traits"?'<div class="filter-tags"></div><div class="trait-mode"><label><input type="radio" name="logic" value="any" '+(!state.all?"checked":"")+'>Any of above</label><label><input type="radio" name="logic" value="all" '+(state.all?"checked":"")+'>All of above</label></div>':""
 body+='<details data-group="'+k+'" '+((["elements","saves","effects"].includes(k)||(!["spells","feats"].includes(source.mode)||!enabled("topics"))&&(k==="traits"||k==="category")||state[k]?.length)?"open":"")+'><summary>'+facetTitles[k]+' <small></small></summary><button type="button" data-clear="'+k+'">Clear</button>'+tags+search+'<div class="filter-values">'+list+'</div></details>'
 }
 const levels=records.map(r=>r.level).filter(Number.isFinite)
 const feat=source.mode==="feats",max=feat?20:Math.min(30,Math.max(1,...levels)),min=feat?1:0
 const levelField=(id,v)=>'<select aria-label="'+id+'" data-bound="'+id+'">'+Array.from({length:max-min+1},(_,n)=>'<option '+(n+min===v?"selected":"")+'>'+(n+min)+'</option>').join("")+'</select>'
 if(!feat&&source.mode!=="spells"&&levels.length)body+='<details open><summary>'+(source.mode==="spells"?"Ranks":"Levels")+'</summary><div class="filter-bounds">'+levelField("From",feat?featMin:state.low??min)+' to '+levelField("To",feat?featMax||level:state.high??max)+'</div></details>'
 if(rail&&!body)return emptyRail(rail)
 if(rail)body+='<div class="journal-space">'+sideJournal()+'</div>'
 dialog.innerHTML='<header><strong>Filters</strong>'+(rail?"":'<button type="button" data-close aria-label="Close">×</button>')+'</header><main data-scroll="filters-'+key+'">'+(body||'<p>No filters available.</p>')+'</main><footer><button type="button" data-reset>Reset all</button></footer>'
 const find=s=>dialog.querySelector(s),all=s=>dialog.querySelectorAll(s)
 const low=find('[data-bound="From"]'),high=find('[data-bound="To"]')
 function update(live=false){
 for(const section of all("[data-group]")){
 const k=section.dataset.group,count=(state[k]?.length||0)+(k==="traits"?state.exclude?.length||0:0)
 section.querySelector("small").textContent=count?"("+count+")":""
 for(const input of section.querySelectorAll("[data-field]")){
 const value=options[k][input.value]
 input.checked=!!state[k]?.includes(value)
 input.parentElement.classList.toggle("excluded",k==="traits"&&!!state.exclude?.includes(value))
 }
 }
 if(find(".filter-tags"))find(".filter-tags").innerHTML=options.traits.map((v,i)=>state.traits?.includes(v)||state.exclude?.includes(v)?'<button type="button" data-remove="'+i+'" class="'+(state.exclude?.includes(v)?"excluded":"")+'">'+esc(label("traits",v))+' ×</button>':"").join("")
 if(!live)return
 if(!feat&&low&&(+low.value!==min||+high.value!==max)){state.low=+low.value;state.high=+high.value}
 else{delete state.low;delete state.high}
 commitFilters(key,structuredClone(state),true)
 }
 function trait(i,mode){
 const v=options.traits[i],active=state[mode]?.includes(v)
 for(const k of ["traits","exclude"])state[k]=(state[k]||[]).filter(t=>t!==v)
 if(mode&&!active)state[mode].push(v)
 }
 dialog.oninput=e=>{
 const x=e.target
 if(x.type!=="search")return
 const term=x.value.trim().toLowerCase(),tags=searchTerms(term).flatMap(t=>t.tags)
 for(const row of x.nextElementSibling.children){
 const label=row.querySelector("span")?.textContent?.toLowerCase()||""
 row.hidden=!label.includes(term)&&!tags.includes(label)
 }
 }
 dialog.onchange=e=>{
 const x=e.target,k=x.dataset.field
 if(k==="traits")trait(x.value,k)
 else if(k)state[k]=[...all('[data-field="'+k+'"]:checked')].map(b=>options[k][b.value])
 else if(x.name==="logic")state.all=x.value==="all"
 else if(x.type==="search")return
 else if(x.dataset.bound&&+low.value>+high.value){if(x===low)high.value=low.value;else low.value=high.value}
 update(true)
 }
 dialog.onclick=e=>{
 const b=e.target.closest("button");if(!b)return
 const d=b.dataset
 if("close" in d)return dialog.close()
 if("reset" in d){
 for(const k of Object.keys(state))delete state[k]
 if(feat){featMin=1;featMax=0}
 if(source.mode==="spells")setRanks()
 if(low){low.value=min;high.value=feat?level:max}
 for(const radio of all('input[name="logic"]'))radio.checked=radio.value==="any"
 for(const input of all('input[type="search"]')){input.value="";for(const row of input.nextElementSibling.children)row.hidden=false}
 update();commitFilters(key,null,true);return
 }
 if("clear" in d){state[d.clear]=[];if(d.clear==="traits")state.exclude=[]}
 if("remove" in d)trait(d.remove,null)
 if("exclude" in d)trait(d.exclude,"exclude")
 update(true)
 }
 if(rail){
 for(const type of ["click","change","input"])rail.addEventListener(type,e=>e.stopPropagation())
 update();return
 }
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog);update();dialog.showModal()
}
// Keep search local. Each line groups equivalent words. A trailing * marks a word stem.
const topicWords=new Map(),topicStems=new Map(),topicMemo=new Map()
for(const line of `
fire fires fiery flame flames flaming burning burn burns ignite ignites fireball wildfire огонь огн* плам* воспламен* пожар* горен* подж* сжиг* фаер* файер* фаир*
fireball fireballs фаербол* файербол* фаирбол* фаербал* файербал*
speed speeds speeding haste hastened quickened slowed slowing slow movement mobility swift faster скорост* быстрот* быстрей* быстрее быстроног* ускор* замедл* передвиж* перемещ* спид хаст* мобильн*
cold frost freezing frozen freeze ice icy холод* лед ледян* мороз* замороз*
electricity electric electrical lightning shock молни* электр* шок*
acid acidic corrosive кислот*
poison poisoned poisoning venom toxic яд яда ядом яду ядови* отрав* токсич*
sonic sound звук* звуков*
force силов*
mental psychic разум* менталь* психич*
spirit духовн*
vitality positive виталь* позитивн*
void negative пустот* негативн*
bleed bleeding blood кров*
damage damages damaging урон* дамаг*
persistent продолжительн* длительн*
healing heal heals healed cure restore restores recovery лечен* лечит* лекар* лечащ* исцел* хил* излеч* восстановлен*
medicine medical medicinal медиц* медик* врачев* медика*
battle combat боев* битв* батл баттл
fear afraid frightened frighten terror scare страх* испуг* напуг* ужас*
intimidation intimidate demoralize запуг* деморализ*
stealth stealthy sneak sneaking hide hidden скрыт* прят* краст* стелс
invisible invisibility невидим*
perception perceive seek восприяти* внимательн*
athletics athletic атлетик*
acrobatics acrobatic акробат*
arcana arcane аркан* магия
crafting craft ремесл* крафт*
deception deceive feint обман* финт*
diplomacy diplomatic дипломат*
nature природ*
occultism occult оккульт*
performance perform выступлен* исполнен*
religion религи*
society обществ*
survival выживан*
thievery steal воровств* краж*
reflex рефлекс*
fortitude стойкост*
will воля воли волю
lore знание знания знаний знаниям
divine божеств*
primal первобыт* природн*
attack attacks атак*
strike strikes striking удар*
weapon weapons оруж*
melee ближн*
ranged дальн*
shield shields щит*
armor armour armored брон* доспех*
defense defence protect protection защит*
resistance resistances resist сопротивл* резист*
immune immunity immunities иммун*
weakness weaknesses слабост* уязвим*
bonus bonuses бонус*
penalty penalties штраф*
reaction reactions реакц*
cantrip cantrips чары заговор*
focus focused фокус*
summon summoned summoning призыв*
teleport teleportation телепорт*
fly flying flight полет* полёт* летуч* летат* летающ*
swim swimming плаван* плыт*
climb climbing лазан* карабк*
jump jumping leap прыж* прыг*
stride strides шагать
grapple grabbed захват* схватить
prone ничком
stun stunned оглуш*
blind blinded blindness слеп* ослеп*
sickened тошнот*
paralyzed paralysis паралич* парализ*
illusion illusions иллюз*
light свет светом света светов*
darkness dark тьм* темнот*
water вода воду воде воды водой водян*
earth земля земл* камен*
metal металл* желез*
wood древес* дерев*
air воздух* воздушн*
wind ветер ветр*
cone конус*
burst взрыв*
line линия линии линию
aura аура ауры
area область области
undead нежит*
dragon dragons дракон*
animal animals звер* животн*
companion companions спутник* компаньон*
archetype archetypes архетип* архитип*
dedication посвящен*
`.trim().split("\n")){
 const keys=line.split(/ +/),topic=keys[0]
 for(let word of keys){
 const stem=word.endsWith("*"),map=stem?topicStems:topicWords
 if(stem)word=word.slice(0,-1)
 if(!map.has(word))map.set(word,[])
 map.get(word).push(topic)
 }
}
function topicsFor(word){
 if(topicMemo.has(word))return topicMemo.get(word)
 const tags=[...(topicWords.get(word)||[])]
 if(/[а-я]/.test(word))for(let i=2;i<=Math.min(word.length,20);i++){const list=topicStems.get(word.slice(0,i));if(list)tags.push(...list)}
 if(topicMemo.size>64000)topicMemo.clear()
 topicMemo.set(word,tags)
 return tags
}
function searchPlain(text){
 return String(text??"").toLowerCase().replace(/ё/g,"е").replace(/[^\p{L}\p{N}]+/gu," ").trim()
}
const searchRecords=new WeakMap()
let lastSearchText,lastSearchTerms
function searchTerms(text){
 if(text!==lastSearchText||!lastSearchTerms){
 lastSearchText=text
 lastSearchTerms=searchPlain(text).replace(/огнен[а-я]* шар[а-я]*(?= |$)/g,'fireball').split(" ").filter(Boolean).map(word=>({word,tags:topicsFor(word).includes('fireball')?['fireball']:topicsFor(word)}))
 }
 return lastSearchTerms
}
function buildSearchPart(value){
 const plain=searchPlain(value).replace(/огнен[а-я]* шар[а-я]*(?= |$)/g,"огненный шар fireball"),tags=new Set()
 for(const word of plain.split(" "))for(const tag of topicsFor(word))tags.add(tag)
 return {plain:" "+plain,tags}
}
function searchRecord(doc){
 const s=doc.system??{},desc=s.description?.value??"",saved=searchRecords.get(doc)
 const name=[doc.name,s.slug,doc.flags?.babele?.originalName].join(" ")
 const metadata=[...traitList(s.traits?.value),...traitList(s.traits?.traditions??s.traditions),...traitList(s.prerequisites?.value),...traitList(s.trainedSkills?.value),s.category,s.actionType?.value,s.time?.value,s.area?.type,s.defense?.save?.statistic,s.damage?.damageType,...Object.values(s.damage??{}).map(v=>v?.type)].join(" ")
 if(saved&&saved.name===name&&saved.metadata===metadata&&saved.desc===desc)return saved
 const record={name,metadata,desc,names:[doc.name,s.slug,doc.flags?.babele?.originalName].filter(Boolean).map(searchPlain),title:buildSearchPart(name),meta:buildSearchPart(metadata)}
 searchRecords.set(doc,record)
 return record
}
function matchesTopic(part,word,tags){
 if(tags.some(tag=>part.tags.has(tag)))return true
 return !tags.length&&word.length>=3&&part.plain.includes(" "+word)
}
// Lower scores mean a closer match. Preserve the existing level and upgrade order on ties.
function topicBody(r){
 if(r.body)return r.body
 const text=String(r.desc).replace(/<[^>]*>|@UUID\[[^\]]*\]|&[a-z]+;/gi," ")
 const body=buildSearchPart(text)
 // Do not mistake the English auxiliary verb for a Will save.
 if(!/\bWill\b|\bwill (?:save|saving throw|dc)\b|@Check\[will|\bwill\|/u.test(text)&&!/(?:спасброс[а-я]*|кс) вол[ияю]|вол[ияю] (?:против|для|с кс)/iu.test(text))body.tags.delete("will")
 return r.body=body
}
function topicScore(doc,extra="",text=query){
 if(!enabled("search"))return searchPlain([doc?.name,extra].join(" ")).includes(searchPlain(text))?0:Infinity
 if(!text.trim())return 0
 if(!doc||typeof doc!=="object")return searchPlain(extra).includes(searchPlain(text))?1:Infinity
 const terms=searchTerms(text)
 if(!terms.length)return Infinity
 const r=searchRecord(doc),label=extra?searchPlain(extra):""
 if(r.names.includes(searchPlain(text)))return 0
 let score=1
 for(const {word,tags} of terms){
 if((word!=="fire"&&r.title.plain.includes(word))||matchesTopic(r.title,word,tags))continue
 if(matchesTopic(r.meta,word,tags)||label.includes(word)){score=Math.max(score,2);continue}
 if(!tags.length&&word.length<3)return Infinity
 if(!matchesTopic(topicBody(r),word,tags))return Infinity
 score=3
 }
 return score
}
function topicMatch(doc,extra="",text=query){
 return Number.isFinite(topicScore(doc,extra,text))
}

const topicSearch=()=>!enabled("search")?search():`<input data-search aria-label="Search by name, trait, effect or prerequisite" title="Try fire, speed or medicine. Combine words to narrow results." placeholder="Name, trait or effect…" value="${esc(query)}">`
const search=()=>`<input data-search placeholder="Search by name…" value="${esc(query)}">`
const list=(o,prefix,active)=>Object.entries(o).map(([k,v])=>btn(prefix+":"+k,esc(v),"",k===active?"on":"")).join("")
function ruleName(v){
 if(typeof v!=="string")return ""
 const key=v.trim(),local=globalThis.game?.i18n?.localize
 if(key.startsWith("PF2E.")&&local)return loc(key)
 return (skillNames[key]||key).replace(/[-_]/g," ").replace(/^./,c=>c.toUpperCase())
}
// Resolve numeric PF2e rule values against the character viewing the document.
// Do not roll dice, coerce unknown references to zero or execute arbitrary expressions.
function ruleAmount(value,doc,card){
 const pc=doc?.actor??actor
 const read=path=>{
 const [scope,...parts]=path.split(".")
 const root=scope==="actor"?pc:scope==="item"?doc:scope==="spell"?card?.x||doc:null
 if(!root)return
 let node=root
 for(const key of parts){
 if(!/^[a-zA-Z0-9_-]+$/.test(key)||["constructor","__proto__","prototype"].includes(key))return
 node=node?.[key]
 }
 return node
 }
 if(Array.isArray(value?.brackets)){
 const [scope,...key]=(value.field||"actor|level").split("|")
 const level=key.length?read([scope,...key].join(".")):read("actor."+scope)
 if(!Number.isFinite(level))return null
 value=value.brackets.find(b=>level>=(b.start??0)&&level<=(b.end??Infinity))?.value
 }
 if(Number.isFinite(value))return value
 if(typeof value!=="string"||!value.trim()||value.length>400)return null
 try{
 const formula=value.trim().replace(/@([\w]+(?:\.[\w]+(?:-[a-zA-Z_][\w]*)*)*)/g,(_,path)=>{
 const v=read(path)
 return Number.isFinite(v)?"("+v+")":"?"
 })
 if(/^[+-]?\d+(\.\d+)?$/.test(formula))return Number(formula)
 if(!/^[\d\s.,()+*/%-]+$/.test(formula.replace(/\b(?:floor|ceil|round|trunc|abs|min|max|clamp)(?=\s*\()/g,""))||/\/[/*]|\*\//.test(formula))return null
 const total=(globalThis.foundry?.dice?.Roll??globalThis.Roll)?.safeEval(formula)
 return Number.isFinite(total)?total:null
 }catch{return null}
}
function ruleRequirement(test){
 if(typeof test==="string"){
 const labels={"self:armored":"wearing armor","self:shield:raised":"shield raised","self:unarmored":"unarmored","self:flat-footed":"off-guard"}
 return labels[test]||test.replace(/^self:/,"").replace(/[:-]/g," ").replace(/@[\w.-]+/g,"value")
 }
 if(!test||typeof test!=="object")return String(test)
 return Object.entries(test).map(([op,arg])=>{
 const parts=[arg].flat().map(ruleRequirement)
 if(op==="not")return arg==="self:armored"?"Unarmored":arg==="self:shield:raised"?"Shield lowered":"Not "+parts.join(" or ")
 if(op==="and"||op==="or")return parts.join(" "+op+" ")
 if(op==="nor")return "Neither "+parts.join(" nor ")
 const cmp={gte:"≥",gt:">",lt:"<",lte:"≤",eq:"="}[op]
 return cmp?parts.join(" "+cmp+" "):ruleName(op)+" ("+parts.join(", ")+")"
 }).join(" · ")
}

function effectSummary(doc,card,compact=false){
 const sys=doc?.system||{},rows=[],checks=new Set(),current=[]
 const row=(name,value,note="",rank=null)=>{if(value!==""&&value!=null)rows.push([name,value,note,rank])}
 const list=v=>Array.isArray(v)?v:v==null?[]:[v]
 const names=v=>list(v).map(ruleName).filter(Boolean).join(", ")
 const num=v=>typeof v==="number"||typeof v==="string"&&/^[+-]?\d+(\.\d+)?$/.test(v)
 const amount=v=>num(v)?sign(Number(v)):typeof v==="string"?v:"Variable"
 const ability=(b,negative=false)=>{
 const options=list(b?.value)
 if(!options.length)return
 const chosen=b.selected||(options.length===1?options[0]:"")
 row(negative?"Flaw":"Boost",chosen?(negative?"−1 ":"+1 ")+chosen.toUpperCase():options.length===6?"Free boost":"Choose "+options.join(" / ").toUpperCase())
 }
 if(doc?.type==="ancestry"){
 row("Hit points",sys.hp)
 if(num(sys.speed))row("Speed",sys.speed+" ft")
 if(sys.vision&&sys.vision!=="normal")row("Vision",names(sys.vision))
 if(sys.size)row("Size",({med:"Medium",sm:"Small",lg:"Large",grg:"Gargantuan"})[sys.size]||names(sys.size))
 }
 if(Array.isArray(sys.alternateAncestryBoosts)){
 for(let i=0;i<2;i++)row("Boost",sys.alternateAncestryBoosts[i]?"+1 "+sys.alternateAncestryBoosts[i].toUpperCase():"Free boost")
 }else{
 for(const b of Object.values(sys.boosts||{}))ability(b)
 for(const b of Object.values(sys.flaws||{}))ability(b,true)
 }
 for(const v of sys.voluntary?.flaws||[])row("Voluntary flaw","−1 "+v.toUpperCase())
 if(sys.voluntary?.boost)row("Voluntary boost","+1 "+sys.voluntary.boost.toUpperCase())
 if(doc?.type==="class"){
 if(num(sys.hp))row("HP per level",sys.hp+" + CON")
 if(sys.keyAbility?.value?.length)row("Key boost",sys.keyAbility.selected?"+1 "+sys.keyAbility.selected.toUpperCase():sys.keyAbility.value.join(" / ").toUpperCase())
 if(num(sys.trainedSkills?.additional))row("Extra skills",sys.trainedSkills.additional+" + INT")
 }
 for(const k of list(sys.trainedSkills?.value)){row("Trained",names(k),"",1);checks.add(k)}
 for(const k of list(sys.trainedSkills?.lore))row("Trained lore",names(k),"",1)
 if(doc?.type==="armor"||doc?.type==="shield")row("AC",num(sys.acBonus)?amount(sys.acBonus):null,doc.type==="shield"?"When raised":"When worn")
 if(doc?.type==="weapon"&&sys.damage?.die)row("Damage",(sys.damage.dice||1)+sys.damage.die+" "+names(sys.damage.damageType))
 const condition=ruleRequirement
 for(const rule of list(sys.rules)){
 if(!rule||rule.ignored)continue
 const targets=list(rule.selector),target=names(targets)||names(rule.label)||"Modifier"
 const note=[rule.type&&["FlatModifier","DamageDice"].includes(rule.key)?names(rule.type):"",rule.predicate?.length?"When "+rule.predicate.map(condition).join(", "):"",rule.disabledIf?"Disabled if "+condition(rule.disabledIf):""].filter(Boolean).join(" · ")
 const v=ruleAmount(rule.value,doc,card)
 switch(rule.key){
 case "FlatModifier":row(target,amount(v)+(num(v)&&targets.some(k=>typeof k==="string"&&/(^|-)speed$/.test(k))?" ft":""),note);targets.forEach(k=>checks.add(k));break
 case "Sense":row("Sense",names(rule.selector||rule.type)+(num(rule.range)?" · "+rule.range+" ft":""),note);break
 case "Resistance":case "Weakness":case "Immunity":row(rule.key,names(rule.type)+(rule.key==="Immunity"?"":" "+(num(v)?v:"Variable")), [note,rule.exceptions?.length?"Except "+names(rule.exceptions):""].filter(Boolean).join(" · "));break
 case "BaseSpeed":row(names(rule.selector||"land")+" speed",num(v)?v+" ft":amount(v),note);break
 case "DamageDice":if(rule.dieSize)row(target,"+"+(ruleAmount(rule.diceNumber??1,doc,card)??"?")+rule.dieSize+" "+names(rule.damageType),note);break
 case "ActiveEffectLike":{
 const m=/^system\.skills\.([^.]+)\.rank$/.exec(rule.path||"")
 if(m&&num(v)&&["override","upgrade"].includes(rule.mode)){row(names(m[1]),proficiencyRanks[v],note,Number(v));checks.add(m[1])}
 else if(rule.mode==="add"&&num(v))row(rule.path?.replace(/^system\./,"").replaceAll("."," · "),amount(v),note)
 break}
 }
 }
 for(const m of String(sys.description?.value||"").matchAll(/@Check\[(?:type:)?([\w-]+)/g))checks.add(m[1])
 for(const key of list(sys.traits?.value))if(actor?.skills?.[key])checks.add(key)
 const seen=new Set()
 function statistic(stat,label){
 if(!stat||seen.has(stat))return
 seen.add(stat)
 const check=stat.check||stat,total=check.mod??stat.totalModifier??stat.mod
 const mods=list(check.modifiers??stat.modifiers).filter(m=>m&&m.enabled!==false&&!m.ignored&&num(m.modifier)&&Number(m.modifier)!==0)
 if(!num(total)&&!mods.length)return
 const parts=mods.map(m=>{
 const origin=m.source&&actor?.items?.find?.(i=>i.uuid===m.source||i.sourceId===m.source||i.id===m.source)
 const baseLabel=m.type==="ability"?({str:"Strength",dex:"Dexterity",con:"Constitution",int:"Intelligence",wis:"Wisdom",cha:"Charisma"})[m.ability||m.slug]:m.type==="proficiency"?proficiencyRanks[stat.rank]:null
 const label=baseLabel||m.label||names(m.slug||m.type)
 return [origin?.name,label].filter((v,i,a)=>v&&a.indexOf(v)===i).join(" · ")+" "+amount(m.modifier)
 })
 current.push([label,num(total)?amount(total):"Modifiers",parts.join("  ·  "),stat.rank])
 }
 for(const k of checks){
 if(typeof k!=="string")continue
 const key=skillNames[k]?.toLowerCase()||k
 const stat=actor?.skills?.[key]||actor?.saves?.[key]||(key==="perception"?actor?.perception:null)
 if(stat)statistic(stat,stat.lore?stat.label:names(k))
 }
 if(card?.s)statistic(card.s,"Strike")
 if(doc?.type==="spell"&&doc.spellcasting?.statistic)statistic(doc.spellcasting.statistic,"Spell attack")
 if(compact)return rows.slice(0,3).map(([k,v,n])=>k+" "+v+(n?" · "+n:"")).join("\n")
 const block=(title,lines)=>lines.length?'<div class="dusk-effects"><h4>'+title+'</h4>'+lines.map(([k,v,n,rank])=>'<div'+(Number.isInteger(rank)&&proficiencyRanks[rank]?' class="usi-rank-'+rank+'"':"")+'><span>'+esc(k)+'</span><b>'+descriptionRollText(String(v))+'</b>'+(n?'<small>'+descriptionRollText(String(n))+'</small>':"")+'</div>').join("")+'</div>':""
 return block("Bonuses &amp; effects",rows)+block("Current character · before situational rolls",current)
}
function conditionChip(uuid,caption,level=""){
 const match=uuid.match(/^Compendium\.pf2e\.conditionitems\.(?:Item\.)?([\w-]+)$/i)
 if(!match)return esc(caption||referenceName(uuid))
 const id=match[1],key="Compendium.pf2e.conditionitems.Item."+id
 const entry=game.packs?.get?.("pf2e.conditionitems")?.index?.get?.(id)
 const title=caption?.trim()||entry?.name||referenceName(key)
 const name=title+(level&&!/\d$/.test(title)?" "+level:"")
 return '<button type="button" class="usi-condition-link" data-usi-condition="'+esc(key)+'" aria-label="'+esc(name)+'">'+glyph("conditionMark")+'<span>'+esc(name)+'</span></button>'
}
function conditionRollText(text){
 const pattern=/@(UUID|Compendium)\[((?:Compendium\.)?pf2e\.conditionitems\.(?:Item\.)?[\w-]+)\](?:\{([^{}]*)\})?(?:[ \u00a0]+(\d{1,2})(?![\w/+]))?/gi
 let html="",pos=0
 for(const m of text.matchAll(pattern)){
 const uuid=m[2].startsWith("Compendium.")?m[2]:"Compendium."+m[2]
 html+=descriptionRollText(text.slice(pos,m.index))+conditionChip(uuid,m[3],m[4])
 pos=m.index+m[0].length
 }
 return html+descriptionRollText(text.slice(pos))
}
async function inspectCondition(uuid){
 if(!/^Compendium\.pf2e\.conditionitems\.Item\.[\w-]+$/.test(uuid))return
 const condition=await fromUuid(uuid)
 if(condition?.type!=="condition"||!condition.sheet||condition.visible===false)return warn("Condition unavailable")
 return condition.sheet.render({force:true})
}

function descriptionRollText(text){
 const plain=t=>esc(readableText(t)).replace(/([+−-]\d+\b)/g,"<b>$1</b>")
 const tile=(kind,value,label)=>'<button type="button" class="usi-roll" data-roll-kind="'+kind+'" data-usi-roll="'+esc(value)+'">'+glyph("dice")+esc(label)+'</button>'
 const pattern=/@(Damage|Check)\[((?:[^\[\]]|\[[^\]]*\])*)\](?:\{([^{}]*)\})?|\[\[\/(?:r|roll)\s+([^\]]+)\]\](?:\{([^{}]*)\})?|\b(?:\d{1,3})?d\d{1,4}(?:\s*[+-]\s*(?:\d{1,3}d\d{1,4}|\d+))*\b|\b(?:DC\s+\d+\s+)?(?:Fortitude|Reflex|Will|Perception|Acrobatics|Arcana|Athletics|Crafting|Deception|Diplomacy|Intimidation|Medicine|Nature|Occultism|Performance|Religion|Society|Stealth|Survival|Thievery)\s+(?:saving throw|save|check)\b/gi
 let html="",pos=0
 for(const m of text.matchAll(pattern)){
  const [whole,kind,body,label,inline,caption]=m
  html+=plain(text.slice(pos,m.index));pos=m.index+whole.length
  if(kind?.toLowerCase()==="check"||!kind&&!inline&&!/^\d*d\d/i.test(whole)){
   const key=body?.match(/(?:^|\|)type:([\w-]+)/)?.[1]||body?.split("|")[0]||whole.replace(/^DC \d+\s+/i,"").split(" ")[0].toLowerCase()
   const dc=(body||whole).match(/\bdc[: ](\d+)/i)?.[1]
   if(!/^[a-z][a-z-]+$/i.test(key)){html+=plain(whole);continue}
   const title=label||(!body?whole:ruleName(key)+(dc?" DC "+dc:""))
   html+=tile("check",key+(dc?":"+dc:""),title)
   continue
  }
  const value=(body||inline||whole).split("|")[0]
  const formula=value.replace(/\[[^\]]*\]/g,"").replace(/\s/g,"").replace(/^d/i,"1d")
  const damage=value.match(/\[([a-z,-]+)\]/i)?.[1]
  if(/^[0-9dD()+*/. -]+$/.test(formula)&&/\dd\d/i.test(formula))html+=tile("dice",formula,(label||caption||formula)+(damage&&!label?" "+damage:""))
  else if(kind||inline)html+='<span class="usi-native-roll" data-source="'+esc(whole)+'">'+esc(label||caption||value)+'</span>'
  else html+=plain(whole)
 }
 return html+plain(text.slice(pos))
}
async function runDescriptionRoll(b,event){
 const a=actor
 if(!a)return
 const value=b.dataset.usiRoll
 if(b.dataset.rollKind==="check"){
  const [key,dc]=value.split(":")
  const stat=a.getStatistic?.(key)||a.skills?.[key]||a.saves?.[key]||a[key]
  const roll=stat?.roll?stat:stat?.check
  if(!roll?.roll)return warn("This check is unavailable.")
  return roll.roll({event,...(dc?{dc:{value:Number(dc)}}:{})})
 }
 if(!/^[0-9dD()+*/. -]{1,140}$/.test(value)||[...value.matchAll(/(\d+)d(\d+)/gi)].some(m=>+m[1]>999||+m[2]>10000))return warn("Invalid roll.")
 const R=globalThis.Roll??foundry.dice.Roll,C=globalThis.ChatMessage??foundry.documents.ChatMessage
 const roll=await new R(value,a.getRollData?.()||{}).evaluate()
 await roll.toMessage({speaker:C.getSpeaker({actor:a})})
}
function enrichRolls(root){
 const editor=globalThis.foundry?.applications?.ux?.TextEditor?.implementation
 if(!editor?.enrichHTML)return
 for(const node of root.querySelectorAll(".usi-native-roll:not([data-pending])")){
  node.dataset.pending="1"
  const source=node.dataset.source
  if(/[<>]/.test(source))continue
  Promise.resolve(editor.enrichHTML(esc(source),{async:true,rollData:actor?.getRollData?.()||{},relativeTo:actor})).then(html=>{
   if(node.isConnected&&html!==source&&html!==esc(source))node.innerHTML=html
  }).catch(()=>{})
 }
}
function descriptionClick(e){
 const condition=e.target.closest?.("button[data-usi-condition]")
 if(condition&&condition.closest("#dusk-root,.usi-action-info,.dusk-reading")){
 e.preventDefault();e.stopPropagation()
 inspectCondition(condition.dataset.usiCondition).catch(fail)
 return
 }
 const b=e.target.closest?.("button[data-usi-roll]")
 if(!b||!b.closest("#dusk-root,.usi-action-info"))return
 e.preventDefault();e.stopPropagation()
 runDescriptionRoll(b,e).catch(fail)
}
function positionChoicePrompt(app,element){
 if(tab!=="level"||!host||(!host.classList.contains("native-choice")&&!busy)||app.item?.actor&&app.item.actor!==actor)return
 const el=app.element?.nodeType?app.element:element?.closest?.(".application,.window-app")||element?.[0]
 if(!el||!/choice[- ]?set|choice[- ]?prompt|rules?-element-prompt|pick-?a-?thing/i.test([app.constructor.name,el.id,el.className,app.options?.id].join(" ")))return
 const target=host.querySelector(".adv > aside:last-child:not([hidden])")||host.querySelector(".adv>section")
 if(!target)return
 el.classList.add("usi-choice-panel")
 const r=target.getBoundingClientRect()
 const width=Math.min(innerWidth-16,Math.max(300,Math.min(430,r.width)))
 const height=Math.min(innerHeight-16,Math.max(240,r.height))
 const left=Math.max(8,Math.min(innerWidth-width-8,r.right-width)),top=Math.max(8,Math.min(innerHeight-height-8,r.top))
 el.style.maxHeight=height+"px"
 app.setPosition?.({left,top,width,height})
}
function descriptionHTML(doc,card){
 const template=document.createElement("template")
 template.innerHTML=doc?.system?.description?.value||""
 const highlights=[]
 const format=conditionRollText
 function safe(n){
 if(n.nodeType===3)return format(n.textContent)
 if(n.nodeType!==1)return ""
 const tag=n.localName
 if(tag==="a"&&n.dataset.uuid?.startsWith("Compendium.pf2e.conditionitems."))return conditionChip(n.dataset.uuid,n.textContent)
 if(["script","style","iframe","svg"].includes(tag))return ""
 if(tag==="br"||tag==="hr")return "<"+tag+">"
 if(tag==="p"&&n.childElementCount===0){
 const parts=n.textContent.trim().split(/(?<=[.!?])\s+(?=\p{Lu})/u)
 if(template.content.querySelectorAll("p").length===1&&parts.length>1&&/^(You (?:gain|have|are immune|receive|get) |\u0412\u044b (?:\u043f\u043e\u043b\u0443\u0447\u0430\u0435\u0442\u0435|\u043e\u0431\u043b\u0430\u0434\u0430\u0435\u0442\u0435|\u043d\u0435\u0432\u043e\u0441\u043f\u0440\u0438\u0438\u043c\u0447\u0438\u0432\u044b|\u0438\u043c\u0435\u0435\u0442\u0435) )/iu.test(parts.at(-1))&&!/\b(if|when|while|unless|until|during)\b|\u0435\u0441\u043b\u0438|\u043f\u043e\u043a\u0430|\u043a\u043e\u0433\u0434\u0430/iu.test(parts.slice(0,-1).join(" ")))highlights.push(parts.pop())
 const chunks=[]
 for(const sentence of parts){
 if(!chunks.length||chunks.at(-1).length+sentence.length>185)chunks.push(sentence)
 else chunks[chunks.length-1]+=" "+sentence
 }
 return chunks.map(v=>"<p>"+format(v)+"</p>").join("")
 }
 const inner=Array.from(n.childNodes,safe).join("")
 return ["p","b","strong","em","i","ul","ol","li","h2","h3","h4","table","tbody","thead","tr","td","th","blockquote"].includes(tag)?"<"+tag+">"+inner+"</"+tag+">":inner
 }
 const prose=Array.from(template.content.childNodes,safe).join("")
 return '<div class="dusk-copy">'+effectSummary(doc,card)+(highlights.length?'<div class="dusk-grant">'+highlights.map(format).join("<br>")+'</div>':"")+(prose||"No description available.")+'</div>'
}
function detail(c){
 if(!c)return sideJournal()
 let x=c.x,sys=x?.system||{}
 return `<h2>${esc(c.label)}</h2>${x?.img?img(x):""}<p>${esc([c.rank?"Rank "+c.rank:"",sys.time?.value,sys.range?.value,sys.area?.type,sys.defense?.save?.statistic].filter(Boolean).join(" · "))}</p>${descriptionHTML(x,c)}${c.off?esc(cardReason(c)):btn("use:"+c.key,c.kind==="spell"?"Cast":c.unready?"Equipment":c.s?"Strike · Auto":"Use","","on")}${x?.sheet&&c.kind!=="spell"?btn("doc:"+x.id,"Details"):""}${c.s&&!c.unready?c.s.variants.map((v,i)=>btn("attack:"+i,esc(v.label))).join("")+btn("damage","Damage")+btn("crit","Critical"):""}`
}
let rankLow=0,rankHigh=10
function setRanks(low=0,high=10){
 rankLow=low;rankHigh=high;studyRank=low===high?low:-1
}
function learnRank(plan,x){
 if(!plan||!x)return -1
 if(studyRank>=0)return plan.allowed(x,studyRank)?studyRank:-1
 const base=baseSpellRank(x)
 if(base<rankLow||base>rankHigh)return -1
 return plan.available.find(r=>r.n>=rankLow&&r.n<=rankHigh&&plan.allowed(x,r.n))?.n??-1
}
let studyRank=-1,studyAccess=false,studySchool=false
const canStudy=e=>!!e?.spells?.addSpell&&!e.isFocusPool&&!e.isRitual&&!e.isInnate&&!e.isItems&&(e.isPrepared||e.isSpontaneous)
const baseSpellRank=x=>x.isCantrip||traitList(x.system?.traits?.value).includes("cantrip")?0:Number(x.baseRank??x.system?.level?.value)
const rankName=n=>n?"Rank "+n:"Cantrips"
const spellID=x=>slugOf(x)||x.uuid
const classCasting={
 bard:["spontaneous","occult","cha",3],cleric:["prepared","divine","wis",3],
 druid:["prepared","primal","wis",3],wizard:["prepared","arcane","int",3],
 witch:["prepared","","int",3],sorcerer:["spontaneous","","cha",4],
 oracle:["spontaneous","divine","cha",4],psychic:["spontaneous","occult","",2],
 magus:["prepared","arcane","int",2],summoner:["spontaneous","","cha",2],
 animist:["prepared","divine","wis",2]
}
const magicLists=["arcane","divine","occult","primal"]
function classBooks(a){
 if(!a?.class||a.type!=="character"||!a.level)return []
 const cls=slugOf(a.class)
 if(!Object.hasOwn(classCasting,cls))return []
 const [mode,tradition,ability,base]=classCasting[cls],lv=Math.min(20,a.level)
 const title=a.class.name||ruleName(cls),source=a.class.system?.publication
 const bounded=["magus","summoner"].includes(cls),legacy=bounded&&(/Secrets of Magic/i.test(source?.title)||source?.remaster===false)
 const maxRank=Math.min(9,Math.ceil(lv/2))
 const school=cls==="wizard"&&a.items.find(x=>x.type==="feat"&&/^school-of-/.test(slugOf(x)||""))
 const curriculum=school&&slugOf(school)!=="school-of-unified-magical-theory"
 const cap=cls==="oracle"&&source?.remaster===false?3:base
 const slots=Array.from({length:11},(_,n)=>{
 if(!n)return cls==="psychic"?3:cls==="animist"?2:curriculum?6:5
 if(n===10)return !bounded&&cls!=="animist"&&lv>=19?1:0
 if(n>maxRank||legacy&&n<maxRank-1)return 0
 return cap-(lv===2*n-1?1:0)+(curriculum?1:0)
 })
 const stat=ability||(["cha","int"].includes(a.keyAttribute)?a.keyAttribute:a.system?.details?.keyability?.value)
 const notes={bard:"Muse spells are separate from regular choices.",cleric:"Divine font is separate from regular slots.",sorcerer:"Include bloodline gifts in your repertoire.",witch:"Choose the tradition granted by your patron.",summoner:"Choose your eidolon’s tradition.",psychic:"Psi cantrips are separate.",wizard:curriculum?"Includes curriculum slots.":"Check the arcane school on your sheet.",animist:"Apparition spells depend on attunement."}
 const list=[{cls,key:cls,title,mode,tradition,ability:stat,slots,note:notes[cls]||""}]
 if(cls==="cleric"){
 const font=a.items.find(x=>x.type==="feat"&&slugOf(x)==="divine-font")
 const spell=font?.flags?.system?.rulesSelections?.divineFont??font?.flags?.pf2e?.rulesSelections?.divineFont
 if(["heal","harm"].includes(spell)){
 list.push({cls,key:"divine-font",title:"Divine Font · "+ruleName(spell),mode,tradition,ability:stat,only:spell,slots:slots.map((_,n)=>n===maxRank?lv>=15?6:lv>=5?5:4:0),note:"Restricted to "+ruleName(spell)+"."})
 }
 }
 if(cls==="animist")list.push({cls,key:"apparition",title:"Apparition",mode:"spontaneous",tradition,ability:stat,slots:slots.map((v,n)=>!n?lv>=15?4:lv>=7?3:2:n===10?Number(lv>=19):v?1+Number(lv>=10&&n<=Math.ceil(lv/2)-2):0),note:"Use only spells granted by your apparitions."})
 return list
}
function bookMark(e){return e.flags?.[ID]?.classBook}
function existingBook(a,b){
 const docs=Array.from(a.itemTypes?.spellcastingEntry??a.spellcasting?.contents??(a===actor?entries:[]))
 return docs.find(e=>bookMark(e)?.key===b.key)||docs.find(e=>!bookMark(e)&&
 (b.key==="divine-font"?/divine font/i.test(e.name):!/divine font/i.test(e.name))&&
 (e.system?.prepared?.value|| (e.isPrepared?"prepared":e.isSpontaneous?"spontaneous":""))===b.mode&&
 (!b.tradition||b.tradition===(e.system?.tradition?.value||e.tradition))&&
 (!e.system?.proficiency?.slug||[b.cls,"base-spellcasting"].includes(e.system.proficiency.slug)))
}
function bookDelta(e,b){
 const change={},mark=bookMark(e)
 if(!mark)return change
 const applied=[...mark.slots]
 if(b.key==="divine-font"){
 const from=mark.slots.findIndex(n=>n>0),to=b.slots.findIndex(n=>n>0)
 if(from!==to&&from>0&&to>0){
 const old=e.system.slots["slot"+from],dest=e.system.slots["slot"+to]
 if(old.max!==mark.slots[from]||dest.max||old.max>b.slots[to])return {}
 return {["system.slots.slot"+from]:{prepared:[],max:0,value:0},["system.slots.slot"+to]:{prepared:old.prepared.map(x=>({id:x?.id??null,expended:!!x?.expended})),max:b.slots[to],value:b.slots[to]},["flags."+ID+".classBook.slots"]:b.slots}
 }
 }
 b.slots.forEach((value,n)=>{
 const k="slot"+n,old=e.system.slots[k],before=mark.slots[n]
 if(value===before||!old||old.max!==before)return
 if(value<before&&(old.prepared?.some(x=>x?.id)||before>0&&old.value<before&&b.mode==="spontaneous"))return
 change["system.slots."+k+".max"]=value
 change["system.slots."+k+".value"]=Math.min(value,Math.max(0,Number(old.value||0)+value-before))
 applied[n]=value
 })
 if(Object.keys(change).length)change["flags."+ID+".classBook.slots"]=applied
 return change
}
async function syncClassBooks(a){
 for(const b of classBooks(a)){
 const e=existingBook(a,b)
 if(!e||!bookMark(e))continue
 const delta=bookDelta(e,b)
 if(Object.keys(delta).length)await e.update(delta)
 }
}
function classBookPrompt(){
 if(!actor.isOwner)return ""
 return classBooks(actor).map(b=>{
 const e=existingBook(actor,b)
 if(e&&!Object.keys(bookDelta(e,b)).length)return ""
 const ranks=b.slots.map((v,n)=>v?"<span>"+rankName(n)+" <b>"+v+"</b></span>":"").join("")
 const title=esc(b.title)+" · "+ruleName(b.mode)+" · "+(b.tradition?ruleName(b.tradition):"Choose tradition")+" · "+(b.ability?.toUpperCase()||"Choose attribute")
 let controls=""
 for(const tradition of b.tradition?[b.tradition]:magicLists)for(const stat of b.ability?[b.ability]:["int","cha"]){
 const label=e?"Update spell slots":"Create spellbook"+(!b.tradition?" · "+ruleName(tradition):!b.ability?" · "+stat.toUpperCase():"")
 controls+=btn("createBook:"+b.key+":"+tradition+":"+stat,label,"","on")
 }
 return '<div class="study-info class-book"><strong>'+title+'</strong>'+spellDcBadge(e)+'<div class="study-ranks">'+ranks+'</div><small>'+esc((!e&&b.mode==="spontaneous"&&b.key!=="apparition"?b.slots.reduce((a,n)=>a+n,0)+" repertoire spells including cantrips. ":"")+b.note)+'</small><div>'+controls+'</div></div>'
 }).join("")
}
async function makeClassBook(a,v){
 const [key,tradition,stat]=v.split(":"),b=classBooks(a).find(x=>x.key===key)
 if(!b||!a.isOwner||!magicLists.includes(tradition)||b.tradition&&b.tradition!==tradition||!(b.ability?[b.ability]:["int","cha"]).includes(stat))return
 const existing=existingBook(a,b)
 if(existing){
 if(bookMark(existing))await syncClassBooks(a)
 entry=existing.id;open("book");return
 }
 const name=b.title+" · "+ruleName(tradition)
 const mode=b.mode
 const slots=Object.fromEntries(b.slots.map((max,n)=>["slot"+n,{max,value:max,prepared:[]}]))
 const system={ability:{value:stat},tradition:{value:tradition},prepared:{value:mode,flexible:false},proficiency:{slug:"",value:1},slots,showSlotlessLevels:{value:false}}
 const doc={name,type:"spellcastingEntry",system,flags:{[ID]:{classBook:{key,slots:b.slots,only:b.only||""}}}}
 const [created]=await a.createEmbeddedDocuments("Item",[doc])
 if(created&&actor===a){entry=created.id;open("book")}
}
function bardGift(e){
 if(!e||!actor.class||slugOf(actor.class)!=="bard"||existingBook(actor,classBooks(actor)[0])?.id!==e.id)return ""
 const gifts={maestro:"soothe",enigma:"sure-strike",polymath:"phantasmal-minion",trickster:"biting-words",warrior:"fear",zoophonia:"summon-animal"}
 for(const x of actor.items){
 if(x.type!=="feat")continue
 const key=slugOf(x)?.replace(/^muse-/,"").replace(/-muse$/,"")
 if(Object.hasOwn(gifts,key))return {slug:gifts[key],muse:x.name||ruleName(key)}
 if(x.system?.traits?.otherTags?.includes("bard-muse")){
 const ref=x.system.description?.value?.match(/@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\]/)?.[1]
 if(ref&&!/^[a-zA-Z0-9]{16}$/.test(ref))return {slug:slugOf({name:ref}),muse:x.name}
 }
 }
 return ""
}

function spellPlan(e){
 const tradition=e.tradition?.value||e.tradition||e.system?.tradition?.value
 const known=Array.from(e.spells?.contents||[])
 const spontaneous=e.isSpontaneous
 const ownRank=x=>baseSpellRank(x)===0?0:spontaneous?Number(x.system?.location?.heightenedLevel||x.rank||baseSpellRank(x)):baseSpellRank(x)
 const only=bookMark(e)?.only
 const source=spontaneous&&bardGift(e),gift=source?.slug||"",muse=source?.muse||"Muse"
 const bonus=x=>gift&&ownRank(x)===1&&spellID(x)===gift
 const needGift=!!gift&&!known.some(bonus)
 const ranks=[]
 for(let n=0;n<=10;n++){
 const q=groups.find(g=>g.e===e&&(n?Number(g.g.id)===n:g.can))
 const capacity=Number(e.system?.slots?.["slot"+n]?.max||q?.g.uses?.max||(q?.fixed?q.list.length:0))
 if(capacity>0)ranks.push({n,capacity,known:known.filter(x=>ownRank(x)===n&&!bonus(x)).length,empty:Math.max(0,capacity-(q?.list.filter(x=>!x.empty).length||0))})
 }
 const top=ranks.at(-1)?.n||0
 const cls=actor.class&&slugOf(actor.class)
 const main=entries.find(x=>canStudy(x)&&x.isPrepared&&x.system?.proficiency?.slug===cls)||entries.find(x=>canStudy(x)&&x.isPrepared)
 const school=cls==="wizard"&&e===main&&actor.items.find(x=>/^school-of-/.test(slugOf(x)||"")&&x.type==="feat")
 const unified=school&&slugOf(school)==="school-of-unified-magical-theory"
 const links=new Set(Array.from((school?.system?.description?.value||"").matchAll(/@UUID\[([^\]]+)\]/g),m=>m[1].split(".").pop()))
 const inSchool=x=>links.has((x.sourceId||x._stats?.compendiumSource||x.uuid||"").split(".").pop())||links.has(x._id)
 const bookClass=!spontaneous&&e===main&&["magus","wizard","witch"].includes(cls)
 const legacy=actor.class?.system?.publication?.remaster===false||actor.class?.system?.publication?.title==="Secrets of Magic"
 const cantrips=known.filter(x=>!ownRank(x)).length
 const initial=cls==="magus"&&legacy?4:5
 const schoolCount=school&&!unified&&top?top+1:unified?1:0
 const carry=actor.flags?.[ID]?.spellSurplus?.[e.id]
 const surplus=carry?.cls===cls&&carry.level<=actor.level?Number(carry.extra)||0:0
 const target=surplus+initial+2*Math.max(0,actor.level-1)+schoolCount+(cls==="witch"?1:0)
 const leftCan=Math.max(0,(cls==="magus"?8:10)-cantrips)
 const curriculum=[]
 if(school&&!unified&&links.size){
 for(let n=1;n<=top;n++){
 const need=n===1?2:1,have=known.filter(x=>ownRank(x)===n&&inSchool(x)).length
 if(have<need)curriculum.push({n,left:need-have})
 }
 }
 const leftRank=Math.max(0,target-known.length+cantrips,curriculum.reduce((sum,r)=>sum+r.left,0))
 const left=spontaneous?ranks.reduce((sum,r)=>sum+Math.max(0,r.capacity-r.known),0):bookClass?leftCan+leftRank:ranks.reduce((sum,r)=>sum+r.empty,0)
 const title=ruleName(tradition||"unknown")+" · "+(spontaneous?"Repertoire":bookClass?"Spellbook":"Prepared")+(school?" · "+school.name:"")
 const summary=needGift&&!left?"Muse spell required":(bookClass||spontaneous&&left?"≈ ":"")+left+(spontaneous||bookClass?" to learn":" to prepare")+(needGift?" + muse spell":"")
 const available=only?(known.some(x=>spellID(x)===only)?[]:[{n:1}]):ranks.filter(r=>!spontaneous||r.capacity>r.known||r.n===1&&needGift)
 const allowed=(x,n)=>{
 if(x.type!=="spell"||!tradition||!available.some(r=>r.n===n))return false
 const s=x.system||{},traits=traitList(s.traits?.value),base=baseSpellRank(x)
 if(x.isRitual||x.isFocusSpell||s.ritual||["focus","ritual"].some(t=>traits.includes(t)))return false
 if(only)return spellID(x)===only&&base===1
 if(spontaneous&&n===1&&needGift&&spellID(x)===gift)return base===1
 if(spontaneous&&ranks.some(r=>r.n===n&&r.known>=r.capacity))return false
 if(!traitList(s.traits?.traditions??s.traditions).includes(tradition))return false
 if(!studyAccess&&s.traits?.rarity&&s.traits.rarity!=="common")return false
 if(studySchool&&!inSchool(x))return false
 if(!Number.isInteger(base)||base<0||(!n)!==(!base)||base>n||!spontaneous&&base!==n)return false
 return !known.some(k=>spellID(k)===spellID(x)&&(!spontaneous||ownRank(k)===n))
 }
 return {muse,gift,needGift,left,surplus,cls,curriculum,ranks,available,allowed,title,summary,bookClass,spontaneous,school,links,unified,schoolCount,leftCan,leftRank,target,cantrips,known,top}
}
function studyBanner(plan,edit=false){
 const {title,summary,bookClass,spontaneous,ranks,available,school,links,unified,schoolCount,target,cantrips,known}=plan
 const counts=bookClass?("Cantrips "+cantrips+"/"+(slugOf(actor.class)==="magus"?8:10)+" · Ranked "+(known.length-cantrips)+"/"+target+" · +2 per level"):""
 const schoolNote=plan.curriculum.length?" · School links missing "+plan.curriculum.map(r=>"R"+r.n+" ×"+r.left).join(", "):""
 const note=plan.gift?plan.needGift?"":plan.muse+" · "+ruleName(plan.gift)+" · Learned (bonus)":plan.cls==="bard"&&spontaneous?"Choose the muse on your PF2e sheet. Its spell is extra.":bookClass?"Estimate includes spells from other sources. "+(school&&!unified?schoolCount+" curriculum spells included. Check the school list.":slugOf(actor.class)==="witch"?"Includes the patron spell.":""):spontaneous?"Based on spell slots. Bonus slots and granted spells can affect this estimate.":"Add spells to your list, then prepare them in empty slots."
 const giftName=plan.needGift&&catalog.find(i=>i.type==="spell"&&spellID(i)===plan.gift)?.name
 const required=plan.needGift?'<div class="muse-required">'+glyph("star")+'<div><strong>Required · '+esc(giftName||ruleName(plan.gift))+'</strong><span>Your '+esc(plan.muse)+' muse grants this extra rank 1 spell. It does not use a repertoire slot.</span></div>'+ (edit&&studyRank!==1?btn("studyRank:1","Show spell"):"")+'</div>':""
 return required+'<div class="study-info"><div class="usi-study-title"><strong>'+esc(title)+'</strong>'+spellDcBadge(entries.find(x=>x.id===spellTarget))+'<b class="usi-to-learn">'+esc(summary)+'</b></div><div>'+counts+'</div><small>'+esc(note+schoolNote)+'</small><div class="study-ranks">'+ranks.map(r=>{
 const label=rankName(r.n)+(spontaneous?" "+r.known+"/"+r.capacity:bookClass?" · "+r.known:" · "+r.empty+" empty")
 return edit&&available.includes(r)?btn("studyRank:"+r.n,label,"",(r.n===studyRank?"on ":"")+(plan.needGift&&r.n===1?"muse-rank":"")):"<span>"+label+"</span>"
 }).join("")+'</div>'+(edit?btn("studyAccess","Include restricted","Only with access or GM approval",studyAccess?"on":"")+(school&&!unified&&links.size?btn("studySchool","School links","Spells linked in the school description",studySchool?"on":""):"")+(school?btn("schoolInfo","View school"):""):"")+'</div>'
}

function canForget(e,x){
 return actor.isOwner&&x?.type==="spell"&&!!x.id&&actor.items.get(x.id)?.type==="spell"&&
 (e.spells?.contents?.some(i=>i.id===x.id)||x.system?.location?.value===e.id)
}
function removeSpellButton(e,x){
 return canForget(e,x)?btn("forget:"+e.id+":"+x.id,"×","Remove "+x.name+" from "+e.name,"spell-remove"):""
}
let prepQuery=""
function prepOptions(e,q){
 const only=bookMark(e)?.only
 return Array.from(e.spells?.contents||[]).filter(x=>{
 const rank=baseSpellRank(x)
 return (!only||spellID(x)===only)&&(q.can?rank===0:rank>0&&rank<=Number(q.g.id))
 }).sort((a,b)=>a.name.localeCompare(b.name))
}
function prepPanel(e,{q,v},choices){
 const index=v.j??q.list.indexOf(v)
 const open=q.list.filter(c=>c.empty)
 const slotSwitch=v.empty&&open.length>1?'<div class="gr-switch">Open slots '+open.map(c=>btn("prep:"+c.key,String(c.j+1),"Prepare slot "+(c.j+1),"prep-slot"+(v===c?" on":""))).join("")+'</div>':""
 const heading=(q.can?"Cantrip":"Rank "+q.g.id)+" · Slot "+(index+1)+" of "+q.list.length
 const prepared=new Map()
 for(const g of groups)if(g.e===e&&g.fixed)for(const card of g.list){
 if(!card.empty&&card.x?.id)prepared.set(card.x.id,(prepared.get(card.x.id)||0)+1)
 }
 const rows=choices.map(x=>{
 const active=x.id===v.x?.id,count=prepared.get(x.id)||0
 const rank=baseSpellRank(x)
 const info=[rank?"Rank "+rank:"Cantrip",(/^[123]$/.test(x.system?.time?.value)?x.system.time.value+(x.system.time.value==="1"?" action":" actions"):x.system?.time?.value),active?"This slot":count?"Prepared ×"+count:""].filter(Boolean).map(esc).join(" · ")
 const icon=x.img?img(x):glyph("book")
 const label=icon+'<span><strong>'+esc(x.name)+'</strong><small>'+info+'</small></span>'
 return '<div class="prep-choice'+(active?' current':'')+'"'+rarityAttr(x)+' data-prep-id="'+esc(x.id)+'" data-prep-name="'+esc(x.name)+'">'+btn("assign:"+x.id,label,(active?"Already prepared here":"Prepare "+x.name)+" · "+heading,"prep-pick")+removeSpellButton(e,x)+'</div>'
 }).join("")
 return '<div class="prep-head"><div><strong>Preparation</strong><small>'+esc(heading)+'</small></div>'+btn("dismissPrep","×","Close preparation","prep-close")+'</div>'+
 slotSwitch+'<input data-prep-search aria-label="Search available spells" placeholder="Find a spell for this slot…" value="'+esc(prepQuery)+'">'+
 '<div class="prep-list" data-scroll="preparation-'+esc(v.key)+'">'+rows+'<p class="prep-none">'+(choices.length?"No matching spells.":"No spells for this slot. Use Choose spells to learn one.")+'</p>'+sideJournal()+'</div>'+
 (v.empty?"":'<div class="prep-bottom">'+btn("assign:","Clear slot","Unprepare "+v.label+" without forgetting it","prep-clear")+'</div>')
}
function filterPreparation(){
 const list=host.querySelector(".prep-list")
 if(!list)return
 const term=prepQuery.trim().toLowerCase()
 const spells=new Map(entries.flatMap(e=>Array.from(e.spells?.contents??[])).map(x=>[x.id,x]))
 for(const row of list.querySelectorAll("[data-prep-name]")){
 const id=row.dataset.prepId
 row.hidden=!topicMatch(spells.get(id)??actor?.items?.get?.(id),row.dataset.prepName,term)
 }
}

let grRank="all"
function spellDcBadge(e){
 if(!e)return ""
 return '<span class="spell-dc'+proficiencyClass(e.statistic?.rank)+'" data-tip="'+esc(e.name+' · Saving throw difficulty class')+'">Spell DC <b>'+esc(e.statistic?.dc?.value??"–")+'</b></span>'
}
function grCost(x){
 const t=String(x.system?.time?.value??"")
 if(/^[123]$/.test(t))return '<span class="gr-actions" aria-label="'+t+' actions" title="'+t+' action'+(t==="1"?"":"s")+'">'+'<i></i>'.repeat(Number(t))+'</span>'
 return esc(t==="reaction"?"Reaction":t==="free"?"Free":t)
}
function grRange(x){
 const r=x.system?.range?.value
 return r?esc(r):""
}
function grVacancies(q,open){
 if(!open.length)return ""
 const target=open.find(c=>c.key===prep)||open[0]
 const label=open.length+" open "+(open.length===1?"slot":"slots")
 if(!actor.isOwner||!q.fixed)return '<span class="gr-empty">'+label+'</span>'
 return btn("prep:"+target.key,'<span>+</span> Prepare <small>'+label+'</small>',"Prepare "+q.title+" · Slot "+(target.j+1),"prep-change gr-empty"+(target.key===prep?" chosen":""))
}
function grCard(q,c,active){
 const x=c.x,fp=x.system?.cast?.focusPoints,meta=[grCost(x),grRange(x),fp>0?fp+" FP":"",c.off?(fp>0?"Not enough focus":"Expended"):c.uses?.max&&!c.can?esc(c.uses.value)+"/"+esc(c.uses.max):""].filter(Boolean).join(" · ")
 return '<button type="button" class="gr-card'+(c.off?" spent":"")+(active||c.key===prep?" chosen":"")+'"'+rarityAttr(x)+' draggable="true" data-card="'+esc(c.key)+'" aria-pressed="'+!!active+'">'+(x.img?img(x):glyph("book"))+'<span><strong>'+esc(c.label)+'</strong><span>'+meta+'</span></span></button>'
}
function grRead(c){
 const x=c.x,s=x.system??{},rank=c.can?"Cantrip":c.rank?"Rank "+c.rank:"Spell"
 const traits=Array.from(s.traits?.value??[]).map(t=>'<span>'+esc(ruleName(t))+'</span>').join("")
 const area=s.area?.value?s.area.value+" ft "+(s.area.type||""):s.area?.type
 const stats=[["Range",s.range?.value],["Area",area],["Save",ruleName(s.defense?.save?.statistic)],["Duration",s.duration?.value],["Targets",s.target?.value]].filter(([,v])=>v).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join("")
 const action=actor.isOwner?(c.off?'<span class="gr-spent">'+esc(cardReason(c))+'</span>':btn("use:"+c.key,"Cast "+(c.can?"cantrip":"spell"),"Cast "+c.label,"gr-cast")):""
 const manage=actor.isOwner&&c.fixed?btn("prep:"+c.key,"Replace","Choose another spell for this slot","prep-change")+btn("clearPrep:"+c.key+":"+x.id,"Clear","Unprepare "+c.label,"gr-clear"):canForget(c.e,x)?btn("forget:"+c.e.id+":"+x.id,"Remove","Remove from "+c.e.name,"gr-clear"):""
 return '<aside class="detail gr-inspector"'+rarityAttr(x)+'><div class="gr-cover">'+(x.img?img(x):glyph("book"))+'<div><small>'+rank+' '+grCost(x)+'</small><h2>'+esc(c.label)+'</h2></div></div><div class="gr-text" data-scroll="gr-text-'+esc(c.key)+'"><div class="gr-traits">'+rarityTag(x)+traits+'</div>'+(stats?'<dl>'+stats+'</dl>':"")+descriptionHTML(x,c)+'</div><div class="gr-tools">'+action+manage+'</div></aside>'
}
function book(){
 if(entry==="rituals")return ritualPage(actor)
 const current=entries.find(x=>x.id===entry)||entries.find(x=>!itemCasting(x))||entries[0]
 if(entry==="activations"||itemCasting(current))return activationPage()
 if(!current)return ritualPage(actor)
 const e=current,prompt=classBookPrompt()
 const plan=actor.type!=="npc"&&canStudy(e)?spellPlan(e):null,gs=groups.filter(q=>q.e===e&&q.list.length)
 const id=q=>q.can?"cantrips":String(q.g.id)
 const key=gs.some(q=>id(q)===grRank)?grRank:"all"
 const scope=gs.filter(q=>key==="all"||key===id(q))
 const slot=scope.filter(q=>q.fixed).flatMap(q=>q.list.map(v=>({v,q}))).find(o=>o.v.key===prep)
 const visible=scope.map(q=>({q,list:query?q.list.filter(c=>!c.empty&&topicMatch(c.x,c.x?.name===c.label?"":c.label)):q.list})).filter(g=>g.list.length)
 const filled=visible.flatMap(g=>g.list.filter(c=>!c.empty))
 const reading=slot?null:filled.find(c=>c.key===selected)||filled.find(c=>!c.off)||filled[0]
 const switcher='<h2>'+esc(e.name)+'</h2>'
 const learnText=plan?.needGift&&!plan.left?"Choose muse spell":"Choose spells"
 const note=plan?[plan.title,plan.bookClass?"Cantrips "+plan.cantrips+"/"+(plan.cls==="magus"?8:10)+" · Ranked "+(plan.known.length-plan.cantrips)+"/"+plan.target+" (estimate)":"",plan.summary].filter(Boolean).join(" · "):""
 const learn=actor.type==="npc"?npcSpellTools(e):plan&&actor.isOwner?btn("spellList:"+e.id,glyph("book")+learnText+(studyPending(plan)?'<small>'+esc(plan.summary)+'</small>':""),note,"gr-learn"):""
 const mode=e.isFocusPool?"Focus":e.isPrepared?e.isFlexible?"Flexible":"Prepared":e.isSpontaneous?"Spontaneous":e.isInnate?"Innate":""
 const head='<div class="book-heading gr-heading">'+glyph("book")+'<div class="gr-name">'+switcher+'<small>'+mode+'</small></div><div class="gr-stats">'+spellDcBadge(e)+'<span class="gr-attack'+proficiencyClass(e.statistic?.rank)+'">Attack <b>'+sign(e.statistic?.check?.mod)+'</b></span>'+(focus?.max?'<span>'+glyph("crystal")+' Focus <b>'+esc(focus.value)+'/'+esc(focus.max)+'</b></span>':"")+'</div><div class="gr-controls">'+learn+btn("native",glyph("settings"),"PF2e Settings","gr-settings")+'</div></div>'
 const rankButton=(k,label,hint)=>btn("grRank:"+k,label,hint,"gr-rank"+(k===key?" chosen":"")).replace("<button ",'<button aria-pressed="'+(k===key)+'" ')
 const ranks=rankButton("all","All","Show all ranks")+gs.map(q=>rankButton(id(q),q.can?"Cantrips":q.e.isFocusPool?"Focus":esc(q.g.id),q.title+(q.meter?" · "+q.meter:""))).join("")
 const filters='<div class="gr-filter">'+topicSearch().replace(/placeholder="[^"]+"/,'placeholder="Search this spellbook…"')+'<div class="gr-ranks" aria-label="Spell rank">'+ranks+'</div></div>'
 const list=visible.map(({q,list})=>{
 const ready=q.list.filter(c=>!c.empty&&!c.off).length
 const meter=q.fixed?ready+"/"+q.list.length:q.meter
 const empty=q.fixed&&list.every(c=>c.empty)
 const tiles=list.filter(c=>!c.empty).map(c=>grCard(q,c,c===reading)).join("")+grVacancies(q,list.filter(c=>c.empty))
 return '<section class="gr-group'+(empty?" vacant":"")+'"><header><h3>'+glyph(q.can?"star":q.e.isFocusPool?"crystal":"drop")+esc(q.title)+'</h3>'+(meter?'<span data-tip="Available">'+esc(meter)+'</span>':"")+'</header><div class="gr-grid">'+tiles+'</div></section>'
 }).join("")
 const noSpells='<div class="spell-empty">'+glyph("book")+(query?"No matching spells":plan?"Choose spells to fill your spellbook":"No spells available")+'</div>'
 const side=slot?'<aside class="detail prep-panel">'+prepPanel(e,slot,prepOptions(e,slot.q))+'</aside>':reading?grRead(reading):'<aside class="gr-blank">'+glyph("book")+'<h2>'+esc(e.name)+'</h2><p>'+esc(query?"Try another name, trait or rank.":actor.isOwner&&visible.length?"Select an empty slot to prepare a spell.":plan?"Choose spells to add them to your list.":"No spells available")+'</p></aside>'
 return '<section class="grimoire">'+spellPages(e.id)+head+filters+'<div class="columns book-columns gr-body'+(slot?" preparing-book":"")+'"><main data-scroll="gr-'+esc(e.id)+'-'+esc(key)+'">'+prompt+(list||noSpells)+'</main>'+side+'</div></section>'
}

function enterBag(id){
 inspectedSocket=null
 folder=id
 query=selected=bagCategory=""
 browseStates.delete("bag")
 closeReader()
 clearTip()
}
async function returnToBag(x,id,pos){
 const a=actor,layout=p,dest=folder
 if(!a.isOwner||a.items.get(x.id)!==x||id===x.id)return
 const target=a.items.get(id)
 if(x.system.equipped?.carryType==="held"){
 await changeEquipment(()=>equip(x,"away"))
 if(a!==actor||layout!==p||dest!==folder||x.system.equipped?.carryType==="held")return
 if(dest&&a.items.get(dest)&&dest!==x.id)await a.stowOrUnstow(x,a.items.get(dest))
 }
 if(a!==actor||layout!==p||dest!==folder||(x.system.containerId||"")!==dest)return
 if(target&&(target.system.containerId||"")===dest&&target.system.equipped?.carryType!=="held"&&x.isStackableWith?.(target)){
 const original=x.toObject?.(),prior=target.quantity
 try{await x.stackWith(target)}
 catch(err){
 if(original&&!a.items.get(x.id)&&a.items.get(target.id)?.quantity===prior)await a.createEmbeddedDocuments("Item",[original],{keepId:true})
 throw err
 }
 if(actor===a&&a.items.get(target.id)&&!a.items.get(x.id)){
 if(selected==="i:"+x.id)selected="i:"+target.id
 const slots=layout.bags[dest]||{}
 for(const i in slots)if(slots[i]===x.id)delete slots[i]
 saveLocal()
 }
 return
 }
 if(pos===undefined)return
 const m=bagmap(),from=Object.keys(m).find(i=>m[i]===x.id)
 if(from!==undefined&&from!==String(pos))swap(m,from,pos)
}

const movingItems=new Set(),lastMove=new Map()
function alliedPC(a,b){
 return !!b&&a.id!==b.id&&a.type==="character"&&b.type==="character"&&a.alliance==="party"&&b.alliance==="party"
}
function checkMove(a,x,n,user){
 if(!a||!x||!a.testUserPermission(user,"OWNER")||!x.isOfType("physical")||!Number.isSafeInteger(n)||n<1||n>x.quantity)throw Error("Check item ownership and quantity.")
 if(x.type==="backpack"&&n!==x.quantity)throw Error("Move a backpack with all of its contents.")
}
async function doMove(req,user){
 const a=game.actors.get(req.source),x=a?.items.get(req.item)
 checkMove(a,x,req.count,user)
 if(movingItems.has(x.uuid))throw Error("This item is already being moved.")
 const key=x.uuid
 movingItems.add(key)
 let pile,token
 try{
 let target=game.actors.get(req.target)
 if(req.drop===true){
 const scene=game.scenes.active
 const origin=scene?.tokens.find(t=>t.actorLink&&t.actorId===a.id&&!t.hidden)
 if(!game.user.isGM||!origin||a.type!=="character")throw Error("Drop requires a visible, linked character token on the active scene.")
 const img="systems/pf2e/icons/equipment/adventuring-gear/chest.webp"
 pile=await Actor.create({type:"loot",name:"Dropped items",img,ownership:{default:2},prototypeToken:{actorLink:true,texture:{src:img}}})
 target=pile
 const size=scene.grid.size,r=scene.dimensions.sceneRect
 const offset=origin.x+Math.ceil(origin.width)*size
 const xPos=offset+size<=r.right?offset:Math.max(r.left,origin.x-size)
 const doc=await pile.getTokenDocument({x:xPos,y:origin.y,actorLink:true})
 ;[token]=await scene.createEmbeddedDocuments("Token",[doc.toObject()])
 if(!token)throw Error("Unable to place loot.")
 }else if(!alliedPC(a,target)||!target.testUserPermission(user,"LIMITED"))throw Error("Choose a visible party member.")
 checkMove(a,a.items.get(x.id),req.count,user)
 if(a.items.get(x.id)!==x||!target.isOwner)throw Error("The item or recipient changed.")
 const before=x.quantity
 const snapshot=[],pending=[x]
 while(pending.length){
 const current=pending.pop()
 if(snapshot.some(row=>row._id===current.id))continue
 if(current.toObject)snapshot.push(current.toObject())
 if(current.type==="backpack")pending.push(...a.inventory.contents.filter(i=>i.system.containerId===current.id))
 }
 const quantities=target.inventory?.contents.map(i=>[i.id,i.quantity])
 try{
 const received=await a.transferItemToActor(target,x,req.count,null,false,false)
 if(!received&&quantities&&sameData(quantities,target.inventory.contents.map(i=>[i.id,i.quantity])))throw Error("The recipient could not receive this item.")
 }catch(err){
 // PF2e debits the sender before adding the item to the recipient.
 if(snapshot.length&&quantities&&sameData(quantities,target.inventory.contents.map(i=>[i.id,i.quantity]))){
 const current=a.items.get(x.id)
 if(!current)await a.createEmbeddedDocuments("Item",snapshot.filter(row=>!a.items.has(row._id)),{keepId:true})
 else if(current.quantity===before-req.count)await current.update({"system.quantity":before})
 }
 throw err
 }
 if((a.items.get(x.id)?.quantity??0)!==before-req.count)throw Error("Transfer was not completed.")
 }catch(err){
 if(pile&&!pile.inventory.contents.length){
 await token?.delete()
 await pile.delete()
 }
 throw err
 }finally{movingItems.delete(key)}
}
async function moveRequest(user,changes,options,userId){
 if(user.id!==userId)return
 const flags=changes.flags?.[ID]
 if(!flags)return
 if(flags.moveResult&&user.id===game.users.activeGM?.id){
 const result=user.getFlag(ID,"moveResult")
 if(result?.to===game.user.id){if(result.ok)ui.notifications.info("Item moved.");else warn("Item not moved. Check the recipient, quantity and active scene.");refresh()}
 }
 if(!flags.moveRequest||game.users.activeGM?.id!==game.user.id)return
 const req=user.getFlag(ID,"moveRequest")
 if(!req||typeof req.nonce!=="string"||lastMove.get(user.id)===req.nonce||req.nonce!==flags.moveRequest.nonce)return
 lastMove.set(user.id,req.nonce)
 let ok=false
 try{await doMove(req,user);ok=true}catch(err){console.warn(ID,err)}
 await game.user.setFlag(ID,"moveResult",{to:user.id,nonce:req.nonce,ok})
}
function moveDialog(a,x,drop){
 if(!x||!a.isOwner||a.isToken)return warn("Select a linked character.")
 const friends=game.actors.filter(b=>alliedPC(a,b)&&b.visible)
 if(!drop&&!friends.length)return warn("No visible party members available.")
 const picker=drop?"<p>Place loot beside your token on the active scene.</p>":'<label>Ally<select name="ally" required>'+friends.map(b=>'<option value="'+b.id+'">'+esc(b.name)+'</option>').join("")+'</select></label>'
 desk((drop?"Drop":"Transfer")+" · "+x.name,picker+'<label>Quantity<input name="count" type="number" min="1" max="'+x.quantity+'" step="1" required value="1"></label>',async data=>{
 const req={nonce:foundry.utils.randomID(),source:a.id,item:x.id,count:Number(data.get("count")),drop,target:data.get("ally")||""}
 checkMove(a,a.items.get(x.id),req.count,game.user)
 if(game.user.isGM||!drop&&game.actors.get(req.target)?.isOwner)await doMove(req,game.user)
 else{
 if(!game.users.activeGM){warn("An active GM is required.");return false}
 await game.user.setFlag(ID,"moveRequest",req)
 ui.notifications.info("Request sent to the GM.")
 }
 },form=>{form.querySelector('[type="submit"]').textContent=drop?"Drop":"Transfer"})
}
function bagmap(){
 let bag=items.filter(x=>x.system.equipped?.carryType!=="held"&&(x.system.containerId||"")===folder)
 return bagLayout(p.bags[folder]??={},bag.map(x=>x.id))
}
let bagCategory="",revealBagRows=false
function gearPlace(key){
 const q=page(),maps=q?q.parts.map((part,i)=>["custom"+i,part.slots]):Object.entries(p.slots)
 for(const [k,map] of maps)for(const [pos,id] of Object.entries(map))if(id===key)return k+"/"+pos
}
function pinGear(c){
 if(c?.kind!=="gear"||!items.includes(c.x))return
 if(p.locked)return warn("Unlock the HUD first")
 const at=gearPlace(c.key)
 if(at)return clearShortcut(at,c.key)
 const q=page()
 if(q&&!q.parts.length)q.parts.push({name:"Items",width:5,slots:{}})
 const part=q?.parts.find(i=>i.name==="Items")??q?.parts[0],k=part?"custom"+q.parts.indexOf(part):"gear"
 if(!q){p.hide=p.hide.filter(i=>i!=="gear");p.slots.gear??={}}
 const slots=slotMap(k)
 let n=0
 while(slots[columnSlot(n)])n++
 if(part)part.width=Math.max(part.width,Math.floor(n/p.rows)+1)
 revealShortcut=k+"/"+columnSlot(n)
 putShortcut(revealShortcut,c.key)
}
function rarityAttr(x){
 const r=itemRarity(x)
 return r?' data-rarity="'+r+'"':""
}
function rarityTag(x){
 if(!x?.system?.traits?.rarity&&!x?.rarity)return ""
 const r=itemRarity(x)
 return r?'<span class="gear-quality" data-rarity="'+r+'">'+esc(ruleName(r))+'</span>':""
}
function shopTags(x,labels,includeRarity=true){
 if(!x||x.isIdentified===false)return ""
 const tags=(includeRarity?rarityTag(x):"")+labels.map(t=>'<span>'+esc(t)+'</span>').join("")
 return tags?'<div class="dusk-traits">'+tags+'</div>':""
}
function renderCoins(coins){
 const parts=[]
 for(const unit of ["pp","gp","sp","cp"]){
 const amount=Number(coins?.[unit])
 if(amount>0&&Number.isFinite(amount))parts.push('<b data-coin="'+unit+'">'+amount+" "+unit+"</b>")
 }
 if(parts.length)return parts.join(" ")
 if(!coins||coins.copperValue===0||String(coins)==="[object Object]")return '<b data-coin="gp">0 gp</b>'
 const units={"пм":"pp","зм":"gp","см":"sp","мм":"cp"}
 return esc(String(coins)).replace(/(\d+(?:[., \u202f\u00a0]\d+)*\s*)(pp|gp|sp|cp|пм|зм|см|мм)(?!\p{L})/giu,(_,n,u)=>'<b data-coin="'+(units[u.toLowerCase()]||u.toLowerCase())+'">'+n+(units[u.toLowerCase()]||u.toLowerCase())+"</b>")
}

function coinIcon(k){
 const metal={pp:"platinum",gp:"gold",sp:"silver",cp:"copper"}[k]
 return '<img class="usi-coin-icon" alt="" src="systems/pf2e/icons/equipment/treasure/currency/'+metal+'-pieces.webp">'
}
function inventorySummary(inv){
 const b=inv.bulk,weight=b?.value,limit=b?.max
 const units=weight?.toLightUnits?.()??Number(weight)*10
 const value=Number.isFinite(units)?[Math.floor(units/10)||"",units%10?units%10+"L":""].filter(Boolean).join(", ")||"0":String(weight??"–")
 const max=limit===Infinity?"∞":limit??"–"
 const pct=b?.maxPercentageInteger??(Number.isFinite(limit)&&limit>=0?100*units/(10*limit+10):0)
 const fill=Number.isFinite(pct)?Math.max(0,Math.min(100,pct)):0
 const state=b?.isOverMax?"over":b?.isEncumbered?"heavy":"normal"
 const hint=[state==="over"?"Over capacity":state==="heavy"?"Encumbered":"Bulk",Number.isFinite(b?.encumberedAfter)?"Encumbered above "+b.encumberedAfter:"","Maximum "+max].filter(Boolean).join(" · ")
 const cp=inv.totalWealth?.copperValue
 const wealth=Number.isFinite(cp)?(cp/100).toLocaleString("en-US",{minimumFractionDigits:0,maximumFractionDigits:2})+" gp":"–"
 return '<div class="usi-load" data-load="'+state+'"><div class="usi-load-bar" data-tip="'+esc(hint)+'" style="--load:'+fill+'%"><span>Bulk</span><b>'+esc(value+" / "+max)+'</b></div><div class="usi-wealth" data-tip="Items and currency at full value"><span>Total Wealth</span><b>'+esc(wealth)+'</b></div></div>'
}
function walletCoins(coins){
 return denominations.map(k=>{
 const n=Number(coins?.[k]??0)
 const amount=n.toLocaleString("en-US")
 const size=Math.floor(38/(String(n).length+(amount.length-String(n).length)*0.5)*10)/10
 return '<b data-coin="'+k+'" style="--coin-size:'+size+'cqi" title="'+esc(loc("USIWallet."+k))+' · '+n+' '+k+'"><span>'+coinIcon(k)+'<small>'+k.toUpperCase()+'</small></span>'+amount+'</b>'
 }).join("")
}
function shopCoins(coins){return renderCoins(coins)}
function itemRarity(x){
 if(!x||x.isIdentified===false)return ""
 const rarity=x.system?.traits?.rarity??x.rarity??"common"
 return ["common","uncommon","rare","unique"].includes(rarity)?rarity:"common"
}
function itemValueHTML(x){
 const rarity=itemRarity(x)
 if(!rarity)return ""
 const price=x.price??x.system?.price
 const coins=price?.value??price
 const parts=coins==null?[]:[renderCoins(coins)]
 return '<span class="gear-quality" data-rarity="'+rarity+'">'+ruleName(rarity)+'</span>'+(parts.length?'<span class="gear-price">Price '+parts.join(" ")+(Number(price.per)>1?" / "+Number(price.per):"")+'</span>':"")
}

function gearSlot(x,attr="",badge=null){
 if(x)attr+=rarityAttr(x)+(x.isCurrency||x.isCoinage||x.system?.stackGroup==="coins"?" data-currency":"")
 const c=cards["i:"+x?.id],state=x?.system.equipped?.carryType==="held"?"Held":x?.isInvested?"Invested":x?.isEquipped&&x.system.usage?.type==="worn"?"Equipped":""
 const label=[c?.label||"Empty slot",badge?.title].filter(Boolean).join(" · ")
 const html=cell(c,attr+' aria-label="'+esc(label)+'"'+(state?' data-equipped="'+state+'"':"")+(c&&gearPlace(c.key)?' data-pinned="true"':""))
 return badge?html.replace("</button>",()=>badge.html+"</button>"):html
}
function gearTrait(x,k){
 return x?.traits?.has?.(k)||traitList(x?.system?.traits?.value).includes(k)
}
function investable(x){
 return x?.isIdentified!==false&&gearTrait(x,"invested")
}
function wornPlace(x){
 const u=x.system.usage
 if(x.type==="armor")return "armor"
 if(u?.value==="wornring")return "ring"
 if(u?.type!=="worn")return ""
 return ({footwear:"shoes",eyeglasses:"eyepiece"})[u.where]||u.where||""
}
function wornConflict(x){
 const k=wornPlace(x)
 return k&&k!=="ring"&&items.find(i=>i.id!==x.id&&i.isEquipped&&wornPlace(i)===k)
}
function investment(a){
 const active=a.inventory.contents.filter(i=>i.isInvested)
 const spent=a.getFlag?.(ID,"spentInvestments")
 const used=Number.isSafeInteger(spent)&&spent>0?spent:0
 const custom=a.getFlag?.(ID,"investmentLimit")
 const max=Number.isSafeInteger(custom)&&custom>0?custom:a.system.resources?.investiture?.max??10
 return {active,used,max,total:active.length+used}
}
// The rack is an inventory shortcut. PF2e remains the source of truth
// for hands, worn equipment and the separate daily investment limit.
function magicAssignments(a){
 const saved=a.getFlag?.(ID,"magicSlots")
 return Array.isArray(saved)?saved:[]
}
function magicSlots(a){
 const all=a.inventory.contents
 const byID=new Map(all.map(x=>[x.id,x]))
 const saved=magicAssignments(a)
 const slots=Array(Math.max(25,saved.length)).fill(null)
 for(const [index,id] of saved.entries()){
 const item=byID.get(id)
 if(!item)continue
 slots[index]=item
 byID.delete(id)
 }
 for(const x of byID.values()){
 if(!x.isInvested&&!(wornPlace(x)==="ring"&&x.isEquipped&&x.system.equipped?.carryType==="worn"))continue
 const open=slots.indexOf(null)
 slots[open<0?slots.length:open]=x
 }
 if(!slots.includes(null))slots.push(null)
 return slots
}
function magicState(x){
 if(x.isInvested)return "invested"
 if(x.system.equipped?.carryType==="held"&&x.isEquipped!==false)return "equipped"
 if(x.system.usage?.type==="worn"&&x.isEquipped&&x.system.equipped?.carryType==="worn")return "equipped"
 return "stored"
}
async function clearMagicAssignment(a,id){
 const saved=magicAssignments(a)
 if(!saved.includes(id))return
 const next=saved.map(value=>value===id?null:value)
 while(next.length&&!next.at(-1))next.pop()
 await a.setFlag(ID,"magicSlots",next)
}
async function equipMagic(x,position){
 const a=actor
 if(!a?.isOwner||!items.includes(x)||a.items.get(x.id)!==x)return
 const slots=magicSlots(a)
 const from=slots.indexOf(x)
 const requested=Number(position)
 let to=Number.isInteger(requested)&&requested>=0&&requested<slots.length?requested:-1
 if(to<0||slots[to]&&to!==from)to=from>=0?from:slots.indexOf(null)
 const usage=x.system.usage
 const held=usage?.type==="held"||["shield","weapon"].includes(x.type)
 const wearable=usage?.type==="worn"||x.type==="armor"
 const arm=forearmItem(x)
 const available=items.filter(y=>y!==x&&y.system.equipped?.carryType==="held"&&forearmItem(y)===arm)
 const hands=available.reduce((sum,y)=>sum+(Number(y.system.equipped.handsHeld)||1),0)
 const blocked=held?hands+(requiresBothHands(x)?2:1)>2:wearable&&wornConflict(x)
 if(from<0&&!x.isInvested){
 const invest=investable(x)
 if(blocked)warn("Added to Magic Items. Free the required hand or equipment slot to equip this item.")
 else if(invest)await investGear(x,true)
 else {
 if(held&&magicState(x)!=="equipped")await equip(x,requiresBothHands(x)?"2":equippedHands(undefined,arm).right?"L":"R")
 else if(!held&&wearable&&magicState(x)!=="equipped")await equip(x,"wear")

 }
 }
 if(actor!==a||a.items.get(x.id)!==x||to<0)return
 const next=magicAssignments(a).map(id=>id!==x.id&&a.items.get(id)?id:null)
 while(next.length<=to)next.push(null)
 next[to]=x.id
 if(!sameData(next,magicAssignments(a)))await a.setFlag(ID,"magicSlots",next)
}
function magicBadge(state){
 const icon={invested:"crystal",equipped:"armor",stored:"bag"}[state]
 const label=loc("USIMagic."+state)
 return {title:loc("USIMagic."+state+"Full"),html:'<span class="magic-badge" aria-hidden="true">'+glyph(icon)+'<span>'+esc(label)+'</span></span>'}
}
function magicRack(){
 const {active,used,total,max}=investment(actor)
 const expanded=bagCategory==="magic"
 const cells=expanded?magicSlots(actor).map((x,n)=>{
 const attr='data-equip="magic" data-magic-pos="'+n+'"'
 if(x){
 const state=magicState(x)
 return gearSlot(x,attr+' data-magic-state="'+state+'"',magicBadge(state))
 }
 return btn("findMagic",glyph("plus"),"Drop any item here","magic-empty").replace("<button ","<button "+attr+" ")
 }).join(""):""
 const reset=expanded&&used?btn("dailyInvest","↻","Daily preparations · Reset spent investments and keep active items"):""
 const toggle=btn("magicItems",'Magic Items <b>'+total+' / '+max+'</b>',"Active "+active.length+" · Spent "+used+" · Daily limit "+max+" · Drop any item here",(expanded?"on ":"")+(total>max?"over-limit":"")).replace("<button ",'<button data-equip="magic" ')
 return '<div class="magic-rack'+(expanded?' expanded':'')+'">'+(expanded?btn("magicItems","Back to equipment","Show worn items","magic-back"):'')+'<div class="magic-heading">'+toggle+(expanded&&actor.isOwner?btn('investmentLimit',glyph('pencil'),'Change warning threshold · 0 restores the system default','magic-limit'):'')+reset+'</div>'+(expanded?'<p class="magic-summary">'+glyph("crystal")+' '+esc(loc('USIMagic.active'))+' '+active.length+' · '+esc(loc('USIMagic.spent'))+' '+used+'</p><div class="invest-grid" data-scroll="investments">'+cells+'</div><div class="usi-keyline" data-tip="'+esc(loc('USIMagic.hint'))+'">'+['invested','equipped','stored'].map(state=>'<span data-magic-state="'+state+'">'+magicBadge(state).html+'</span>').join('')+'</div>':'')+'</div>'
}

async function investGear(x,drop=false){
 const a=actor
 if(!a.isOwner||!items.includes(x)||!investable(x))return warn("Choose an item with the Invested trait.")
 if(x.isInvested)return drop?undefined:a.toggleInvested(x.id)
 const conflict=wornConflict(x)
 if(conflict)return warn("Remove "+conflict.name+" first.")
 const u=x.system.usage
 if(u?.type==="held"&&!x.isEquipped&&items.filter(i=>i!==x&&i.system.equipped?.carryType==="held"&&forearmItem(i)===forearmItem(x)).reduce((n,i)=>n+(i.system.equipped.handsHeld||1),0)+(u.hands||1)>2)return warn("Free your hands first")
 if(x.system.containerId)await a.stowOrUnstow(x,null)
 if(actor!==a||a.items.get(x.id)!==x||x.isInvested)return
 await a.toggleInvested(x.id)
 if(!x.isInvested)warn("Check the item's requirements on the PF2e sheet.")
}
async function dailyInvest(a){
 const {used}=investment(a)
 if(!a.isOwner||!used)return
 await a.setFlag(ID,"spentInvestments",0)
 pushEdit(a,"Daily investments",async()=>{
 if(investment(a).used)return false
 await a.setFlag(ID,"spentInvestments",used)
 return true
 })
}
let inspectedSocket=null
function inventoryShopSlot(){
 if(["equip-armL","equip-armR"].includes(bagCategory)||!bagCategory&&selected&&inspectedSocket?.key===selected&&["armL","armR"].includes(inspectedSocket.slot))return ""
 if(bagCategory.startsWith("equip-"))return bagCategory.slice(6)
 if(bagCategory==="magic")return ""
 return !bagCategory&&selected&&inspectedSocket?.key===selected&&inspectedSocket.actor===actor?inspectedSocket.slot:""
}
function containerPicker(bags){
 const current=bags.find(i=>i.id===folder)
 const label=bagCategory==="magic"||bagCategory.startsWith("equip-")?"All bags":current?.name||"Carried"
 const root=btn("folder:","Carried","Drop here to carry outside a container",!folder?"on":"")
 if(!bags.length&&bagCategory!=="magic"&&!bagCategory.startsWith("equip-"))return root
 return '<details class="container-picker"><summary>'+glyph("bag")+'<span>'+esc(label)+'</span> ▾</summary><div>'+root+bags.map(i=>btn("folder:"+i.id,esc(i.name),"Drop items into "+i.name,folder===i.id?"on":"")).join("")+'</div></details>'
}

function requiresBothHands(x){
 const u=x.system.usage
 return u?.value==="held-in-two-hands"||u?.type==="held"&&Number(u.hands)===2||x.type==="weapon"&&String(x.hands)==="2"
}
function forearmItem(x){
 if(!x||requiresBothHands(x))return false
 const base=x.system.baseItem||x.baseType||x.slug||x.system.slug
 return x.type==="shield"&&["buckler","gauntlet-buckler"].includes(base)||["weapon","shield","equipment"].includes(x.type)&&x.system.usage?.type!=="worn"&&!!(x.traits?.has?.("free-hand")||x.system.traits?.value?.includes?.("free-hand"))
}
function equippedHands(held=items.filter(x=>x.type!=="backpack"&&wornPlace(x)!=="backpack"&&x.system.equipped?.carryType==="held"),arms=false){
 held=held.filter(x=>forearmItem(x)===arms)
 const both=held.find(x=>Number(x.system.equipped.handsHeld)===2)
 if(both)return {left:both,right:both}
 const right=held.find(i=>p.hands[i.id]==="R")||held.find(i=>p.hands[i.id]!=="L")
 const left=held.find(i=>i!==right&&p.hands[i.id]==="L")||held.find(i=>i!==right)
 return {left,right}
}
// PF2e decides what is worn. These positions only control the inventory panel.
const accessoryLabels={armor:"Armor",headwear:"Head",amulet:"Amulet",necklace:"Necklace",cloak:"Cloak",eyepiece:"Eyes",gloves:"Gloves",belt:"Belt",shoes:"Footwear",bracers:"Bracers"}
function accessorySlot(x){
 const slot=wornPlace(x)
 if(x.type!=="equipment")return slot
 const slug=x.system.slug||x.slug||""
 return /\b(?:bracelet|bracers)\b|браслет|наручи/i.test(x.flags?.babele?.originalName||x.name||"")||slot==="bracelet"||slot==="wrist"||/^(?:bracelet|bracers)(?:-|$)/.test(slug)?"bracers":slot
}
function canArrange(x,k){
 if(x?.type!=="equipment"||!k||["armor","L","R","magic","wear","away","2","backpack","ring"].includes(k))return false
 return Object.hasOwn(accessoryLabels,k)||k==="armL"||k==="armR"||items.some(y=>accessorySlot(y)===k)
}
function accessoryBoard(){
 const slots=new Map(),placed=new Set()
 const put=(k,x)=>{if(k&&x&&!slots.has(k)&&!placed.has(x)){slots.set(k,x);placed.add(x)}}
 const arms=equippedHands(undefined,true)
 put("armL",arms.left);put("armR",arms.right)
 for(const [id,key] of Object.entries(p.accessories??{})){
 const x=items.find(i=>i.id===id)
 if(!x||!canArrange(x,key)||x.system.containerId||x.system.equipped?.carryType==="held")continue
 put(key,x)
 }
 for(const x of items){
 if(x.system.equipped?.carryType!=="worn"||!x.isEquipped)continue
 const slot=accessorySlot(x)
 if(slot!=="ring"&&slot!=="backpack")put(slot,x)
 }
 return slots
}
async function placeAccessory(x,k){
 const a=actor,layout=p,board=accessoryBoard(),other=board.get(k)
 if(other===x)return
 if(other&&other.type!=="equipment")return warn("Move "+other.name+" first.")
 const previous=[...board].find(([,v])=>v===x)?.[0]
 if(other?.system.equipped?.carryType==="held")return warn("Move "+other.name+" to the other forearm first.")
 const wearable=x.system.usage?.type==="worn"
 if(wearable&&!x.isEquipped&&!wornConflict(x)){
 await equip(x,"wear")
 }else if(!wearable&&x.system.equipped?.carryType==="held"){
 if(x.isInvested)return warn("Put this invested item away first.")
 await a.changeCarryType(x,{carryType:"worn",handsHeld:0,inSlot:false})
 }else if(x.system.containerId)await a.stowOrUnstow(x,null)
 if(actor!==a||layout!==p||a.items.get(x.id)!==x)return
 if(wearable&&x.isEquipped===false)warn("Display only. PF2e requires a free "+ruleName(wornPlace(x))+" slot.")
 const map=layout.accessories??={}
 for(const id of Object.keys(map))if(id===x.id||map[id]===k||previous&&map[id]===previous)delete map[id]
 if(other&&previous&&canArrange(other,previous))map[other.id]=previous
 map[x.id]=k
 saveLocal()
}
function loadout(){
 const gear=items.filter(x=>x.type!=="backpack"&&wornPlace(x)!=="backpack")
 const held=gear.filter(x=>x.system.equipped?.carryType==="held")
 const worn=gear.filter(x=>x.system.equipped?.carryType==="worn"&&x.isEquipped&&(x.type==="armor"||x.system.usage?.type==="worn"))
 const {left,right}=equippedHands(held)
 const board=accessoryBoard(),hasArms=gear.some(forearmItem)||board.has("armL")||board.has("armR")
 const location=accessorySlot
 const labels=accessoryLabels
 const shown=new Set([left,right,...worn.filter(i=>location(i)==="ring")])
 function socket(k,label,x){
 shown.add(x)
 return '<div class="gear-socket'+(bagCategory==="equip-"+k?" matching":"")+'" '+(x?'draggable="true" ':"")+'data-equip="'+esc(k)+'">'+gearSlot(x,'data-equip="'+esc(k)+'"')+'<div><b>'+esc(label)+'</b><span>'+esc((x&&p.accessories?.[x.id]===k&&!x.isEquipped?"Stored · ":"")+(x?.name||"Empty"))+'</span></div></div>'
 }
 const cuffs=hasArms?socket("armL","L · Forearm",board.get("armL"))+socket("armR","R · Forearm",board.get("armR")):""
 const sockets=socket("L","Left hand",left)+socket("R","Right hand",right)+cuffs+[...new Set([...Object.keys(labels),...gear.map(location).filter(k=>k&&k!=="ring")])].map(k=>socket(k,labels[k]||ruleName(k),board.get(k))).join("")
 const extras=[...held,...worn].filter(x=>!shown.has(x))
 return '<aside class="loadout"><div class="bag-profile">'+img(actor)+'<div><strong class="'+(actor.name.length>17?"long-name":"")+'" title="'+esc(actor.name)+'">'+esc(actor.name)+'</strong><span>'+esc(actor.class?.name||actor.system.details?.class?.name||"")+'</span></div></div>'+(bagCategory==="magic"?'':weaponBar(actor)+'<div class="gear-rack" data-scroll="equipment">'+sockets+extras.map(x=>socket(held.includes(x)?"R":"wear",held.includes(x)?"Held":"Worn",x)).join("")+'</div>')+magicRack()+'</aside>'
}
const lorePages=[
 ["Prologue","feather","I was young when I took to the road. No one saw me off. By nightfall my feet were bleeding, yet I kept walking. I was afraid that somewhere beyond the next hill my life had already begun without me."],
 ["Baldur's Gate 3","dice","The pale elf could see nothing in the mirror. He asked me to describe his face. I was halfway through a very fine account of his eyes when he interrupted. Did he have his mother's nose?"],
 ["Baldur's Gate 3","dice","I found a white dog guarding a dead courier. I gave him my scent and left him to his vigil. Three nights later a ball rolled into the light of my fire."],
 ["The Life and Suffering of Sir Brante","feather","At supper I asked two brothers what they wanted to be when they grew up. Their grandfather answered for them. The elder was born to rule, the younger to suffer. Under the table they were still trading little wooden soldiers."],
 ["The Life and Suffering of Sir Brante","feather","A man came to thank me for the flowers I'd left on his grave. I laughed when he told me only the fourth death was final. His mother had kept the flowers from all three."],
 ["Divinity: Original Sin 2","flask","A black cat followed me out of a prison where they put iron collars on sorcerers. At the gate he stopped and waited. I had gone back twice to save his life. Now he was going back for me."],
 ["Elden Ring","crown","The swordswoman with the golden arm told me she had never known defeat. Below the roots of that great tree I saw the little bed where she waited for her brother. I wondered how long she'd been sitting there."],
 ["Elden Ring","crown","They told me the general learned to master gravity so he could go on riding the little horse he'd outgrown. I saw him hold the stars still. I wish I'd seen him learn that first, gentler trick."],
 ["Path of Exile","crystal","Two exiles showed me the paths they'd taken through a vast tree of stars. One had begun as a witch, the other as a thief. Their fingers met at a little point of light that meant a little more life."],
 ["Path of Exile","crystal","He spent a fortune joining six sockets in a coat too small for him. I asked when he meant to sell it. His daughter would be old enough to wear it by winter."],
 ["Path of Exile","crystal","We washed up on the same shore. He was the fastest exile who ever ran those roads. I stopped to bury the dying man on the beach. When I reached the prison, he'd left me boots in my size."],
 ["Path of Exile 2","drop","The monk struck four blows and a great bronze bell fell out of the sky. Long after the fighting ended he struck it once more, very softly. He said it sounded like the one they used to call him in to eat."],
 ["Path of Exile 2","drop","A hunter wore two rings that turned the meanest spoils to gold. I found them on the finger of a little wooden horse. His boy was pushing it through the dust, making the sound of hooves."],
 ["Path of Exile 2","drop","I watched a woman pass through a hundred rooms without taking a scratch. Her prize was a robe that let her slip between the ticks of a clock. She asked how far back it could take her."],
 ["Cyberpunk 2077","eye","A giant of iron came down from the tower and crushed the little gunner with the enormous hands. A moment before, she'd been shouting up at the sky. I still flinch when a shadow passes over me."],
 ["Cyberpunk 2077","eye","A dying sellsword offered a dead bard the use of his body. For once the man with the silver arm had no clever answer. I remember how gently he tapped the last ember out of the pipe they shared."],
 ["Cyberpunk 2077","eye","In a tavern that used to be a morgue, they name drinks after dead legends. I asked for the one with ginger beer, lime and a little love. The woman behind the bar made two. We drank in silence."],
 ["The Elder Scrolls V: Skyrim","sword","The warrior in black armour had come to the snowy pass to die by a worthy hand. I asked him about his first battle. By sunrise he was drawing little armies in the snow with his finger."],
 ["The Elder Scrolls V: Skyrim","sword","A guard told me an arrow in the knee had ended his travels. Then his little girl came running down the steps. He bent that knee to catch her, and I saw what a poor word 'ended' was."],
 ["The Witcher 3: Wild Hunt","sword","The white-haired hunter kept asking for one more hand of cards. Only when the innkeeper put the chairs up did I notice the third cup at our table. He'd been watching the door all evening."],
 ["The Witcher 3: Wild Hunt","sword","I saw a man with two swords find the girl who could walk between worlds. He thought she was dead. When her arms went round his neck he closed his eyes. I stepped outside and kept watch."],
 ["Disco Elysium","feather","At a ruined seaside inn a drunk detective sang as if he could make one woman hear him across the sea. His partner in the orange coat took off his glasses and stayed through every awful note."],
 ["Disco Elysium","feather","A great stick insect rose from the reeds. The detective beside me reached for his partner's sleeve before he dared look at it again. I heard the quiet man say that he could see it too."],
 ["Slay the Princess","sword","The voice said the world would end if I let the princess out of the cellar. I asked her what she wanted to do with the world. She'd like to see it, she said."],
 ["Slay the Princess","eye","I knew the path, the cabin, the blade on the table. I knew how she would kill me. This time I knocked. From the bottom of the stairs came a small, astonished laugh."],
 ["Fallout: New Vegas","star","From the mouth of a painted dinosaur a man in a red beret watched the road the slavers had taken his wife down. He could tell me how far away she'd been, to the yard. I wish I hadn't asked how he knew."],
 ["Dark Souls","sword","On a bridge I met a knight with a smiling sun painted on his chest. I raised my arms beside him. I'd forgotten what sunlight felt like on the insides of my wrists."],
 ["Dark Souls","sword","A great grey wolf guarded a grave in a dark wood with a sword in its jaws. Even limping, the wolf kept between me and the stone. I put my sword away. Someone ought to tell that wolf he'd done a good job."],
 ["Bloodborne","drop","A little girl gave me a music box to help her father remember who he was. It worked. For a few breaths, among the broken tombstones, he knew exactly what he'd done."],
 ["Bloodborne","drop","In a dream I found a doll kneeling at a little grave. She had spent so many nights listening to hunters speak of their dead. I sat down in the wet grass and listened to her."],
 ["Dota 2","sword","Five of us went into the river pit for a shield that could bring one man back from death. We gave it to the fool who always ran in first. Only later did I learn he ran in first so we wouldn't have to."],
 ["League of Legends","crown","A girl with blue braids sent a grinning fish of fire across the river. The woman in iron gauntlets beside me whispered “Powder,” as if calling the girl by a childhood name. I had thought they were strangers."],
 ["Deadlock","time","Beneath the blue street lanterns a little soldier with a candle for a head sheltered his flame from the rain. He was halfway to the enemy shrine. I walked beside him with my cloak held out."],
 ["Warframe","star","A child stepped out of the living armour. I asked how long he'd been fighting this war. He looked down at his hands. I think he'd expected them to be bigger by now."],
 ["ARC Raiders","shield","We waited for the cage that would take us safely underground. A scavenger took out a flute and began to play. One by one the strangers lowered the crossbows they had aimed at his heart."],
 ["Goat Simulator","star","A goat licked a passing carriage and sailed away behind it, tongue stretched to the length of a street. I laughed until I hurt. It had been a hard winter. I'd begun to think I'd forgotten how."],
 ["Untitled Goose Game","feather","I followed a white goose home with a golden bell in her beak. Under the bridge lay a whole shining heap of bells. All these years I'd imagined the village had a very careless bellringer."],
 ["Among Us","eye","A little sailor in red climbed out of a hatch and killed me. I came back as a ghost and finished mending the ship. My murderer was aboard. So were all my friends."],
 ["Getting Over It","sword","A man in a black cauldron spent an hour climbing a mountain of furniture with a hammer. One slip brought him back to my fire. I poured him another cup without asking how it had gone."],
 ["Hollow Knight","feather","Deep beneath the well I followed a trail of paper scraps towards a tune hummed badly out of key. Twice I passed the way out. I wanted to meet the fellow who could be so happy down there."],
 ["Hollow Knight","feather","We sat on a bench in a city where it always rained, a little knight with a nail and I. I told him something I'd carried for years. He swung his feet above the stones and kept my secret."],
 ["Hollow Knight","feather","The old stag beetle believed he was the last of his kind. In the empty nest we found an egg cracked open from within. He took the long way back. We stopped at every sound."],
 ["Hollow Knight: Silksong","sword","A butterfly settled on the bars of a cage and a woman in scarlet fell into a kingdom of bells. I found her at the bottom, already threading her needle. Her hands shook only after the knot was tied."],
 ["Hollow Knight: Silksong","sword","I carried a lost flea to a caravan of his kin. They leapt and sang until the whole wagon rocked. I had crossed three kingdoms that year. Nobody had made such a fuss over my arrival."],
 ["Warhammer 40,000","shield","They woke a soldier entombed in iron to defend a chapel he'd last seen ten thousand years ago. Before they told him where the enemy stood, he asked if the trees he'd planted were still there."],
 ["Warhammer 40,000","shield","The navigator's third eye could find the light of a distant throne through a sea of nightmares. I held his daughter's portrait close to his other two. He asked me what colour her eyes were."],
 ["Warhammer Fantasy","shield","The little warrior with the orange crest had sworn to die in battle. The tall man in the red cloak had sworn to write the tale of his death. I saw him quietly tear the last page out of another full book."],
 ["Darkest Dungeon","feather","In the ruins beneath the manor a leper in a brass mask put down his great sword to watch a petal fall. The rest of us were counting torches. I think he spent that minute better."],
 ["Gothic","sword","They threw me through a blue wall into a valley of convicts. A man punched me in the face. Another offered me his hand. I remember both their faces, but only the second man's name."],
 ["The Elder Scrolls III: Morrowind","feather","The old caravaner asked why I walked when I could ride. Behind him a hill unfolded its long legs. For days after we parted I could hear the great insect calling across the ash."],
 ["The Legend of Zelda: Breath of the Wild","crown","A boy woke after a hundred years to a voice that still knew his name. I helped him match a handful of old sketches to the ruins around us. In one of them the trees were barely saplings."],
 ["Shadow of the Colossus","sword","The bridge gave way. His horse threw him clear before she fell. I have seen that boy bring giants to their knees. I have never heard him make a sound like the one he made calling after her."],
 ["Outer Wilds","star","We had time for one more tune before the sun swallowed us. The fellow by the fire started over when I missed my cue. Of all the things he could have given me, he gave me a little of the time we had left."],
 ["BioShock","drop","A little girl with a great syringe called the brass giant her daddy. When she stopped to tie her shoe, the drill on his arm fell silent. I heard him humming inside the helmet."],
 ["Portal","eye","The lady in the walls asked me to throw a stone cube with a pink heart into a furnace. I had carried it through every trial. I turned the heart away from me before I let go."],
 ["Half-Life 2","sword","A masked guard knocked a tin cup to the ground and ordered a silent man in spectacles to pick it up. I still think about the people on that pier who looked away. I was one of them."],
 ["Red Dead Redemption 2","feather","The dying outlaw knelt beside his fallen horse. There were men shooting at us from the trees. He stayed long enough to take her face in his hands and thank her."],
 ["Minecraft","crystal","I found a square little house with two beds, two furnaces and a sign by the door asking me to leave the torch burning. The last line was in a different hand. It said he might come back."],
 ["Sekiro","sword","The old sculptor carved the same angry face into every little wooden saint. One cold evening I watched him fit a wooden arm to a stranger. His hands could still remember how to be kind."],
 ["Hades","drop","Each time the prince failed to escape the land of the dead, he rose dripping from a pool of blood. The three-headed dog greeted him with such delight that once I caught him smiling on the way out."],
 ["Tokyo Ghoul","drop","The boy with the white hair could keep down nothing but coffee. He ordered a cake for me and asked, with terrible care, whether the berries were sweet."],
 ["Attack on Titan","eye","For years the little boy behind the wall had told his friend about the sea. When at last they stood in it, he held out a shell. His friend was pointing at the far shore."],
 ["Berserk","sword","The swordsman slept with both arms around a slab of iron. A woman stirred beside the fire. Still asleep, he moved the sharp edge away from her."],
 ["Jujutsu Kaisen","eye","The blindfolded teacher told me that nothing could ever touch him. A pupil ran up with his hand raised. For the length of one high five, the distance between them ceased to exist."],
 ["Naruto","drop","The village shut its doors when the boy with whiskers went by. The man at the noodle stall lifted his curtain. I think the boy learned what a village ought to be from that one man."],
 ["One Piece","feather","The girl with the map tattoo had been stabbing the mark on her arm. The boy laid his straw hat on her head. I knew what it had cost him to lend it. I had seen him dive after it, and he could not swim."],
 ["Bleach","sword","I saw an orange-haired boy threaten six lads with a beating for knocking over a vase. Then I saw the little ghost beside the road, waiting for him to put her flowers back."],
 ["One Punch Man","star","They say the bald man could end any battle with a single blow. Tonight he let the young rider in the green helm buy him supper. For once somebody else got to save the day."],
 ["Dragon Ball","star","Six of the seven wishing stones lay in the dust. The little boy hugged the one with four stars to his chest. All the treasures of heaven, and he wanted his grandfather’s keepsake."],
 ["Fullmetal Alchemist","sword","It rained all night. The little alchemist slept soundly inside his brother’s hollow suit of armour. I kept the second watch with the brother, who had not slept in years."],
 ["Death Note","feather","The boy with the black notebook asked my name. I had given it freely to thieves and kings. For the first time on my journey I was grateful that everyone called me the Wanderer."],
 ["Frieren","feather","An elf spent half a day hunting for a spell to grow blue flowers. She had a thousand years to spare. The man she wanted to show them to had been dead for twenty."],
 ["Dexter","drop","The man kept a drop of blood from each of his victims between two slivers of glass. On his table stood a box of sweet cakes for his friends at the watch. He remembered which kind each liked."],
 ["The Sopranos","feather","The lord of a great family wept when the wild ducks left his bathing pool. His men would have brought him a thousand ducks. He wanted those few to come home of their own accord."],
 ["The Big Bang Theory","star","The scholar could tell me the distance to every star, yet could not bear to have his place on the couch taken. When his neighbour fell ill, he sat by her bed and sang about a little cat."],
 ["Breaking Bad","drop","A dying master of alchemy made blue crystals to provide for his family. He had enough gold to bury his house. His wife still had to beg him to leave the baby with her."],
 ["Better Call Saul","dice","The crooked advocate used his last plea to win himself a lifetime in chains. There was only one woman on the benches behind him. When she visited, they shared a pipe as they used to."],
 ["Game of Thrones","sword","The great knight could say only his own name. Then I heard a child screaming three words through a closing door, and knew how long that knight had been holding it shut."],
 ["The Last of Us","eye","A girl who had seen too many dead cities stood on a broken roof feeding leaves to a spotted giant. The hard old smuggler watched her. He never once looked at the beast."],
 ["Reservoir Dogs","drop","The thief in the black coat cradled his wounded companion and told him his real name. They had been forbidden to exchange names. At the end he wanted the boy to know who was holding him."],
 ["Pulp Fiction","dice","Two robbers left the inn with the purse of a man who could easily have killed them. He kept his little case of golden light. He said the money was the price of letting them live."],
 ["Jackie Brown","feather","The woman who carried gold across the border offered the old bondsman a journey to the south. He kissed her and went back to his desk. I watched him forget what he was writing."],
 ["Kill Bill Vol. 1","sword","The woman in yellow crossed a room full of swords to reach her enemy. One young guard had scarcely grown a beard. She broke his blade and sent him home to his mother."],
 ["Kill Bill Vol. 2","sword","The bride had rehearsed that last meeting for years. Then a little girl aimed a toy weapon at her and cried out. The deadliest woman I ever met fell down and played dead."],
 ["Death Proof","star","A woman rode on the nose of a racing carriage, clinging to two leather straps. When the wreckage settled, her friends called into the ditch. Her head popped up, grinning. She wanted another turn."],
 ["Inglourious Basterds","feather","The young mistress of the shadow theatre stepped up to the enchanted screen for the final act. Her face filled the wall. The men who had hunted her family sat obediently on their benches and looked up at her."],
 ["Django Unchained","sword","The freed man in blue could spell only one name on the slave rolls. He followed it across half a continent. When his wife opened the door and saw him standing there, she fainted."],
 ["The Hateful Eight","feather","Snow blew in through the cracks. Two dying enemies shared a forged letter from a beloved ruler. The last thing one asked of the other was to read the part about his wife again."],
 ["Once Upon a Time in Hollywood","star","A little girl told a fading player that his performance was the finest she had ever seen. Behind a painted wall, where no audience could see him, he cried."],
 ["Four Rooms","dice","On the last night of the year an inn boy was paid to settle a wager over a tinderbox. I have seen executioners hesitate longer. I have never seen a man leave an inn so quickly."],
 ["Sin City","eye","The wounded man drove his wagon through the night with a dead scoundrel beside him. The corpse had much to say about his driving. I almost envied the driver the company."],
 ["Forrest Gump","feather","The runner stopped in the middle of the desert and said he was tired. A crowd had followed him for years, waiting for an answer. He turned for home. It was an answer I understood."],
 ["The Green Mile","drop","The giant who could draw sickness out of a dying body asked the guards to leave the hood off. He was afraid of the dark. I wish one of us had thought to take his hand."],
 ["The Shawshank Redemption","feather","A prisoner held a singing shell to the watchman’s horn. Two women’s voices filled the prison yard. Nobody understood a word. For the length of that song the men forgot to look at the walls."],
 ["Interstellar","star","The farmer returned from the stars looking scarcely older than when he left. His little girl was an old woman. She had kept the watch he gave her, and he had kept his promise."],
 ["The Lord of the Rings","sword","The little gardener could carry his friend no farther without throwing away his pots. I heard them clatter down the black hillside. Until then he had meant to cook supper on the way home."],
 ["Gladiator","sword","The crowd begged the general to show them his sword. Before every fight he knelt, rubbed earth between his hands and smelled it. It was the only part of his farm they had let him keep."],
 ["The Matrix","eye","The man who betrayed his friends knew the steak on his plate was an illusion. He chewed slowly with his eyes closed. I have gone hungry often enough to understand that first bite."],
 ["The Truman Show","eye","The sailor found a stairway painted the colour of the sky. Before walking out of the world that had watched him since birth, he turned and gave it the same little bow he gave his neighbours."],
 ["Spirited Away","drop","The masked spirit offered the bathhouse a mountain of gold and nearly swallowed the place whole. On the ferry a little girl made room beside her. He sat very quietly."],
 ["Cinema Paradiso","eye","The old puppeteer kept every kissing scene the priest had ordered him to cut. Years later, in an empty hall, he played them all in a row for an audience of one, the boy he had taught to work the strings."],
 ["Harry Potter","feather","The little owl found me at sea. I had forgotten to pay for my paper. She held out one leg, quite patiently, while the ship went down."],
 ["Harry Potter","star","The boy spent three nights in front of a mirror. On the fourth he brought a chair for me. He thought I might like to see my mother too."],
 ["Vox Machina","sword","Every door in the keep had been torn off its hinges. Beyond the last one I found seven dragon slayers arguing about which way the hinges had gone."],
 ["Vox Machina","feather","A raven came to the red-haired woman every morning. When she grew too old to climb the hill, it began to meet her halfway."],
 ["The Mighty Nein","book","The wizard asked us to leave the last room in his tower empty. Through the keyhole I saw a kitchen, three places set, and two people who would never come home."],
 ["The Mighty Nein","star","The little blue priestess offered the old hag a cupcake. They parted as friends. For miles afterwards, every time someone asked what the trick was, she licked a little dust off her thumb."],
 ["Chicken Curry","dice","Under the sorcerer’s tower I held the ladder for an elf, a dwarf, a halfling and a warrior with a lion’s heart. The warrior told me his first name. I dropped the ladder."],
 ["Chicken Curry","feather","The little forest bard answered to two rings of a bell. Every time the goat shook her head he turned around. By midnight even the monk was begging the druid to turn back into a man."],
 ["Sneaky Dice","dice","The mountains were folded paper. When the rain came, our guide tucked the whole valley under his coat. I heard a tiny bell ringing in his pocket all the way home."],
 ["Sneaky Dice","scroll","Our thief slipped a die beneath the edge of the paper town. The street rose just enough for six prisoners to crawl out under the wall."],
 ["Kasoda","dice","The watch called it a criminal adventure. The fellow behind the screen called it a simple errand. I was the only witness who knew it had started with four men trying to obey the law."],
 ["Kasoda","sword","A horned devil offered me a book of forbidden arts. A thousand soul coins would buy me the throne of the first hell. I had two coppers. He let me read the chapter on raising the dead while he ate his lunch."],
 ["Human Fighter","sword","The others chose ancient bloodlines and made pacts with stars. He wrote two words on his sheet. Human. Fighter. At the first cry for help he was already halfway across the bridge."],
 ["Human Fighter","feather","At the foundry a swordsman taught me to put walls on a map and give each traveller a little light. He stayed until the last of us could see. I never saw him draw his sword."],
 ["Divinity: Original Sin 2","feather","The red lizard put a blanket over me and went back to dreaming of his princess. At dawn he informed me that, as his slave, I owed him one blanket."],
 ["Fallout: New Vegas","star","The little iron eyeball played me a marching tune as we crossed the desert. In the middle of it I heard an old man telling it to run. The tune began again, a little louder."],
 ["Dota 2","sword","A little courier trotted past me with a pair of boots strapped to his back. The towers fell, the river ran red, and there he was again, limping down the middle road with somebody’s lunch."],
 ["League of Legends","feather","The shepherd carried a brass chime and spoke to the dead. Of the thousands who followed him through the black mist, only one ever asked how much longer he could bear the weight of his shovel."],
 ["Deadlock","time","The doorman opened a way through a brick wall for me. I found myself on the wrong side of town with a bellhop’s cart coming straight at me. He still had the cheek to hold out a hand for a tip."],
 ["Warframe","star","All across the frozen plain the debtors sang in time with their hammers. One voice stopped. A dozen hammers slowed until the old fellow got his breath back."],
 ["ARC Raiders","shield","A little iron ball with a hissing fuse rolled down the stairs. The stranger searching my pockets for a bandage kicked it back up. When the ringing stopped he was still trying to stop the bleeding."],
 ["Warhammer Fantasy","sword","The rat catcher told me the city was quite free of rats. Behind him a rat as tall as I am, in a rather better hat, put a finger to its lips."],
 ["Darkest Dungeon","feather","A knight and a highwayman shared the coach with me on the old road. Years later I found their names scratched into the same pew at the abbey. One had begun a prayer. The other had finished it."],
 ["Gothic","scroll","The old mage lived alone in a tower above the valley. He offered me a rune to return there whenever I wished. I asked if he wanted visitors. He looked quite startled, then made me a second cup of tea."],
 ["The Elder Scrolls III: Morrowind","scroll","A wizard fell out of a clear blue sky. In his diary he had worked out exactly how to jump from one end of the island to the other. The last page, headed Landing, was blank."],
 ["The Legend of Zelda: Breath of the Wild","star","High above the clouds a great mechanical bird turned in slow circles. Down in the village a little fledgling practised the same turn over a pile of pillows."],
 ["Shadow of the Colossus","sword","Each time a beam of light rose beyond the hills, a stone idol shattered in the temple. I swept the dust away from the sleeping girl. By the sixteenth morning I could hardly see the door for doves."],
 ["Outer Wilds","time","The old traveller on the moon had one eye on a poem that moved when you looked away. I asked how it ended. He shut all four eyes and let me pick."],
 ["BioShock","drop","The man with the long wooden club closed his study door. Through the glass I saw him hand the club to his son. I had never been so frightened of a polite request."],
 ["Portal","eye","One of the little white sentries had fallen on its side. As I edged past, it asked if I was still there. I sat with it until its red eye went dark."],
 ["Half-Life 2","sword","The girl threw a great iron ball for her dog. The dog fetched a wrecked carriage instead. She laughed and called him a good boy, and a ton of iron wriggled with delight."],
 ["Red Dead Redemption 2","feather","A widow showed me how to skin a rabbit. She had learnt it from a coughing man who used to come up from the river. She still set a second plate on the porch when the weather was fine."],
 ["Minecraft","crystal","A tall black figure took a single block of earth from my garden. I followed at a distance for three nights. He set it down in a land of pale stone, and stood there waiting for the grass."],
 ["Sekiro","sword","The young lord asked his one-armed guardian what rice tasted like. The man had eaten it raw all his life. That night a child taught the most dangerous swordsman I ever met how to boil water."],
 ["Hades","drop","The stone was halfway up the hill when the shades brought word that the prisoner was free. He came back down to introduce me to the stone. They had been keeping each other company for a very long time."],
 ["Tokyo Ghoul","drop","The girl behind the counter taught a hungry boy how to smile through a mouthful of food he could barely stand. Later I caught her practising the same smile in the kitchen window."],
 ["Attack on Titan","sword","The little captain ordered us to scrub the floor again. When the others went outside he took the bloodstained badge of a fallen scout from his pocket. He cleaned around the wings with a corner of his sleeve."],
 ["Berserk","sword","A tiny winged fellow perched on the hilt of a sword too heavy for me to lift. His friend had fallen asleep standing guard. The little one drew a thorn and took the rest of the watch."],
 ["Jujutsu Kaisen","time","The man with the spotted cravat spent the fight complaining about overtime. In his pocket I found a list of books and a drawing of a little house beside a warm southern sea."],
 ["Naruto","feather","Two boys sat on a bench with half an ice pop each. For years afterwards, whenever the one in orange bought a double, he would look to the empty end of the bench before breaking it."],
 ["One Piece","feather","The skeleton played the same tune every night. He was keeping it fresh for a whale on the far side of the world. I asked how long whales lived. He played the next verse very slowly."],
 ["Bleach","sword","A little girl in black drew rabbits to explain the duties of a death god. The boy with the great sword complained bitterly about the drawings. I saw him fold the page and put it carefully in his schoolbag."],
 ["One Punch Man","star","The young rider in the green helm lay in the rain at the feet of a king from the sea. He knew exactly how little chance he had. So did the child behind me, who started cheering before the rider had even got up."],
 ["Dragon Ball","star","The green warrior had spent all day teaching a small boy to survive alone in the wilderness. After dark I saw him sneak down the cliff with two apples and a little set of clothes."],
 ["Dexter","drop","A boy on the shore asked the watchman who read bloodstains why he always sailed alone at night. The man glanced at the black sacks and promised to teach him to fish on Saturday. For the boy’s sake I hoped he would."],
 ["The Sopranos","feather","A big man in a little inn kept glancing up at the bell above the door. His daughter was still trying to squeeze her cart between two wagons outside. He slid the last onion ring to the edge of her plate."],
 ["The Big Bang Theory","star","The tall scholar knocked three times and called his neighbour’s name. I opened the door. He stood there in distress until I closed it and let him finish the other two sets."],
 ["Mortal Shell","sword","I saw a pale creature slip into the shell of a dead soldier. It spent an hour learning to lift his great blade. It took much longer to remember the name of the woman he had carried it for."],
 ["Mortal Shell","feather","Outside the tower a masked merchant let me scratch his cat behind the ears. I had worn four dead men’s faces that week. The cat knew me every time."],
 ["Forrest Gump","feather","The man with the shrimp boat asked if his little boy was clever. He could hardly get the words out. When she said yes he had to sit down. I thought of all the miles those legs had carried him."],
 ["Resident Evil 5","eye","The blond man in the black coat gave us seven minutes. It took me six to knock the dark glasses off his face. For a moment I saw his red eyes. Then he took a spare pair from his pocket. Somehow that hurt more than the broken ribs."],
 ["Smeshen","dice","Smeshen rolled a one, looked the GM in the eye and asked for a moment to explain. By the time he finished, the dragon had agreed to reroll."],
 ["One Punch Man","leftPalm","Saitama punched the dragon once. We spent the rest of the afternoon helping him find the half of his shopping list that still bore the grocer’s discount seal."],
 ["Chainsaw Man","eye","The red-haired lady with the braid had seven dogs. By supper I knew them all by name. When a hunter reached for seconds, she quietly said, “Sit.” Not one dog so much as twitched an ear. I sat."],
 ["Chainsaw Man","eye","I spent the day going from show to show with Makima at the fair. My companion with the red braid never once smiled. At the last shadow play two figures simply embraced. I glanced at her. Her ringed golden eyes were full of tears. I reached for my own handkerchief."],
 ["Chainsaw Man","feather","I ducked under a little roadside shelter to escape the rain. A girl with a ring on a black ribbon at her throat was already there. She kept asking if I would rather be a town mouse or a country mouse. All the while she watched the rain as if someone might come running."],
 ["Chainsaw Man","feather","At the coffeehouse by the city gate a boy with flowers waited for the serving girl until closing time. The next morning I found an open notebook behind the counter. In the margin beside the times tables she had written his name over and over."],
 ["Chainsaw Man","leftPalm","A cord with a little handle hung from the boy’s chest. One pull and a toothed saw roared out of his forehead. Over breakfast I asked what a man who made such short work of monsters dreamed of. He thought it over and asked me to pass him another jar of jam."],
 ["Chainsaw Man","leftPalm","It sounded as if someone next door had been sawing logs since dawn. I peered in. An orange dog with a saw for a snout lay asleep. He breathed in silently. Every snore sounded like a log being sawn in half. Beside him a boy shivered in the cold. He had tucked his only jacket under the dog’s head."],
 ["Scrubs","leftPalm","At the infirmary of the Sacred Heart a very dignified surgeon stitched me up. This morning he came down the corridor with my healer on his back. My healer spread his arms and cried out that he was an eagle. The stitches held, even when I laughed."],
 ["Scrubs","eye","The curly-haired healer spent the whole walk arguing with his friend, the one who always carried a sketchbook. I too thought we were going to his son’s birthday party. Only at the cemetery gates did I understand why nobody had drawn us today."],
 ["Scrubs","dice","The janitor asked if I had put a copper in the hoist door. I told him I had no idea there was a coin in there. He put down his mop. “How do you know there’s only one?” I took the stairs until they discharged me."],
 ["Scrubs","feather","Elliot, a young healer, locked herself in the supply closet and told everyone to go away. Sister Carla sent us all into the hall. Then she fetched two coffees, knocked a secret knock and went inside. Apparently everyone did not include Carla."],
 ["Scrubs","feather","The old woman in the next bed refused another healing rite. Half the night the young healer in blue listed all the things she still had to live for. “And when, dear boy, did you last do any of those things yourself?” He drew his chair closer and stayed with her until dawn."],
 ["JoJo's Bizarre Adventure","sword","On Ogre Street they warned me about a cutthroat who kept blades in the brim of his hat. I shared a stagecoach with him today. Whenever a lady got in, he tipped his hat and I ducked."],
 ["JoJo's Bizarre Adventure","scroll","Over supper a lanky Englishman guessed my next words three times. I decided to outwit him and kept quiet till morning. At breakfast he unfolded his napkin. He had written “He’ll sulk” on it the night before."],
 ["JoJo's Bizarre Adventure","drop","Long after the fight a single soap bubble hung above the rubble. A bloodied headband floated inside. I raised my sword to prick it. The Englishman caught my wrist. His friend had spent his last breath blowing that bubble."],
 ["JoJo's Bizarre Adventure","time","A Frenchman with a silver crest asked me to watch him climb the stairs. I counted twenty-eight steps up. When he drew level with me again, I made room for him on the bottom step. We sat down to think."],
 ["JoJo's Bizarre Adventure","eye","A red-haired student asked for the cherry in my cup. I gave it to him. The next table fell silent. The innkeeper came running in from the yard to see why a goat was bleating in his hall. The boy was still rolling the cherry on his tongue."],
 ["JoJo's Bizarre Adventure","dice","The lad in the cap staked his mother’s soul and ordered a drink. A bead of sweat rolled down his opponent’s temple. Standing behind the lad, I had broken into a sweat considerably earlier. He hadn’t even looked at his cards."],
 ["JoJo's Bizarre Adventure","leftPalm","A schoolboy in Morioh fixed my broken watch in an instant. I asked how long it took him to get his hair like that in the morning. It must have come out wrong. Afterwards he fixed my watch again. And my nose."],
 ["JoJo's Bizarre Adventure","book","The local artist asked if he could leaf through my journal. While I was rummaging in my bag, he had already read up to my twelfth birthday. He took great offence when I snapped my own cheek shut in his face."],
 ["JoJo's Bizarre Adventure","flask","An ordinary scribe bought two meat buns and sat by the window. I was about to take the empty seat opposite when he politely explained that he was dining with a lady. A woman’s hand with perfectly kept nails stuck out of his parcel."],
 ["JoJo's Bizarre Adventure","dice","The gunslinger in the striped cap refused to sit at table four. The owner put a number five on it and that settled things. It took a gunshot for me to understand why one plate of salami called for six tiny saucers."],
 ["JoJo's Bizarre Adventure","shield","They cornered me in a Naples alley. I had just drawn my sword when a row of silver teeth ran down the brickwork. A man in white unfastened the wall like a doublet and reached out to me. I think of him whenever I struggle with my own clasp."],
 ["JoJo's Bizarre Adventure","star","A girl passed me a thread through the bars and told me to hold it to my ear. I could hear the guards whispering at the far end of the corridor. I asked how much thread she had left. She showed me her hand. Half her little finger had unravelled."],
 ["JoJo's Bizarre Adventure","drop","A man in a white fur hat sniffed the air for a while and suggested I take shelter. I boasted that my cloak could stand up to any downpour. The very first frog went straight down my collar."],
 ["JoJo's Bizarre Adventure","crystal","At camp a rider with gold teeth offered to sing us an Italian song. His companion plugged his ears in advance. A waste of effort. The song about pizza and cheese was short enough. Three days on, we’re still taking turns singing it in the saddle."],
 ["JoJo's Bizarre Adventure","drop","A sailor in a white cap blew a soap bubble across the road. It burst at my feet. I took one step and landed flat on my back. Turns out the rascal can steal even friction. While I struggled to stand, he did his best to keep a straight face."],
 ["Epilogue","feather","Here the human fighter’s journal ends. He came home at last, at peace with all he had seen. One thing he never saw. In a world so cruel that even the dead knew no rest, he was a ray of light, just like so many of those he had met along the way. He simply kept walking."]
]
let loreIndex=-1,sideContext="",journalState=null
// Sample unread entries independently of any seeded game dice or Math.random override.
function randomPage(count){
 if(count<=1)return 0
 if(!globalThis.crypto?.getRandomValues)return Math.floor(Math.random()*count)
 const draw=new Uint32Array(1),range=2**32,limit=range-range%count
 do{globalThis.crypto.getRandomValues(draw)}while(draw[0]>=limit)
 return draw[0]%count
}

let journalWrite=null
async function syncJournal(user,state){
 if(!user?.setFlag)return
 // Coalesce rapid page turns. Never send an older page after a newer one.
 if(journalWrite?.user===user){journalWrite.state=state;return}
 const job=journalWrite={user,state}
 try{
 for(;;){
 const next=job.state
 if((user.getFlag?.(ID,"journalV8")?.seq??0)>next.seq)return
 await user.setFlag(ID,"journalV8",next)
 if(job.state===next)return
 }
 }catch(err){console.warn(ID,"Journal history saved locally only",err)}
 finally{if(journalWrite===job)journalWrite=null}
}
function advanceLore(){
 const user=game.user,key=ID+".journal.v8."+(game.world?.id||"world")+"."+user.id
 const size=lorePages.length,all=lorePages.map((_,i)=>i)
 const stored=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 let remote
 try{remote=user.getFlag?.(ID,"journalV8")}catch{}
 const current=[journalState?.key===key?journalState:null,stored(key),remote]
 .filter(s=>Number.isSafeInteger(s?.seq)&&Array.isArray(s.read)&&Array.isArray(s.recent))
 .sort((a,b)=>b.seq-a.seq)[0]
 function migrate(){
 const old=stored(ID+".journal.v7."+user.id)
 if(Array.isArray(old?.read)){
 const ids=new Map(lorePages.map((r,i)=>[r[2],i]))
 for(const [text,id] of [["A dying sellsword offered a dead bard the use of his body. For once the man with the silver arm had no clever answer. I remember how carefully he put out their last cigarette.",15],["A girl with blue braids fired a grinning rocket across the river. Beside me a woman in great iron gauntlets whispered a little girl's name. I had thought they were strangers.",31],["On a street beneath the blue wires I saw a little soldier with a candle for a head shelter his flame from the rain. He was halfway to the enemy shrine. I walked beside him with my cloak held out.",32],["We waited for the lift that would take us safely underground. A scavenger took out a flute. One by one the red lights of the strangers' sights slid off his chest and came to rest on the ground.",34],["A little sailor in red climbed out of a vent and killed me. I came back as a ghost and finished mending the ship. My murderer was aboard. So were all my friends.",37],["A boy woke after a hundred years to a voice that still knew his name. I helped him match a handful of old pictures to the ruins around us. In one of them the trees were barely saplings.",50],["A masked guard knocked a tin can to the ground and ordered a silent man in spectacles to pick it up. I still think about the people on that platform who looked away. I was one of them.",55],["They said the bald man could end any battle with a single blow. He let the young man on the bicycle buy him supper. For once somebody else got to save the day.",67],["The crooked advocate used his last plea to win himself a lifetime in chains. There was only one woman on the benches behind him. When she visited, they shared a smoke as they used to.",76],["The young keeper of the picture house put her own face into the last reel. The men who had hunted her family sat obediently in their seats and looked up at her.",85],["Two dying enemies shared a forged letter from a beloved president while the snow blew in. The last thing one asked of the other was to read the part about his wife again.",87],["On the last night of the year a bellboy was paid to settle a wager over a lighter. I have seen executioners hesitate longer. I have never seen a man leave an inn so quickly.",89],["The wounded man drove through the night with a dead scoundrel beside him. The corpse had much to say about his driving. I almost envied him the company.",90],["The prisoner played a song for two women’s voices across the yard. Nobody understood a word. For the length of that song the men forgot to look at the walls.",93],["The masked spirit offered the bathhouse a mountain of gold and nearly swallowed the place whole. On the train the little girl gave him a seat beside her. He sat very quietly.",99],["The old keeper had saved every kiss the priest ordered cut from the pictures. Years later, in an empty hall, the boy he had taught to turn the wheel watched them all in a row.",100],["A little metal ball came ticking down the stairs. The stranger who had been searching my pockets for a bandage kicked it back up. When the ringing stopped he was still trying to stop the bleeding.",121],["The man with the golf club shut the door to his office. Through the glass I saw him hand the club to his son. I had never been so frightened of a polite request.",129],["The man in the spotted tie had spent the fight complaining about overtime. In his pocket I found a list of books and a drawing of a little house beside a warm southern sea.",139],["The cyclist lay in the rain at the feet of a king from the sea. He knew exactly how little chance he had. So did the child behind me, who started cheering before the man had even got up.",143],["A boy on the shore asked the blood expert why he always took his boat out alone at night. The man glanced at the black sacks and promised to teach him to fish on Saturday. For the boy’s sake I hoped he would.",145],["A great man in a little diner kept looking up at the bell above the door. His daughter was still trying to park outside. He slid the last onion ring to the edge of her plate.",146],["Saitama punched the dragon once. We spent the rest of the afternoon helping him find the half of his shopping list that still had the discount code.",153],["We went to so many cinemas that day I lost count. I never saw her so much as smile. In the last picture two people simply held each other. A tear ran down her cheek. I reached for my own handkerchief.",155],["I ducked into a phone booth to get out of the rain. A girl with a black ribbon at her throat was already there. She kept asking if I would rather be a town mouse or a country mouse. All the while she watched the rain as if someone might come running.",156],["At the café by the station a boy with flowers waited for the waitress until closing time. The next morning I found an open notebook behind the counter. In the margin beside the times tables she had written his name over and over.",157],["The boy had a starter cord sticking out of his chest, just like an old chainsaw. Over breakfast I asked what a man who made such short work of monsters dreamed of. He thought it over and asked me to pass him another jar of jam.",158],["I thought someone next door had been sawing logs since dawn. I peered in. An orange dog with a saw for a snout was asleep on the bed. The boy had tucked his own jacket under its head and was shivering in the cold. The dog was snoring.",159],["The surgeon who operated on me at Sacred Heart was a serious, reassuring fellow. This morning he came down the corridor with my doctor on his back. My doctor spread his arms and cried out that he was an eagle. The stitches held, even when I laughed.",160],["The curly-haired doctor spent the whole walk arguing with his friend, the one who always carried a camera. I too thought we were going to his son’s birthday party. Only at the cemetery gates did I understand why we had no photographs today.",161],["The janitor asked if I had put a penny in the lift door. I told him I had no idea there was a penny in there. He put down his mop. “How do you know there’s only one?” I took the stairs until they discharged me.",162],["The young doctor with the fringe locked herself in the supply closet and told everyone to go away. Nurse Carla sent us all into the hall. Then she fetched two coffees, knocked a secret knock and went inside. Apparently everyone did not include Carla.",163],["The old woman in the next room had decided to stop dialysis. The young doctor in blue spent half the night listing all the things she could still do. By morning she was asking him when he had last done anything on his own list. He pulled up a chair and stayed.",164],["On Ogre Street they warned me about a cutthroat who kept blades in the brim of his hat. We shared a railway compartment today. Whenever a lady came in, he tipped his hat and I ducked.",165],["A red-haired schoolboy asked for the cherry in my drink. I gave it to him. The next table fell silent. The landlord came running in from the yard to see what was wrong with his engine this time. The boy was still rolling the cherry on his tongue.",169],["An ordinary office clerk bought two sandwiches and sat by the window. I was about to take the empty seat opposite when he politely explained that he was dining with a lady. A hand with a perfect manicure stuck out of his paper bag.",173],["They cornered me in a Naples alley. I had just drawn my sword when a zip opened in the brickwork. A young man in a white suit reached through and pulled me to safety. Whenever my jacket snags I remember how easily he unzipped an entire wall.",175]])ids.set(text,id)
 return old.read.map(text=>ids.get(text)).filter(Number.isInteger)
 }
 const v6=stored(ID+".journal.v6."+user.id)
 if(v6?.count!==102||!Array.isArray(v6.remaining))return []
 const shown=[...all.slice(0,101),size-1].filter((_,i)=>!v6.remaining.includes(i))
 const last=v6.last===101?size-1:v6.last
 return shown.includes(last)?[...shown.filter(i=>i!==last),last]:shown
 }
 const valid=arr=>arr.map(i=>i===current?.size-1?size-1:i).filter(i=>Number.isInteger(i)&&i>=0&&i<size)
 const read=new Set(current?valid(current.read):migrate())
 const recent=current?valid(current.recent):[...read]
 const seq=(current?.seq??read.size)+1
 if(read.size>=size)read.clear()
 // Never pick a recently shown page at a cycle boundary, even after reloading.
 const blocked=new Set(recent.slice(-Math.floor(size*2/3)))
 const unread=all.filter(i=>!read.has(i))
 let pool=unread.filter(i=>!blocked.has(i))
 if(!pool.length)pool=unread
 const world=i=>lorePages[i][0].replace(/\s+\d+$/,"")
 for(const gap of [10,5,1]){
 const near=new Set(recent.slice(-gap).map(world))
 const diverse=pool.filter(i=>!near.has(world(i)))
 if(diverse.length){pool=diverse;break}
 }
 loreIndex=pool[randomPage(pool.length)]
 read.add(loreIndex)
 const state={size,seq,read:[...read],recent:[...recent,loreIndex].slice(-Math.max(10,Math.floor(size*2/3)))}
 journalState={key,...state}
 try{localStorage.setItem(key,JSON.stringify(state))}catch{}
 void syncJournal(user,state)
}


function journalRussian(){
 return /^ru(?:-|$)/i.test(game.i18n?.lang||"")
}
function journalText(key){
 return journalRussian()?game.i18n.translations?.USIRussian?.[key]??key:key
}
function journalEntry(){
 if(!enabled("journal"))return ""
 return '<div class="lore-world">'+esc(journalText("Human Fighter Journal"))+'</div><section lang="'+(journalRussian()?"ru":"en")+'" aria-live="polite"><div class="lore-page"></div></section>'
}
function sideJournal(){
 if(!enabled("journal"))return ""
 return '<div class="side-journal">'+journalEntry()+'</div>'
}
function fitPCJournal(page){
 const pane=page.closest('.pc-record .side-journal')
 if(!pane)return
 const quote=page.querySelector('blockquote')
 if(!quote)return
 const record=pane.closest('.pc-record')
 record.classList.remove('pc-short-story-space')
 quote.style.removeProperty('font-size')
 if(pane.scrollHeight>pane.clientHeight+1)record.classList.add('pc-short-story-space')
 let px=parseFloat(getComputedStyle(quote).fontSize)
 while(px>12&&pane.scrollHeight>pane.clientHeight+1)quote.style.fontSize=(--px)+'px'
}
let journalObserver
function mountJournal(){
 journalObserver?.disconnect()
 const context=(actor?.uuid||actor?.id||"sheet")+":"+tab
 // Leaving a tab ends its reading session, even if the next tab has no journal.
 // Only consume a page once a journal actually becomes visible.
 if(sideContext!==context)sideContext=""
 const pages=host.querySelectorAll(".lore-page")
 if(!pages.length)return
 const fill=()=>{
 if(![...pages].some(el=>el.isConnected&&el.getClientRects().length))return
 if(sideContext!==context||loreIndex<0){advanceLore();sideContext=context}
 const [heading,icon,original]=lorePages[loreIndex]
 const tr=journalRussian()?game.i18n.translations?.USIJournal:null
 const chapter=tr?.[heading]??heading, story=tr?.["p"+loreIndex]??original
 for(const page of pages){
 if(page.dataset.story===String(loreIndex)&&page.lang===(story===original?"en":"ru")){fitPCJournal(page);continue}
 page.dataset.story=String(loreIndex)
 page.lang=story===original?"en":"ru"
 page.title=tr?"Следующая запись · Прочитано "+journalState.read.length+" из "+lorePages.length:"Next journal entry · Read "+journalState.read.length+" of "+lorePages.length
 const label=loreIndex===0||loreIndex===lorePages.length-1?'<strong class="journal-bookend">'+esc(chapter)+'</strong>':""
 page.innerHTML='<div class="lore-emblem">'+glyph(icon)+'</div>'+label+'<blockquote>'+(story===original?'"'+esc(story)+'"':"«"+esc(story)+"»")+"</blockquote>"
 fitPCJournal(page)
 }
 }
 fill()
 journalObserver=new ResizeObserver(fill)
 for(const page of pages){
 page.style.cursor="pointer"
 page.setAttribute("role","button")
 page.tabIndex=0
 page.onclick=()=>{sideContext="";fill()}
 page.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();page.click()}}
 journalObserver.observe(page.closest(".pc-record .side-journal")||page)
 }
}
function emptyRail(rail){
 rail.setAttribute("aria-label",journalText("Human Fighter Journal"))
 if(!rail.querySelector(".side-journal"))rail.innerHTML=sideJournal()
}
function lorePanel(){
 return '<aside class="gear-info lore-panel"><div class="inspect-hint"><h3>'+esc(journalText("Item Details"))+'</h3><p>'+esc(journalText("Select an item to see its description here."))+'</p></div>'+journalEntry()+'</aside>'
}
const socketHints={
 armL:"Left forearm",armR:"Right forearm",
 L:"Left hand",R:"Right hand",armor:"Armor · Light, medium or heavy armor",headwear:"Head · Helmets and hats",amulet:"Amulet · Charms and pendants",necklace:"Necklace · Chains and necklaces",cloak:"Cloak · Cloaks and mantles",eyepiece:"Eyes · Monocles and lenses",gloves:"Gloves · Gloves and gauntlets",belt:"Belt · Belts and girdles",shoes:"Footwear · Shoes and slippers",boots:"Boots",footwear:"Footwear",bracers:"Bracers · Arm guards",bracelet:"Bracelet",mask:"Mask",ring:"Ring",wear:"Worn items without a specific slot"
}
let revealEquipment=""
async function putAwayEquipment(socket){
 const key=socket.dataset.card??socket.querySelector("[data-card]")?.dataset.card
 const item=cards[key]?.x
 if(busy||tab!=="bag"||!actor?.isOwner||!item||!items.includes(item)||actor.items.get(item.id)!==item)return
 const mode=item.system.equipped?.carryType
 const rack=socket.dataset.equip==="magic"
 const displayOnly=!rack&&p.accessories?.[item.id]===socket.dataset.equip&&mode!=="held"&&!item.isEquipped
 if(!displayOnly&&(rack?!magicSlots(actor).includes(item):mode!=="held"&&!(mode==="worn"&&item.isEquipped)))return
 busy=true
 clearTip()
 try{await changeEquipment(()=>displayOnly?(delete p.accessories[item.id],saveLocal()):rack&&magicState(item)==="stored"?clearMagicAssignment(actor,item.id):equip(item,"away"))}
 catch(error){fail(error)}
 finally{busy=false;refresh()}
}

function selectEquipment(socket){
 const key=socket.querySelector("[data-card]")?.dataset.card
 const item=cards[key]?.x
 const slot=socket.dataset.equip
 const category="equip-"+slot
 const reset=bagCategory===category
 enterBag(item?.system.containerId||"")
 if(item){selected=key;inspectedSocket={actor,key,slot}}
 else if(!reset)bagCategory=category
 revealEquipment=selected||bagCategory
}
function revealEquipmentTile(){
 if(!revealEquipment)return
 const target=host.querySelector(".inventory .baggrid .slot.on,.inventory .baggrid [data-match]")
 revealEquipment=""
 if(!target)return
 const grid=target.parentElement,b=grid.getBoundingClientRect(),r=target.getBoundingClientRect()
 if(r.top<b.top+2||r.bottom>b.bottom-2)grid.scrollTop+=(r.top+r.bottom-b.top-b.bottom)*grid.clientHeight/(2*b.height)
}
function fitsEquipment(x,k){
 if(k==="magic")return true
 if(k==="armor")return x.type==="armor"
 if(canArrange(x,k))return true
 if(k==="armL"||k==="armR")return forearmItem(x)
 if(forearmItem(x))return false
 if(k==="L"||k==="R")return x.system.equipped?.carryType==="held"||x.system.usage?.type==="held"||["shield","weapon","consumable"].includes(x.type)
 return k==="wear"?x.system.usage?.type==="worn"&&!wornPlace(x):wornPlace(x)===k
}
function gearHint(socket){
 const k=socket.dataset.equip,hand=k==="L"||k==="R",magic=k==="magic"
 const current=cards[socket.querySelector("[data-card]")?.dataset.card??socket.dataset.card]?.x
 if(magic){
 if(!current)return "Magic Items · Drop any item here. Only investments count toward the daily limit."
 const state=magicState(current)
 const action={invested:"uninvest",equipped:"takeOff",stored:"remove"}[state]
 return [current.name,loc("USIMagic."+state+"Full"),actor.isOwner?loc("USIMagic."+action):""].filter(Boolean).join("\n")
 }
 const candidates=items.filter(x=>current!==x&&fitsEquipment(x,k))
 const title=socketHints[k]||ruleName(k)
 const buckler=current?.type==="shield"&&(k==="armL"||k==="armR")
 const usage=buckler?"Raise with this hand free or holding a light non-weapon item.":k==="armL"||k==="armR"?"Buckler or free-hand gear · Separate from weapon sets.":hand?"Drop to replace · Drag from the other hand to swap.":k==="armor"?"Armor only":"Drag equipment here to arrange it. PF2e usage rules still apply."
 const names=candidates.slice(0,3).map(x=>x.name).join(", ")+(candidates.length>3?" +"+(candidates.length-3):"")
 return [title,current&&actor.isOwner?(current.isInvested?"Right-click to put away · Investment spent until daily preparations":"Right-click to put away"):"",usage,current?(current.isEquipped?"Equipped · ":"Display only · ")+current.name:"",names?"In inventory · "+names:""].filter(Boolean).join("\n")
}

function gearActions(c,{held,worn,canWear,book,pin,strike}){
 const x=c.x
 const tile=(key,icon,label,tip,active=null,primary=false)=>{
 const cls="gear-command"+(active?" is-active":"")+(primary?" is-primary":"")
 const face=glyph(icon)+"<span>"+esc(label)+"</span>"
 const button=btn(key,face,tip,cls)
 return active===null?button:button.replace("<button ",'<button aria-pressed="'+Boolean(active)+'" ')
 }
 const both=held&&Number(x.system.equipped?.handsHeld)===2
 const required=requiresBothHands(x)
 const arm=forearmItem(x),pair=equippedHands(undefined,arm)
 const ring=wornPlace(x)==="ring"
 const grips=ring||required?[]:["L","R"].map(side=>{
 const left=side==="L",label=left?"Left":"Right",target=left?pair.left:pair.right
 const active=target===x&&!both,swap=held&&!both&&(pair.left===x||pair.right===x)
 const tip=target&&target!==x?(swap?"Swap with ":"Replace ")+target.name:(arm?"Strap to ":"Hold in ")+label.toLowerCase()+(arm?" forearm":" hand")
 return tile("hand:"+(arm?"arm":"")+side,arm?"shield":left?"leftPalm":"rightPalm",label+(arm?" arm":""),tip,active)
 })
 if(!ring&&!arm)grips.push(tile("hand:2","bothPalms","2 hands",required?"Requires both hands":"Hold in both hands",both,required&&!both))
 if(canWear&&!worn)grips.push(tile("hand:wear",ring?"ring":"armor","Wear","Equip this item",null,ring))
 if(held||worn)grips.push(tile("hand:away","stow","Put away","Put away in inventory"))
 const tools=[]
 if(bagCategory==="magic"&&!magicSlots(actor).includes(x)){
 const add=tile("hand:magic","plus","Add","Add to Magic Items",null,true)
 if(grips.length<5)grips.push(add);else tools.push(add)
 }
 if(x.type==="consumable")tools.push(tile("use:"+c.key,"flask","Use","Use this consumable",null,true))
 else if(book)tools.push(tile("folder:"+x.id,"bag","Open","Open this container",null,true))
 else if(strike)tools.push(tile("use:"+strike.key,"sword","Strike","Roll a strike with this item",null,true))
 if(investable(x)){
 const on=!!x.isInvested
 const invest=tile("invest","attune",on?"Uninvest":"Invest",on?"Uninvest · Slot spent until daily preparations":"Equip and invest",on)
 if(grips.length<5)grips.push(invest)
 else tools.push(invest)
 }
 tools.push(tile("pinGear",pin?"unpinItem":"pinItem",pin?"Unpin":"Pin HUD",pin?"Remove from the HUD":"Pin to the current HUD page",!!pin))
 if(x.type!=="consumable")tools.push(tile("use:"+c.key,"chatItem","Chat","Send item to chat"))
 if(["weapon","armor"].includes(x.type)&&x.isIdentified!==false&&game.settings.get(ID,"runeBrowser"))tools.push(tile("runes:"+x.id,"crystal",loc("USIStore.runes"),loc("USIStore.choose")))
 tools.push(tile("doc:"+x.id,"scroll","Sheet","Open the PF2e item sheet"))
 const row=(name,buttons)=>'<div class="gear-actions" role="group" aria-label="'+name+'">'+buttons.join("")+'</div>'
 return row("Equipment",grips)+row("Item actions",tools)+(actor.isOwner?row("Move item",[tile("gift:"+x.id,"rightPalm","Transfer","Give to an ally"),tile("dropGear:"+x.id,"stow","Drop","Drop on the ground")]):"")
}

function gearInspector(c){
 if(!c||!items.includes(c.x)){
 return lorePanel()
 }
 const x=c.x,s=x.system,held=s.equipped?.carryType==="held",worn=x.isEquipped&&!held&&(s.usage?.type==="worn"||x.type==="armor"),canWear=s.usage?.type==="worn"||x.type==="armor"
 const book=x.type==="backpack",pin=gearPlace(c.key),traits=traitList(s.traits?.value)
 const value=v=>v==null||String(v)==="[object Object]"?"":String(v)
 const stats=[["Quantity",x.quantity??s.quantity??1],["Bulk",value(x.bulk)],["Charges",s.uses?.max?s.uses.value+"/"+s.uses.max:null],["Hardness",s.hardness||null],["HP",s.hp?.max?s.hp.value+"/"+s.hp.max:null]]
 const strike=Object.values(cards).find(i=>i.s&&!i.unready&&i.s.item?.id===x.id)
 const controls=gearActions(c,{held,worn,canWear,book,pin,strike})
 return '<aside class="gear-info detail" data-rarity="'+itemRarity(x)+'"><div class="bag-profile">'+img(x)+'<div><strong>'+esc(x.name)+'</strong><span>'+esc([ruleName(x.type),x.level!=null?"Lv. "+x.level:"",held?"Held":worn?"Equipped":"",x.isInvested?"Invested":""].filter(Boolean).join(" · "))+'</span></div>'+btn("clearGear","×","Close item details")+'</div><section data-scroll="item-'+esc(x.id)+'"><div class="gear-stats">'+itemValueHTML(x)+stats.filter(([,v])=>v!=null&&v!=="").map(([k,v])=>'<span>'+k+' <b>'+esc(v)+'</b></span>').join("")+'</div><div class="dusk-traits">'+traits.map(t=>'<span>'+esc(ruleName(t))+'</span>').join("")+'</div>'+(book?bagPreview(x):'')+descriptionHTML(x,c)+'</section><footer class="gear-controls">'+controls+'</footer></aside>'
}
function fitBagGrid(){
 const grid=host.querySelector(".inventory .baggrid"),more=grid?.parentElement.querySelector(".bag-rows")
 if(!more)return
 if(!grid.dataset.watched&&globalThis.ResizeObserver){
 grid.dataset.watched="1"
 const watcher=new ResizeObserver(()=>{
 if(!grid.isConnected)return watcher.disconnect()
 if(grid.clientHeight>0)fitBagGrid()
 })
 watcher.observe(grid,{box:"border-box"})
 }
 if(!grid.clientHeight)return
 const gap=parseFloat(getComputedStyle(grid).rowGap)||0
 const height=grid.clientHeight+gap
 const visible=Math.max(1,Math.ceil(height*9/(grid.offsetWidth+gap)))
 let count=grid.querySelectorAll(":scope > .slot").length
 while(count>visible*9&&grid.lastElementChild?.hasAttribute("data-fill")){
 grid.lastElementChild.remove()
 count--
 }
 const floor=Math.max(visible*9,Number(grid.dataset.occupied)||0)
 grid.dataset.floor=String(floor)
 more.querySelector('[data-k="fewer"]').hidden=count<=floor
 let extra=""
 for(let i=count;i<visible*9;i++)extra+=gearSlot(null,grid.hasAttribute("data-filtered")?"data-fill":'data-fill data-pos="'+i+'"')
 if(extra)grid.insertAdjacentHTML("beforeend",extra)
 const side=Math.max(1,Math.floor((height/visible-gap)*64)/64)
 grid.style.gridTemplateColumns="repeat(9,minmax(0,"+side+"px))"
 grid.classList.add("fitted")
}
function bag(){
 if(bagCategory==='craft'&&actor.crafting)return craftPanel(actor)
 const coins=actor.inventory.currency??actor.inventory.coins
 const bags=items.filter(x=>x.type==="backpack")
 if(folder&&!bags.some(x=>x.id===folder))folder=""
 const m=bagmap(),contents=items.filter(x=>x.system.equipped?.carryType!=="held"&&(x.system.containerId||"")===folder)
 const types={weapon:"Weapons",armor:"Armor",consumable:"Consumables",equipment:"Gear",other:"Other"}
 const category=x=>x.type==="shield"?"armor":Object.hasOwn(types,x.type)?x.type:"other"
 const equip=bagCategory.startsWith("equip-")?bagCategory.slice(6):""
 const magic=bagCategory==="magic",filtered=!!(query||bagCategory||browseStates.get("bag"))
 const eligible=equip?items.filter(x=>x.system.equipped?.carryType!=="held"&&fitsEquipment(x,equip)):null
 const shown=(eligible||magic?(eligible||items).map(x=>[null,x.id]):Object.entries(m)).filter(([,id])=>{
 const c=cards["i:"+id]
 return c&&(equip||magic||!bagCategory||category(c.x)===bagCategory)&&match(c.label)&&facetMatch("bag",c.x)
 })
 const back=folder&&!magic&&!equip?btn("folder:",glyph("undo")+"Back to carried items","Back to carried items · Drop here to move out","bag-back"):""
 const slots=filtered?shown.length:Math.max(-1,...Object.keys(m).map(Number))+1
 const occupied=Math.ceil(slots/9)*9,len=Math.max(9,occupied,p.extra||0)
 const grid=Array.from({length:len},(_,i)=>{
 const [pos,id]=filtered?(shown[i]||[]):[i,m[i]]
 const attr=equip&&id?'data-match':pos==null?'':'data-pos="'+pos+'"'
 return gearSlot(cards["i:"+id]?.x,attr+(id?' data-stack-id="'+id+'"':""))
 }).join("")
 const rows='<div class="bag-rows">'+btn("more","+ More rows")+btn("fewer","− Fewer rows")+'</div>'
 const nav=containerPicker(bags)
 const targetSlot=inventoryShopSlot(),slotKey="EquipmentBrowser.Slots."+targetSlot
 const slotLabel=targetSlot&&(loc(slotKey)===slotKey?ruleName(targetSlot):loc(slotKey))
 const shop=btn("shop",esc(loc("USIStore.shop")+(slotLabel?" · "+slotLabel:"")),loc("USIStore.browse"),"usi-store")
 const choices=Object.entries({type:"Type",name:"Name",level:"Level",price:"Price",bulk:"Bulk"}).map(([k,v])=>'<option value="'+k+'" '+(p.sort===k?"selected":"")+'>'+v+'</option>').join("")
 const categories=Object.entries({"":"All",...types}).map(([k,label])=>btn("bagCategory:"+k,label,"",bagCategory===k?"on":"")).join("")
 return '<div class="inventory">'+loadout()+'<main class="pack"><header>'+nav+search()+facetButton("bag",items)+'<b>'+shown.length+' / '+(eligible?.length??(magic?items.length:contents.length))+'</b></header><div class="bag-strip bag-types" data-scroll="gear-types">'+categories+craftLink(actor)+'</div>'+back+'<div class="baggrid"'+(filtered?' data-filtered':'')+' data-occupied="'+occupied+'" data-scroll="bag'+esc(folder)+(filtered?"-filtered":"")+'">'+grid+'</div>'+rows+'<div class="bag-sort">'+(magic||equip?"":'<select data-sort aria-label="Sort by">'+choices+'</select>'+btn("sort","Auto Sort"))+shop+'</div><footer>'+inventorySummary(actor.inventory)+btn('wallet','<span>'+walletCoins(coins)+'</span>',loc('USIWallet.hint')+' · '+denominations.map(k=>Number(coins?.[k]??0)+' '+k.toUpperCase()).join(' · '),'usi-wallet')+'</footer></main>'+gearInspector(cards[selected])+'</div>'
}


const skillNames={acr:"Acrobatics",arc:"Arcana",ath:"Athletics",cra:"Crafting",dec:"Deception",dip:"Diplomacy",itm:"Intimidation",med:"Medicine",nat:"Nature",occ:"Occultism",prf:"Performance",rel:"Religion",soc:"Society",ste:"Stealth",sur:"Survival",thi:"Thievery"}
function stats(){
 const key=keyAbilityOf(actor)
 return Object.entries(actor.system.abilities||{}).map(([k,v])=>'<strong'+(k===key?' class="usi-key" title="Key attribute"':'')+'>'+(k===key?glyph("key"):"")+k.toUpperCase()+'<br>'+sign(v.mod)+'</strong>').join("")
}
let pcEditor=null,pcPending=Promise.resolve()
const pcUnlocked=()=>enabled("edit")&&!!actor?.isOwner&&actor===pcEditor&&tab==="character"
function pcLock(){
 if(actor?.type==="familiar")return ""
 if(actor?.type==="npc"||actor?.type==="vehicle")return ""
 if(!enabled("edit")||!actor?.isOwner||!enabled("character"))return ""
 if(tab!=="character")return '<span aria-hidden="true" class="pc-lock-space"></span>'
 const edit=pcUnlocked()
 return btn("pcLock",glyph(edit?"unlock":"lock"),edit?"Lock character":"Unlock character to edit values",edit?"pc-lock on":"pc-lock").replace("<button ",'<button aria-pressed="'+edit+'" ')
}
function pcEffect(a){
 return a.items.find(x=>x.type==="effect"&&x.flags?.[ID]?.sheetAdjustments===true)
}
function pcFields(a){
 const s=a.system,attr=s.attributes??{},hp=attr.hp,hero=s.resources?.heroPoints
 const fields=new Map()
 const add=(id,label,value,opt={})=>{if(Number.isFinite(value))fields.set(id,{id,label,value,...opt})}
 const speed=a.movement?.speeds?.land??s.movement?.speeds?.land??attr.speed
 const dc=a.classDC,stats={...a.saves,perception:a.perception,...a.skills}
 add("hp","HP",hp?.value,{path:"system.attributes.hp.value",min:0,max:hp?.max})
 add("hpMax","Maximum HP",hp?.max,{selector:"hp",min:1})
 add("temporary","Temporary HP",hp?.temp??0,{path:"system.attributes.hp.temp",min:0})
 add("hero","Hero Points",hero?.value,{path:"system.resources.heroPoints.value",min:0,max:hero?.max})
 add("heroMax","Maximum Hero Points",hero?.max,{ae:"system.resources.heroPoints.max",min:0})
 add("ac","Armor Class",attr.ac?.value??a.armorClass?.dc?.value,{selector:"ac"})
 add("speed","Speed",speed?.total??speed?.value,{selector:"land-speed",min:5})
 add("classDC","Class DC",dc?.dc?.value??attr.classDC?.value,{selector:dc?.slug||"class"})
 if(a.type==="character")add("level","Level",a.level,{min:1,max:20})
 for(const [key,stat] of Object.entries(s.abilities??{})){
 if(attributes.includes(key))add("ability:"+key,abilityNames[attributes.indexOf(key)],stat.mod,{ae:"system.abilities."+key+".mod"})
 }
 for(const [key,stat] of Object.entries(stats)){
 if(stat)add("check:"+key,checkTitle(key,stat),stat.mod??stat.check?.mod,{selector:stat.slug||key})
 }
 return fields
}
function pcRuleFor(rule,f){
 return f.ae?rule.key==="ActiveEffectLike"&&rule.path===f.ae:f.selector&&rule.key==="FlatModifier"&&rule.selector===f.selector
}
function pcInput(f,source){
 if(!f)return "–"
 const modified=source.some(rule=>pcRuleFor(rule,f))
 const hint=f.label+(f.id==="hp"?" · -20 subtracts, +20 adds, 20 sets HP":"")+(modified?" · Clear to remove adjustment":"")+" · Enter to save · Esc to cancel"
 return '<input type="text" inputmode="'+(f.id==="hp"?"text":"numeric")+'" class="pc-number'+(modified?' modified':'')+'" data-pc-field="'+esc(f.id)+'" value="'+esc(f.value)+'" aria-label="'+esc(f.label)+'" title="'+esc(hint)+'" autocomplete="off">'
}
async function setPCField(a,key,raw,prior){
 if(a!==actor||!a.isOwner)return
 const value=raw.trim()
 if(key==="name"){
 if(!value||a.name!==prior||value===prior)return
 await a.update({name:value})
 pushEdit(a,"Name",async()=>{if(a.name!==value)return false;await a.update({name:prior});return true})
 return
 }
 const f=pcFields(a).get(key)
 if(!f)return
 if(String(f.value)!==prior)return warn(f.label+" changed. Please try again.")
 const clear=value===""
 let n=Number(value)
 if(key==="hp"&&!clear){
 if(/^[+-]/.test(value))n=Number(f.value)+n
 n=Math.max(0,Math.min(n,f.max??9999))
 }
 if(!clear&&(!/^[+-]?\d+$/.test(value)||!Number.isSafeInteger(n)||n<(f.min??-9999)||n>(f.max??9999)))return warn("Enter a whole number between "+(f.min??-9999)+" and "+(f.max??9999)+".")
 if(!clear&&n===f.value)return
 if(key==="level"){if(!clear)await changeLevel(a,n);return}
 if(f.path){
 if(clear)return
 await a.update({[f.path]:n})
 const applied=pcFields(a).get(key)?.value
 if(applied!==f.value)pushEdit(a,f.label,async()=>{
 if(pcFields(a).get(key)?.value!==applied)return false
 await a.update({[f.path]:f.value});return true
 })
 return
 }
 const effect=pcEffect(a),rules=structuredClone(effect?._source?.system?.rules??effect?.system.rules??[])
 const old=rules.find(rule=>pcRuleFor(rule,f))
 if(clear&&!old)return
 const rest=rules.filter(rule=>!pcRuleFor(rule,f))
 const delta=clear?0:(old?.value??0)+n-f.value
 if(delta)rest.push(f.ae?{key:"ActiveEffectLike",mode:"add",path:f.ae,value:delta}:{key:"FlatModifier",selector:f.selector,type:"untyped",value:delta,label:"Sheet · "+f.label})
 await recordEdit(a,f.label,async()=>{
 if(!rest.length&&effect)await a.deleteEmbeddedDocuments("Item",[effect.id])
 else if(effect)await effect.update({"system.rules":rest})
 else if(rest.length)await a.createEmbeddedDocuments("Item",[{type:"effect",name:"Character adjustments",img:"icons/svg/upgrade.svg",flags:{[ID]:{sheetAdjustments:true}},system:{duration:{value:-1,unit:"unlimited",expiry:null},tokenIcon:{show:false},rules:rest}}])
 })
 if(!clear&&pcFields(a).get(key)?.value!==n)warn("PF2e applied a different "+f.label+" value. Check the character's rules or use Undo.")
}
function bindPCFields(){
 host.addEventListener("focusin",e=>{if(e.target.matches("[data-pc-field]"))e.target.select()})
 host.addEventListener("keydown",e=>{
 const field=e.target
 if(!field.matches("[data-pc-field]"))return
 e.stopPropagation()
 if(e.isComposing)return
 if(e.key==="Escape"||e.key==="Enter"){
 e.preventDefault()
 if(e.key==="Escape")field.value=field.defaultValue
 field.blur()
 }
 })
 host.addEventListener("focusout",e=>{
 const field=e.target
 if(!field.matches("[data-pc-field]")||!actor?.isOwner||(field.dataset.pcField!=="name"&&!pcUnlocked()&&(!enabled("healthInput")||!["hp","temporary","hero"].includes(field.dataset.pcField))))return
 if(field.value===field.defaultValue){refresh();return}
 const a=actor,key=field.dataset.pcField,prior=field.defaultValue,raw=field.value
 pcPending=pcPending.then(()=>setPCField(a,key,raw,prior)).catch(fail).finally(refresh)
 })
}
async function rollPCAttribute(a,key){
 const stat=a.system.abilities?.[key]
 if(!stat||!attributes.includes(key)||!Number.isFinite(stat.mod))return
 const R=globalThis.Roll??foundry.dice.Roll,C=globalThis.ChatMessage??foundry.documents.ChatMessage
 const roll=await new R("1d20 "+(stat.mod<0?"- ":"+ ")+Math.abs(stat.mod)).evaluate()
 return roll.toMessage({speaker:C.getSpeaker({actor:a}),flavor:abilityNames[attributes.indexOf(key)]+" check"})
}
const recoveryPending=new WeakSet()
async function clearPCDead(a){
 if(!a?.isOwner||actor!==a||tab!=="character"||recoveryPending.has(a))return
 const before=lifeState(a)
 if(!before.dead)return
 recoveryPending.add(a)
 try{
 if(before.n>=before.max){
 if(before.max<=0)return warn("Reduce Doomed before removing Dead.")
 const dying=a.getCondition("dying")
 if(!dying||dying.isLocked)return warn("Dying is controlled by another effect.")
 await game.pf2e.ConditionManager.updateConditionValue(dying.id,a,before.max-1)
 const now=lifeState(a)
 if(now.n>=now.max)return warn("Dying is still at its limit.")
 }
 if(a.isOwner&&a.statuses?.has("dead"))await a.toggleStatusEffect("dead",{active:false,overlay:true})
 if(lifeState(a).dead)return warn("Another effect still marks this character as dead.")
 const combatant=a.combatant
 if(combatant?.isDefeated&&combatant.toggleDefeated){
 if(combatant.canUserModify?.(game.user,"update")||game.user.isGM)await combatant.toggleDefeated({to:false,overlayIcon:false})
 else warn("Dead removed. Ask the GM to clear Defeated in the combat tracker.")
 }
 }finally{recoveryPending.delete(a);refresh()}
}
async function choosePortrait(a,event){
 if(!a?.isOwner||actor!==a||tab!=="character")return
 const previous=a.img
 const save=async path=>{
 const next=path?.trim()
 if(!next||a!==actor||!a.isOwner||a.img!==previous||next===previous)return
 if(/^(?!https?:)[a-z][a-z0-9+.-]*:/i.test(next))return warn("Use a Foundry path or an HTTP(S) URL.")
 await a.update({img:next})
 pushEdit(a,"Portrait",async()=>{if(a.img!==next)return false;await a.update({img:previous});return true})
 refresh()
 }
 const Picker=globalThis.foundry?.applications?.apps?.FilePicker
 const Browser=Picker?.implementation??Picker
 if(!event?.shiftKey&&typeof Browser==="function"&&game.user.can?.("FILES_BROWSE")!==false){
 try{
 const picker=new Browser({type:"image",current:previous,callback:path=>save(path).catch(fail)})
 await picker.browse(previous||undefined)
 picker.bringToFront?.()
 return
 }catch(e){console.warn(ID,"Portrait picker unavailable",e)}
 }
 return save(await askDusk("Portrait image path or URL",previous||""))
}

async function adjustLifeTrack(a,kind,target){
 if(!a?.isOwner||actor!==a||tab!=="character"||recoveryPending.has(a)||!["wounded","dying"].includes(kind))return
 const before=lifeState(a),dying=kind==="dying"
 const max=dying?before.max:a.system.attributes.wounded?.max??3
 const current=dying?before.n:before.wounded
 // A first click (including the first pip) gains Dying. Other pips set an absolute value.
 const gain=dying&&current===0&&(target==="up"||target===1)
 const next=Math.max(0,Math.min(max,gain?before.start:target==="up"?current+1:target==="down"?current-1:target===current?current-1:target))
 if(!Number.isInteger(next)||next===current)return
 const doc=a.getCondition(kind)
 if(doc?.isLocked)return warn("This condition is controlled by another effect.")
 if(dying&&before.dead&&next>current)return
 if(next>current)await a.increaseCondition(kind,{value:next-current,max})
 else if(doc)await game.pf2e.ConditionManager.updateConditionValue(doc.id,a,next)
}
function handleLifeTrack(ev,el,reverse=false){
 const a=actor,kind=el.dataset.track,pip=ev.target.closest("[data-pip]")
 const target=reverse?"down":pip?Number(pip.dataset.pip):"up"
 if(!reverse&&!pip&&el.dataset.k==="pcRecovery")return runPCCheck("pcRecovery",ev).catch(fail)
 pcPending=pcPending.then(()=>adjustLifeTrack(a,kind,target)).catch(fail).finally(refresh)
 return pcPending
}

function lifeState(a){
 const attr=a.system.attributes??{}
 const count=key=>Number(attr[key]?.value??a.getCondition?.(key)?.system?.value?.value??0)
 const max=Math.max(0,attr.dying?.max??4-count("doomed")),n=count("dying")
 const dead=a.statuses?.has?.("dead")===true||n>=max
 const unconscious=!!a.hasCondition?.("unconscious")
 const hp=attr.hp?.value
 const canRoll=a.isOwner&&!dead&&n>0
 const wounded=count("wounded")
 return {n,max,hp,unconscious,dead,canRoll,dc:(attr.dying?.recoveryDC??10)+n,wounded,start:Math.min(max,1+wounded)}
}
async function recoveryCheck(a,event,state){
 if(state.n>0&&typeof a.rollRecovery==="function")return a.rollRecovery(event)
 const {Check,CheckModifier}=game.pf2e??{}
 const label="Recovery",dc=state.dc
 if(Check?.roll&&CheckModifier)return Check.roll(new CheckModifier("dying-recovery",{modifiers:[]},[]),{actor:a,type:"flat-check",title:label,dc:{value:dc,visible:true,label}},event)
 const R=globalThis.Roll??foundry.dice.Roll,C=globalThis.ChatMessage??foundry.documents.ChatMessage
 const roll=await new R("1d20").evaluate()
 await roll.toMessage({speaker:C.getSpeaker({actor:a}),flavor:label+" · DC "+dc})
 return roll
}
function recoveryDegree(roll,dc){
 const degree=roll.options?.degreeOfSuccess
 if([0,1,2,3].includes(degree))return degree
 if(!Number.isFinite(roll.total))return null
 const die=roll.dice?.[0]?.total??roll.total
 const base=roll.total>=dc+10?3:roll.total>=dc?2:roll.total<=dc-10?0:1
 return Math.max(0,Math.min(3,base+(die===20?1:die===1?-1:0)))
}
async function rollPCRecovery(a,event){
 if(!a?.isOwner||a!==actor||tab!=="character"||recoveryPending.has(a))return
 const before=lifeState(a)
 if(!before.canRoll)return
 recoveryPending.add(a)
 try{
 const result=await recoveryCheck(a,event,before)
 if(!result)return
 const roll=result.rolls?.[0]??(typeof result.roll==="object"&&result.roll?result.roll:result)
 const degree=recoveryDegree(roll,before.dc)
 if(degree===null)return warn("Recovery was rolled, but no degree of success was returned.")
 // Another actor update or automation may already have applied this roll.
 if(JSON.stringify(lifeState(a))!==JSON.stringify(before))return
 const next=Math.min(before.max,Math.max(0,before.n+[2,1,-1,-2][degree]))
 if(next>before.n)await a.increaseCondition("dying",{value:next-before.n,max:before.max})
 else if(next<before.n){
 const cond=a.getCondition("dying")
 if(!cond||cond.isLocked)return warn("Dying is controlled by another effect.")
 await game.pf2e.ConditionManager.updateConditionValue(cond.id,a,next)
 }
 const after=lifeState(a)
 if(after.n!==next)return warn("PF2e did not apply the expected Dying value. Check the actor's conditions.")
 if(next===0){
 if(after.hp===0&&!after.unconscious)await a.increaseCondition("unconscious")
 if(before.n>0&&lifeState(a).wounded===before.wounded&&before.wounded<(a.system.attributes.wounded?.max??3))await a.increaseCondition("wounded")
 }else if(next>=before.max&&!a.statuses?.has?.("dead"))await a.toggleStatusEffect("dead",{active:true,overlay:true})
 return roll
 }finally{recoveryPending.delete(a);refresh()}
}

function openProtectionEditor(a,category){
 if(!a.isOwner||!["immunities","weaknesses","resistances"].includes(category))return
 const sheet=a.sheet,el=document.createElement("section")
 el.dataset.category=category
 const fn=sheet.options?.actions?.openIWREditor
 if(typeof fn==="function")return fn.call(sheet,new MouseEvent("click"),el)
 const edit=sheet.activateClickListener?.(el)?.["edit-"+category]
 if(edit)return edit()
 return sheet.render({force:true})
}
const morningResets=new WeakMap()
async function campActivity(a,v,event){
 if(!a.isOwner||a.type!=="character")return
 if(v==="rest"){
 const rest=game.pf2e?.actions?.restForTheNight
 if(!rest)return a.sheet.render({force:true})
 const messages=await rest({actors:a,event})
 if(messages?.length)await (morningResets.get(a)??clearMorning(a))
 return
 }
 if(v==="daily"){
 if(event?.shiftKey&&dailyAPI()){releaseInterface();return dailyAPI().openDailiesInterface(a)}
 open("daily")
 }
}

async function runPCCheck(k,event){
 const a=actor
 await pcPending
 if(a!==actor)return
 const dialog=host.classList.contains("native-choice")
 if(!dialog&&!k.startsWith("pcCheck:"))host.classList.add("native-choice")
 try{await command(k,event)}
 finally{if(!dialog)host.classList.remove("native-choice")}
}
const proficiencyRanks=["Untrained","Trained","Expert","Master","Legendary"]
function proficiencyClass(rank){
 return Number.isInteger(rank)&&proficiencyRanks[rank]?" usi-rank-"+rank:""
}
function proficiencySelect(name,rank,field){
 const options=proficiencyRanks.map((label,i)=>'<option class="usi-rank-'+i+'" value="'+i+'"'+(rank===i?' selected':'')+'>'+label+'</option>').join("")
 return '<select class="proficiency usi-rank-'+rank+'" '+field+' aria-label="'+esc(name)+' proficiency" title="'+esc(proficiencyRanks[rank])+'">'+options+'</select>'
}
function keyAbilityOf(a){
 const key=a.class?.system?.keyAbility,details=a.system?.details?.keyability?.value
 const fixed=key?.value?.length===1?key.value[0]:null
 const choices=a.system?.build?.attributes?.manual?[details,key?.selected,fixed]:[key?.selected,fixed,details]
 return choices.find(k=>attributes.includes(k))||(a.class&&attributes.includes(a.keyAttribute)?a.keyAttribute:null)
}
function character(){
 const editing=pcUnlocked(),fields=pcFields(actor),adjustments=pcEffect(actor)?.system.rules??[]
 const input=k=>pcInput(fields.get(k),adjustments)
 const s=actor.system,attr=s.attributes??{},hp=attr.hp??{},hero=s.resources?.heroPoints
 const sizeCode=s.traits?.size?.value
 const sizeLabels={tiny:'Tiny',sm:'Small',small:'Small',med:'Medium',medium:'Medium',lg:'Large',large:'Large',huge:'Huge',grg:'Gargantuan',gargantuan:'Gargantuan'}
 const isNPC=actor.type==='npc',isPet=actor.type==='familiar'
 const sizeName=sizeLabels[sizeCode]||ruleName(sizeCode)
 const creatureTraits=Array.from(s.traits?.value??[]).map(k=>ruleName(globalThis.CONFIG?.PF2E?.creatureTraits?.[k]||k)).filter(Boolean)
 const lineage=(key)=>actor[key]?.name||actor.items.find(i=>i.type===key)?.name||s.details?.[key]?.name
 const rows=isNPC||isPet?[
  ['Actor','user',isPet?'Familiar':'NPC'],
  ['Rarity','crystal',ruleName(s.traits?.rarity)],
  ['Size','armor',sizeName],
  ['Traits','scroll',creatureTraits.join(' · ')]
 ]:[['Class','sword',lineage('class')],['Ancestry','user',lineage('ancestry')],['Heritage','crystal',lineage('heritage')],['Background','scroll',lineage('background')]]
 const origin=rows.filter(([, ,name])=>name||actor.type==='character').map(([label,icon,name])=>'<div class="pc-origin-card'+(!name?' unchosen':'')+'"'+(label==='Rarity'?rarityAttr(actor):'')+' title="'+esc(name||'Not selected')+'">'+glyph(icon)+'<div><span class="pc-origin-label">'+label+'</span><strong>'+esc((label==='Class'&&/^ru(?:-|$)/i.test(game.i18n?.lang||'')&&Object.hasOwn(game.i18n.translations?.USIRussian||{},name)?game.i18n.translations.USIRussian[name]:name)||'Not selected')+'</strong></div></div>').join('')

 const jump=(section,label)=>actor.type!=="character"||!enabled("level")?"":btn("sheetSection:"+section,section==="abilities"?"Abilities":"Manage","Open "+label+" in Advancement","pc-jump")
 const value=(name,key,tip="",icon="")=>{
 const f=fields.get(key),v=f?.value
 const rank=key==="classDC"?actor.classDC?.rank:actor.armorClass?.rank
 return '<div class="pc-value'+proficiencyClass(rank)+'" data-tip="'+esc(statText(actor,key,tip||name))+'"><span>'+glyph(icon)+esc(name)+'</span>'+(editing&&f?input(key):'<b>'+esc(v??'–')+'</b>')+'</div>'
 }
  const icons={
 hp:"M10 17 2 9C-2 2 6-1 10 5 14-1 22 2 18 9Z",
 temporary:"M10 1 18 4V9Q17 15 10 19 3 15 2 9V4ZM10 4 5 6V9Q6 13 10 16Z",
 hero:"M10 0 12.6 7.4 20 10 12.6 12.6 10 20 7.4 12.6 0 10 7.4 7.4Z"
 }
 const resource=(op,label,r)=>{
 const control=d=>btn(op+":"+d,d<0?"−":"+",(d<0?"Decrease ":"Increase ")+label,"pc-step").replace("<button ","<button "+(!actor.isOwner||(d<0?r.value<=0:r.value>=r.max)?"disabled ":""))
 const current=actor.isOwner&&(editing||enabled("healthInput"))?input(op):'<b>'+esc(r.value)+'</b>'
 const cap=r.max==null?"":'<span class="pc-cap">/</span>'+(editing?input(op+"Max"):'<span>'+esc(r.max)+'</span>')
 const icon='<svg aria-hidden="true" viewBox="0 0 20 20"><path fill="currentColor" d="'+icons[op]+'"/></svg>'
 return '<div class="pc-points '+op+'">'+icon+'<span>'+label+'</span>'+(op==='hero'?control(-1):'')+'<div class="pc-count">'+current+cap+'</div>'+(op==='hero'?control(1):'')+'</div>'
 }
 const health=hp.max?Math.min(100,Math.max(0,100*hp.value/hp.max)):0
 const title=actor.isOwner?'<input class="pc-name'+(editing?'':' quick-name')+'" data-pc-field="name" title="Edit character name" aria-label="Name" value="'+esc(actor.name)+'">':'<h2>'+esc(actor.name)+'</h2>'
 const identity=editing&&fields.has('level')?'Level '+input('level'):'Level '+esc(actor.level??'–')
 const portrait=actor.isOwner?btn("pcImage",img(actor)+glyph("pencil"),"Change portrait · Shift-click to enter an image path or URL","pc-portrait"):'<div class="pc-portrait">'+img(actor)+'</div>'
 const profileLink=jump('abilities','Abilities')||btn('native','Open sheet','Open the PF2e sheet','pc-jump')
 const identityBlock=portrait+'<div class="pc-identity">'+title+'<strong class="pc-level-badge">'+identity+'</strong></div>'
 const shieldData=attr.shield,held=actor.heldShield||actor.items.get?.(shieldData?.itemId)
 const equipped=!!(held||shieldData?.itemId||shieldData?.raised)
 const shieldHP=held?.hitPoints??held?.system?.hp??shieldData?.hp
 const shieldState=held?.isDestroyed||shieldData?.destroyed?'Destroyed':held?.isBroken||shieldData?.broken?'Broken':shieldData?.raised?'Raised':'Lowered'
 const hardness=held?.hardness??held?.system?.hardness??shieldData?.hardness
 const shieldTip=equipped?[held?.name||shieldData?.name||'Shield',shieldState,'HP '+(shieldHP?.value??'–')+' / '+(shieldHP?.max??'–'),'Hardness '+(hardness??'–')].join(' · '):'No shield equipped · Open inventory'
 const shield=btn(held?'pcShield':'tab:bag','<span>'+glyph('shield')+(equipped&&shieldState!=='Lowered'?shieldState:'Shield')+'</span>'+(equipped?'<b>'+esc(shieldHP?.value??'–')+' / '+esc(shieldHP?.max??'–')+'</b><small>Hardness '+esc(hardness??'–')+'</small>':'<b>–</b>'),shieldTip,'pc-value usi-shield pc-shield '+(equipped?shieldState.toLowerCase():'empty'))
 const defence='<section class="pc-combat-panel"><h3>Defences</h3><div class="pc-defence">'+value('AC','ac','Armor Class','armor')+value('Class DC','classDC','Class DC','star')+shield+'</div></section>'

 const hpCell=(key,label,raw,tone,canEdit)=>{
 const field=canEdit&&fields.has(key)?input(key):'<b>'+esc(raw??'–')+'</b>'
 return '<div class="pc-hp-cell '+tone+'"><span>'+label+'</span>'+field+'</div>'
 }
 const hpEditable=actor.isOwner&&(editing||enabled('healthInput'))
 const hpGrid=hp.max!=null?'<div class="pc-hp-grid" style="--hp-color:'+healthColor(health)+'">'+hpCell('temporary','Temp HP',hp.temp??0,'temporary',hpEditable)+hpCell('hp','Current HP',hp.value,'current',hpEditable)+hpCell('hpMax','Max HP',hp.max,'maximum',editing)+'</div><div class="pc-meter" aria-label="Current HP '+esc(hp.value)+' of '+esc(hp.max)+'"><i style="width:'+health+'%;background:'+healthColor(health)+'"></i></div>':''
 const healthPanel='<section class="pc-vitals-panel"><h3>Hit Points</h3><div class="pc-health">'+hpGrid+(hero?resource('hero','Hero Points',hero):'')+'</div></section>'
  const speeds=actor.movement?.speeds??s.movement?.speeds??{},legacy=attr.speed
 const speedRow=[['Land','land'],['Swim','swim'],['Climb','climb'],['Fly','fly'],['Burrow','burrow']].map(([label,key])=>{
 const stat=speeds[key]??(key==='land'?legacy:legacy?.otherSpeeds?.find?.(x=>x.type===key))
 const amount=key==='land'?fields.get('speed')?.value:(stat?.total??stat?.value??(typeof stat==='number'?stat:undefined))
 const hasSpeed=Number.isFinite(amount)&&amount>0
 const roll=!hasSpeed&&['swim','climb'].includes(key)&&enabled('checks')&&actor.isOwner&&cards['b:'+key]
 const shown=editing&&key==='land'&&fields.has('speed')?input('speed'):hasSpeed?'<b>'+esc(amount)+' <small>ft</small></b>':roll?btn('use:b:'+key,glyph('dice'),label+' action','pc-speed-roll'):'<b class="pc-speed-empty">–</b>'
 return '<div class="pc-speed" data-tip="'+esc(String(stat?.breakdown||label+' speed'))+'"><span>'+label+'</span>'+shown+'</div>'
 }).join('')
 const movement='<section class="pc-movement-panel"><h3>Speeds</h3><div class="pc-speeds">'+speedRow+'</div></section>'
  const ranks=proficiencyRanks
 const check=([key,stat],skill=false)=>{
 const name=checkTitle(key,stat),rank=stat.rank??0
 const dots=skill?'<span class="pc-rank" aria-hidden="true">'+[1,2,3,4].map(n=>'<i class="'+(n<=rank?"lit":"")+'"></i>').join("")+'</span>':""
 const tip=["Roll "+name,sign(stat.mod??stat.check?.mod),ranks[rank],stat.attribute?.toUpperCase?.(),stat.dc?.value!=null?"DC "+stat.dc.value:"",statText(actor,key,"",stat)].filter(Boolean).join(" · ")
 const icon=skill?"":glyph(({perception:"eye",fortitude:"shield",reflex:"reflex",will:"will"})[key]||"shield")
 const face=skill?'<span>'+esc(name)+'</span>'+(editing?"":dots):key==="perception"?'<span class="pc-save-label">'+icon+'</span>':'<span class="pc-save-label">'+icon+esc(name)+'</span>'
 if(editing&&skill){
 const loreDoc=loreDocs.find(d=>d.slug===key||d.id===stat.itemId)
 const rankField=loreDoc?'data-lore="'+esc(loreDoc.id)+'"':'data-skill="'+esc(key)+'"'
 const select=proficiencySelect(name,rank,rankField)
 return '<div class="pc-split usi-rank-'+rank+'">'+btn("roll:"+key,face,tip,"pc-roll")+select+input("check:"+key)+'</div>'
 }
 if(editing)return '<div class="pc-split usi-rank-'+rank+'">'+btn("roll:"+key,face,tip,"pc-roll")+input("check:"+key)+'</div>'
 return btn("roll:"+key,face+'<b>'+esc(sign(stat.mod??stat.check?.mod))+'</b>',tip,"pc-roll usi-rank-"+rank)
 }
 const abilityNames={str:"Strength",dex:"Dexterity",con:"Constitution",int:"Intelligence",wis:"Wisdom",cha:"Charisma"}
 const abilities=Object.entries(s.abilities??{}).map(([k,a])=>{
 const key=actor.type==='character'&&k===keyAbilityOf(actor)
 const face='<span>'+(key?glyph('key'):'')+esc(k.toUpperCase())+'</span>'
 const roll=btn("pcCheck:"+k,face+(editing?"":"<b>"+esc(sign(a.mod))+"</b>"),(key?"Key attribute · ":"")+"Roll "+abilityNames[k]+" · 1d20 "+sign(a.mod)+"\n"+abilityText(actor,k),"pc-value"+(key?" usi-key":""))
 return editing?'<div class="pc-split">'+roll+input("ability:"+k)+'</div>':roll
 }).join("")
 const perception=actor.perception||actor.saves?.perception
 const saves=Object.entries(actor.saves??{}).filter(([k,v])=>v&&k!=="perception").map(pair=>check(pair)).join("")
 const checks='<div class="pc-saves">'+(perception?'<section class="pc-perception"><h3>'+esc("Perception")+'</h3>'+check(["perception",perception])+'</section>':"")+(saves?'<section class="pc-saving"><h3>Saving Throws</h3><div>'+saves+'</div></section>':"")+'</div>'
 const all=Object.entries(actor.skills||{}).filter(([,v])=>v)
 const loreDocs=actor.items.filter(d=>d.type==="lore")
 const skillGroup=lore=>all.filter(([k,skill])=>Boolean(skill.lore||loreDocs.some(d=>d.slug===k||d.id===skill.itemId))===lore).sort(([a],[b])=>a.localeCompare(b)).map(pair=>check(pair,true)).join("")
 const lore=skillGroup(true)
 const skills='<div class="usi-skill-scroll" data-scroll="pc-skill-list" tabindex="0" aria-label="Skills and Lore"><div class="pc-skills usi-core-skills">'+skillGroup(false)+'</div>'+(lore?'<h3>Lore</h3><div class="pc-skills usi-lore-list">'+lore+'</div>':"")+'</div>'
 const centre='<main data-scroll="pc-checks"><div class="pc-bar"><h3>Attributes</h3>'+jump("boost","Attributes")+'</div><div class="pc-attributes">'+abilities+'</div>'+checks+'<div class="pc-bar"><h3>Skills</h3>'+jump("skill","Skills")+'</div>'+skills+'</main>'
 const entries=docs=>docs.map(doc=>{
 const active=selected==="pc:"+doc.id
 const amount=doc.type==="condition"?doc.system?.value?.value:null
 const name=esc(doc.name)+(amount?" "+esc(amount):"")
 const toggle=btn("inspectPC:"+doc.id,img(doc)+'<span>'+name+'</span><b>'+(active?glyph('up'):glyph('down'))+'</b>',doc.name,"pc-inspect"+(active?" on":"")).replace("<button ",'<button aria-expanded="'+active+'" ')
 return toggle+(active?'<div class="pc-copy">'+descriptionHTML(doc)+'</div>':"")
 }).join("")
 const effects=actor.items.filter(i=>["condition","effect"].includes(i.type)&&i.active!==false&&!i.flags?.[ID]?.sheetAdjustments&&(game.user.isGM||!i.system?.unidentified))
 const features=actor.items.filter(i=>isPet||isNPC?i.type==='action':i.type==='feat'&&i.system.category==='classfeature')
 const tags=(name,labels)=>labels.length?'<div class="pc-status-group"><h3>'+name+'</h3><div class="pc-tags">'+labels.map(v=>'<span>'+esc(v)+'</span>').join("")+'</div></div>':""
 const langs=Array.from(s.details?.languages?.value??[]).map(k=>ruleName(globalThis.CONFIG?.PF2E?.languages?.[k]||k))
 const senses=Array.from(s.perception?.senses??[]).filter(Boolean).map(x=>[ruleName(x.type),Number.isFinite(x.range)?x.range+" ft":""].filter(Boolean).join(" "))
 const protection='<section class="usi-protections">'+[['immunities','Immunities','star'],['weaknesses','Weaknesses','crack'],['resistances','Resistances','shield']].map(([key,label,icon])=>{
 const names=Array.from(attr[key]??[]).map(x=>x.label||[ruleName(x.type),x.value].filter(Boolean).join(" "))
 const text=names.join(' · ')||'None'
 const line=glyph(icon)+'<strong>'+label+'</strong><span>'+esc(text)+'</span>'
 const tip=(actor.isOwner?'Edit ':'')+label+' · '+text
 return actor.isOwner?btn("pcIwr:"+key,line+glyph('pencil'),tip,'usi-iwr '+key):'<div class="usi-iwr '+key+'" data-tip="'+esc(tip)+'">'+line+'</div>'
 }).join('')+'</section>'
 const camp=actor.type!=="character"||!actor.isOwner?"":'<div class="usi-camp">'+btn("pcCamp:rest",glyph("bed")+"Long Rest","Rest for the night · PF2e","usi-rest")+btn("pcCamp:daily",glyph("coffee")+"Daily Prep","Daily crafting, spells, equipment and character choices · Shift-click for PF2e Dailies if installed","usi-daily")+'</div>'

 const languageEdit=editing&&enabled("level")&&buildPlan(actor).some(t=>t.id==="lang")?btn("pcLanguages","Manage languages","Choose languages","pc-jump"):""
 const featureList=features.length&&(actor.type!=='character'||!enabled('level'))?'<div class="pc-status-group"><h3>'+(isPet?'Familiar Abilities':isNPC?'Actions':'Class Features')+'</h3>'+entries(features)+'</div>':''
 const tacticalCard=(label,content,tip='',tone='')=>'<div class="pc-tactical-card '+tone+'" data-tip="'+esc(tip||label)+'"><span>'+esc(label)+'</span><b>'+esc(content)+'</b></div>'
 const conditionValue=key=>{
 const doc=effects.find(x=>x.slug===key||x.system?.slug===key)
 return Math.max(0,Number(attr[key]?.value??doc?.system?.value?.value??doc?.value)||0)
 }
 const dying=conditionValue('dying'),wounded=conditionValue('wounded'),doomed=conditionValue('doomed')
 // Prepared PF2e attributes already incorporate Doomed and changes to the dying threshold.
 const dyingMax=Number.isFinite(attr.dying?.max)?Math.max(0,attr.dying.max):Math.max(0,4-doomed)
 const woundMax=Number.isFinite(attr.wounded?.max)?Math.max(0,attr.wounded.max):3
 const lifeStatus=lifeState(actor),dead=lifeStatus.dead
 const critical=!dead&&dying>0&&dyingMax-dying===1
 const low=!dead&&!dying&&health>0&&health<=15
 const state=dead?'Dead':dying?'Dying':hp.value===0?(lifeStatus.unconscious?'Stable':'0 HP'):actor.modeOfBeing==='undead'?'Undead':actor.modeOfBeing==='construct'?'Construct':'Living'
 const lifeMeter=(name,n,max,kind)=>{
 const tip=name+' '+n+' / '+max+(kind==='dying'&&doomed?' · Doomed '+doomed:'')+(kind==='dying'&&critical?' · One step from death':'')
 const dots=Array.from({length:Math.min(8,max)},(_,k)=>'<i data-pip="'+(k+1)+'" class="'+(k<n?'lit':'')+'"></i>').join('')
 const active=kind==="dying"&&lifeStatus.canRoll
 const cls="pc-life-track "+kind+(n?" marked":"")
 const label='<span>'+name+(active?glyph("dice"):"")+'</span><div class="pc-pips" aria-hidden="true">'+dots+'</div><b>'+n+'/'+max+'</b>'
 if(actor.isOwner&&max>0){
 const hint=active?"Roll recovery · DC "+lifeStatus.dc:kind==="dying"&&!dead?"Start at Dying "+lifeStatus.start+(wounded?" (1 + Wounded "+wounded+")":""):"Increase "+name
 return btn(active?"pcRecovery":"pcTrack:"+kind,label,tip+" · "+hint+" · Click a segment to set · Right-click to decrease",cls).replace("<button ",'<button data-track="'+kind+'" ')
 }
 return '<div class="'+cls+'" data-tip="'+esc(tip)+'" aria-label="'+esc(tip)+'">'+label+'</div>'
 }
 const detail=critical?'Critical':dead||dying||!health?'':Math.max(1,Math.round(health))+'% HP'
 const stateLabel=dead&&actor.isOwner?btn('pcClearDead',glyph('heart')+'<b>Dead</b>'+glyph('undo'),lifeStatus.n>=lifeStatus.max?'Remove Dead and lower Dying below its limit':'Remove Dead','pc-clear-dead'):glyph('heart')+'<b>'+state+'</b>'
 const life=hp.max!=null?'<div class="pc-life'+(dead?' dead':critical?' critical':dying?' dying-now':low?' low':!health?' at-zero':'')+'"><div class="pc-life-state">'+stateLabel+(detail?'<span>· '+detail+'</span>':'')+(doomed?'<em>Doomed '+doomed+'</em>':'')+'</div>'+((actor.type==='character'||attr.dying||dying||wounded)?'<div class="pc-tracks">'+lifeMeter('Dying',dying,dyingMax,'dying')+lifeMeter('Wounded',wounded,woundMax,'wounded')+'</div>':'')+'</div>':''
 const saveDCs=isNPC?['fortitude','reflex','will'].map(key=>{
 const dc=actor.saves?.[key]?.dc?.value
 return Number.isFinite(dc)?tacticalCard(ruleName(key),dc,ruleName(key)+' DC'):''
 }).join(''):''
 const strip=(name,cells)=>cells?'<div class="pc-status-group pc-aux"><h3>'+name+'</h3><div class="pc-tactical-grid">'+cells+'</div></div>':''
 const tacticalDetails=strip('Saving Throw DCs',saveDCs)
 const conditionGroup='<div class="pc-status-group pc-conditions"><h3>Conditions &amp; Effects</h3>'+(entries(effects)||'<small>'+glyph('heart')+'No active conditions or effects.</small>')+'</div>'
 const details=conditionGroup+tags('Languages',langs)+(languageEdit?'<div class="pc-status-group">'+languageEdit+'</div>':'')+tags('Senses',senses)+proficiencyList(actor)+featureList
 const profile='<aside class="pc-details pc-profile pc-vanguard" data-scroll="pc-profile">'+identityBlock+defence+healthPanel+life+movement+'</aside>'
 const status='<section class="pc-status-panel">'+(actor.type==="character"?classSeal(actor):"")+'<div class="pc-status-content" data-scroll="pc-status-'+esc(actor.uuid||actor.id)+'">'+tacticalDetails+details+'</div></section>'
 // Render the final spacing immediately. Overflow belongs to the inner status list.
 const right='<aside class="pc-details pc-record usi-overview pc-tight"><div class="pc-origins">'+origin+'</div>'+camp+protection+status+(actor.type==='character'&&actor.isOwner?'<div class="usi-profile-links">'+btn('bio',glyph('book')+'Biography','Open biography','pc-jump')+profileLink+'</div>':profileLink)+'</aside>'
  return '<div class="pc-sheet'+(editing?" pc-edit":"")+'">'+profile+centre+right+'</div>'
}
function revealPCInspection(previous){
 const body=host.querySelector(".pc-status-content")
 const button=body?.querySelector(".pc-inspect.on")
 if(!button||button.dataset.k===previous)return
 const box=body.getBoundingClientRect(),row=button.getBoundingClientRect()
 // Reveal the heading and start of the description without moving the whole sheet.
 if(row.top<box.top||row.bottom+80>box.bottom)body.scrollTop+=row.top-box.top-4
}
async function adjustSheetPoints(a,op,delta){
 if(!a.isOwner||![-1,1].includes(delta))return
 const hero=op==="hero",temp=op==="temporary",key=temp?"temp":"value"
 const resource=()=>hero?a.system.resources?.heroPoints:a.system.attributes.hp
 const data=resource()
 if(!data)return
 const old=data[key]??0,next=Math.max(0,Math.min(temp?Infinity:data.max,old+delta))
 if(!Number.isFinite(next)||old===next)return
 const path=hero?"system.resources.heroPoints.value":"system.attributes.hp."+key
 await a.update({[path]:next})
 pushEdit(a,hero?"Hero Points":temp?"Temporary HP":"HP",async()=>{
 if(resource()?.[key]!==next)return false
 await a.update({[path]:old})
 return true
 })
}


let taskKey="",seenLevel=0,spellTarget=""
const attributes=["str","dex","con","int","wis","cha"]
const featLabels={class:"Class feat",skill:"Skill feat",general:"General feat",ancestry:"Ancestry feat",archetype:"Free archetype",mythic:"Mythic feat"}
function buildPlan(a){try{return actorPlan(a)}catch(err){console.error(ID,"Advancement data",err);return []}}
function actorPlan(a){
 const tasks=[]
 if(a?.type!=="character")return tasks
 const add=(n,id,title,done,extra={})=>{
 if(n>=1&&n<=20)tasks.push({n:+n,id,title,done:!!done,...extra})
 }
 const build=a.system.build||{},attr=build.attributes,c=a.class?.system
 for(const kind of ["ancestry","heritage","background","class"]){
 const doc=a[kind]||a.items.find(i=>i.type===kind)
 add(1,kind,kind[0].toUpperCase()+kind.slice(1),doc,{kind,doc})
 }
 if(attr&&!attr.manual){
 for(const source of ["ancestry","background"]){
 const doc=a[source],sys=doc?.system
 if(!sys)continue
 const alt=sys.alternateAncestryBoosts
 const pools=Object.entries(sys.boosts||{}).filter(([,b])=>b.value?.length).sort((a,b)=>a[1].value.length-b[1].value.length)
 const picked=alt??pools.map(([,b])=>b.selected).filter(Boolean)
 if(alt){
 for(let j=0;j<2;j++)add(1,"alt"+j,"Ancestry boost",alt[j],{choice:alt[j],options:attributes.filter(k=>!alt.includes(k)),docTarget:doc,path:"system.alternateAncestryBoosts",append:alt})
 }else for(const [key,b] of pools){
 add(1,source+"-"+key,source==="ancestry"?"Ancestry boost":"Background boost",b.selected,{choice:b.selected,options:b.value.filter(k=>!picked.includes(k)),docTarget:doc,path:"system.boosts."+key+".selected"})
 }
 }
 if(c?.keyAbility?.value?.length)add(1,"key","Key attribute",c.keyAbility.selected,{choice:c.keyAbility.selected,options:c.keyAbility.value,docTarget:a.class,path:"system.keyAbility.selected"})
 const gradual=game.pf2e?.settings?.variants?.gab
 for(const base of [1,5,10,15,20]){
 const picked=attr.boosts?.[base]||[]
 for(let j=0;j<4;j++){
 const n=gradual&&base>1?base-3+j:base
 if(n<=a.level&&j>=(attr.allowedBoosts?.[base]??0))continue
 add(n,"boost-"+base+"-"+j,"Attribute boost "+(j+1)+"/4",picked[j],{choice:picked[j],options:attributes.filter(k=>!picked.includes(k)),base})
 }
 }
 }
 const langs=build.languages
 if(langs?.max>0)add(1,"lang","Languages "+langs.value+"/"+langs.max,langs.value>=langs.max,{language:true,left:Math.max(0,langs.max-langs.value)})
 const freeArchetype=faSetting().value
 const groups=a.feats?.values?Array.from(a.feats.values()):[]
 for(const group of groups){
 for(const slot of group.slots?.values?group.slots.values():Object.values(group.slots||{})){
 if(group.id==="archetype"&&!freeArchetype&&!slot?.feat)continue
 if(!slot?.level||slot.level>a.level||slot.id===a.background?.id)continue
 const placed=slot.feat||a.items.find(x=>x.type==="feat"&&slot.id&&x.system.location===slot.id)
 add(slot.level,"feat-"+group.id+"-"+slot.id,featLabels[group.id]||group.id,placed,{group,slot,doc:placed})
 }
 }
 const future={...(a.class?.grantedFeatSlots||{})}
 if(freeArchetype)future.archetype=[2,4,6,8,10,12,14,16,18,20]
 else delete future.archetype
 for(const [id,slots] of Object.entries(future))for(const slot of slots){
 const n=slot.level??slot
 if(n>a.level)add(n,"future-"+id+n,featLabels[id]||id,false)
 }
 if(c&&a._source?.system?.skills){
 const trained=[...(c.trainedSkills?.value||[]),...(a.background?.system?.trainedSkills?.value||[])]
 const free=new Set(trained)
 const count=Math.max(0,(c.trainedSkills?.additional??0)+(a.system.abilities?.int?.mod||0)+trained.length-free.size)
 const raw=a._source.system.skills
 const skills=Object.entries(a.skills||{}).filter(([,s])=>!s.lore)
 const spent=skills.flatMap(([k,s])=>{
 const rank=Math.min(raw[k]?.rank||0,s.rank)
 return Array.from({length:rank},(_,i)=>({k,rank:i+1})).filter(x=>x.rank>1||!free.has(k))
 })
 const budget=[...Array(count).fill(1),...(c.skillIncreaseLevels?.value||[])].sort((a,b)=>a-b)
 const assigned={...a.flags?.[LEGACY_ID]?.skillChoices,...a.getFlag?.(ID,"skillChoices")}
 const records=budget.map((n,i)=>({n,id:n===1?"train-"+i:"raise-"+n}))
 for(const row of records){
 const saved=assigned[row.id]
 const index=spent.findIndex(x=>saved&&saved.k===x.k&&saved.rank===x.rank)
 if(index>=0&&row.n<=a.level)row.used=spent.splice(index,1)[0]
 }
 for(const row of records){
 const {n,id}=row,limit=n===1?1:n<7?2:n<15?3:4
 if(!row.used&&n<=a.level){
 const i=spent.findIndex(x=>x.rank<=limit)
 if(i>=0){row.used=spent.splice(i,1)[0];row.estimated=true}
 }
 const used=row.used
 add(n,id,n===1?"Skill training":"Skill increase",used,{skill:true,limit,choice:used?(a.skills[used.k]?.label||used.k)+(row.estimated?" (estimated)":""):""})
 }
 }
 return tasks
}
function outstanding(plan,a=actor){return plan.filter(t=>!t.done&&t.n<=a.level)}
function resetTask(){
 archetypePath=""
 lorePage=-1
 resetBrowsers();includeUnmet=true;classArchetypes=false
 featMin=1;featMax=0;featDirection=1
 spellTarget=taskKey=query=selected=catalogKey=""
 catalog=[];advPage=0
}
function returnToAdvancement(a,n){
 if(actor!==a)return
 tab="level";popup=prep=""
 openLevel(n)
}
function openAdvancementTab(key){
 resetTask();sub=key
 if(key==="bonusBrowse"){level=actor.level;featMax=20}
 if(key==="abilities"){level=actor.level;abilityGroup="all";foldedAbilities.clear()}
}
function openLevel(n){
 resetTask();level=n;sub="overview"
}
let featMin=1,featMax=0,featDirection=1,includeUnmet=true,classArchetypes=false
const featLevel=i=>Number(i.system?.level?.value??1)
function featRange(plan){
 const min=plan?0:1,max=plan?Math.max(1,plan.top):20
 const low=plan?Math.min(rankLow,max):featMin,high=plan?Math.min(rankHigh,max):featMax||level
 const l=(low-min)/(max-min),h=(high-min)/(max-min)
 const thumb=(id,v)=>'<input type="range" min="'+min+'" max="'+max+'" step="1" aria-label="'+id+(plan?' rank':' level')+'" data-feat-range="'+id+'" value="'+v+'">'
 return '<div class="feat-range"><span'+(plan?' data-tip="Rank 0 = Cantrips"':'')+'>'+(plan?'Rank':'Lv.')+'</span><output>'+low+'</output><div class="level-track" style="--lo:'+l*100+'%;--hi:'+h*100+'%">'+thumb("From",low)+thumb("To",high)+'<i aria-hidden="true"><b></b></i></div><output>'+high+'</output></div>'
}
function adjustRange(track,low,high){
 const values=track.parentElement.querySelectorAll("output"),inputs=track.querySelectorAll("input")
 const min=+inputs[0].min,span=+inputs[0].max-min
 values[0].value=inputs[0].value=low
 values[1].value=inputs[1].value=high
 track.style.setProperty("--lo",(low-min)*100/span+"%")
 track.style.setProperty("--hi",(high-min)*100/span+"%")
 if(min===0)setRanks(low,high)
 else{featMin=low;featMax=high}
 closeReader();selected="";advPage=0
}
function rangeInput(field){
 const track=field.parentElement,[a,b]=track.querySelectorAll("input")
 const v=+field.value
 adjustRange(track,field===a?v:Math.min(+a.value,v),field===b?v:Math.max(+b.value,v))
}
function dragRange(e,track){
 if(e.button!==0||busy)return
 e.preventDefault();e.stopPropagation()
 const box=track.getBoundingClientRect(),width=box.width-18*box.width/track.offsetWidth
 const origin=box.left+(box.width-width)/2
 const [a,b]=track.querySelectorAll("input"),min=+a.min,max=+a.max
 const pos=ev=>Math.max(min,Math.min(max,min+(max-min)*(ev.clientX-origin)/width))
 const start=pos(e),lo=+a.value,hi=+b.value
 let lower=lo===hi?null:start<(lo+hi)/2
 const id=e.pointerId
 track.setPointerCapture?.(id)
 const move=ev=>{
 if(ev.pointerId!==id)return
 const x=pos(ev),v=Math.round(x)
 if(lower===null){if(v===lo)return;lower=v<lo}
 const left=lower?Math.min(v,hi):lo,right=lower?hi:Math.max(v,lo)
 if(+a.value!==left||+b.value!==right)adjustRange(track,left,right)
 const dragging=ev.type==="pointermove"
 track.classList.toggle("dragging",dragging)
 const point=dragging?(lower?Math.min(x,hi):Math.max(x,lo)):(lower?left:right)
 track.style.setProperty(lower?"--lo":"--hi",(point-min)*100/(max-min)+"%")
 }
 const end=ev=>{
 if(ev.pointerId!==id)return
 track.removeEventListener("pointermove",move)
 track.removeEventListener("pointerup",end)
 track.removeEventListener("pointercancel",end)
 track.removeEventListener("lostpointercapture",end)
 if(ev.type==="pointerup")move(ev)
 track.classList.remove("dragging")
 refresh()
 }
 track.addEventListener("pointermove",move)
 for(const type of ["pointerup","pointercancel","lostpointercapture"])track.addEventListener(type,end)
 move(e)
}
function faSetting(){
 const registry=game.settings?.settings
 const key=Array.from(registry?.keys?.()||[]).find(k=>/^pf2e\.(?:(?:variant(?:rules)?s?\.)?free[-.]?archetype(?:variant)?|variants?\.fa)$/i.test(k))
 if(key){
 const name=key.slice(5);let value
 try{value=game.settings.get("pf2e",name)}catch{}
 if(typeof value==="boolean")return {name,value}
 }
 return {value:!!game.pf2e?.settings?.variants?.fa}
}
function faButton(){
 const {name,value}=faSetting(),can=game.user?.isGM&&name
 return '<button type="button" class="fa-toggle" role="switch" aria-checked="'+value+'" data-k="freeArchetype" '+(can?"":"disabled")+' data-tip="'+(can?"World rule · applies to all characters":game.user?.isGM?"Manage in PF2e variant rules":"World rule · GM only")+'">Free Archetype <b>'+(value?"On":"Off")+'</b></button>'
}
async function toggleFA(){
 const {name,value}=faSetting()
 if(!game.user?.isGM||!name)return
 if(!await askDusk((value?"Disable":"Enable")+" Free Archetype for every character in this world? This changes the PF2e world setting."))return
 if(!game.user?.isGM||faSetting().value!==value)return
 await game.settings.set("pf2e",name,!value)
 openLevel(level)
 ui.notifications.info("Free Archetype "+(value?"disabled":"enabled")+". Reload if the PF2e sheet has not updated.")
}
function featContext(a){
 const norm=s=>String(s??"").trim().toLowerCase().replace(/[’‘]/g,"'").replace(/[-_ ]+/g," ")
 const owned=new Set(),known=new Set(),classes=new Set(),counts=new Map()
 for(const i of a.items||[]){
 for(const v of [i.name,i.slug,i.system?.slug])if(v)owned.add(norm(v))
 if(i.type==="feat")for(const id of [i.sourceId,i.system?.slug].filter(Boolean))counts.set(id,(counts.get(id)||0)+1)
 }
 for(const i of catalog){
 if(i.type!=="feat")continue
 if(i.name)known.add(norm(i.name))
 if(i.system?.slug)known.add(norm(i.system.slug))
 }
 const classTraits=Object.keys(globalThis.CONFIG?.PF2E?.classTraits||{})
 for(const k of classTraits)classes.add(k)
 for(const i of catalog)if(i.system?.category==="class")for(const k of i.system.traits?.value||[])if(["fighter","magus","monk","rogue","wizard","sorcerer","cleric","bard","witch","druid","ranger","barbarian","champion","investigator","oracle","alchemist","swashbuckler","kineticist","psychic","summoner","gunslinger","inventor","thaumaturge","animist","exemplar","guardian","commander"].includes(k))classes.add(k)
 const myClasses=featAccess(a).classes
 const skillMap=new Map()
 for(const [k,s] of Object.entries(a.skills||{}))for(const v of [k,s.label,skillNames[k]])if(v)skillMap.set(norm(v),s)
 return {norm,owned,known,classes,myClasses,counts,skillMap}
}
function featStatus(a,i,t,ctx=featContext(a)){
 const missing=[],review=[],sys=i.system||{},traits=sys.traits?.value||[],{norm,owned,known,classes,myClasses,counts,skillMap}=ctx
 const cap=t?.n??Math.min(level,a.level)
 if(featLevel(i)>cap)missing.push("Requires level "+featLevel(i)+" · "+(t?"slot":"character")+" level "+cap)
 const category=t?.group?.id
 if(category==="class"||!t&&sys.category==="class"){
 const requires=traits.filter(k=>classes.has(k)||myClasses.has(k))
 if(requires.length&&myClasses.size&&!requires.some(k=>myClasses.has(k))&&!traits.includes("archetype")&&!traits.includes("dedication"))missing.push("Class: "+requires.map(ruleName).join(" / ")+" · yours: "+(a.class?.name||[...myClasses][0]))
 if(!requires.length&&!traits.includes("archetype")&&!traits.includes("dedication")&&sys.category==="class")review.push("Check class access")
 }
 if(sys.onlyLevel1&&cap>1)missing.push("Only available at level 1")
 const max=sys.maxTakable
 if(traits.includes("dedication")&&a.items?.some?.(x=>x.type==="feat"&&x.system?.traits?.value?.includes("dedication")))review.push("Check your previous dedication restriction")
 if(max>0&&Math.max(counts.get(i.uuid)||0,counts.get(sys.slug)||0)>=max)missing.push("Already taken · limit "+max)
 const ranks=["untrained","trained","expert","master","legendary"]
 const attrs={strength:"str",dexterity:"dex",constitution:"con",intelligence:"int",wisdom:"wis",charisma:"cha"}
 function requirement(raw){
 const r=norm(raw.replace(/@UUID\[[^\]]+\]\{([^}]+)\}/gi,"$1").replace(/\.$/,""))
 if(owned.has(r))return true
 let m=r.match(/^(trained|expert|master|legendary) in (.+)$/)
 if(m){
 const weapon=m[2].match(/^(simple|martial|advanced|unarmed)(?: weapons?| attacks?)?$/)
 const armor=m[2].match(/^(light|medium|heavy|unarmored)(?: armou?r| defense)?$/)
 const key=weapon?.[1]||armor?.[1]
 if(key){
 const table=a.system.proficiencies?.[weapon?"attacks":"defenses"]
 const rank=table?.[key]?.rank??a.system.martial?.[key]?.rank
 if(Number.isInteger(rank))return rank>=ranks.indexOf(m[1])||raw+" · current: "+ranks[rank]
 }
 }
 if(m&&skillMap.has(m[2])){
 const s=skillMap.get(m[2])
 if(Number.isInteger(s.rank))return s.rank>=ranks.indexOf(m[1])||raw+" · current: "+ranks[s.rank]
 }
 m=r.match(/^(strength|dexterity|constitution|intelligence|wisdom|charisma|str|dex|con|int|wis|cha) (\+?\d+)(?: or higher)?$/)
 if(m){
 const value=a.system.abilities?.[attrs[m[1]]||m[1]]?.mod,need=+m[2]>=10?Math.floor((+m[2]-10)/2):+m[2]
 if(Number.isFinite(value))return value>=need||raw+" · current: "+sign(value)
 }
 if(known.has(r)&&!/[;,]/.test(r))return "Requires "+raw
 return null
 }
 for(const item of sys.prerequisites?.value||[]){
 const raw=String(item.value??item).trim()
 if(!raw)continue
 if(/[,;]|\band\b/i.test(raw)){
 const all=raw.split(/(?:[,;]\s*(?:and\s+)?|\s+and\s+)/i).map(requirement)
 if(all.includes(null)||/\bor\b/i.test(raw))review.push(raw)
 else missing.push(...all.filter(v=>v!==true))
 continue
 }
 const prefix=raw.match(/^(trained|expert|master|legendary) in /i)?.[0]
 const results=raw.split(/\s+or\s+(?!higher\b)/i).map((text,index)=>requirement(index&&prefix&&skillMap.has(norm(text))?prefix+text:text))
 if(results.includes(true))continue
 if(results.includes(null))review.push(raw)
 else missing.push(results.join(" or "))
 }
 return {missing,review}
}
function reasonHTML(status){
 return status?[["missing","Requirements not met"],["review","Check manually"]].map(([key,title])=>status[key].length?'<div class="feat-reason '+key+'"><b>'+title+'</b><ul>'+status[key].map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul></div>':"").join(""):""
}
function traitList(value){
 if(!value)return []
 if(typeof value==="string")return [value]
 if(value instanceof Set)return [...value]
 if(Array.isArray(value))return value.map(v=>typeof v==="string"?v:v?.value??v?.slug).filter(Boolean)
 return traitList(value.values??value.value??value.selected)
}
function featAccess(a){
 const origin=kind=>a[kind]||a.items?.find?.(i=>i.type===kind)
 const ids=kind=>{
 const item=origin(kind),details=a.system?.details?.[kind]
 return [item?.slug,item?.system?.slug,details?.slug,...traitList(details?.countsAs),...traitList(item?.system?.countsAs),item&&slugOf(item)].filter(Boolean)
 }
 const ancestry=new Set(ids("ancestry")),heritage=ids("heritage")
 const base=origin("ancestry"),parents=new Set([base?.slug,base?.system?.slug,a.system?.details?.ancestry?.slug,base&&slugOf(base)].filter(Boolean))
 const classes=new Set(ids("class"))
 for(const feat of a.items||[]){
 if(feat.type!=="feat"||feat.suppressed)continue
 const adopted=feat.flags?.pf2e?.rulesSelections?.adoptedAncestry
 if(typeof adopted==="string")ancestry.add(adopted)
 }
 const heritageTraits=new Set([...ancestry,...heritage])
 const dedications=new Set()
 const normalize=v=>String(v||"").toLowerCase().replace(/[-_ ]+/g," ").trim()
 for(const feat of a.items||[])if(feat.type==="feat"&&!feat.suppressed){
 for(const v of [feat.name,feat.slug,feat.system?.slug])if(v)dedications.add(normalize(v))
 }
 const origins={ancestry,heritage:new Set(heritage),class:classes,background:new Set(ids("background"))}
 const identities={}
 for(const [kind,values] of Object.entries(origins))identities[kind]=new Set([...values,origin(kind)?.name].filter(Boolean).map(normalize))
 return {parents,heritageTraits,classes,dedications,normalize,identities,ancestryId:base?.sourceId}
}
function fitsOrigin(i,t,access,allowArch=classArchetypes){
 const sys=i.system||{},group=t?.group,slot=t?.slot
 if(i.type==="heritage"){
 const parent=sys.ancestry
 return !parent||access.parents.has(parent.slug)||!!parent.uuid&&parent.uuid===access.ancestryId
 }
 if(i.type!=="feat")return true
 const traits=traitList(sys.traits?.value),category=sys.category
 const arch=traits.includes("archetype")||traits.includes("dedication")
 const matches=set=>traits.some(v=>set.has(v))
 const slotTraits=traitList(slot?.filter?.traits)
 const groupTraits=traitList(group?.filter?.traits)
 const allowed=slotTraits.length?slotTraits:groupTraits
 if(allowed.length&&!traits.some(v=>allowed.includes(v))&&(slotTraits.length||!(category==="ancestry"&&matches(access.heritageTraits)||category==="class"&&arch&&allowArch)))return false
 for(const prerequisite of sys.prerequisites?.value||[]){
 const text=access.normalize(prerequisite.value??prerequisite)
 if(/[,;]|\b(?:or|and)\b/.test(text))continue
 const m=text.match(/^([a-z][a-z' ]*) (ancestry|heritage|class|background)$/)
 if(m&&!/^(any|a|an|another|your|one|versatile|a versatile|a common|a rare|a specific) /.test(text)&&!access.identities[m[2]].has(m[1]))return false
 }
 if(category==="classfeature"||category==="ancestryfeature")return false
 if(category==="ancestry"||group?.id==="ancestry"){
 if(!matches(access.heritageTraits))return false
 }
 if(category==="class"&&!arch){
 if(!matches(access.classes))return false
 }
 if(group?.id==="archetype"&&!arch)return false
 if(arch&&!traits.includes("dedication")){
 const reqs=(sys.prerequisites?.value||[]).map(r=>access.normalize(r.value??r))
 const required=reqs.filter(r=>/^[^,;]+ dedication$/.test(r)&&!r.includes(" or "))
 if(required.some(r=>!access.dedications.has(r)))return false
 }
 return true
}
function featAliases(a,access,plan,cap){
 const slots=new Map(plan.filter(t=>t.group&&t.doc).map(t=>[t.doc.id,t.n]))
 const source=new Map(catalog.filter(x=>x.uuid).map(x=>[x.uuid,x]))
 const normalize=v=>access.normalize(v).replace(/[’‘]/g,"'")
 const names=x=>[x.name,x.slug,x.system?.slug,x.sourceId,x._stats?.compendiumSource,x.uuid].filter(Boolean).map(normalize)
 const learned=[]
 for(const x of a.items){
 if(x.type!=="feat"||x.suppressed||(slots.get(x.id)??x.system.level?.taken??0)>cap)continue
 const original=source.get(x.sourceId||x._stats?.compendiumSource)
 learned.push({x,keys:names(x).concat(original?names(original):[])})
 }
 const match=(x,aliases)=>{
 for(const req of x.system?.prerequisites?.value||[]){
 const text=normalize(req.value??req)
 const refs=Array.from(text.matchAll(/@uuid\[([^\]]+)\]/g),m=>m[1])
 const parts=text.split(/[,;]|\s+(?:or|and|или|и)\s+/)
 for(const key of [text,...refs,...parts]){
 const base=aliases.get(key.trim())
 if(base&&base!==x)return base
 }
 }
 }
 return {learned,names,match}
}
function featUpgradeLookup(a,access,plan,cap,only=""){
 const {learned,match}=featAliases(a,access,plan,cap),aliases=new Map()
 for(const {x,keys} of learned){
 if(only&&x.id!==only||x.isFeature||x.system.category?.endsWith("feature"))continue
 for(const key of keys)aliases.set(key,x)
 }
 const found=new Map()
 return x=>{
 if(x.type!=="feat")return null
 if(!found.has(x))found.set(x,match(x,aliases))
 return found.get(x)
 }
}
function archetypeChoices(a,access,plan,cap){
 const aliases=new Map(),owned=new Set()
 const {learned,names,match:findParent}=featAliases(a,access,plan,cap)
 const isDedication=x=>traitList(x.system?.traits?.value).includes("dedication")
 const pending=[]
 for(const {x,keys} of learned){
 if(isDedication(x)||keys.some(k=>k.endsWith(" dedication"))){
 for(const k of keys){aliases.set(k,x);owned.add(k)}
 }else if(traitList(x.system.traits?.value).includes("archetype"))pending.push({x,keys})
 }
 const match=x=>findParent(x,aliases)
 // Follow prerequisites through improvements the character already owns.
 for(let changed=true;changed&&pending.length;){
 changed=false
 for(let j=pending.length-1;j>=0;j--){
 const {x,keys}=pending[j],parent=match(x)
 if(!parent)continue
 for(const key of keys)aliases.set(key,parent)
 pending.splice(j,1);changed=true
 }
 }
 return x=>{
 if(isDedication(x))return {rank:names(x).some(k=>owned.has(k))?2:1}
 const parent=match(x)
 return {rank:parent?0:2,parent:parent?.name,parentId:parent?.id}
 }
}
function allowedItem(t,i,preview=false,access=featAccess(actor)){
 if(t.kind)return i.type===t.kind&&fitsOrigin(i,t,access)
 const sys=i.system||{},group=t.group
 if(!group||i.type!=="feat"||!preview&&featLevel(i)>t.n)return false
 const categories=traitList(group.supported)
 const defaults={class:["class"],ancestry:["ancestry"],skill:["skill"],general:["general","skill"],archetype:["class"],mythic:["mythic"]}
 if(categories.length&&!categories.includes(sys.category))return false
 if(defaults[group.id]&&!defaults[group.id].includes(sys.category))return false
 if(!categories.length&&!defaults[group.id]&&group.id!==sys.category)return false
 const arch=traitList(sys.traits?.value).some(k=>k==="archetype"||k==="dedication")
 if(group.id==="class"&&arch!==classArchetypes)return false
 const slotTypes=traitList(t.slot?.filter?.category??t.slot?.filter?.categories)
 if(slotTypes.length&&!slotTypes.includes(sys.category))return false
 return fitsOrigin(i,t,access,classArchetypes)
}
function upgradeSlots(a,item,plan,access){
 return outstanding(plan,a).filter(t=>t.group&&t.slot&&allowedItem(t,item,true,access))
 .sort((a,b)=>Number(a.n<featLevel(item))-Number(b.n<featLevel(item))||a.n-b.n||Number(b.group.id===item.system.category)-Number(a.group.id===item.system.category))
}
const languagePicks=new Set()
const pendingCount=list=>list.reduce((sum,t)=>sum+(t.done?0:t.left??1),0)
function languageState(a,t){
 const labels=globalThis.CONFIG?.PF2E?.languages||{}
 const source=a._source.system.details?.languages?.value||[]
 const granted=new Set((a.system.details.languages?.value||[]).filter(k=>!source.includes(k)))
 const options=new Map(Object.entries(labels).filter(([k])=>!granted.has(k)).map(([k,v])=>[k,loc(v)]).sort((a,b)=>a[1].localeCompare(b[1])))
 for(const k of source)if(!options.has(k))options.set(k,k)
 for(const k of languagePicks)if(!options.has(k))languagePicks.delete(k)
 const chosen=[...source.filter(k=>!languagePicks.has(k)),...[...languagePicks].filter(k=>!source.includes(k))]
 const capacity=source.length+t.left
 return {options,chosen,capacity,left:capacity-chosen.length}
}
function languagePanel(t,side=false){
 const {options,chosen,capacity,left}=languageState(actor,t)

 if(side){
 const chips=chosen.map(k=>btn("language:"+k,esc(options.get(k))+" ×","Remove "+options.get(k),"on")).join("")
 const apply=btn("saveLanguages","Apply","","adv-apply").replace("<button ","<button "+(languagePicks.size&&left>=0?"":"disabled "))
 return '<aside class="language-summary"><h3>'+ ("Languages")+'</h3><b>'+chosen.length+' / '+capacity+(" selected")+'</b><p>'+Math.max(0,left)+(" remaining")+'</p>'+apply+chips+btn("level:"+level,"Back to checklist")+"</aside>"
 }
 const choices=[...options].filter(([,label])=>match(label)).map(([k,label])=>{
 const active=chosen.includes(k)
 return '<button type="button" class="adv-shortcut'+(active?' on':'')+'" data-k="language:'+esc(k)+'" role="checkbox" aria-checked="'+active+'" '+(!active&&left<=0?'disabled':'')+'>'+(active?"☑":"☐")+" "+esc(label)+"</button>"
 }).join("")
 return '<div class="adv-tools"><h3>'+esc(t.title)+'</h3><b>'+Math.max(0,left)+(" remaining")+'</b></div>'+search()+'<div class="adv-grid">'+(choices||'<p>No matching languages.</p>')+'</div>'
}
async function chooseLanguages(a,k){
 const t=liveTask(a)
 if(a!==actor||!a.isOwner||!t?.language)return
 const {options,chosen,left}=languageState(a,t)
 if(k){
 if(!options.has(k)||!chosen.includes(k)&&left<=0)return
 if(!languagePicks.delete(k))languagePicks.add(k)
 return
 }
 if(!languagePicks.size||left<0)return
 await recordEdit(a,"Languages",()=>a.update({"system.details.languages.value":chosen}),false)
 returnToAdvancement(a,t.n)
}




































function taskView(t){
 if(t.language)return languagePanel(t)
 const back=btn("level:"+level,"Back to checklist")
 const header='<div class="adv-tools"><h3>'+esc(t.title)+'</h3>'+back+'</div>'
 let options=[]
 if(t.skill){
 options=Object.entries(actor.skills||{}).filter(([,s])=>!s.lore&&s.rank<t.limit).map(([k,s])=>[k,ruleName(k)+" → "+proficiencyRanks[Number(s.rank)+1]])
 }else if(t.options)options=t.options.map(k=>[k,k.toUpperCase()+"  "+sign(actor.system.abilities?.[k]?.mod)])
 const choices=options.filter(([,label])=>match(label)).map(([key,label])=>btn("allocate:"+key,glyph(t.skill?"dice":t.language?"scroll":"up")+esc(label),"","adv-shortcut"+(t.skill?" usi-rank-"+(Number(actor.skills[key].rank)+1):""))).join("")
 return header+(t.language||t.skill?search():"")+'<div class="adv-grid">'+(choices||'<p>No matching choices.</p>')+'</div>'
}
function choiceType(t){
 return t.options?"boost":t.skill?"skill":""
}
function buildCounter(plan){
 if(sub!=="boost"&&sub!=="skill")return ""
 const choices=plan.filter(t=>choiceType(t)===sub)
 const all=outstanding(choices).length
 const here=choices.filter(t=>t.n===level&&!t.done).length
 return '<div class="build-count'+(all?" pending":"")+'" role="status"><span>Level '+level+' <b>'+here+(level>actor.level?" planned":" remaining")+'</b></span><span>All unlocked levels <b>'+all+' remaining</b></span></div>'
}
function checklist(plan,n){
 const list=plan.filter(t=>t.n===n),future=n>actor.level
 const pending=pendingCount(list)
 const state=future?"Planned":pending?pending+" remaining":"Complete"
 const grouped=list.filter(t=>!choiceType(t))
 for(const key of ["boost","skill"]){
 const entries=list.filter(t=>choiceType(t)===key)
 if(!entries.length)continue
 const left=entries.filter(t=>!t.done).length
 grouped.push({section:key,title:subs[key],done:!left,choice:future?left+" planned":left+" remaining"})
 }
 const rows=grouped.map(t=>{
 const hint=t.doc?.name||t.choice||(future?"Unlocks at level "+n:t.done?"Complete":"Choose")
 const label=glyph(t.done?"crystal":future?"lock":"plus")+'<span>'+esc(t.title)+'<small>'+esc(hint)+'</small></span>'
 if(future||t.done&&!t.doc&&!t.section)return '<div class="adv-task '+(future?"later":"met")+'">'+label+'</div>'
 const action=t.section?"sub:"+t.section:t.doc?"doc:"+t.doc.id:"task:"+t.id
 return featCard(t.doc,btn(action,label,"","adv-task "+(t.done?"met":"needed")),plan)
 }).join("")
 return '<div class="adv-tools"><h3>Level '+n+' choices</h3><b>'+state+'</b></div><div class="adv-grid">'+(rows||'<p class="adv-empty">No scheduled choices for this level.</p>')+'</div>'
}
function liveTask(a){
 return (taskKey==="lang"?buildPlan(a):outstanding(buildPlan(a),a)).find(t=>t.id===taskKey&&t.n===level)
}
function confirmUnmet(doc,slot,reasons){
 const destination=slot?slot.title+" · Lv. "+slot.n:"Bonus feat · No slot will be used"
 return askDusk(doc.name+" · "+destination+"\n\n"+reasons.map(r=>"• "+r).join("\n")+"\n\nTake this feat despite these requirements?",null,false,false,true)
}
async function resolveTask(a,value,choice,confirmed,stillOpen=()=>true){
 const currentTask=()=>choice?outstanding(buildPlan(a),a).find(t=>t.id===choice.id&&t.n===choice.n):liveTask(a)
 const t=currentTask()
 if(!t||!a.isOwner||a!==actor)return warn("That choice is no longer available.")
 if(t.skill){
 const s=a.skills[value]
 if(!s||s.lore||s.rank>=t.limit||!Object.hasOwn(a.skills,value))return
 const rank=s.rank+1
 await recordEdit(a,"Skill · "+value,()=>a.update({["system.skills."+value+".rank"]:rank,["flags."+ID+".skillChoices."+t.id]:{k:value,rank}}),false)
 if(choice&&sub==="skill"){
 if(actor===a&&taskKey===t.id)taskKey=""
 return
 }
 }else if(t.language){return chooseLanguages(a,value)
 }else if(t.options){
 if(!t.options.includes(value)||!await askDusk("Choose "+value.toUpperCase()+" for "+t.title+"?"))return
 if(t.base){
 const source=a._source.system.build?.attributes?.boosts?.[t.base]||[]
 if(source.includes(value)||source.length>=(a.system.build.attributes.allowedBoosts[t.base]||0))return warn("No available boost for this attribute.")
 await recordEdit(a,"Attribute",()=>a.update({["system.build.attributes.boosts."+t.base]:[...source,value]}),false)
 }else await recordEdit(a,t.title,()=>t.docTarget.update({[t.path]:t.append?[...t.append,value]:value}))
 }else{
 if(!catalog.some(i=>i.uuid===value&&allowedItem(t,i,!!t.group)))return
 const doc=await fromUuid(value)
 let current=currentTask()
 if(!stillOpen()||!current||current.id!==t.id||a!==actor||!a.isOwner||!doc||!allowedItem(current,doc,!!current.group))return warn("Refresh the list and choose again.")
 if(current.group){
 const fits=slot=>slot?.slot&&!slot.slot.feat&&slot.group?.isFeatValid(doc)&&allowedItem(slot,doc,true)
 if(!fits(current))return warn("This feat cannot be placed in this slot.")
 const reasons=featStatus(a,doc,current).missing
 if(reasons.length){
 if(!await confirmUnmet(doc,current,reasons))return
 current=currentTask()
 if(!stillOpen()||a!==actor||!a.isOwner||!fits(current)||current.id!==t.id||current.n!==t.n||featStatus(a,doc,current).missing.some(r=>!reasons.includes(r)))return warn("The choice changed. Please select the feat again.")
 }
 confirmed?.()
 const inserted=await recordEdit(a,doc.name,()=>a.feats.insertFeat(doc,{groupId:current.group.id,slotId:current.slot.id}))
 if(Array.isArray(inserted)&&!inserted.length&&!a.items.some(x=>x.type==="feat"&&x.system.location===current.slot.id))return warn("PF2e did not add this feat.")
 }else{
 if(a[current.kind])return warn("This choice is already filled.")
 confirmed?.()
 await recordEdit(a,doc.name,()=>a.createEmbeddedDocuments("Item",[doc.toObject()]))
 }
 }
 if(actor!==a)return
 tab="level"
 const origin=abilityOrigin?.actor===a&&abilityOrigin.id===t.id?abilityOrigin:null
 abilityOrigin=null
 if(archetypePath||origin){
  openAdvancementTab("abilities")
  if(origin){
   level=origin.level;query=origin.query;abilityGroup=origin.abilityGroup
   for(const k of origin.folds)foldedAbilities.add(k)
  }
 }else returnToAdvancement(a,t.n)
}
async function changeLevel(a,target){
 if(!a?.isOwner||a!==actor||a.type!=="character"||!Number.isInteger(target)||target<1||target>20||target===a.level)return
 const change={"system.details.level.value":target}
 const note=target<a.level?"Lowering level can remove class features.\n":""
 if(!await askDusk(a.name+" · Level "+a.level+" → "+target+"\n"+note+"Continue?"))return
 if(target>a.level){
 for(const e of entries.filter(canStudy)){
 const plan=spellPlan(e)
 if(!plan.bookClass||!e.id)continue
 const extra=plan.surplus+Math.max(0,plan.known.length-plan.cantrips-plan.target)
 if(extra)change["flags."+ID+".spellSurplus."+e.id]={cls:plan.cls,level:target,extra}
 }
 }
 await recordEdit(a,"Level "+target,async()=>{await a.update(change)
 try{await syncClassBooks(a)}catch(err){console.error(ID,err);warn("Level changed. Review spell slots in Spellbook.")}})
 if(actor===a){noteLevel(a.level);returnToAdvancement(a,target)}
}
const abilityNames=["Strength","Dexterity","Constitution","Intelligence","Wisdom","Charisma"]
function attributeRows(a){
 const data=a.system.build?.attributes||{},rows=[]
 const row=(id,label,picked,allowed,max,save,kind="Boost",fixed=false)=>{
 rows.push({id,label,picked,allowed,max,save,kind,fixed})
 }
 if(data.manual){
 const keys=a.class?.system.keyAbility?.value||attributes
 row("key","Class key",[a.system.details.keyability?.value].filter(Boolean),keys,1,([k])=>a.update({"system.details.keyability.value":k}),"Key")
 return rows
 }
 for(const source of ["ancestry","background"]){
 const doc=a[source],sys=doc?.system
 const title=source==="ancestry"?"Ancestry":"Background"
 if(!sys){row(source,title,[],[],0);continue}
 const alt=sys.alternateAncestryBoosts
 if(Array.isArray(alt)){
 row("alt","Ancestry",alt,attributes,2,v=>doc.update({"system.alternateAncestryBoosts":v}))
 continue
 }
 for(const field of ["boosts","flaws"]){
 const slots=Object.entries(sys[field]||{}).filter(([,b])=>b.value?.length)
if(field==="boosts"&&slots.length>1){
   const fixed=slots.filter(([,b])=>b.value.length===1).map(([,b])=>b.value[0])
   const free=slots.filter(([,b])=>b.value.length>1).sort((a,b)=>a[1].value.length-b[1].value.length)
   const picked=[...new Set([...fixed,...free.map(([,b])=>b.selected).filter(Boolean)])]
   function assign(values){
    const choices=values.filter(k=>!fixed.includes(k))
    const result={}
    function fit(i){
     if(i===choices.length)return true
     for(const [id,b] of free){
      if(result[id]||!b.value.includes(choices[i]))continue
      result[id]=choices[i]
      if(fit(i+1))return true
      delete result[id]
     }
     return false
    }
    return fit(0)?result:null
   }
   const allowed=attributes.filter(k=>picked.includes(k)||assign([...picked,k]))
   row(source+"-boosts",title,picked,allowed,slots.length,values=>{
    const assigned=assign(values)
    if(!assigned)return
    return doc.update(Object.fromEntries(free.map(([id])=>["system.boosts."+id+".selected",assigned[id]??null])))
   })
   rows.at(-1).fixedKeys=fixed
   continue
  }
 for(const [key,b] of slots){
 const used=slots.filter(([id])=>id!==key).map(([,s])=>s.selected)
 const choices=b.value.filter(k=>!used.includes(k))
 row(source+"-"+field+"-"+key,field==="flaws"?"Ancestry flaw":title,b.selected?[b.selected]:[],choices,1,([k])=>doc.update({["system."+field+"."+key+".selected"]:k??null}),field==="flaws"?"Flaw":"Boost",b.value.length===1)
 }
 }
 }
 const vol=a.ancestry?.system?.voluntary
 if(vol){
 const flaws=vol.flaws||[]
 row("vol","Voluntary",flaws,attributes,vol.legacy?2:6,v=>a.ancestry.update({"system.voluntary.flaws":v}),"Flaw",!!vol.boost)
 if(vol.legacy){
 const taken=data.boosts?.ancestry||[]
 row("legacy","Legacy boost",vol.boost?[vol.boost]:[],attributes.filter(k=>!taken.includes(k)||flaws.includes(k)),flaws.length>=2?1:0,([k])=>a.ancestry.update({"system.voluntary.boost":k??null}))
 const locked=a.ancestry.lockedBoosts||[]
 if(locked.length&&flaws.length===1&&locked.includes(flaws[0]))row("second","Double flaw",[],[flaws[0]],1,()=>a.ancestry.update({"system.voluntary.flaws":[flaws[0],flaws[0]]}),"Flaw")
 }
 }
 const key=a.class?.system?.keyAbility
 row("key","Class",key?.selected?[key.selected]:[],key?.value||[],key?1:0,([k])=>a.class.update({"system.keyAbility.selected":k}),"Key",key?.value?.length===1)
 for(const n of [1,5,10,15,20]){
 const max=data.allowedBoosts?.[n]??0
 row("free"+n,"Level "+n,data.boosts?.[n]||[],attributes,max,async v=>{
 const raw=a._source.system.build?.attributes?.boosts?.[n]||[]
 await a.update({["system.build.attributes.boosts."+n]:v.concat(raw.slice(max).filter(k=>!v.includes(k))).slice(0,4)})
 })
 }
 if(game.pf2e?.variantRules?.AutomaticBonusProgression?.isEnabled(a))row("apex","Apex",data.apex?[data.apex]:[],attributes,a.level>=17?1:0,([k])=>a.update({"system.build.attributes.apex":k??null}),"Apex")
 return rows
}
function attributeBoard(){
 const a=actor,data=a.system.build?.attributes||{},manual=data.manual
 const key=keyAbilityOf(a)
 const headings=attributes.map(k=>k===key?'<strong class="usi-key" title="Key attribute" aria-label="Key attribute · '+k.toUpperCase()+'">'+glyph("key")+k.toUpperCase()+'</strong>':'<strong>'+k.toUpperCase()+'</strong>').join("")
 const grid=attributeRows(a).map(r=>{
 const remaining=r.max-r.picked.length
 const count=remaining>0&&r.id!=="vol"&&r.id!=="second"?'<b>'+remaining+'</b>':""
 const title='<div class="build-name">'+esc(r.label)+count+'</div>'
 if(!r.max&&!r.allowed.length)return title+'<div class="build-empty">Choose '+esc(r.label.toLowerCase())+' first.</div>'
 return title+attributes.map(k=>{
 const on=r.picked.includes(k),allowed=r.allowed.includes(k)
 const locked=r.fixed||r.fixedKeys?.includes(k)||!r.max||!on&&(!allowed||remaining<=0&&r.max!==1)
 const label=(on&&r.picked.filter(x=>x===k).length>1?"×2":r.kind)+(on&&!locked&&r.kind!=="Key"?' <span aria-hidden="true">×</span>':"")
 const b=btn("attribute:"+r.id+":"+k,allowed||on?label:"·",r.label+" · "+k.toUpperCase(),"build-cell "+(r.kind==="Flaw"?"loss ":"")+(on?"on":"")+(on&&r.kind==="Key"?" usi-key":""))
 return locked?b.replace("<button ","<button disabled "):b
 }).join("")
 }).join("")
 const values=attributes.map((k,i)=>{
 const n=a.system.abilities?.[k]?.mod??0
 return '<div class="build-value'+(k===key?' usi-key':'')+'">'+(manual?'<input type="number" min="-5" max="10" data-ability="'+k+'" aria-label="'+abilityNames[i]+'" value="'+(a._source.system.abilities?.[k]?.mod??n)+'">':sign(n))+'<small>'+abilityNames[i]+'</small></div>'
 }).join("")
 const anc=a.ancestry?.system
 return '<div class="adv-tools">'+btn("manualMode",manual?"Manual entry · On":"Manual entry", "",manual?"on":"")+
 (anc&&!manual?btn("altBoosts","Alternate ancestry","Use two free ancestry boosts",anc.alternateAncestryBoosts?"on":"")+(anc.voluntary?btn("legacyBoost","Legacy flaws","Two flaws for one boost",anc.voluntary.legacy?"on":""):""):"")+'</div>'+
 '<div class="build-scroll"><div class="build-grid"><strong>Source</strong>'+headings+grid+'<strong>Modifiers</strong>'+values+'</div></div>'+
 '<div class="adv-tools">'+btn("native","PF2e sheet")+btn("level:"+level,"Complete","","on")+'</div>'
}
async function editAttribute(a,op,v){
 if(!a?.isOwner||a.type!=="character")return
 const anc=a.ancestry
 if(op==="manualMode"){
 const manual=!!a.system.build?.attributes?.manual
 if(!await askDusk(manual?"Switch to boosts? Manual values will be removed.":"Use manual modifiers? Your current base values will be copied."))return
 return a.update({"system.abilities":manual?null:Object.fromEntries(attributes.map(k=>[k,{mod:a.system.abilities[k].base??a.system.abilities[k].mod}]))})
 }
 if(op==="altBoosts"&&anc)return anc.update({"system.alternateAncestryBoosts":anc.system.alternateAncestryBoosts?null:[]})
 if(op==="legacyBoost"&&anc){
 const old=anc.system.voluntary
 if(!await askDusk("Change voluntary flaw rules? This clears the legacy boost and keeps up to two flaws."))return
 return anc.update({"system.voluntary":{legacy:!old.legacy,flaws:old.flaws.slice(0,2).filter((k,i,list)=>!old.legacy||list.indexOf(k)===i),boost:null}})
 }
 const [id,k]=v.split(":"),r=attributeRows(a).find(row=>row.id===id)
 if(!r?.save||r.fixed||r.fixedKeys?.includes(k)||!r.max||!attributes.includes(k))return
 const chosen=[...r.picked],i=chosen.indexOf(k)
 if(i>=0){if(r.kind==="Key")return;chosen.splice(i,1)}
 else if(r.allowed.includes(k)){
 if(r.max===1)chosen.length=0
 if(chosen.length>=r.max)return
 chosen.push(k)
 }else return
 return r.save(chosen)
}
let lorePage=-1
function skillBoard(plan){
 const todo=outstanding(plan).filter(t=>t.skill).sort((a,b)=>a.n-b.n)

 const lores=actor.items.filter(i=>i.type==="lore")

 const row=(k,s,doc)=>{
 const name=doc?doc.name+" · "+String(doc.flags?.[ID]?.loreAbility||"int").toUpperCase():checkTitle(k,s)
 const rank=Number(doc?.system.proficient?.value??s.rank??0)
 // A level-one training choice must not mask later increases for trained skills.
 const choices=!doc&&actor.isOwner&&rank<4?todo.filter(t=>rank<t.limit):[]
 const opportunity=choices.find(t=>t.id===taskKey)??choices.find(t=>t.n===level)??choices[0]
 const stat=actor.skills?.[k]||s

 const select=proficiencySelect(name,rank,doc?'data-lore="'+esc(doc.id)+'"':'data-skill="'+esc(k)+'"')
 const roll=btn("roll:"+k,glyph("dice")+"<b>"+sign(stat.mod??stat.check?.mod??0)+"</b><span>"+esc(name)+"</span>","Roll "+name,"skill-roll usi-rank-"+rank)
 const lower=!doc&&actor.isOwner&&actor._source?.system?.skills?.[k]?.rank>0?btn("lowerSkill:"+k,"×","Remove one skill increase","clear-skill"):""
 const extra=doc?btn("loreEdit:"+doc.id,glyph("feather"),"Rename Lore")+btn("loreDelete:"+doc.id,"×","Delete Lore"):opportunity?btn("train:"+opportunity.id+":"+k,"+",name+" → "+proficiencyRanks[rank+1]+" · Use level "+opportunity.n+" skill choice","train"):""
 return '<div class="skill-entry">'+roll+select+'<div class="skill-buttons">'+extra+lower+'</div></div>'
 }
 const core=Object.entries(actor.skills||{}).filter(([k,s])=>!s.lore&&!lores.some(x=>x.slug===k||x.id===s.itemId)).map(([k,s])=>row(k,s))
 const lore=lores.sort((a,b)=>a.name.localeCompare(b.name)).map(x=>row(x.slug||slugOf(x),{},x))
 const last=Math.max(0,Math.ceil(lore.length/16)-1)
 lorePage=Math.min(last,lorePage)
 const active=lorePage>=0?lore.slice(0,lorePage*16+16):core
 const levels=Array.from({length:20},(_,i)=>{
 const n=i+1,count=todo.filter(t=>t.n===n).length
 return '<option value="'+n+'" '+(n===level?"selected":"")+'>'+(n===actor.level?"Current · ":"")+"Level "+n+(count?" · "+count+" left":"")+"</option>"
 }).join("")
 const pages=lorePage>=0&&lorePage<last?btn("skillPage:"+(lorePage+1),"Show more","","more-results"):""
 return '<div class="skill-toolbar"><select data-skill-level aria-label="Skill level">'+levels+'</select>'+
 btn("skillPage:-1","Core skills","",lorePage<0?"on":"")+btn("skillPage:0","Lore · "+lore.length,"",lorePage>=0?"on":"")+
 (actor.isOwner?btn("loreAdd","+ Add Lore"):"")+btn("level:"+level,"Complete","","on")+'</div>'+buildCounter(plan)+
 '<div class="skill-list" data-scroll="adv-'+(lorePage<0?"core":"lore")+'-'+level+'">'+
 (active.length?'<div class="skill-board'+(lorePage<0?' core-skills':'')+'" style="--skill-rows:'+Math.ceil(active.length/2)+'">'+active.join("")+'</div>':'<p class="adv-empty">No skills here yet.</p>')+pages+'</div>'

}
async function editLore(a,op,v){
 if(!a?.isOwner||a.type!=="character")return
 const doc=v?a.items.get(v):null
 if(op!=="loreAdd"&&doc?.type!=="lore")return
 if(op==="loreDelete"){
 await removeItem(a,doc)
 return
 }
 const result=await askDusk("Lore name",doc?.name||"",false,false,false,doc?.flags?.[ID]?.loreAbility||"int")
 if(!result||actor!==a)return
 const name=result.name||result,ability=attributes.includes(result.ability)?result.ability:"int"
 const rules=(doc?._source?.system?.rules??doc?.system?.rules??[]).filter(r=>r.slug!=="usi-lore-attribute")
 if(ability!=="int")rules.push({key:"FlatModifier",selector:"{item|slug}",slug:"usi-lore-attribute",label:name+" · "+ability.toUpperCase(),type:"untyped",value:"@actor.system.abilities."+ability+".mod - @actor.system.abilities.int.mod"})
 if(doc)return recordEdit(a,"Lore",()=>doc.update({name,["flags."+ID+".loreAbility"]:ability,"system.rules":rules}))
 const added=await recordEdit(a,name,()=>a.createEmbeddedDocuments("Item",[{type:"lore",name,flags:{[ID]:{loreAbility:ability}},system:{proficient:{value:1},rules}}]))



 if(actor===a&&sub==="skill")lorePage=Math.floor(a.items.filter(x=>x.type==="lore"&&x.name.localeCompare(name)<0).length/16)
 return added
}
let advPage=0
let abilityOrigin=""
let archetypePath=""
let abilitySort="level",abilityGroup="all"
const foldedAbilities=new Set()
function isBonusFeat(x,plan){
 if(x.type!=="feat"||x.isFeature||x.system?.category?.endsWith("feature")||x.grantedBy||x.flags?.pf2e?.grantedBy||x.flags?.system?.grantedBy)return false
 if(plan.some(t=>t.group&&t.doc?.id===x.id))return false
 if(x.group?.id)return x.group.id==="bonus"
 return !x.system.location||x.system.location==="bonus"||x.group?.id==="bonus"
}
async function addBonusFeat(pc,doc,custom,explicitBonus=false){
 if(pc!==actor||!pc?.isOwner||pc.type!=="character"||tab!=="level"||!explicitBonus&&!["abilities","bonusBrowse"].includes(sub))return
 if(!custom){
 if(!doc?.name||doc.visible===false||doc.documentName&&doc.documentName!=="Item")return warn("Choose an accessible item.")
 if(doc.type!=="feat"||doc.isFeature||doc.system?.category?.endsWith("feature")||doc.parent){
 custom=await askDusk("Name",doc.name,doc)
 if(!custom||actor!==pc||!pc.isOwner)return
 }
 }
 const cost=custom?.cost||"passive",actions=Number(cost)||null
 const source=custom?{type:"feat",name:custom.name,img:custom.img||doc?.img||"icons/svg/book.svg",system:{category:"general",level:{value:custom.level},actionType:{value:actions?"action":cost},actions:{value:actions},description:{value:bonusHTML(custom.description)}}}:doc.toObject()
 delete source._id
 delete source.folder
 delete source.ownership
 source.system.location=null
 if(source.system.level)source.system.level.taken=pc.level
 if(!custom&&doc?.pack)source._stats={compendiumSource:doc.uuid}
 let created
 host.classList.add("native-choice")
 try{[created]=await recordEdit(pc,"Bonus feat",()=>pc.createEmbeddedDocuments("Item",[source]))}finally{host.classList.remove("native-choice")}
 if(created&&pc===actor&&tab==="level"&&["abilities","bonusBrowse"].includes(sub)){openAdvancementTab("abilities")}
 return created
}
async function bonusDrop(event){
 if(busy)return
 const owner=actor
 busy=true
 try{
 const data=foundry.applications.ux.TextEditor.implementation.getDragEventData(event)
 if(data.type!=="Item"||!data.uuid)return warn("Drop a feat or item here.")
 await addBonusFeat(owner,await fromUuid(data.uuid))
 }finally{busy=false;refresh()}
}
function abilitiesView(plan){
 const categories={ancestryfeature:"Ancestry features",classfeature:"Class features",ancestry:"Ancestry feats",class:"Class feats",archetype:"Archetypes",skill:"Skill feats",general:"General feats",mythic:"Mythic feats",other:"Other feats",action:"Actions",reaction:"Reactions",free:"Free actions",passive:"Passives",lore:"Lore",bonus:"Bonus Feats"}
 const freeArchetype=faSetting().value
 if(!freeArchetype&&abilityGroup==="archetype")abilityGroup="all"
 const docs=actor.items.filter(i=>i.id&&i.name&&["feat","action","lore"].includes(i.type))
 const byId=new Map(docs.map(x=>[x.id,x])),parents=new Map(),children=new Map(),roots=new Map()
 const slots=new Map(plan.filter(t=>t.group&&t.doc).map(t=>[t.doc.id,t]))
 const nativeSlots=new Map()
 for(const group of [...(actor.feats?.values?.()||[]),actor.feats?.bonus])for(const slot of group?.feats||[])if(slot?.feat?.id)nativeSlots.set(slot.feat.id,group.id)
 const link=(child,parent)=>{
 if(!byId.has(child)||!byId.has(parent)||parents.has(child)||nativeSlots.has(child)&&nativeSlots.get(child)!=="archetype"||slots.has(child)&&slots.get(child)?.group?.id!=="archetype")return
 for(let id=parent;id;id=parents.get(id))if(id===child)return
 parents.set(child,parent)
 if(!children.has(parent))children.set(parent,[])
 children.get(parent).push(byId.get(child))
 }
 for(const x of docs)link(x.id,x.flags?.pf2e?.grantedBy?.id||x.flags?.system?.grantedBy?.id||x.grantedBy?.id)
 for(const x of docs){
 for(const g of Object.values({...x.flags?.system?.itemGrants,...x.flags?.pf2e?.itemGrants}))link(g?.id,x.id)
 if(x.type==="feat")link(x.id,x.system.location)
 }
 const editable=actor.isOwner&&actor.type==="character"
 const vacancies=new Map()
 for(const t of outstanding(plan)){
 if(!t.group||!t.slot||t.doc)continue
 const key=Object.hasOwn(featLabels,t.group.id)?t.group.id:"other"
 if(!roots.has(key))roots.set(key,[])
 if(!vacancies.has(key))vacancies.set(key,[])
 vacancies.get(key).push(t)
 }
 const bonuses=new Set(docs.filter(x=>!parents.has(x.id)&&(nativeSlots.has(x.id)?nativeSlots.get(x.id)==="bonus":isBonusFeat(x,plan))).map(x=>x.id))
 if(editable)roots.set("bonus",[])
 const category=x=>{
 if(bonuses.has(x.id))return "bonus"
 const sys=x.system
 if(x.type==="action")return ["reaction","free","passive"].includes(sys.actionType?.value)?sys.actionType.value:"action"
 if(x.type!=="feat")return x.type
 if(["ancestryfeature","classfeature"].includes(sys.category))return sys.category
 const group=nativeSlots.get(x.id)||x.group?.id||slots.get(x.id)?.group.id
 if(x.system.location&&x.system.location===actor.background?.id)return "skill"
 if(group&&Object.hasOwn(categories,group)&&group!=="bonus")return group==="archetype"&&!freeArchetype?"class":group
 if(freeArchetype&&(slots.get(x.id)?.group.id==="archetype"||sys.traits?.value?.includes("archetype")))return "archetype"
 if(!freeArchetype&&sys.category==="archetype")return "class"
 return Object.hasOwn(categories,sys.category)&&sys.category!=="bonus"?sys.category:"other"
 }
 const num=x=>x.system.location&&x.system.location===actor.background?.id?1:bonuses.has(x.id)?featLevel(x):Number(slots.get(x.id)?.n||x.system.level?.taken||String(x.system.location||"").match(/-(\d+)$/)?.[1]||x.system.level?.value)||0
 const sort=(a,b)=>(abilitySort==="level"?num(a)-num(b):0)||a.name.localeCompare(b.name,undefined,{numeric:true})
 const dedications=docs.filter(x=>category(x)==="archetype"&&!x.suppressed&&traitList(x.system.traits?.value).includes("dedication"))
 const upgrades=new Map()
 if(dedications.length){
 const classify=archetypeChoices(actor,featAccess(actor),plan,actor.level)
 for(const x of docs)if(category(x)==="archetype"&&!parents.has(x.id)){
 const owner=classify(x).parentId
 if(owner&&dedications.some(d=>d.id===owner))link(x.id,owner)
 }
 for(const d of dedications){
 const available=(vacancies.get("archetype")||[]).filter(t=>t.n>=4&&num(d)<t.n)
 if(available.length)upgrades.set(d.id,available.sort((a,b)=>a.n-b.n))
 }
 }
 function vacancy(t,parent){
 const arch=t.group.id==="archetype",label=parent?"Upgrade":arch?"New dedication":t.title
 const action=parent?"archUpgrade:"+parent.id+":"+t.id:"task:"+t.id
 const title=parent?"Upgrade "+parent.name:"Choose "+label
 const html=glyph("plus")+'<span class="ability-name">'+esc(label)+'</span><small>Choose</small><b>Lv. '+t.n+'</b>'
 return '<div class="ability-node adv-grid" style="--depth:'+(parent?1:0)+'">'+btn(action,html,title+" at level "+t.n,"adv-item ability-row vacant-feat"+(parent?" arch-upgrade":""))+'</div>'
 }
 for(const x of docs)if(!parents.has(x.id)){
 const key=category(x)
 if(!roots.has(key))roots.set(key,[])
 roots.get(key).push(x)
 }
 const upgradeFor=featUpgradeLookup(actor,featAccess(actor),plan,actor.level)
 function branch(x,depth=0,all=false){
 const sys=x.system,n=num(x)
 const type=sys.actionType?.value
 const cost=type==="reaction"?"Reaction":type==="free"?"Free":type==="passive"?"Passive":sys.actions?.value?sys.actions.value+(sys.actions.value===1?" action":" actions"):""
 const prerequisite=upgradeFor(x)?.name
 const info=[cost]
 const levelLabel=x.system.location&&x.system.location===actor.background?.id?"BG":n?"Lv. "+n:""
 const hit=all||topicMatch(x,[categories[category(x)],...info,prerequisite].join(" "))
 const nested=(children.get(x.id)||[]).sort(sort).map(c=>branch(c,depth+1,hit)).filter(Boolean)
 if(hit)for(const t of upgrades.get(x.id)||[])nested.push({count:0,html:vacancy(t,x)})
 if(!hit&&!nested.length)return null
 const card=btn("doc:"+x.id,(x.img?img(x):glyph("star"))+'<span class="ability-name">'+esc(x.name)+'</span>'+(prerequisite?'<span class="upgrade-label">↑ Upgrade</span>':'')+'<small>'+esc(info.filter(Boolean).join(" · "))+'</small><b>'+esc(levelLabel)+'</b>',x.name+(prerequisite?" · Upgrade · "+prerequisite:""),"adv-item ability-row"+(prerequisite?" is-upgrade":"")).replace("<button ",'<button'+rarityAttr(x)+' draggable="true" data-ability="'+esc(x.id)+'" ')
 const row=x.type==="lore"&&actor.isOwner?'<div class="owned-feat">'+card+btn("loreDelete:"+x.id,"×","Remove "+x.name,"feat-cross")+'</div>':featCard(x,card,plan)
 return {count:1+nested.reduce((n,c)=>n+c.count,0),html:'<div class="ability-node adv-grid" style="--depth:'+Math.min(5,depth)+'">'+row+(editable&&bonuses.has(x.id)?btn("editBonus:"+x.id,"Edit","Edit bonus feat","bonus-edit"):"")+'</div>'+nested.map(c=>c.html).join("")}
 }
 let total=0,content=""
 const options=['<option value="all">All groups</option>']
 for(const [key,title] of Object.entries(categories)){
 if(!roots.has(key))continue
 options.push('<option value="'+key+'"'+(key===abilityGroup?' selected':'')+'>'+title+'</option>')
 if(abilityGroup!=="all"&&roots.has(abilityGroup)&&abilityGroup!==key)continue
 const empty=(vacancies.get(key)||[]).filter(t=>match([title,t.title,"Choose","Empty","Lv. "+t.n].join(" ")))
 const list=roots.get(key).sort(sort).map(x=>{
 const row=branch(x)
 return row&&{...row,level:num(x)}
 }).filter(Boolean)
 for(const t of empty.sort((a,b)=>a.n-b.n)){
 list.push({level:t.n,count:0,html:vacancy(t)})
 }
 if(abilitySort==="level")list.sort((a,b)=>a.level-b.level)
 const bonus=key==="bonus"&&editable
 if(!list.length&&(!bonus||query))continue
 const count=list.reduce((n,row)=>n+row.count,0),folded=foldedAbilities.has(key)
 total+=count
 const tools=bonus?btn("createBonus","+ Create feat","Create a custom feat","bonus-create")+btn("browseBonus",glyph("book")+" Browse","Browse the compendium"):""
 const drop=bonus?'<div class="bonus-drop" data-bonus-drop>'+glyph("plus")+' Drop a feat or item here</div>':""
 const section='<section class="ability-group"'+(bonus?' data-bonus-drop':'')+'><div class="ability-bar">'+btn("foldAbilities:"+key,'<span>'+(folded?"▸":"▾")+' '+title+'</span><b>'+(empty.length?'<em>'+empty.length+' empty</em>':'')+count+'</b>',folded?"Expand "+title:"Collapse "+title,"ability-heading").replace("<button ",'<button aria-expanded="'+!folded+'" ')+tools+"</div>"+(folded?"":list.map(row=>row.html).join("")+drop)+"</section>"
 content+=section
 }
 return '<div class="catalog-filters ability-tools">'+topicSearch()+'<select data-ability-group aria-label="Ability group">'+options.join("")+'</select>'+btn("abilitySort",abilitySort==="level"?"Level ↑":"A–Z","Change sort order")+'<small>'+total+' total</small></div>'+(content||'<p class="adv-empty">No matching abilities.</p>')
}

function xp144(a){
 const xp=a.system.details?.xp
 if(!xp||a.level>=20||!Number.isFinite(xp.value)||!Number.isFinite(xp.max)||xp.max<=0)return ""
 const progress=Math.min(100,Math.max(0,100*xp.value/xp.max))
 return '<div class="usi-xp" data-tip="'+Math.max(0,xp.max-xp.value)+' XP to level '+(a.level+1)+'"><span>XP</span><strong>'+xp.value+' / '+xp.max+'</strong><div role="progressbar" aria-label="Experience" aria-valuenow="'+Math.round(progress)+'"><i style="width:'+progress+'%"></i></div></div>'
}

function advance(){
 const plan=buildPlan(actor),pending=outstanding(plan)
 const task=(taskKey==="lang"?plan:pending).find(t=>t.id===taskKey&&t.n===level)
 const pc=actor.type==="character"
 const choosing=task?.group||task?.kind||spellTarget
 const active=pc&&level<=actor.level

 const owned=actor.items.filter(i=>["feat","class","ancestry","background","heritage"].includes(i.type))
 const taken=i=>Number(i.system.level?.taken??String(i.system.location||"").match(/-(\d+)$/)?.[1]??i.system.level?.value??1)
 const feats=owned.filter(i=>i.type==="feat")
 const learned=feats.filter(i=>taken(i)===level)
 const traits=i=>i.system?.traits?.value||[]
 const show=owned.filter(i=>sub==="feat"?i.type==="feat":sub==="archetype"?traits(i).includes("archetype"):i.type===sub||i.system.category===sub+"feature"||sub==="ancestry"&&i.type==="heritage")
 const bonusBrowse=sub==="bonusBrowse",browsing=!spellTarget&&["feat","archetype","bonusBrowse"].includes(sub)
 const ctx=browsing&&!bonusBrowse&&catalogKey===sub?featContext(actor):null
 const archetypeRanks=new Map()
 const upgradeFor=browsing?featUpgradeLookup(actor,featAccess(actor),plan,bonusBrowse?actor.level:Math.min(actor.level,level)):null
 const statuses=new Map()
 const statusFor=i=>{
 if(!ctx||i.type!=="feat")return null
 if(!statuses.has(i))statuses.set(i,featStatus(actor,i,task,ctx))
 return statuses.get(i)
 }
 let currentGift=""
 const learnRanks=new Map()
 const tile=(i,choice=false)=>{
 const status=choice&&statusFor(i),blocked=status?.missing?.length,manual=status?.review?.length
 const upgrade=choice&&(archetypeRanks.get(i)?.parent||upgradeFor?.(i)?.name)
 const hint=i.name+(upgrade?" · Upgrade · "+upgrade:"")+(blocked?" · Requirements not met":manual?" · Check manually":"")
 const text=choice?(i.type==="spell"&&learnRanks.get(i)===1&&spellTarget&&spellID(i)===currentGift?"Required · Muse":i.type==="spell"?(learnRanks.get(i)?"Rank "+learnRanks.get(i):"Cantrip"):i.type==="feat"?"Level "+(i.system?.level?.value??0):i.type):(i.type==="feat"?"Level "+(taken(i)):i.type)
 const card=btn((choice?"pick:"+i.uuid:"doc:"+i.id),(blocked?'<span class="locked-book">'+glyph("book")+'</span>':img(i))+'<span><span class="option-name">'+esc(i.name)+'</span><small>'+(upgrade?'<strong class="upgrade-label">↑ Upgrade</strong>':'')+esc(["ancestry","heritage","class","background"].includes(i.type)?"":blocked?"Unmet":i.type==="feat"?text.replace(/^Level /,"Lv. "):text)+'</small></span>',hint,"adv-item"+(text==="Required · Muse"?" muse-spell":"")+(["feat","spell"].includes(i.type)?" feat-card":"")+(blocked?" unavailable":manual?" needs-review":"")+(choice&&i.uuid===selected?" on":"")).replace("<button ","<button"+rarityAttr(i)+" ")
 return choice?'<div class="adv-option'+(upgrade?' is-upgrade':'')+'">'+card+'</div>':featCard(i,card,plan)
 }
 const group=(title,body)=>'<h3>'+title+'</h3><div class="adv-grid">'+body+'</div>'
 const empty=t=>'<p class="adv-empty">'+t+'</p>'
 const levels=Array.from({length:20},(_,i)=>{
 const n=i+1
 return btn((sub==="skill"||sub==="boost"?"inspectLevel:":"level:")+n,n+"","Level "+n+(actor.level===n?" (current)":""),[n===level?"on":"",n===actor.level?"current":"",n<actor.level?"earned":"",pending.some(t=>t.n===n&&(!["skill","boost"].includes(sub)||choiceType(t)===sub))?"missing":""].join(" "))
 }).join("")
 const statsGrid='<div class="adv-stats">'+stats()+'</div>'
 const identity=owned.filter(i=>i.type!=="feat")
 const ranks=proficiencyRanks
 const skillsList=Object.entries(actor.skills||{})
 let body=""
 if(sub==="abilities"){body=abilitiesView(plan)}else if(task&&task.language){body=taskView(task)}else if(sub==="overview"){
 body=checklist(plan,level)
 const extra=learned.filter(i=>!plan.some(t=>t.doc?.id===i.id))
 if(extra.length)body+=group("Features & feats at level "+level,extra.map(i=>tile(i)).join(""))
 if(level===1&&actor.isOwner){
 const languages=actor._source?.system?.details?.languages?.value||[]
 if(languages.length)body+='<div class="learned-languages">'+btn("task:lang",esc(languages.map(k=>loc(globalThis.CONFIG?.PF2E?.languages?.[k]||k)).join(" · "))+" ✎","Edit languages")+'</div>'
 }
 if(enabled("book")&&active&&level===actor.level)body+=classBookPrompt()
 if(enabled("book")&&active&&level===actor.level&&entries.length)body+=group("Spellcasting",entries.filter(canStudy).map(e=>btn("spellList:"+e.id,glyph("book")+esc(e.name)+" · "+spellPlan(e).summary)).join("")+btn("tab:book","Review spells"))
 }else if(sub==="skill"){
 body=skillBoard(plan)
 }else if(sub==="boost"){
 body=attributeBoard()
 }else{
 const spellEntry=spellTarget&&entries.find(e=>e.id===spellTarget)
 const study=spellEntry&&spellPlan(spellEntry),ceiling=level
 currentGift=study?.gift||""
 if(study&&studyRank>=0&&!study.available.some(r=>r.n===studyRank))setRanks()
 const access=featAccess(actor)
 const pool=catalog.filter(i=>{
 if(bonusBrowse)return i.type==="feat"&&!i.system?.category?.endsWith("feature")
 if(spellTarget){const rank=learnRank(study,i);learnRanks.set(i,rank);return rank>=0}
 if(task ? !allowedItem(task,i,browsing,access) : !fitsOrigin(i,null,access))return false
 if(sub==="archetype"&&!traits(i).some(t=>["archetype","dedication"].includes(t)))return false
 if(!task&&sub==="feat"&&traits(i).some(k=>k==="archetype"||k==="dedication"))return false
 if(browsing&&!includeUnmet&&statusFor(i)?.missing.length)return false
 return browsing||(i.system?.level?.value??0)<=ceiling
 })
 if(study)pool.sort((a,b)=>Number(spellID(b)===study.gift)-Number(spellID(a)===study.gift)||baseSpellRank(a)-baseSpellRank(b))
 const scores=new Map(),searching=!!query.trim()
 let data=pool.filter(i=>{
 if(!searching&&study?.needGift&&learnRanks.get(i)===1&&spellID(i)===study.gift)return true
 if(browsing&&(featLevel(i)<featMin||featLevel(i)>(featMax||level)))return false
 if(searching){
 if(i.type==="spell"||i.type==="feat"){
 const base=browsing?upgradeFor?.(i):null
 const score=topicScore(i,base?[base.name,base.system?.slug].join(" "):"")
 if(!Number.isFinite(score))return false
 scores.set(i,score)
 }else if(!match(i.name))return false
 }
 return facetMatch("advance",i)
 })
 const prioritize=browsing&&!bonusBrowse&&(level>=4||archetypePath)&&(task?.group?.id==="archetype"||sub==="archetype"||task?.group?.id==="class"&&classArchetypes)
 if(prioritize){
 const classify=archetypeChoices(actor,access,plan,level)
 for(const i of data)archetypeRanks.set(i,classify(i))
 if(archetypePath)data=data.filter(i=>archetypePath==="new"?archetypeRanks.get(i).rank===1:archetypeRanks.get(i).parentId===archetypePath)
 }
 const priority=i=>archetypeRanks.get(i)?.rank??(upgradeFor?.(i)?0:1)
 if(browsing)data.sort((a,b)=>priority(a)-priority(b)||featDirection*(featLevel(a)-featLevel(b)))
 if(scores.size)data.sort((a,b)=>(archetypeRanks.get(a)?.rank??0)-(archetypeRanks.get(b)?.rank??0)||scores.get(a)-scores.get(b))
 const page=Math.min(advPage,Math.max(0,Math.ceil(data.length/40)-1))
 const controls=facetButton("advance",pool,browsing?"feats":spellEntry?"spells":"")
 body='<div class="catalog-filters">'+(browsing||spellEntry||sub==="feat"?topicSearch():search())+controls+(browsing||study?featRange(study):"")+btn("load",catalogKey===sub?"Refresh":"Load")+'<small>'+data.length+' results</small></div>'
 if(study)body=studyBanner(study,true)+body
 if(browsing&&!bonusBrowse)body+='<div class="catalog-filters">'+btn("unmet","Show unmet","Include unmet prerequisites",includeUnmet?"on":"")+(task?.group?.id==="class"?btn("classArch","Archetypes","Switch between class feats and archetypes",classArchetypes?"on":""):"")+btn("featOrder",featDirection===1?"Level ↑":"Level ↓","Reverse level order")+btn("featReset","Reset","Reset level range")+'</div>'
 if(!bonusBrowse&&!task&&!spellEntry)body+=group("On your sheet",show.filter(i=>(["spell","feat"].includes(i.type)?topicMatch(i):match(i.name))&&facetMatch("advance",i)).map(i=>tile(i)).join("")||empty("No matches on your sheet."))+'<h3>Compendium</h3>'

 if(catalogKey===sub){
 const visible=data.slice(0,(page+1)*40)
 const grid=rows=>'<div class="adv-grid'+(["ancestry","class"].includes(sub)?" origin-grid":"")+(browsing||study?" feat-catalog":"")+'">'+(rows.map(i=>tile(i,true)).join("")||empty("No matching options for this character and level."))+'</div>'
 if(archetypePath)body+=btn("allArch","All archetype options","Show all options for this slot")
 if(prioritize&&visible.length){
 for(const [rank,title] of ["Archetype upgrades","New dedication","Other archetype feats"].entries()){
 const rows=visible.filter(i=>priority(i)===rank)
 if(rows.length)body+='<h3 class="archetype-heading">'+title+'</h3>'+grid(rows)
 }
 }else body+=grid(visible)
 if(visible.length<data.length)body+=btn("moreResults","Show more · "+visible.length+" / "+data.length,"Show the next 40 results","more-results")
 }
 if(task&&catalogKey===sub&&!data.length)body+=empty("Check your level range, class and ancestry.")
 }
 const changing=level!==actor.level
 const next=pc&&actor.level<20?btn("raise","Level up · "+(actor.level+1),"Advance to level "+(actor.level+1),"adv-apply"):""
 const missing=[...new Set(pending.map(t=>t.n))].sort((a,b)=>a-b)
 const reminders=missing.length?'<div class="adv-reminders"><h3>Pending choices</h3>'+missing.map(n=>btn("level:"+n,"Level "+n+" · "+pendingCount(pending.filter(t=>t.n===n))+" remaining","","needed")).join("")+'</div>':""
 const side=(('<h3>Attributes</h3>'+statsGrid)+'<h3>Skill ranks</h3>'+ranks.slice(1).map((r,i)=>'<div class="adv-count usi-rank-'+(i+1)+'">'+r+'<b>'+skillsList.filter(([,s])=>s.rank===i+1).length+'</b></div>').join(""))
 const sidebarKey=!task?.language&&["ancestry","class","background","feat","archetype","bonusBrowse"].includes(sub)?"advance":""
 const sidebar=task?.language?languagePanel(task,true):sidebarKey?filterRail(sidebarKey):["overview","abilities","boost","skill"].includes(sub)?'<aside class="reader-space">'+sideJournal()+'</aside>':""
 return `<div class="adv progression ${["overview","abilities","boost","skill"].includes(sub)?"owned-reader":""} ${spellTarget?"spell-study ":""}${sidebar?"with-filter":""}">
 ${spellTarget?"":`<aside class="level-summary"><div class="usi-adv-body" data-scroll="adv-nav"><div class="adv-id">${img(actor)}<div><strong>${esc(actor.name)}</strong><small>${esc(actor.class?.name||"Level")} · ${actor.level}</small></div></div>

 ${pc?faButton():""}
 ${next}
 ${changing?btn("apply","Set level to "+level,"Confirm level change","adv-apply")+btn("level:"+actor.level,"Back to current level"):""}
 ${reminders}${side}</div><div class="usi-adv-bottom">${pc?xp144(actor):""}${btn("native","PF2e sheet")}</div></aside>`}
 <section>
 ${spellTarget?"":'<div class="progress-links">'+["abilities","overview","boost","skill"].map(k=>btn("sub:"+k,subs[k],"",(sub===k||k==="abilities"&&sub==="bonusBrowse")&&(!task||k==="skill"||k==="boost")?"on":"")).join("")+'</div>'}
 ${sub==="skill"?"":`<div class="adv-head"><h2>${esc(choosing?(spellTarget?entries.find(e=>e.id===spellTarget)?.name||"Spells":archetypePath==="new"?"New dedication":archetypePath?actor.items.get(archetypePath)?.name||"Upgrade":classArchetypes?"Archetypes":task.title):subs[sub])}</h2><strong>${changing?"Preview":"Current"} · Level ${level}</strong>${bonusBrowse||archetypePath?btn("sub:abilities","Back to abilities"):tab==="study"?btn("tab:book","Back to book"):choosing?btn("level:"+level,"Back to checklist"):""}</div>`}
 ${choosing||bonusBrowse||sub==="abilities"||sub==="skill"?"":'<div class="adv-levels">'+levels+'</div>'+buildCounter(plan)}
 <main class="${sub==="skill"?"skills-pane":""}" data-scroll="adv-${sub==="skill"?"":taskKey}-${sub}-${level}-0">${body}</main></section>
 ${sidebar||'<aside class="reader-space" hidden></aside>'}</div>`
}
// NPC sheets use PF2e's prepared statistics. Only the editor writes base values.
// Familiar statistics are prepared by PF2e on the familiar, including master
// inheritance, minimum attribute modifiers, and proficiency without level.
const familiarTabs={character:"Familiar",famLibrary:"Abilities",effects:"Effects"}
let famIndex=null,famLoading=null,famError="",famSearch="",famPreview=null
function famOwned(a){
 return a.items.filter(x=>x.type==="action").sort((x,y)=>x.name.localeCompare(y.name))
}
function famLimit(a){
 const m=a.master
 return m?Number(m.attributes?.familiarAbilities?.value??m.system.attributes?.familiarAbilities?.value??0):null
}
function famRemaining(a){
 const limit=famLimit(a)
 if(!Number.isInteger(limit)||limit<=0)return 0
 return Math.max(0,limit-a.items.filter(x=>x.type==="action").length)
}
function famChoiceText(n){
 return n===1?"1 familiar ability available":n+" familiar abilities available"
}
function famProgress(a,browse=false){
 const left=famRemaining(a)
 if(!left)return ""
 const source=a.master,level=source.level??source.system.details?.level?.value
 const label=source.name+(Number.isInteger(level)?" · Level "+level:"")
 const allowance=famLimit(a)
 const body='<span><strong>'+famChoiceText(left)+'</strong><small>'+esc(label)+'</small></span><b>'+esc(allowance-left)+' / '+esc(allowance)+'</b>'
 const cls="fm-advance"+(enabled("glow")?" pending-glow":"")
 return browse?btn("tab:famLibrary",body+glyph("up"),"Choose familiar abilities",cls):'<div role="status" class="'+cls+'">'+body+'</div>'
}
function famLink(a){
 const target=a.type==="character"?a.familiar:a.master
 if(!target?.isOwner||!enabled("pets")||!enabled("character"))return ""
 const left=a.type==="character"?famRemaining(target):0
 return btn("fam:link",glyph("user"),(a.type==="character"?"Open familiar · ":"Open master · ")+target.name+(left?" · "+famChoiceText(left):""),"fm-link"+(enabled("glow")&&left?" pending-glow":""))
}
function famAbilityCount(a){
 const n=famOwned(a).length,limit=famLimit(a)
 return '<strong class="fm-count'+(limit!=null&&n>limit?" over":"")+'" data-tip="Abilities on this familiar / allowance from the master">'+n+(limit==null?"":" / "+limit)+'</strong>'
}
function famMaster(a){
 const master=a.master,key=a.system.master.ability
 const list=game.actors.filter(m=>m.type==="character"&&(m.isOwner||m.id===master?.id)).sort((x,y)=>x.name.localeCompare(y.name))
 const choices=list.map(m=>'<option value="'+m.id+'" '+(master?.id===m.id?"selected":"")+'>'+esc(m.name)+'</option>').join("")
 const mods=attributes.map((k,i)=>'<option value="'+k+'" '+(k===key?"selected":"")+'>'+abilityNames[i]+' '+sign(master?.system.abilities?.[k]?.mod)+'</option>').join("")
 return npcTitle("Master",master?.isOwner?btn("fam:link","Open ↗","Open "+master.name):"")+
 '<select data-fam-master aria-label="Master"><option value="">No master</option>'+choices+'</select>'+
 (master?'<label class="fm-key">Master attribute<select data-fam-attribute aria-label="Master attribute"><option value="">None</option>'+mods+'</select></label>':npcNote("Choose a master to calculate statistics and activate ability rules."))
}
async function setFamiliarMaster(a,id,key){
 if(a!==actor||!a.isOwner||a.type!=="familiar")return
 const previous=a.master,next=id?game.actors.get(id):null
 if(id&&(!next||next.type!=="character"||(!next.isOwner&&previous?.id!==id)))return warn("Select an owned character.")
 if(key&&!attributes.includes(key))return
 if(next?.familiar&&next.familiar.id!==a.id&&previous?.id!==id&&!await askDusk(next.name+" already has a familiar. Link "+a.name+" as well?"))return
 if(actor!==a||a.master?.id!==previous?.id)return
 // PF2e clears the attribute on a master update unless it is sent with the ID.
 await a.update({"system.master.id":id||null,"system.master.ability":id?key||null:null})
 if(previous&&previous.id!==id&&previous.familiar===a)previous.familiar=null
}
function famSidebar(a){
 const s=a.system,hp=s.attributes.hp,life=lifeState(a),m=a.master
 const ratio=Math.max(0,Math.min(100,hp.value*100/(hp.max||1)))
 const fields=pcFields(a)
 const input=(key,n)=>enabled("healthInput")&&a.isOwner?pcInput(fields.get(key),[]):esc(n)
 const head='<div class="nc-id">'+btn("npc:portrait",img(a),"Show portrait","nc-face")+'<div><small>Familiar'+(m?" · Level "+a.level:"")+'</small><h2>'+esc(a.name)+'</h2>'+esc(s.details.creature?.value||"Creature")+'</div></div>'
 const size=({tiny:"Tiny",sm:"Small",med:"Medium",lg:"Large",huge:"Huge",grg:"Gargantuan"})[s.traits?.size?.value]||s.traits?.size?.value
 const track=(key,n,max)=>btn("pcTrack:"+key,'<span>'+npcName(key)+'</span><b>'+n+' / '+max+'</b>',"Click to increase · Right-click to decrease","fm-track "+key).replace("<button ",'<button data-track="'+key+'" ')
 const state=life.dead?btn("pcClearDead","Dead · Restore"):life.canRoll?btn("pcRecovery",glyph("dice")+" Recovery · DC "+life.dc,"Roll recovery","fm-recover"):""
 const saves=m?npcTitle("Saving Throws")+'<div class="nc-three">'+["fortitude","reflex","will"].map((k,i)=>npcStat(a,k,["Fort","Reflex","Will"][i])).join("")+'</div>':""
 return '<aside class="nc-side" data-scroll="fm-profile">'+head+'<div class="nc-row">'+npcTags([size,...(s.traits?.value||[]).map(npcName)])+(enabled("edit")?btn("fam:edit",glyph("feather"),"Edit name and creature type"):"")+'</div>'+
 famMaster(a)+'<div class="nc-vitals"><div class="nc-row"><strong data-tip="'+esc(hp.breakdown||"Hit Points")+'">HP</strong>'+input("hp",hp.value)+'<b>/ '+esc(hp.max)+'</b></div><div class="nc-track"><i style="width:'+ratio+'%;background:'+healthColor(ratio)+'"></i></div><div class="nc-row"><span>Temp</span>'+input("temporary",hp.temp||0)+(m?'<strong data-tip="'+esc(s.attributes.ac?.breakdown||"Armor Class")+'">'+glyph("shield")+' AC '+esc(s.attributes.ac?.value)+'</strong>':"")+'</div></div>'+
 '<div class="fm-life">'+track("dying",life.n,life.max)+track("wounded",life.wounded,s.attributes.wounded?.max??3)+'</div>'+state+saves+'</aside>'
}
function famChecks(a){
 if(!a.master)return '<aside class="nc-stats fm-absent">'+glyph("user")+npcTitle("No master")+npcNote("Link a character in the left panel to see checks and saving throws.")+'</aside>'
 const attack=a.attackStatistic,info=a.system.attack
 const checks=Object.entries(a.system.skills||{}).map(([k,v])=>[k,v.label?loc(v.label):npcName(k)]).sort((x,y)=>x[1].localeCompare(y[1]))
 return '<aside class="nc-stats" data-scroll="fm-checks">'+npcTitle("Checks")+npcStat(a,"perception","Perception")+
 btn("fam:attack",'<span>'+glyph("dice")+' Attack</span><b>'+sign(attack?.mod??attack?.check?.mod??info?.mod)+'</b>',attack?.breakdown||info?.breakdown||"Familiar attack roll","nc-roll on")+
 npcTitle("Skills")+'<div class="nc-skills">'+checks.map(([k,label])=>npcStat(a,k,label)).join("")+'</div></aside>'
}
function famMain(a){
 const s=a.system
 const speeds=Object.entries(s.movement?.speeds||{}).filter(([k,v])=>k!=="travel"&&v&&v.value!=null).map(([k,v])=>(v.label?loc(v.label):npcName(k))+" "+v.value+" ft")
 const senses=npcList(s.perception?.senses).map(x=>x.label?loc(x.label):npcName(x.type))
 const list=famOwned(a)
 const toggles=rollToggles(a).map((t,i)=>t.enabled&&t.placement==="actions"?btn("option:"+i,esc(loc(t.label||t.option)),t.option,t.checked?"on":""):"").join("")
 const rows=list.map(x=>{
 const sys=x.system,type=sys.actionType?.value||"passive",f=sys.frequency
 const caption=[type==="action"?"◆".repeat(Math.max(1,Math.min(3,sys.actions?.value||1))):npcName(type),dayTag(x)?"Daily":"",f?f.value+" / "+f.max:"",...traitList(sys.traits?.value).map(npcName)].filter(Boolean).join(" · ")
 const use=type==="passive"?"":btn("npc:use:"+x.id,"Use","Use "+x.name,"nc-use")
 return npcEntry(x,caption,"",use).replace("<article ",'<article draggable="true" data-ability="'+x.id+'" ')
 }).join("")
 const conditions=a.items.filter(x=>(x.type==="condition"&&x.active!==false)||(x.type==="effect"&&(game.user.isGM||!x.system.unidentified)))
 return '<main class="nc-center" data-scroll="fm-main"><div class="fm-travel"><div>'+npcTitle("Movement")+npcTags(speeds)+'</div><div>'+npcTitle("Senses")+npcTags(senses)+'</div></div>'+
 famProgress(a,true)+npcTitle("Abilities",(famRemaining(a)?"":famAbilityCount(a))+btn("tab:famLibrary","Browse","Browse familiar abilities","on"))+
 '<div class="nc-row">'+toggles+'</div>'+(rows||npcEmpty("Browse abilities or drop a familiar ability here."))+
 (conditions.length?npcTitle("Active effects",btn("tab:effects","Manage"))+npcTags(conditions.map(x=>x.name)):"")+'</main>'+famChecks(a)
}
function famKnown(a,x){
 return famOwned(a).some(i=>i.sourceId&&i.sourceId===(x.uuid||x.sourceId)||i.system.slug&&i.system.slug===x.system?.slug||i.name===x.name)
}
function famLibrary(a){
 const head=npcTitle("Familiar Abilities",(famRemaining(a)?"":famAbilityCount(a))+btn("tab:character","Back","Return to familiar"))
 const start='<main class="nc-center fm-library" data-scroll="fm-library">'+head+famProgress(a)
 const list=(famIndex||[]).map(x=>{
 const known=famKnown(a,x)
 return '<div class="fm-choice" data-fam-name="'+esc(x.name.toLowerCase())+'">'+btn("fam:view:"+x._id,img(x)+'<span>'+esc(x.name)+'</span>',x.name,"nc-item")+(known?'<strong>Known</strong>':btn("fam:add:"+x._id,"+","Add "+x.name))+'</div>'
 }).join("")
 const detail=famPreview?npcTitle(famPreview.name)+descriptionHTML(famPreview)+(famKnown(a,famPreview)?npcEmpty("Already known."):btn("fam:add:"+famPreview.id,"Add ability","","on")+(a.master?btn("fam:daily:"+famPreview.id,"Prepare today","Remove during the next daily reset"):"")):npcTitle("Details")+npcNote("Select an ability to read it. Use + to add it directly.")
 return start+'<input type="search" data-fam-search placeholder="Search abilities…" aria-label="Search abilities" value="'+esc(famSearch)+'">'+(famError?npcEmpty(famError)+btn("fam:retry","Retry"):!famIndex?npcEmpty("Loading abilities…"):list||npcEmpty("No abilities in the compendium."))+'<p data-fam-empty hidden>No matching abilities.</p></main><aside class="nc-stats" data-scroll="fm-detail-'+(famPreview?.id||"")+'">'+detail+'</aside>'
}
function famFilter(){
 const rows=host.querySelectorAll("[data-fam-name]")
 let any=false
 for(const row of rows){row.hidden=!row.dataset.famName.includes(famSearch.trim().toLowerCase());if(!row.hidden)any=true}
 const empty=host.querySelector("[data-fam-empty]")
 if(empty)empty.hidden=any||!rows.length
}
async function famLoad(){
 if(famLoading||famIndex)return
 const pack=game.packs.get("pf2e.familiar-abilities")
 famLoading=true;famError=""
 try{
 if(!pack||pack.visible===false)throw Error("Familiar abilities compendium unavailable.")
 const index=await pack.getIndex({fields:["system.slug"]})
 famIndex=Array.from(index.values()).filter(x=>x.type==="action").sort((x,y)=>x.name.localeCompare(y.name))
 }catch(err){console.error(ID,err);famError="Familiar abilities compendium unavailable."}
 finally{famLoading=false;if(tab==="famLibrary")refresh()}
}
function familiarSheet(a){
 return '<div class="nc-sheet fm-sheet">'+famSidebar(a)+(tab==="effects"?npcEffects(a):tab==="famLibrary"?famLibrary(a):famMain(a))+'</div>'
}
const famPending=new WeakSet()
async function famAdd(a,x,daily=false){
 if(!x||x.type!=="action"||!a.isOwner||a!==actor||a.type!=="familiar"||famPending.has(a))return
 if(famKnown(a,x))return warn("This familiar already knows that ability.")
 famPending.add(a)
 try{
 const limit=famLimit(a),master=a.master
 if(limit!=null&&famOwned(a).length>=limit&&!await askDusk("This exceeds the master's ability allowance. Add "+x.name+" anyway?"))return
 if(actor!==a||!a.isOwner||a.master?.id!==master?.id||famKnown(a,x))return
 const src=x.toObject();delete src._id
 if(x.pack){src._stats??={};src._stats.compendiumSource=x.uuid}
 if(daily){
 if(!master)return warn("Choose a master first.")
 src.flags??={};src.flags[ID]={...src.flags[ID],morningSource:master.uuid}
 }else if(src.flags?.[ID])delete src.flags[ID].morningSource
 return await a.createEmbeddedDocuments("Item",[src])
 }finally{famPending.delete(a)}
}
async function famCommand(a,[op,id],event){
 if(op==="link"){
 const target=a.type==="character"?a.familiar:a.master
 if(eligible(target))launch(target)
 return
 }
 if(a.type!=="familiar"||!a.isOwner)return
 if(op==="attack"&&a.master&&enabled("checks"))return a.attackStatistic.roll({event})
 if(op==="edit"){
 const name=a.name,kind=a.system.details.creature.value
 return desk("Familiar",'<label>Name<input name="name" required value="'+esc(name)+'"></label><label>Creature type<input name="kind" value="'+esc(kind)+'"></label>',data=>{
 if(!a.isOwner||a.name!==name||a.system.details.creature.value!==kind){warn("Familiar changed. Reopen this editor.");return false}
 if(!data.get("name").trim())return false
 return a.update({name:data.get("name").trim(),"system.details.creature.value":data.get("kind").trim()})
 })
 }
 if(op==="retry")return famLoad()
 if(!famIndex?.some(x=>x._id===id))return
 const x=await game.packs.get("pf2e.familiar-abilities")?.getDocument(id)
 if(!x||actor!==a||tab!=="famLibrary")return
 if(op==="view"){famPreview=x;return}
 if(op==="add"||op==="daily")return famAdd(a,x,op==="daily")
}
const vehicleTabs={character:"Vehicle",vehicleActions:"Actions",bag:"Cargo",effects:"Effects",notes:"Description"}
const vehicleFields=[
 ["Name","name"],["Level","details.level.value",-1],["Size","traits.size.value"],["Rarity","traits.rarity"],
 ["AC","attributes.ac.value",-999],["Fortitude","saves.fortitude.value",-999],["Max HP","attributes.hp.max",0],["Hardness","attributes.hardness",0],
 ["Length (ft)","details.space.long",5,300],["Width (ft)","details.space.wide",5,300],["Height (ft)","details.space.high",5,300],
 ["Price (gp)","details.price",0,999999999],["Speed","details.speed"],["Crew","details.crew"],["Passengers","details.passengers"],["Piloting check","details.pilotingCheck"],
 ["Collision DC","attributes.collisionDC.value",-999],["Collision damage","attributes.collisionDamage.value"],["Emits sound","attributes.emitsSound"],["HP notes","attributes.hp.details"]
]
function vehicleAside(a){
 const s=a.system,t=s.attributes,hp=t.hp,bt=hp.brokenThreshold??Math.floor(hp.max/2),fields=pcFields(a)
 const input=(key,n)=>enabled("healthInput")&&a.isOwner?pcInput(fields.get(key),[]):esc(n)
 const ratio=Math.max(0,Math.min(100,hp.value*100/(hp.max||1)))
 const status=!hp.max?"Unrated":!hp.value?"Destroyed":a.hasCondition?.("broken")?"Broken":hp.value<=bt?"At broken threshold":"Operational"
 const size=({tiny:"Tiny",sm:"Small",med:"Medium",lg:"Large",huge:"Huge",grg:"Gargantuan"})[s.traits.size.value]||s.traits.size.value
 return '<aside class="nc-side" data-scroll="vehicle-side"><div class="nc-id">'+btn("npc:portrait",img(a),"Show portrait","nc-face")+'<div><small>Vehicle '+esc(s.details.level.value)+'</small><h2>'+esc(a.name)+'</h2>'+esc(npcName(s.traits.rarity)+" · "+size)+'</div></div>'+
 '<div class="nc-vitals"><div class="nc-row"><strong>Hit Points</strong>'+input("hp",hp.value)+'<b>/ '+esc(hp.max)+'</b></div><div class="nc-track"><i style="width:'+ratio+'%;background:'+healthColor(ratio)+'"></i></div><div class="nc-row"><span>Temp HP</span>'+input("temporary",hp.temp||0)+'<strong>BT '+esc(bt)+'</strong></div></div>'+
 '<div class="vh-state'+(ratio<=50?" damaged":"")+'">'+status+'</div>'+npcNote(hp.details)+
 '<div class="vh-pair"><b data-tip="'+esc(t.ac.breakdown||"Armor Class")+'">'+glyph("shield")+" AC "+esc(t.ac.value)+'</b><b>Hardness '+esc(t.hardness)+'</b></div>'+npcStat(a,"fortitude","Fortitude")+
 npcTitle("Defenses")+["immunities","weaknesses","resistances"].map(k=>'<div class="nc-defense">'+btn("pcIwr:"+k,npcName(k)+" ✎","Edit "+k)+npcNote(npcList(t[k]).map(x=>x.label||[npcName(x.type),x.value].filter(Boolean).join(" ")).join(", ")||"None")+'</div>').join("")+'</aside>'
}
function vehicleMain(a){
 const s=a.system,t=s.attributes,d=s.details,space=d.space,damage=t.collisionDamage.value
 const tile=(label,value)=>'<div><small>'+label+'</small><strong>'+esc(value||"—")+'</strong></div>'
 const edit=enabled("edit")?btn("npc:edit",glyph("feather")+" Edit vehicle","Edit vehicle statistics","on"):""
 const pilot=enabled("checks")?btn("vehicle:pilot",glyph("dice")+" Piloting check","Choose a pilot and skill","on"):""
 return '<main class="nc-full" data-scroll="vehicle-main">'+npcTitle("Vehicle details",edit)+npcTags((s.traits.value||[]).map(npcName))+
 '<div class="vh-grid">'+tile("Speed",d.speed)+tile("Price",d.price+" gp")+tile("Crew",d.crew)+tile("Passengers",d.passengers)+'</div>'+
 npcTitle("Dimensions")+'<div class="vh-grid triple">'+["long","wide","high"].map((k,i)=>tile(["Length","Width","Height"][i],space[k]+" ft")).join("")+'</div>'+
 '<div class="vh-grid"><section>'+npcTitle("Piloting")+npcNote(d.pilotingCheck||"No check specified.")+pilot+'</section><section>'+npcTitle("Collision")+npcNote("DC "+t.collisionDC.value+" · "+(damage||"No damage specified"))+(damage?btn("vehicle:damage",glyph("dice")+" Roll damage"):"")+'</section></div>'+
 npcTitle("Sound")+npcNote(t.emitsSound==="encounter"?"During encounters":t.emitsSound?"Always":"Never")+
 npcTitle("On board",btn("tab:vehicleActions","Actions"))+npcTags(a.items.filter(x=>x.type==="action").map(x=>x.name))+'</main>'
}
function vehicleSheet(a){
 const d=a.system.details
 const notes=()=>'<main class="nc-full" data-scroll="vehicle-notes">'+npcTitle("Description",btn("vehicle:describe","Edit"))+'<div class="nc-prose" data-npc-notes="description">'+esc(readableText(d.description||"")||"No description yet.")+'</div>'+npcTitle("Publication")+npcNote(d.publication?.title||"—")+'</main>'
 const body=tab==="bag"?npcInventory(a):tab==="vehicleActions"?npcMain(a):tab==="notes"?notes():tab==="effects"?npcEffects(a):vehicleMain(a)
 return '<div class="nc-sheet vh-sheet">'+vehicleAside(a)+body+'</div>'
}
function vehiclePilot(a,event){
 const pilots=game.actors.filter(x=>x.type==="character"&&x.isOwner&&Object.keys(x.skills||{}).length)
 if(!pilots.length)return warn("You need an owned character to make a piloting check.")
 const text=a.system.details.pilotingCheck||""
 const targets=[...text.matchAll(/\bDC\s*(\d+)\b/gi)]
 const dc=targets.length===1?targets[0][1]:""
 const html=npcNote(text)+'<div class="nc-form"><label>Pilot<select name="pilot">'+pilots.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("")+'</select></label><label>Skill<select name="skill"></select></label><label>DC (optional)<input name="dc" type="number" step="1" value="'+dc+'"></label></div>'
 desk("Piloting · "+a.name,html,async data=>{
 const pilot=game.actors.get(data.get("pilot")),key=data.get("skill")
 if(!pilot?.isOwner||!pilot.skills?.[key])return false
 const stat=pilot.getStatistic?.(key)||pilot.skills[key],target=data.get("dc")
 const roll=stat.roll?stat:stat.check
 if(!roll?.roll){warn("This skill cannot be rolled.");return false}
 // Release our modal before PF2e opens its own roll options.
 Promise.resolve(roll.roll({event,...(target?{dc:{value:Number(target)}}:{})})).catch(fail)
 },form=>{
 form.querySelector('[type="submit"]').textContent="Roll"
 const select=form.elements.pilot
 select.onchange=()=>{
 const actor=game.actors.get(select.value)
 const options=Object.entries(actor.skills).map(([k,x])=>[k,x.label||npcName(k),x.mod])
 options.sort((x,y)=>Number(text.toLowerCase().includes(y[1].toLowerCase()))-Number(text.toLowerCase().includes(x[1].toLowerCase())))
 form.elements.skill.innerHTML=options.map(([k,label,mod])=>'<option value="'+esc(k)+'">'+esc(label)+" "+sign(mod)+'</option>').join("")
 }
 select.onchange()
 })
}
async function vehicleCommand(a,op,event){
 if(!a?.isOwner||a.type!=="vehicle")return
 if(op==="describe")return npcNotesEditor(a,"description")
 if(op==="pilot")return vehiclePilot(a,event)
 if(op==="damage"){
 const raw=a.system.attributes.collisionDamage.value.trim()
 const formula=raw.match(/^((?:\d*d\d+|\d+)(?:\s*[+-]\s*(?:\d*d\d+|\d+))*)(?:\s+(?:bludgeoning|piercing|slashing)(?: damage)?)?$/i)?.[1]
 const R=globalThis.Roll??foundry.dice.Roll,C=globalThis.ChatMessage??foundry.documents.ChatMessage
 if(!formula||!R.validate(formula))return warn("Enter a damage formula such as 3d6 + 4 in Edit vehicle.")
 const roll=await new R(formula).evaluate()
 return roll.toMessage({speaker:C.getSpeaker({actor:a}),flavor:"Collision · DC "+a.system.attributes.collisionDC.value})
 }
}
let loreSizer
function sizeLore(){
 const row=host.querySelector?.(".usi-core-skills > :first-child"),list=host.querySelector?.(".usi-lore-list")
 if(loreSizer&&loreSizer.row===row&&loreSizer.list===list){loreSizer.fit();return}
 loreSizer?.observer?.disconnect();loreSizer=null
 if(!row||!list)return
 const fit=()=>{if(row.offsetHeight)list.style.gridAutoRows=row.offsetHeight+"px"}
 fit()
 const observer=globalThis.ResizeObserver?new ResizeObserver(fit):null
 observer?.observe(row)
 loreSizer={observer,row,list,fit}
}

const npcTabs={character:"Creature",bag:"Inventory",book:"Spells",effects:"Effects",notes:"Notes"}
const npcEmpty=text=>'<p class="nc-empty">'+text+'</p>'
const npcTitle=(name,tools="")=>'<div class="nc-title"><h3>'+esc(name)+'</h3>'+tools+'</div>'
const npcTags=list=>'<div class="nc-tags">'+list.filter(Boolean).map(v=>'<span>'+esc(v)+'</span>').join("")+'</div>'
const npcNote=value=>value?'<p class="nc-note">'+esc(value)+'</p>':""
const npcList=v=>Array.isArray(v)?v:v?.values?Array.from(v.values()):Object.values(v||{})
const npcName=k=>ruleName(String(k||"").replaceAll("-"," "))
function npcStat(a,key,label){
 const stat=a.getStatistic?.(key)||a.skills?.[key]||a.saves?.[key]||a[key]
 const raw=key==="perception"?a.system.perception:a.system.saves?.[key]||a.system.skills?.[key]
 const mod=stat?.mod??stat?.check?.mod??raw?.mod??raw?.value??raw?.base
 const text='<span>'+esc(label)+'</span><b>'+sign(mod)+'</b>'
 return btn("roll:"+key,text,stat?.breakdown||stat?.check?.breakdown||raw?.breakdown||label,"nc-roll")
}
function npcAside(a){
 const s=a.system,attr=s.attributes,hp=attr.hp||{},ac=attr.ac||{},shield=a.heldShield
 const fields=pcFields(a),hpField=(key,n)=>enabled("healthInput")&&a.isOwner?pcInput(fields.get(key),[]):esc(n)
 const ratio=Math.max(0,Math.min(100,(hp.value||0)*100/(hp.max||1)))
 const adjustment=attr.adjustment||"normal"
 const controls=["weak","normal","elite"].map(k=>btn("npc:adjust:"+k,npcName(k),"Apply PF2e "+k+" adjustment",adjustment===k?"on":"")).join("")
 const stats=Object.entries(s.skills||{}).filter(([,v])=>v.visible!==false)
 const initiative=s.initiative?.statistic||"perception"
 const selectors=[...new Set(["perception",...stats.map(([k])=>k),initiative])].map(k=>'<option value="'+esc(k)+'" '+(initiative===k?"selected":"")+'>'+esc(s.skills?.[k]?.label||npcName(k))+'</option>').join("")
 const shieldHP=shield?.system.hp
 const shieldBar=shield?'<div class="nc-row">'+btn("npc:shield",glyph("shield")+(attr.shield?.raised?"Raised":"Raise Shield"))+btn("pcShield",esc(shieldHP?.value??0)+" / "+esc(shieldHP?.max??0),shield.name)+'</div>':""
 const resources=Object.entries(s.resources||{}).filter(([k,r])=>r?.max>0&&Number.isFinite(r.value)&&!["heroPoints","resolve"].includes(k)).map(([k,r])=>'<div class="nc-row"><span>'+esc(r.label?loc(r.label):npcName(k))+'</span>'+btn("npc:resource:"+k+":-1","−")+'<b>'+r.value+' / '+r.max+'</b>'+btn("npc:resource:"+k+":1","+")+'</div>').join("")
 return '<aside class="nc-side" data-scroll="nc-side"><div class="nc-id">'+btn("npc:portrait",img(a),"Show portrait","nc-face")+'<div><small>Creature '+esc(a.level)+'</small><h2>'+esc(a.name)+'</h2>'+esc([npcName(a.rarity||s.traits?.rarity||"common"),npcName(({tiny:"Tiny",sm:"Small",med:"Medium",lg:"Large",huge:"Huge",grg:"Gargantuan"})[s.traits?.size?.value]||s.traits?.size?.value)].filter(Boolean).join(" · "))+'</div></div>'+
 '<div class="nc-three">'+controls+'</div>'+npcTags((s.traits?.value||[]).map(npcName))+npcNote(s.details?.blurb)+
 '<div class="nc-vitals"><div class="nc-row"><strong>Hit Points</strong>'+hpField("hp",hp.value)+'<b>/ '+esc(hp.max)+'</b></div><div class="nc-track"><i style="width:'+ratio+'%;background:'+healthColor(ratio)+'"></i></div><div class="nc-row"><span>Temp HP</span>'+hpField("temporary",hp.temp||0)+'<strong data-tip="'+esc(ac.breakdown||"Armor Class")+'">'+glyph("shield")+' AC '+esc(ac.value)+'</strong></div></div>'+
 npcNote([ac.details,hp.details,attr.hardness?.value?"Hardness "+attr.hardness.value:""].filter(Boolean).join(" · "))+shieldBar+
 npcTitle("Saving Throws")+'<div class="nc-three">'+["fortitude","reflex","will"].map((k,i)=>npcStat(a,k,["Fort","Reflex","Will"][i])).join("")+'</div>'+npcNote(attr.allSaves?.value)+
 npcTitle("Initiative")+'<div class="nc-row"><select data-npc-init aria-label="Initiative statistic">'+selectors+'</select>'+btn("npc:init",glyph("dice")+" Roll","Roll initiative","on")+'</div>'+resources+
 npcTitle("Defenses")+["immunities","weaknesses","resistances"].map(k=>'<div class="nc-defense">'+btn("pcIwr:"+k,npcName(k)+" ✎","Edit "+k)+npcNote(npcList(attr[k]).map(t=>t.label||[npcName(t.type),t.value].filter(Boolean).join(" ")).join(", ")||"None")+'</div>').join("")+'</aside>'
}
function npcSkills(a){
 const s=a.system,details=s.details||{},dc=a.identificationDCs
 const skills=Object.entries(s.skills||a.skills||{}).filter(([,v])=>v.visible!==false)
 const sense=npcList(s.perception?.senses).map(x=>x.label||npcName(x.type))
 const speed=["walk","fly","swim","climb","burrow"].map(k=>[k,moveSpeed(a,k)]).filter(([,v])=>v>0)
 const recall=dc?npcTitle("Recall Knowledge",btn("npc:recall","DC "+dc.standard.dc,"Difficulty progression"))+npcNote(dc.skills.map(npcName).join(", "))+npcTags(dc.lore.map((v,i)=>(i?"Specific":"Unspecific")+" Lore "+v.dc)):""
 const scores=Object.entries(s.abilities||{}).map(([k,v])=>btn("pcCheck:"+k,'<span>'+esc(k.toUpperCase())+'</span><b>'+sign(v.mod)+'</b>',"Roll "+k.toUpperCase(),"nc-roll")).join("")
 return '<aside class="nc-stats" data-scroll="nc-stats">'+npcTitle("Attributes",enabled("edit")?btn("npc:edit","Edit","Edit base statistics"):"")+'<div class="nc-three">'+scores+'</div>'+
 npcTitle("Perception",btn("npc:tags:senses","Senses","Edit senses"))+npcStat(a,"perception","Perception")+npcTags(sense)+npcNote(s.perception?.details)+
 npcTitle("Skills",btn("npc:skills","Edit","Edit NPC skills"))+'<div class="nc-skills">'+(skills.map(([key,v])=>npcStat(a,key,v.label||npcName(key))+npcNote(v.note)+npcList(v.special).map((sp,i)=>btn("npc:special:"+key+":"+i,esc(sp.label)+" "+sign(sp.mod??sp.base),"Roll special check")).join("")).join("")||npcEmpty("No listed skills."))+'</div>'+
 npcTitle("Movement",btn("npc:tags:speed-types","Edit","Edit movement types"))+npcTags(speed.map(([k,v])=>npcName(k)+" "+v+" ft"))+npcNote(s.attributes.speed?.details||s.movement?.details)+
 npcTitle("Languages",btn("npc:tags:languages","Edit","Edit languages"))+npcTags((details.languages?.value||[]).map(npcName))+npcNote(details.languages?.details)+recall+'</aside>'
}
function npcTools(x){
 return '<div class="nc-tools">'+btn("npc:chat:"+x.id,glyph("chatItem"),"Send to chat")+btn("doc:"+x.id,glyph("feather"),"Edit item")+btn("npc:remove:"+x.id,"×","Delete item")+'</div>'
}
function npcEntry(x,caption,extra="",controls="",text=true){
 const key="npc:"+x.id,active=selected===key
 const head=btn("npc:inspect:"+x.id,img(x)+'<span>'+esc(x.name)+'<small>'+esc(caption)+'</small></span>',active?"Collapse":"Show details","nc-item")
 return '<article class="nc-card'+(active?" expanded":"")+'" data-item-id="'+x.id+'"><div class="nc-row">'+head+controls+npcTools(x)+'</div>'+extra+(active&&text?descriptionHTML(x,cards["f:"+x.id]||cards["i:"+x.id]):"")+'</article>'
}
function npcMain(a){
 const attacks=Object.values(cards).filter(c=>c.s&&c.kind==="strike"&&c.x?.type==="melee")
 const strikes=attacks.map(c=>{
 const x=c.x,s=c.s,damage=c.damageFormula||Object.values(x.system.damageRolls||{}).map(d=>[d.damage,d.damageType].filter(Boolean).join(" ")).join(" + ")
 const caption=[x.isRanged?"Ranged":"Melee",...traitList(x.system.traits?.value).map(npcName)].join(" · ")
 const next=nextVariant(c)
 const rolls=s.variants.map((v,i)=>btn("npc:attack:"+x.id+":"+i,esc(v.label||"Strike"),v.breakdown||"Strike "+(i+1),i===next?"on":"")).join("")
 const dmg=damage&&s.damage?btn("npc:damage:"+x.id,"Damage",damage,"nc-damage")+(s.critical?btn("npc:critical:"+x.id,"Critical","Critical damage","nc-crit"):""):""
 const effects=(s.additionalEffects||[]).map(t=>npcName(t.label||t.tag))
 return npcEntry(x,caption,'<div class="nc-attacks">'+rolls+dmg+'</div>'+npcNote([damage,...effects].filter(Boolean).join(" · ")))
 }).join("")
 const actions=a.items.filter(x=>x.type==="action").sort((x,y)=>x.sort-y.sort)
 const toggles=rollToggles(a).map((t,i)=>t.placement==="actions"&&t.enabled?btn("option:"+i,esc(loc(t.label||t.option)),t.option,t.checked?"on":""):"").join("")
 let body='<div class="nc-row">'+toggles+'</div>'
 if(a.type!=="vehicle")body+=npcTitle("Strikes",btn("npc:new:melee","+ Strike"))+(strikes||npcEmpty("No attacks. Add a strike or generate one from a weapon in Inventory."))
 for(const [type,title] of [["action","Actions"],["reaction","Reactions"],["free","Free Actions"],["passive","Passive Abilities"]]){
 const group=actions.filter(x=>(x.system.actionType?.value||"passive")===type)
 const rows=group.map(x=>{
 const f=x.system.frequency,traits=traitList(x.system.traits?.value).map(npcName)
 const cost=type==="action"?"◆".repeat(Math.max(1,Math.min(3,x.system.actions?.value||1))):title.split(" ")[0].replace("Reactions","Reaction")
 const caption=[cost,...traits,f?f.value+"/"+f.max+" per "+f.per:null].filter(Boolean).join(" · ")
 const row=npcEntry(x,caption,"",type!=="passive"?btn("npc:use:"+x.id,"Use","Use "+x.name,"nc-use"):"")
 return a.type==="vehicle"?row.replace("<article ",'<article draggable="true" data-ability="'+x.id+'" '):row
 }).join("")
 body+=npcTitle(title,btn("npc:new:"+type,"+","Add "+title))+rows
 }
 if(a.type==="vehicle")return '<main class="nc-full" data-scroll="vehicle-actions">'+body+'</main>'
 return '<main class="nc-center" data-scroll="nc-attacks">'+body+'</main>'+npcSkills(a)
}
function npcWeaponAttacks(a,id){
 return a.items.filter(x=>x.type==="melee"&&x.flags?.pf2e?.linkedWeapon===id)
}
// Serialize by actor UUID, including synthetic token actors. The system can
// relink existing strikes as well as make several attacks from one weapon.
const npcGeneration=new Map()
function generateNPCWeapon(a,id,automatic=false){
 const queue=npcGeneration.get(a.uuid)||Promise.resolve()
 const job=queue.catch(()=>{}).then(async()=>{
 const weapon=a.items.get(id)
 if(a.type!=="npc"||!a.isOwner||weapon?.type!=="weapon")return
 const linked=npcWeaponAttacks(a,id)
 if(automatic&&linked.length)return
 const sheet=a.sheet,button=document.createElement("button")
 button.dataset.itemId=id
 button.dataset.action="generate-attack"
 const action=sheet?.activateClickListener?.(button)?.["generate-attack"]??sheet?.options?.actions?.["generate-attack"]
 const handler=typeof action==="function"?action:action?.handler
 if(handler){
 // PF2e reads the item ID from the nearest data-item-id on the click target.
 await handler.call(sheet,{target:button,currentTarget:button},button)
 }else{
 // A replacement NPC sheet may not expose PF2e's generate-attack listener.
 if(linked.length)return warn("Use the PF2e NPC sheet to replace existing strikes.")
 const generated=weapon.toNPCAttacks()
 const unused=a.items.filter(x=>x.type==="melee"&&!x.linkedWeapon)
 const updates=[],creates=[]
 for(const strike of generated){
 const index=unused.findIndex(x=>x.name===strike.name&&x.system.action===strike.system.action&&sameData(x.system.range??null,strike.system.range??null))
 if(index<0){creates.push(strike.toObject());continue}
 const [match]=unused.splice(index,1)
 const update={_id:match.id,"flags.pf2e.linkedWeapon":id}
 if(Object.keys(match._source.system.damageRolls||{}).length>1||match._source.system.rules?.length)update["flags.pf2e.syncWeaponFeatures"]=false
 updates.push(update)
 }
 if(updates.length)await a.updateEmbeddedDocuments("Item",updates)
 if(creates.length&&a.items.has(id))await a.createEmbeddedDocuments("Item",creates)
 }
 }).finally(()=>{
 if(npcGeneration.get(a.uuid)===job)npcGeneration.delete(a.uuid)
 if(actor?.uuid===a.uuid)refresh()
 })
 npcGeneration.set(a.uuid,job)
 return job
}
function npcWeaponReceived(item,options,userId){
 if(userId!==game.user.id||item.type!=="weapon"||item.parent?.type!=="npc"||!item.parent.isOwner)return
 generateNPCWeapon(item.parent,item.id,true).catch(fail)
}
function npcInventory(a){
 const categories={weapon:"Weapons",armor:"Armor",shield:"Shields",equipment:"Equipment",consumable:"Consumables",ammo:"Ammunition",backpack:"Containers",treasure:"Treasure",other:"Other"}
 const content=Object.entries(categories).map(([k,title])=>{
 const list=items.filter(x=>(Object.hasOwn(categories,x.type)?x.type:"other")===k)
 if(!list.length)return ""
 return npcTitle(title)+list.map(x=>{
 const parent=a.items.get(x.system.containerId)
 const info=[x.isEquipped?"Equipped":"",parent?.name,x.bulk!=null?"Bulk "+x.bulk:""].filter(Boolean).join(" · ")
 const qty=btn("npc:quantity:"+x.id,"× "+x.quantity,"Change quantity")
 const links=a.type==="npc"&&k==="weapon"?npcWeaponAttacks(a,x.id):[]
 const manage=a.type==="vehicle"?"":k==="weapon"?btn("npc:generate:"+x.id,links.length?"Regenerate":"Generate Strike",links.length?"Regenerate linked attacks · "+links.map(t=>t.name).join(", "):"Create attacks using PF2e"):k==="consumable"?btn("use:i:"+x.id,"Use"):""
 const controls=qty+manage+(a.type==="npc"&&["weapon","shield","armor","equipment"].includes(k)?btn("npc:carry:"+x.id,x.isEquipped?"Put away":x.system.usage?.type==="held"?"Hold":"Wear"):"")
 const row=npcEntry(x,info,"",controls)
 return row.replace('<article ','<article draggable="true" data-card="i:'+x.id+'" ')
 }).join("")
 }).join("")
 const coins=a.inventory.currency??a.inventory.coins??{}
 const tools=btn("wallet",glyph("wallet")+" Currency","Manage currency")+btn("shop","Shop","Open equipment shop for "+a.name,"nc-shop")
 return '<main class="nc-full" data-scroll="nc-inventory">'+npcTitle(a.type==="vehicle"?"Cargo":"Inventory",tools)+'<div class="nc-money">'+walletCoins(coins)+'</div>'+inventorySummary(a.inventory)+(content||npcEmpty("Drop equipment here."))+'</main>'
}
function npcEffects(a){
 const cond=npcList(a.conditions?.active??a.items.filter(x=>x.type==="condition"&&x.active!==false))
 const effects=a.items.filter(x=>x.type==="effect"&&(game.user.isGM||!x.system.unidentified))
 const rows=cond.map(x=>{
 const k=x.slug||x.system.slug,n=x.value??x.system.value?.value
 const controls=Number.isFinite(n)?btn("npc:decrease:"+k,"−","Decrease")+btn("npc:increase:"+k,"+","Increase"):""
 return npcEntry(x,Number.isFinite(n)?"Value "+n:"Active","",controls)
 }).join("")
 const more=effects.map(x=>{
 const d=x.system.duration||{},remaining=x.remainingDuration
 const info=[remaining?.expired?"Expired":remaining?.label||[d.value,d.unit].filter(Boolean).join(" "),x.system.unidentified?"Unidentified":""].filter(Boolean).join(" · ")
 return npcEntry(x,info,"",game.user.isGM?btn("npc:visibility:"+x.id,x.system.unidentified?"Reveal":"Conceal"):"")
 }).join("")
 return '<main class="nc-full" data-scroll="nc-effects">'+npcTitle("Conditions",btn("npc:condition","+ Condition"))+(rows||npcEmpty("No active conditions."))+npcTitle("Effects")+(more||npcEmpty("No effects. Drop an effect here."))+'</main>'
}
function npcNotes(a){
 const d=a.system.details||{},pub=d.publication||{}
 const page=(k,title)=>npcTitle(title,btn("npc:notes:"+k,"Edit"))+'<div class="nc-prose" data-npc-notes="'+k+'">'+(d[k]?npcEmpty("Loading notes…"):npcEmpty("No notes."))+'</div>'
 return '<main class="nc-full" data-scroll="nc-notes">'+page("publicNotes","Public Notes")+(game.user.isGM?page("privateNotes","Private Notes · GM"):"")+npcNote([pub.title,pub.authors,pub.license].filter(Boolean).join(" · "))+'</main>'
}
function npcSheet(a){
 const content=tab==="bag"?npcInventory(a):tab==="effects"?npcEffects(a):tab==="notes"?npcNotes(a):npcMain(a)
 return '<div class="nc-sheet">'+npcAside(a)+content+'</div>'
}
async function npcEnrich(a){
 if(!["vehicle","npc"].includes(a?.type)||tab!=="notes")return
 const editor=globalThis.foundry?.applications?.ux?.TextEditor?.implementation
 if(!editor)return
 for(const pane of host.querySelectorAll(".nc-prose[data-npc-notes]")){
 const k=pane.dataset.npcNotes,value=a.system.details[k]
 if(!value||k==="privateNotes"&&!game.user.isGM)continue
 const html=await editor.enrichHTML(value,{async:true,secrets:game.user.isGM,relativeTo:a,rollData:a.getRollData()})
 if(a===actor&&tab==="notes"&&pane.isConnected&&a.system.details[k]===value)pane.innerHTML=html
 }
}
function npcNotesEditor(a,k){
 if(a.type==="vehicle"?k!=="description":k!=="publicNotes"&&!(k==="privateNotes"&&game.user.isGM))return
 const original=a.system.details[k]||""
 desk(k==="description"?"Description":k==="publicNotes"?"Public Notes":"Private Notes · GM",'<textarea rows="14" name="body">'+esc(original)+'</textarea>',async data=>{
 if(!a.isOwner||(a.system.details[k]||"")!==original){warn("Notes changed. Reopen this editor.");return false}
 if(!data.has("body")){warn("Could not read the editor. Your notes were not changed.");return false}
 const text=String(data.get("body"))
 if(text!==original)await a.update({["system.details."+k]:text})
 },form=>{
 const Editor=globalThis.foundry?.applications?.elements?.HTMLProseMirrorElement
 if(Editor?.create){
 const field=Editor.create({name:"body",value:original,collaborate:false,toggled:false})
 if(field)form.querySelector("textarea").replaceWith(field)
 }
 })
}
function npcEdit(a){
 const vehicle=a.type==="vehicle"
 const fields=vehicle?vehicleFields:[
 ["Name","name"],["Level","details.level.value",-1,100],["AC","attributes.ac.value",0],["Max HP","attributes.hp.max",1],["Hardness","attributes.hardness.value",0],
 ["Perception","perception.mod",-99],["Speed","attributes.speed.value",0],["Size","traits.size.value"],["Rarity","traits.rarity"],
 ...["fortitude","reflex","will"].map(k=>[npcName(k),"saves."+k+".value",-99]),
 ...attributes.map(k=>[k.toUpperCase(),"abilities."+k+".mod",-99]),
 ["Description","details.blurb"],["AC notes","attributes.ac.details"],["HP notes","attributes.hp.details"],["Save notes","attributes.allSaves.value"],["Perception notes","perception.details"],["Speed notes","attributes.speed.details"],["Languages notes","details.languages.details"]
 ]
 const read=k=>k==="name"?a.name:k.split(".").reduce((o,v)=>o?.[v],a._source.system)
 const before=new Map()
 const html=fields.map(([name,k,min,max])=>{
 const value=read(k)
 if(value==null||typeof value==="object")return ""
 before.set(k,String(value))
 const choices=k==="attributes.emitsSound"?{encounter:"During encounters",true:"Always",false:"Never"}:k==="traits.rarity"?{common:"Common",uncommon:"Uncommon",rare:"Rare",unique:"Unique"}:k==="traits.size.value"?{tiny:"Tiny",sm:"Small",med:"Medium",lg:"Large",huge:"Huge",grg:"Gargantuan"}:null
 if(choices)return '<label>'+name+'<select name="'+k+'">'+Object.entries(choices).map(([v,label])=>'<option value="'+v+'" '+(v===String(value)?"selected":"")+'>'+label+'</option>').join("")+'</select></label>'
 return '<label>'+name+'<input '+(k==="name"?'required ':"")+(min!=null?'type="number" step="1" required min="'+min+'" max="'+(max??9999)+'"':'type="text"')+' name="'+k+'" value="'+esc(value)+'"></label>'
 }).join("")
 desk(vehicle?"Edit vehicle":"Base statistics",(vehicle?"<p>Base values before effects. Dimensions use 5 ft increments.</p>":"<p>Base values before effects and Elite or Weak adjustments.</p>")+'<div class="nc-form">'+html+'</div>',async data=>{
 const updates={}
 if(!a.isOwner)return false
 for(const [k,value] of before){
 const input=data.get(k)
 if(input==null||value===input)continue
 if(value!==String(read(k))){warn("Statistics changed. Reopen the editor.");return false}
 if(k==="name"&&!input.trim())return false
 if(vehicle&&k.startsWith("details.space.")&&Number(input)%5){warn("Use multiples of 5 feet.");return false}
 updates[k==="name"?k:"system."+k]=k==="attributes.emitsSound"&&input!=="encounter"?input==="true":typeof read(k)==="number"?Number(input):input.trim()
 }
 if(Object.keys(updates).length)await a.update(updates)
 })
}
function npcNative(a,action,event,dataset={}){
 const sheet=a.sheet,el=document.createElement("button")
 Object.assign(el.dataset,{action},dataset)
 const handler=sheet.activateClickListener?.(el)?.[action]??sheet.options?.actions?.[action]
 const fn=typeof handler==="function"?handler:handler?.handler
 if(!fn)return sheet.render({force:true})
 return fn.call(sheet,event,el)
}
function npcSpellTools(e){
 if(e.isEphemeral||!actor.items.get(e.id))return ""
 return '<div class="nc-spell-tools" data-item-id="'+esc(e.id)+'">'+btn("npc:dc:"+e.id,"DC / Attack","Edit base casting values")+btn("npc:casting:"+e.id,glyph("feather"),"Edit spellcasting entry")+btn("npc:deleteBook:"+e.id,"×","Remove spellcasting entry")+'</div>'
}
function npcDC(x){
 const src=x._source.system.spelldc
 if(!src)return x.sheet?.render({force:true})
 const {dc,value}=src
 desk(x.name+" · Base values",'<div class="nc-form"><label>Spell DC<input name="dc" type="number" step="1" min="0" required value="'+Number(dc)+'"></label><label>Spell attack<input name="attack" type="number" step="1" required value="'+Number(value)+'"></label></div>',form=>{
 if(!x.isOwner||dc!==x._source.system.spelldc.dc||value!==x._source.system.spelldc.value){warn("Spellcasting changed. Reopen this editor.");return false}
 return x.update({"system.spelldc.dc":Number(form.get("dc")),"system.spelldc.value":Number(form.get("attack"))})
 })
}
async function npcCommand(a,[op,id,arg],event){
 if(!a?.isOwner||a.type!=="npc"&&!(a.type==="vehicle"&&["portrait","edit","inspect","chat","quantity","remove","increase","decrease","condition","visibility","use","new"].includes(op))&&!(a.type==="familiar"&&["portrait","inspect","chat","remove","increase","decrease","condition","visibility","use"].includes(op)))return
 const x=id?a.items.get(id):null
 switch(op){
 case "adjust":
 if(["weak","elite","normal"].includes(id)){await pcPending;return a.applyAdjustment(id==="normal"?null:id)}
 return
 case "portrait":return npcNative(a,"show-image",event)
 case "edit":return npcEdit(a)
 case "tags":
 if(!["senses","languages","speed-types"].includes(id))return
 if(a.sheet.tagSelector)return a.sheet.tagSelector(id)
 return a.sheet.render({force:true})
 case "dc":if(x?.type==="spellcastingEntry")return npcDC(x);return
 case "casting":case "deleteBook":
 if(x?.type==="spellcastingEntry")return npcNative(a,op==="casting"?"spellcasting-edit":"spellcasting-remove",event,{itemId:id})
 return
 case "init":return a.initiative?.roll({event})
 case "shield":return game.pf2e.actions.raiseAShield({actors:[a],event})
 case "skills":return npcNative(a,"edit-skills",event)
 case "special":return npcNative(a,"roll-check",event,{statistic:id,variant:arg})
 case "recall":return npcNative(a,"open-recall-breakdown",event)
 case "resource":{
 const r=a.getResource(id)
 if(r&&["1","-1"].includes(arg))return a.updateResource(id,Math.max(0,Math.min(r.max,r.value+Number(arg))))
 return}
 case "new":
 if(a.type==="vehicle"&&id==="melee")return
 if(!["melee","action","passive","reaction","free"].includes(id))return
 return npcNative(a,"create-item",event,id==="melee"?{type:id}:{type:"action",actionType:id})
 case "notes":return npcNotesEditor(a,id)
 case "inspect":selected=selected==="npc:"+id?"":"npc:"+id;return
 case "chat":return x?.toMessage?.(event)
 case "generate":if(x?.type==="weapon")return generateNPCWeapon(a,x.id);return
 case "quantity":{
 if(!x||!items.includes(x))return
 const prior=x.quantity,answer=await askDusk("Quantity · "+x.name,String(prior))
 if(answer===null)return
 const count=walletInput(answer,prior)
 if(!count)return warn("Enter a positive whole number.")
 if(x.quantity!==prior||a.items.get(id)!==x)return warn("Quantity changed. Try again.")
 if(count!==prior)return x.update({"system.quantity":count})
 return}
 case "carry":{
 if(!x||!items.includes(x))return
 if(x.isEquipped)return equip(x,"away")
 const held=x.system.usage?.type==="held"||["shield","weapon"].includes(x.type)
 const hands=requiresBothHands(x)?2:1
 if(held&&a.handsFree<hands)return warn("Put away a held item first.")
 return a.changeCarryType(x,{carryType:held?"held":"worn",handsHeld:held?hands:0,inSlot:!held})}
 case "visibility":if(game.user.isGM&&x?.type==="effect")return x.update({"system.unidentified":!x.system.unidentified});return
 case "remove":
 if(x&&await askDusk("Remove "+x.name+" from "+a.name+"?")&&a.items.get(id)===x)return x.delete()
 return
 case "increase":return a.increaseCondition(id)
 case "decrease":return a.decreaseCondition(id)
 case "condition":{
 const conditions=npcList(game.pf2e.ConditionManager.conditions).filter((x,i,all)=>x.slug&&x.slug!=="dead"&&all.findIndex(y=>y.slug===x.slug)===i).sort((x,y)=>x.name.localeCompare(y.name))
 if(!conditions.length)return a.sheet.render({force:true})
 return desk("Add condition",'<select name="condition">'+conditions.map(x=>'<option value="'+esc(x.slug)+'">'+esc(x.name)+'</option>').join("")+'</select>',data=>a.increaseCondition(data.get("condition")))
 }
 case "use":if(x?.type==="action")return use(cards["f:"+id]||abilityCard(x),event);return
 case "attack":case "damage":case "critical":{
 const c=Object.values(cards).find(c=>c.kind==="strike"&&c.s&&c.x.id===id)
 if(!c)return
 if(op==="attack")return c.s.variants[Number(arg)]?tracked(c,event,Number(arg)):undefined
 return c.s[op]?.({event})
 }
 }
}
const sheetColors={"alchemist":"#35432a","animist":"#203d40","barbarian":"#502325","bard":"#48263c","champion":"#413720","cleric":"#403c31","commander":"#24354a","druid":"#263d2c","exemplar":"#4b3023","fighter":"#503329","guardian":"#303941","gunslinger":"#423328","inventor":"#483c28","investigator":"#313831","kineticist":"#184245","magus":"#302c51","monk":"#453127","necromancer":"#263734","oracle":"#422d46","psychic":"#392c52","ranger":"#333d25","rogue":"#302d39","runesmith":"#203e50","sorcerer":"#4c2332","summoner":"#272f48","swashbuckler":"#1b3946","thaumaturge":"#392939","witch":"#34253e","wizard":"#1c3052","neutral":"#24312e"}
const autoColors={martial:"#402e29",caster:"#202e44",thaumaturge:"#392939"}
const toneLabels={"alchemist":"Alchemist","animist":"Animist","barbarian":"Barbarian","bard":"Bard","champion":"Champion","cleric":"Cleric","commander":"Commander","druid":"Druid","exemplar":"Exemplar","fighter":"Fighter","guardian":"Guardian","gunslinger":"Gunslinger","inventor":"Inventor","investigator":"Investigator","kineticist":"Kineticist","magus":"Magus","monk":"Monk","necromancer":"Necromancer","oracle":"Oracle","psychic":"Psychic","ranger":"Ranger","rogue":"Rogue","runesmith":"Runesmith","sorcerer":"Sorcerer","summoner":"Summoner","swashbuckler":"Swashbuckler","thaumaturge":"Thaumaturge","witch":"Witch","wizard":"Wizard","auto":"By class","neutral":"Neutral","martial":"Martial","caster":"Caster","classic":"Neutral","custom":"Custom"}
let tonePreview=null
function classTone(a){
 const cls=a.class??a.items?.find?.(x=>x.type==="class")
 if(!cls)return "classic"
 for(const name of [cls.system?.slug,cls.slug,cls.flags?.babele?.originalName,cls.name]){
 const slug=String(name||"").toLowerCase().trim().split(/\s*\/\s*/).at(-1)
 if(slug==="thaumaturge")return "thaumaturge"
 if(Object.hasOwn(classCasting,slug)||slug==="necromancer")return "caster"
 if(["alchemist","barbarian","champion","commander","exemplar","fighter","guardian","gunslinger","inventor","investigator","kineticist","monk","ranger","rogue","runesmith","swashbuckler"].includes(slug))return "martial"
 }
 return "classic"
}
const toneKey=a=>"color_"+layoutKey(a)
const validTone=v=>typeof v==="string"&&(Object.hasOwn(sheetColors,v)||/^#[0-9a-f]{6}$/i.test(v))
function chosenTone(a){
 const pref=game.user.getFlag?.(ID,toneKey(a)),chosen=pref?.tone??pref
 const tone=({martial:"fighter",caster:"wizard",forest:"druid",amethyst:"rogue",amber:"#a17a33",classic:"neutral"})[chosen]??chosen;return validTone(tone)?tone:"auto"
}
const sheetFinishes={classic:"Classic",slate:"BG3"}
function sheetFinish(a){
 const pref=game.user.getFlag?.(ID,toneKey(a)),name=pref?.finish;if((pref?.tone??pref)==="classic")return "classic"
 return Object.hasOwn(sheetFinishes,name)?name:"slate"
}
const classEmblems={"alchemist":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M-16-46H16V-38H10V-13L39 32Q46 45 30 45H-30Q-46 45-39 32L-10-13V-38H-16ZM-10-38H10\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-28 33L-14 10Q-6 4 3 12T21 20L32 37H-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><circle cx=\"-3\" cy=\"1\" r=\"5\" stroke-width=\"2\"/><circle cx=\"26\" cy=\"-20\" r=\"4\" stroke-width=\"2\"/><circle cx=\"-30\" cy=\"-30\" r=\"6\" stroke-width=\"2\"/></g></svg>","animist":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M0-32Q27-51 49-32Q36-27 37-3L26-12Q34 7 11 35L0 48M-0-15L14 12 0 27\" stroke-width=\"3\" fill=\"none\"/><path d=\"M8-9Q14-23 32-19Q18-4 8-9Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M41 6Q52 17 26 35L34 16\" stroke-width=\"2\" fill=\"none\"/><g transform=\"scale(-1 1)\"><path d=\"M0-32Q27-51 49-32Q36-27 37-3L26-12Q34 7 11 35L0 48M-0-15L14 12 0 27\" stroke-width=\"3\" fill=\"none\"/><path d=\"M8-9Q14-23 32-19Q18-4 8-9Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M41 6Q52 17 26 35L34 16\" stroke-width=\"2\" fill=\"none\"/></g><path d=\"M0-51L6-37 0-24-6-37Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","barbarian":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><g transform=\"rotate(35)\"><path d=\"M-4-31V54L0 59 4 54V-31M-26-50Q0-30 26-50L18-29 31-20Q0-5-31-20L-18-29Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-24-19Q0-11 24-19Q0-25-24-19Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"scale(-1 1)\"><g transform=\"rotate(35)\"><path d=\"M-4-31V54L0 59 4 54V-31M-26-50Q0-30 26-50L18-29 31-20Q0-5-31-20L-18-29Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-24-19Q0-11 24-19Q0-25-24-19Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></g></g></svg>","bard":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M0 39C45 36 42-11 29-34Q18-49 14-29Q20-17 26-29M0 29C31 26 35-6 25-18M0-13H26M0 39L17 48H0\" stroke-width=\"3\" fill=\"none\"/><path d=\"M6-12V28M15-13V24M23-13V16\" stroke-width=\"2\" fill=\"none\"/><g transform=\"scale(-1 1)\"><path d=\"M0 39C45 36 42-11 29-34Q18-49 14-29Q20-17 26-29M0 29C31 26 35-6 25-18M0-13H26M0 39L17 48H0\" stroke-width=\"3\" fill=\"none\"/><path d=\"M6-12V28M15-13V24M23-13V16\" stroke-width=\"2\" fill=\"none\"/></g><path d=\"M0-13V28\" stroke-width=\"3\" fill=\"none\"/><path d=\"M0-52L6-37 0-21-6-37Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","champion":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M0-41Q21-27 40-30Q41 26 0 50Q-41 26-40-30Q-21-27 0-41Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M0 42Q28 22 32-22M0-32L23-23\" stroke-width=\"2\" fill=\"none\"/><g transform=\"scale(-1 1)\"><path d=\"M0 42Q28 22 32-22M0-32L23-23\" stroke-width=\"2\" fill=\"none\"/></g><path d=\"M0-25L7-13 5-6 25-9 22 1 5 1 0 33-5 1-22 1-25-9-5-6-7-13Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","cleric":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><g transform=\"rotate(0)\"><path d=\"M0-55L5-32 0-26-5-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"rotate(22.5)\"><path d=\"M0-41V-27\" stroke-width=\"2\" fill=\"none\"/></g></g><g transform=\"rotate(45)\"><path d=\"M0-55L5-32 0-26-5-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"rotate(22.5)\"><path d=\"M0-41V-27\" stroke-width=\"2\" fill=\"none\"/></g></g><g transform=\"rotate(90)\"><path d=\"M0-55L5-32 0-26-5-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"rotate(22.5)\"><path d=\"M0-41V-27\" stroke-width=\"2\" fill=\"none\"/></g></g><g transform=\"rotate(135)\"><path d=\"M0-55L5-32 0-26-5-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"rotate(22.5)\"><path d=\"M0-41V-27\" stroke-width=\"2\" fill=\"none\"/></g></g><g transform=\"rotate(180)\"><path d=\"M0-55L5-32 0-26-5-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"rotate(22.5)\"><path d=\"M0-41V-27\" stroke-width=\"2\" fill=\"none\"/></g></g><g transform=\"rotate(225)\"><path d=\"M0-55L5-32 0-26-5-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"rotate(22.5)\"><path d=\"M0-41V-27\" stroke-width=\"2\" fill=\"none\"/></g></g><g transform=\"rotate(270)\"><path d=\"M0-55L5-32 0-26-5-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"rotate(22.5)\"><path d=\"M0-41V-27\" stroke-width=\"2\" fill=\"none\"/></g></g><g transform=\"rotate(315)\"><path d=\"M0-55L5-32 0-26-5-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"rotate(22.5)\"><path d=\"M0-41V-27\" stroke-width=\"2\" fill=\"none\"/></g></g><circle cx=\"0\" cy=\"0\" r=\"23\" stroke-width=\"3\"/><path d=\"M0-19L4-4 18 0 4 4 0 19-4 4-18 0-4-4Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","commander":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M-24 47V-42M-31 47H-16M-19-36Q-5-47 15-35T50-36L38-13 47 7Q28 13 13 3T-19 6Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-24-56L-18-47-24-38-30-47ZM-13-19L0-10 8-27 16-10 27-16 20-5H-7Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M-17 16L9 32 19 14\" stroke-width=\"2\" fill=\"none\"/></g></svg>","druid":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><path stroke-width=\"3\" d=\"M0 35Q-5 8-28-4Q-55-19-40-50M-23 0Q-43-15-24-40M-44-22Q-60-34-56-43M-37-11Q-19-19-16-29M-28-4Q-55-3-60-17M-3 26Q-11 42-38 49M0 32Q-1 48-18 60M-8 21Q-34 29-48 12\"/><path fill=\"currentColor\" d=\"M-12 19Q-38 17-42 5Q-15 4-12 19ZM-22 24Q-34 22-38 38Q-23 35-22 24ZM-38-11Q-60-27-61-12Q-54 0-38-11Z\"/><g transform=\"scale(-1 1)\"><path stroke-width=\"3\" d=\"M0 35Q-5 8-28-4Q-55-19-40-50M-23 0Q-43-15-24-40M-44-22Q-60-34-56-43M-37-11Q-19-19-16-29M-28-4Q-55-3-60-17M-3 26Q-11 42-38 49M0 32Q-1 48-18 60M-8 21Q-34 29-48 12\"/><path fill=\"currentColor\" d=\"M-12 19Q-38 17-42 5Q-15 4-12 19ZM-22 24Q-34 22-38 38Q-23 35-22 24ZM-38-11Q-60-27-61-12Q-54 0-38-11Z\"/></g><path stroke-width=\"2.6\" d=\"M0 12Q-25-10 0-46Q25-10 0 12ZM0 61V-36\"/><path d=\"M-10-24L0-11 10-24M-10-12L0 0 10-12\"/><circle cy=\"-56\" r=\"4\" fill=\"currentColor\"/></svg>","exemplar":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><g transform=\"rotate(0)\"><path d=\"M0-56L8-32 0-23-8-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M-13-35Q-38-19-31 8L-26-3\" stroke-width=\"2\" fill=\"none\"/></g><g transform=\"rotate(120)\"><path d=\"M0-56L8-32 0-23-8-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M-13-35Q-38-19-31 8L-26-3\" stroke-width=\"2\" fill=\"none\"/></g><g transform=\"rotate(240)\"><path d=\"M0-56L8-32 0-23-8-32Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M-13-35Q-38-19-31 8L-26-3\" stroke-width=\"2\" fill=\"none\"/></g><circle cx=\"0\" cy=\"0\" r=\"18\" stroke-width=\"3\"/><path d=\"M0-19L4-4 18 0 4 4 0 19-4 4-18 0-4-4Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"rotate(60)\"><g transform=\"rotate(0)\"><path d=\"M0-44L5-30 0-24-5-30Z\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(120)\"><path d=\"M0-44L5-30 0-24-5-30Z\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(240)\"><path d=\"M0-44L5-30 0-24-5-30Z\" stroke-width=\"3\" fill=\"none\"/></g></g></g></svg>","fighter":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(42)\"><path stroke-width=\"2.6\" d=\"M0-79L6-61 4 33H-4L-6-61ZM-21 42L-24 34-12 37 0 30 12 37 24 34 21 42 13 40 0 46-13 40ZM-3 45V63H3V45M0 62L5 68 0 73-5 68Z\"/><path d=\"M0-69V29M-3 51L3 48M-3 56L3 53M-3 61L3 58\"/><path fill=\"currentColor\" d=\"M0-72L4-60 2 28H0Z\"/></g><g transform=\"scale(-1 1)\"><g transform=\"rotate(42)\"><path stroke-width=\"2.6\" d=\"M0-79L6-61 4 33H-4L-6-61ZM-21 42L-24 34-12 37 0 30 12 37 24 34 21 42 13 40 0 46-13 40ZM-3 45V63H3V45M0 62L5 68 0 73-5 68Z\"/><path d=\"M0-69V29M-3 51L3 48M-3 56L3 53M-3 61L3 58\"/><path fill=\"currentColor\" d=\"M0-72L4-60 2 28H0Z\"/></g></g><g transform=\"scale(1.13 .91)\"><path stroke-width=\"3\" fill=\"black\" d=\"M0-30Q13-18 29-19Q30 19 0 41Q-30 19-29-19Q-13-18 0-30Z\"/><path d=\"M0-23Q12-14 23-14Q22 15 0 33Q-22 15-23-14Q-12-14 0-23Z\"/><path fill=\"currentColor\" d=\"M0-17L5-2 17 1 5 5 0 24-5 5-17 1-5-2Z\"/></g><path d=\"M-62-12Q-77 12-51 40M-58 24Q-71 17-70 5Q-61 10-58 24ZM-61 13Q-52 8-53-4Q-62 1-61 13Z\"/><g transform=\"scale(-1 1)\"><path d=\"M-62-12Q-77 12-51 40M-58 24Q-71 17-70 5Q-61 10-58 24ZM-61 13Q-52 8-53-4Q-62 1-61 13Z\"/></g></svg>","guardian":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M0-45Q36-43 37-6L46 4 31 7 26 35 9 47 15 10M0-21L8-5 36-10M0-49V25L5 18\" stroke-width=\"3\" fill=\"none\"/><path d=\"M7 1L30-3 21 5 9 8Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M12-34Q23-28 25-17\" stroke-width=\"2\" fill=\"none\"/><g transform=\"scale(-1 1)\"><path d=\"M0-45Q36-43 37-6L46 4 31 7 26 35 9 47 15 10M0-21L8-5 36-10M0-49V25L5 18\" stroke-width=\"3\" fill=\"none\"/><path d=\"M7 1L30-3 21 5 9 8Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M12-34Q23-28 25-17\" stroke-width=\"2\" fill=\"none\"/></g></g></svg>","gunslinger":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><circle cx=\"0\" cy=\"0\" r=\"43\" stroke-width=\"3\"/><circle cx=\"0\" cy=\"0\" r=\"35\" stroke-width=\"1.5\"/><g transform=\"rotate(0)\"><circle cx=\"0\" cy=\"-23\" r=\"8\" stroke-width=\"3\"/><path d=\"M-3-54H3V-44H-3Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(60)\"><circle cx=\"0\" cy=\"-23\" r=\"8\" stroke-width=\"3\"/><path d=\"M-3-54H3V-44H-3Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(120)\"><circle cx=\"0\" cy=\"-23\" r=\"8\" stroke-width=\"3\"/><path d=\"M-3-54H3V-44H-3Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(180)\"><circle cx=\"0\" cy=\"-23\" r=\"8\" stroke-width=\"3\"/><path d=\"M-3-54H3V-44H-3Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(240)\"><circle cx=\"0\" cy=\"-23\" r=\"8\" stroke-width=\"3\"/><path d=\"M-3-54H3V-44H-3Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(300)\"><circle cx=\"0\" cy=\"-23\" r=\"8\" stroke-width=\"3\"/><path d=\"M-3-54H3V-44H-3Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><circle cx=\"0\" cy=\"0\" r=\"7\" stroke-width=\"3\"/><circle cx=\"0\" cy=\"0\" r=\"2\" stroke-width=\"3\"/></g></svg>","inventor":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><g transform=\"rotate(0)\"><path d=\"M-14-36L-9-38-7-49H7L9-38 14-36 16-35\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(45)\"><path d=\"M-14-36L-9-38-7-49H7L9-38 14-36 16-35\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(90)\"><path d=\"M-14-36L-9-38-7-49H7L9-38 14-36 16-35\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(135)\"><path d=\"M-14-36L-9-38-7-49H7L9-38 14-36 16-35\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(180)\"><path d=\"M-14-36L-9-38-7-49H7L9-38 14-36 16-35\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(225)\"><path d=\"M-14-36L-9-38-7-49H7L9-38 14-36 16-35\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(270)\"><path d=\"M-14-36L-9-38-7-49H7L9-38 14-36 16-35\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(315)\"><path d=\"M-14-36L-9-38-7-49H7L9-38 14-36 16-35\" stroke-width=\"3\" fill=\"none\"/></g><circle cx=\"0\" cy=\"0\" r=\"30\" stroke-width=\"3\"/><g transform=\"rotate(42)\"><path d=\"M-6 24V-3Q-23-12-10-24L-7-13H6L10-24Q24-10 6-3V24Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></g></svg>","investigator":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><circle cx=\"-11\" cy=\"-11\" r=\"32\" stroke-width=\"4\"/><circle cx=\"-11\" cy=\"-11\" r=\"25\" stroke-width=\"1.5\"/><path d=\"M9 15L17 23 23 17 15 9M15 25L40 50 50 40 25 15Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-31-10Q-30-30-9-31Q-24-25-31-10ZM22 26L26 22 44 40 40 44Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","kineticist":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><g transform=\"rotate(0)\"><path d=\"M0-14Q-39-22-17-49Q-21-32 1-35Q23-38 16-53Q42-27 0-14Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-10-28L10-29 0-20Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(90)\"><path d=\"M0-14Q-39-22-17-49Q-21-32 1-35Q23-38 16-53Q42-27 0-14Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-10-28L10-29 0-20Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(180)\"><path d=\"M0-14Q-39-22-17-49Q-21-32 1-35Q23-38 16-53Q42-27 0-14Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-10-28L10-29 0-20Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(270)\"><path d=\"M0-14Q-39-22-17-49Q-21-32 1-35Q23-38 16-53Q42-27 0-14Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-10-28L10-29 0-20Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><path d=\"M0-19L4-4 18 0 4 4 0 19-4 4-18 0-4-4Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","magus":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><g transform=\"rotate(30)\"><path d=\"M0-60L8-41 5 20H-5L-8-41ZM-22 17L0 23 22 17 19 26H-19ZM-3 26V50H3V26\" stroke-width=\"3\" fill=\"none\"/><path d=\"M0-51V14H-3L-5-39Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><path d=\"M-13-27C-81 4-40 46 27 9Q65-11 36-26M31-33L36-26 48-25 38-21 34-12Z\" stroke-width=\"3\" fill=\"none\"/></g></svg>","monk":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M0 34Q-30 13 0-38M-7 40Q-35 33-45-14Q-26-9-14 7M-9 41Q-40 48-54 15L-36 20\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-7 23L-33-2-22 18Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"scale(-1 1)\"><path d=\"M0 34Q-30 13 0-38M-7 40Q-35 33-45-14Q-26-9-14 7M-9 41Q-40 48-54 15L-36 20\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-7 23L-33-2-22 18Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><circle cx=\"0\" cy=\"-51\" r=\"7\" stroke-width=\"3\"/><path d=\"M0-19L6 3 0 23-6 3Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","necromancer":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M0-44C-42-44-44-1-28 6L-27 18-15 19-14 34 0 39M-6 26V36M-34-31L-49-43-42-13\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-27-13Q-5-12-6 0Q-25 10-27-13ZM0 5L-5 15H0Z\" stroke-width=\"1\" fill=\"currentColor\"/><g transform=\"scale(-1 1)\"><path d=\"M0-44C-42-44-44-1-28 6L-27 18-15 19-14 34 0 39M-6 26V36M-34-31L-49-43-42-13\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-27-13Q-5-12-6 0Q-25 10-27-13ZM0 5L-5 15H0Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><path d=\"M0-36L4-27 0-17-4-27Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","oracle":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M-42 0Q0-40 42 0Q0 40-42 0Z\" stroke-width=\"3\" fill=\"none\"/><circle cx=\"0\" cy=\"0\" r=\"15\" stroke-width=\"3\"/><path d=\"M0-11Q8 0 0 11Q-8 0 0-11Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M-42-17Q-28-35-9-37M-34 20L-16 34-12 24M-28-30L-35-39\" stroke-width=\"3\" fill=\"none\"/><g transform=\"scale(-1 1)\"><path d=\"M-42-17Q-28-35-9-37M-34 20L-16 34-12 24M-28-30L-35-39\" stroke-width=\"3\" fill=\"none\"/></g><path d=\"M0 24Q16 46 0 53Q-16 46 0 24ZM0-53L5-37 0-26-5-37Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","psychic":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M0-25C-8-53-49-39-41-12Q-59 9-35 19Q-36 41-9 32M-7-19Q-28-38-32-14M-17 24Q-43 9-27 1M-42-12L-33-7M-26 9L-17 6\" stroke-width=\"3\" fill=\"none\"/><g transform=\"scale(-1 1)\"><path d=\"M0-25C-8-53-49-39-41-12Q-59 9-35 19Q-36 41-9 32M-7-19Q-28-38-32-14M-17 24Q-43 9-27 1M-42-12L-33-7M-26 9L-17 6\" stroke-width=\"3\" fill=\"none\"/></g><path d=\"M0-19L4-4 18 0 4 4 0 19-4 4-18 0-4-4Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M0 22V47M-8 41L0 51 8 41\" stroke-width=\"3\" fill=\"none\"/></g></svg>","ranger":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><g transform=\"rotate(38)\"><path d=\"M0-49V51M-4 37L-9 29V44L0 53 9 44V29L4 37M-42 27Q0-55 42 27L0 39Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M0-57L10-33 0-39-10-33Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M-38 17Q0-61 38 17\" stroke-width=\"2\" fill=\"none\"/></g></g></svg>","rogue":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><path stroke-width=\"2.4\" d=\"M-17-53Q-62-5-12 37Q-45 33-56-3Q-56-40-17-53Z\"/><path fill=\"currentColor\" d=\"M-34-40Q-64-4-24 31Q-76-3-34-40Z\"/><path stroke-width=\"3\" d=\"M-5-38L-7-51 0-59 7-51 5-38ZM-4-38V-17H4V-38M-28-25Q-24-9 0-17Q24-9 28-25Q27-5 0-7Q-27-5-28-25ZM-9-7Q-12 19 0 61Q12 19 9-7Z\"/><path fill=\"currentColor\" d=\"M0-5V53Q-8 12-6-5Z\"/><path d=\"M-4-32L4-36M-4-25L4-29M-4-19L4-23\"/><path d=\"M-10 21Q-31 31-37 47Q-22 36-8 38M-39-11L-12 3M-34 2L-10 12\"/><g transform=\"scale(-1 1)\"><path d=\"M-10 21Q-31 31-37 47Q-22 36-8 38M-39-11L-12 3M-34 2L-10 12\"/></g><path fill=\"currentColor\" d=\"M40-42L43-31 53-28 43-25 40-14 37-25 27-28 37-31ZM48 1L51 8 57 10 51 12 48 19 45 12 39 10 45 8Z\"/></svg>","runesmith":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M-33-42H33L42-23 33-11H-33L-42-23ZM-7-10V45L0 53 7 45V-10M-20-39V-14M20-39V-14\" stroke-width=\"3\" fill=\"none\"/><path d=\"M0-39L10-25 0-14-10-25Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M16 8L35-2 23 26 40 16\" stroke-width=\"3\" fill=\"none\"/><g transform=\"scale(-1 1)\"><path d=\"M16 8L35-2 23 26 40 16\" stroke-width=\"3\" fill=\"none\"/></g></g></svg>","sorcerer":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M0 51Q-53 40-31-22Q-27 0-18 1Q-23-21 4-55Q-1-31 19-14L26-32Q62 19 0 51Z\" stroke-width=\"3\" fill=\"none\"/><path d=\"M0 40Q-27 29-10 1L-5 12 5-18Q32 17 0 40Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","summoner":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M0-46L33-24 18 3 40-6 31 23 0 46M0-46L12-17 0-2M0 46L7 22 0 8\" stroke-width=\"3\" fill=\"none\"/><path d=\"M8 3L26-7 17 7Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M34-19L48-10 45 13\" stroke-width=\"2\" fill=\"none\"/><g transform=\"scale(-1 1)\"><path d=\"M0-46L33-24 18 3 40-6 31 23 0 46M0-46L12-17 0-2M0 46L7 22 0 8\" stroke-width=\"3\" fill=\"none\"/><path d=\"M8 3L26-7 17 7Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M34-19L48-10 45 13\" stroke-width=\"2\" fill=\"none\"/></g></g></svg>","swashbuckler":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><g transform=\"rotate(36)\"><path d=\"M0-62L4 22H-4ZM-27 15Q-10 33 23 15Q8 44-15 27C-32 16-33 50 0 47M0 28V51\" stroke-width=\"3\" fill=\"none\"/><circle cx=\"0\" cy=\"52\" r=\"4\" stroke-width=\"3\"/></g><path d=\"M-46 22Q-50-22-4-37Q-24-19-22-5L-31-9-29 3ZM-51 33L-25-14\" stroke-width=\"2\" fill=\"none\"/></g></svg>","thaumaturge":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><circle cx=\"0\" cy=\"0\" r=\"35\" stroke-width=\"3\"/><circle cx=\"0\" cy=\"0\" r=\"28\" stroke-width=\"1.5\"/><g transform=\"rotate(0)\"><path d=\"M0-53L6-43 0-34-6-43Z\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(90)\"><path d=\"M0-53L6-43 0-34-6-43Z\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(180)\"><path d=\"M0-53L6-43 0-34-6-43Z\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(270)\"><path d=\"M0-53L6-43 0-34-6-43Z\" stroke-width=\"3\" fill=\"none\"/></g><g transform=\"rotate(45)\"><g transform=\"rotate(0)\"><path d=\"M0-47L4-36 0-26-4-36Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(90)\"><path d=\"M0-47L4-36 0-26-4-36Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(180)\"><path d=\"M0-47L4-36 0-26-4-36Z\" stroke-width=\"1\" fill=\"currentColor\"/></g><g transform=\"rotate(270)\"><path d=\"M0-47L4-36 0-26-4-36Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></g><circle cx=\"0\" cy=\"-10\" r=\"10\" stroke-width=\"3\"/><path d=\"M-4 0L-8 19H8L4 0Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></svg>","witch":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"scale(1.02)\"><path d=\"M3-53Q-48-15 6 15Q-21 18-35-8Q-45-40 3-53Z\" stroke-width=\"1\" fill=\"currentColor\"/><path d=\"M-40 6Q0 25 40 6L34 18Q0 37-34 18ZM-30 23Q0 61 30 23M0 42V53M-15 50H15\" stroke-width=\"3\" fill=\"none\"/><g transform=\"rotate(28)\"><g transform=\"translate(12 -24) scale(.8)\"><path d=\"M0-19L4-4 18 0 4 4 0 19-4 4-18 0-4-4Z\" stroke-width=\"1\" fill=\"currentColor\"/></g></g></g></svg>","wizard":"<svg preserveAspectRatio=\"xMidYMid meet\" class=\"usi-emblem\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-100 -100 200 200\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\"><circle r=\"77\" stroke-width=\".8\"/><circle r=\"71\" stroke-dasharray=\"1 5\" stroke-width=\"1\"/><g transform=\"rotate(0)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(90)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(180)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><g transform=\"rotate(270)\"><path d=\"M-34-72Q-14-79 0-92Q14-79 34-72M-21-76Q-8-72 0-62Q8-72 21-76\"/><path fill=\"currentColor\" d=\"M0-85L4-76 0-67-4-76Z\"/><circle cy=\"-96\" r=\"1\"/></g><circle r=\"54\"/><circle r=\"38\" stroke-width=\".8\"/><g transform=\"rotate(0)\"><path stroke-width=\"2.5\" d=\"M-56 32L0-65 56 32\"/></g><g transform=\"rotate(120)\"><path stroke-width=\"2.5\" d=\"M-56 32L0-65 56 32\"/></g><g transform=\"rotate(240)\"><path stroke-width=\"2.5\" d=\"M-56 32L0-65 56 32\"/></g><g transform=\"rotate(0)\"><path d=\"M-56-32L0 65 56-32\"/><circle cy=\"55\" r=\"4\" fill=\"currentColor\"/></g><g transform=\"rotate(120)\"><path d=\"M-56-32L0 65 56-32\"/><circle cy=\"55\" r=\"4\" fill=\"currentColor\"/></g><g transform=\"rotate(240)\"><path d=\"M-56-32L0 65 56-32\"/><circle cy=\"55\" r=\"4\" fill=\"currentColor\"/></g><g transform=\"rotate(0)\"><path fill=\"currentColor\" d=\"M0-32L4-10 0-4-4-10Z\"/></g><g transform=\"rotate(45)\"><path fill=\"currentColor\" d=\"M0-32L4-10 0-4-4-10Z\"/></g><g transform=\"rotate(90)\"><path fill=\"currentColor\" d=\"M0-32L4-10 0-4-4-10Z\"/></g><g transform=\"rotate(135)\"><path fill=\"currentColor\" d=\"M0-32L4-10 0-4-4-10Z\"/></g><g transform=\"rotate(180)\"><path fill=\"currentColor\" d=\"M0-32L4-10 0-4-4-10Z\"/></g><g transform=\"rotate(225)\"><path fill=\"currentColor\" d=\"M0-32L4-10 0-4-4-10Z\"/></g><g transform=\"rotate(270)\"><path fill=\"currentColor\" d=\"M0-32L4-10 0-4-4-10Z\"/></g><g transform=\"rotate(315)\"><path fill=\"currentColor\" d=\"M0-32L4-10 0-4-4-10Z\"/></g><circle r=\"8\" stroke-width=\"2\"/><circle r=\"3\" fill=\"currentColor\"/></svg>"}
const crestMetals={"alchemist":"#bbd38c","animist":"#94d4c7","barbarian":"#e58d75","bard":"#e2a1be","champion":"#e7c47b","cleric":"#e6d6ad","commander":"#a6bfd6","druid":"#abc386","exemplar":"#f2ba7d","fighter":"#dfa074","guardian":"#a2c1d3","gunslinger":"#cda57e","inventor":"#dcb673","investigator":"#b2bea6","kineticist":"#74d0cb","magus":"#b1aaef","monk":"#deb088","necromancer":"#92c7ac","oracle":"#d8a6da","psychic":"#c498ef","ranger":"#b7c88c","rogue":"#bfa9da","runesmith":"#8cc1de","sorcerer":"#e591a4","summoner":"#97a7e3","swashbuckler":"#87bdd1","thaumaturge":"#cea1c2","witch":"#b78fcd","wizard":"#90b5e3"}
const crestColors=sheetColors
function classSeal(a){const svg=classEmblems[classCrest(a)];return svg?'<div class="usi-emblem-box" aria-hidden="true">'+svg+"</div>":""}
function classCrest(a){
 const cls=a.class??a.items?.find?.(x=>x.type==="class")
 if(!cls)return ""
 for(const n of [cls.system?.slug,cls.slug,cls.flags?.babele?.originalName,cls.name]){
 const slug=String(n||"").toLowerCase().trim().split(/\s*\/\s*/).at(-1)
 if(Object.hasOwn(classEmblems,slug))return slug
 }
 return ""
}
const hasSheetStyle=a=>["character","npc","vehicle","familiar"].includes(a?.type)
function styleRollDialog(app,html){
 const root=html?.[0]?.nodeType===1&&!html.nodeType?html[0]:html
 const win=root?.closest?.(".roll-modifiers-dialog")
 if(!win||!win.querySelector("form.check-modifiers-content"))return
 const a=app.context?.actor??app.context?.origin?.actor??app.context?.item?.actor??actor
 const styled=hasSheetStyle(a)
 const tone=styled?chosenTone(a):"auto"
 const crest=a?.type==="character"?classCrest(a):""
 const color=tone==="auto"?(crestColors[crest]??(a?.type==="character"?autoColors[classTone(a)]:null)):sheetColors[tone]??tone
 win.style.setProperty("--usi-roll-tint",color||"#352a22")
 win.classList.toggle("usi-roll-classic",styled&&sheetFinish(a)==="classic")
 win.classList.add("usi-roll")
 // AppV1 measures auto height before the render hook. Only remeasure the first time.
 if(!win.minimized&&!app._minimized&&app.setPosition&&win.dataset.usiMeasured!=="yes"){
  win.dataset.usiMeasured="yes"
  app.setPosition({height:"auto"})
 }
}
function applySheetColor(a){
 if(!host?.dataset)return
 const v=hasSheetStyle(a)?(tonePreview?.actor===a?tonePreview.value:chosenTone(a)):"classic"
 const automatic=v==="auto"?(a.type==="character"?classTone(a):"neutral"):v
 const mode=automatic==="classic"&&v==="auto"?"neutral":automatic
 const crest=a?.type==="character"&&mode!=="classic"?classCrest(a):""
 if(crest)host.dataset.crest=crest
 else delete host.dataset.crest
 const color=v==="classic"?"":v==="auto"?(crestColors[crest]??autoColors[automatic]??sheetColors[mode]):sheetColors[mode]??mode
 if(color){
 const finish=tonePreview?.actor===a?tonePreview.finish:sheetFinish(a);if(finish==="classic"){delete host.dataset.sheetFinish}else host.dataset.sheetFinish=finish
 host.dataset.sheetTone=mode.startsWith("#")?"custom":mode
 host.style.setProperty("--usi-tint",color)
 }else{
 delete host.dataset.sheetFinish
 delete host.dataset.sheetTone
 host.style.removeProperty("--usi-tint")
 }
}
function colorMenu(a){
 if(!hasSheetStyle(a)||tonePreview)return
 const saved=chosenTone(a),auto=a.type==="character"?classTone(a):"neutral",original=sheetFinish(a)
 let finish=original
 const crest=a.type==="character"?classCrest(a):""
 const custom=saved.startsWith("#")?saved:sheetColors[saved]||crestColors[crest]||autoColors[auto]||sheetColors.neutral
 const row=(key,caption,hint="")=>{
 const base=key==="auto"?auto:key
 const color=key==="auto"?(crestColors[crest]??autoColors[auto]??sheetColors.neutral):base==="custom"?custom:sheetColors[base]||"#47645a"
 return '<button type="button" data-tone="'+key+'" style="--sample:'+color+';--metal:'+(crestMetals[key]??"#e8d8b8")+'"><i>'+(classEmblems[key]??"")+'</i><span>'+esc(caption)+(hint?'<small>'+esc(hint)+'</small>':"")+'</span><b>✓</b></button>'
 }
 const styles='<div class="usi-finishes" role="group" aria-label="Sheet style">'+Object.entries(sheetFinishes).map(([k,v])=>'<button type="button" data-finish="'+k+'">'+v+'</button>').join("")+'</div>'
 const html='<div class="usi-tones"><div class="tone-title">'+esc(a.name)+'</div>'+styles+row("auto",a.type==="character"?"By class":"Default",a.type==="character"?(toneLabels[crest]||a.class?.name||"No class"):"Neutral")+'<div class="tone-choices">'+Object.keys(sheetColors).map(k=>row(k,toneLabels[k])).join("")+'</div><div class="tone-custom">'+row("custom","Custom")+'<input type="color" aria-label="Custom sheet color" value="'+custom+'"></div></div>'
 desk("Sheet colors",html,async()=>{
 const v=tonePreview?.value
 if(v!=="auto"&&!validTone(v))return false
 if(v!==saved||finish!==original)await game.user.setFlag(ID,toneKey(a),{tone:v,finish})
 },form=>{
 const box=form.closest("dialog"),picker=form.querySelector('input[type="color"]')
 box.classList.add("usi-color-menu");usiRussianUI(form)
 const select=key=>{
 const value=key==="custom"?picker.value:key
 tonePreview={actor:a,value,finish}
 for(const button of form.querySelectorAll("[data-finish]")){
 button.setAttribute("aria-pressed",String(finish===button.dataset.finish))
 button.disabled=false
 button.onclick=()=>{finish=button.dataset.finish;select(key)}
 }
 for(const button of form.querySelectorAll("[data-tone]"))button.setAttribute("aria-pressed",String(key===button.dataset.tone))
 form.querySelector('[data-tone="custom"]').style.setProperty("--sample",picker.value)
 applySheetColor(actor)
 }
 for(const button of form.querySelectorAll("[data-tone]"))button.onclick=()=>select(button.dataset.tone)
 picker.oninput=()=>select("custom")
 box.addEventListener("close",()=>{if(!box.open){tonePreview=null;applySheetColor(actor)}})
 select(saved.startsWith("#")?"custom":saved)
 })
}

function panel(){
 if(tab==="settings")return '<article class="windowD layout-editor hud-settings" aria-label="HUD layout">'+layoutPanel()+"</article>"
 if(tab==="macros")return `<article class="windowD layout-editor"><nav><span class="sheet-grab" title="Drag to move">⠿</span>${sheetTabs()}${pcLock()}${prototypeButton()}${refundButton()}${btn("native","↗","PF2e sheet")}${btn("fold",sheetFolded?"+":"−",sheetFolded?"Restore":"Minimize")}${btn("close","×","Close")}</nav>${layoutPanel()}${tab==="macros"?filterRail("macros"):""}</article>`
 const actionItems=tab==="actions"?Object.values(cards).filter(c=>c.kind===filter||filter==="feat"&&c.kind==="strike"||filter==="basic"&&c.kind==="all"):[]
 let body=actor.type==="vehicle"&&Object.hasOwn(vehicleTabs,tab)?vehicleSheet(actor):actor.type==="familiar"&&Object.hasOwn(familiarTabs,tab)?familiarSheet(actor):actor.type==="npc"&&["character","effects","notes","bag"].includes(tab)?npcSheet(actor):tab==="daily"?dayPanel(actor):tab==="actions"&&filter==="basic"?basicMenu():tab==="bag"?bag():tab==="character"?character():tab==="book"?book():(tab==="level"||tab==="study")?safeAdvance():`<div class="catalog-filters">${topicSearch()}${facetButton("actions",actionItems.map(c=>c.x))}</div><div class="columns actions"><main class="flow" data-scroll="actions">${actionItems.filter(c=>topicMatch(c.x,c.label)&&facetMatch("actions",c.x)).map(c=>cell(c,"",true)).join("")}</main><aside class="detail">${detail(cards[selected])}</aside></div>`
 const railKey=tab==="actions"?(filter==="basic"?"basic":"actions"):""
 return `<article class="windowD"><nav><span class="sheet-grab" title="Drag to move">⠿</span>${sheetTabs()}${hasSheetStyle(actor)?btn("sheetColor",glyph("palette"),"Sheet colors","sheet-color"):""}${pcLock()}${prototypeButton()}${refundButton()}${btn("native","↗","PF2e sheet")}${btn("fold",sheetFolded?"+":"−",sheetFolded?"Restore":"Minimize")}${btn("close","×","Close")}</nav>${body}${railKey?filterRail(railKey):""}</article>`
}
const delayState=t=>t?.getFlag?.(ID,"delay")
function ownTurnToken(c,a){
 if(!a?.isOwner||!c?.started)return null
 const same=c.turns.filter(t=>t.actor?.uuid===a.uuid&&t.isOwner&&!t.isDefeated)
 const selectedToken=globalThis.canvas?.ready?canvas.tokens?.controlled?.[0]:null
 if(selectedToken?.actor?.uuid===a.uuid)return same.find(t=>t.tokenId===selectedToken.id)
 return same.length===1?same[0]:null
}
function waiting(c,t){
 const state=delayState(t)
 return !!(state&&c?.started&&t.id!==c.combatant?.id&&c.round>=state.round&&c.round<=state.round+1)
}
function turnStamp(c){return [c.id,c.round,c.combatant?.id].join("/")}
function turnButtons(){
 if(!enabled("turns"))return ""
 const c=game.combat,active=!!(c?.started&&c.combatant)
 const t=active?ownTurnToken(c,actor):null,mine=!!t&&t.id===c.combatant.id,delayed=t&&waiting(c,t)
 const control=(k,label,title,enabled)=>btn(k,label,title).replace("<button ","<button "+(enabled?"":"disabled "))
 const canEnd=mine||!!(game.user.isGM&&active)
 const canDelay=mine&&!spent&&!reaction&&!attackCount()&&c.turns.some(x=>x.id!==t.id&&!x.isDefeated&&x.initiative!=null)
 return '<div class="turn-buttons">'+control("end","End<br>Turn ➜",!active?"No active turn":canEnd?"End the current combatant’s turn":"Another combatant is acting",canEnd)+
 (delayed?control("resume",delayState(t).queued?"Turn<br>queued":"Resume<br>after current turn","Return after the current combatant",!delayState(t).queued):
 control("delay","Delay",!active?"No active turn":"Only at the start of your turn before acting",canDelay))+'</div>'
}
let pendingTurns=Promise.resolve()
function dispatchTurn(req,user){
 const job=pendingTurns.then(async()=>{
 const c=game.combat
 if(!c?.started||!user||req.stamp!==turnStamp(c))return
 if(req.op==="end"&&user.isGM&&c.combatant?.id===req.id)return c.nextTurn()
 const t=c.turns.find(x=>x.id===req.id)
 if(!t?.actor||t.isDefeated||!t.actor.testUserPermission(user,"OWNER"))return
 const cur=c.combatant
 if(!cur)return
 if(req.op==="resume"){
 const state=delayState(t)
 if(!waiting(c,t)||state.queued||cur.initiative==null)return
 const others=c.turns.filter(x=>x.id!==t.id),idx=others.indexOf(cur)
 if(idx<0)return
 const next=others[idx+1],hi=cur.initiative,lo=next?.initiative
 const old=t.initiative,stat=t.flags?.pf2e?.initiativeStatistic
 await t.setFlag(ID,"delay",{...state,queued:true})
 try{
 if(req.stamp!==turnStamp(c))throw Error("The turn has changed")
 if(c.turns[c.turn+1]?.id!==t.id){
 if(lo===hi){
 if(!c.setMultipleInitiatives)throw Error("Tied initiative. Ask the GM to break the tie.")
 const tied=others.filter(x=>x.initiative===hi)
 tied.splice(tied.indexOf(cur)+1,0,t)
 await c.setMultipleInitiatives(tied.map((x,i)=>({id:x.id,value:hi,overridePriority:i,statistic:x.flags?.pf2e?.initiativeStatistic})))
 }else await c.setInitiative(t.id,lo==null?hi-1:(hi+lo)/2,stat)
 }
 if(c.combatant?.id!==cur.id||c.turns[c.turn+1]?.id!==t.id)throw Error("Check initiative in the tracker")
 }catch(err){
 if(t.initiative!==old&&old!=null)await c.setInitiative(t.id,old,stat)
 await t.setFlag(ID,"delay",state);throw err
 }
 return
 }
 if(cur.id!==t.id)return
 if(req.op==="end")return c.nextTurn()
 if(req.op!=="delay"||!c.turns.some(x=>x.id!==t.id&&!x.isDefeated&&x.initiative!=null))return
 await t.setFlag(ID,"delay",{round:c.round,queued:false})
 try{if(req.stamp===turnStamp(c))await c.nextTurn()}
 catch(err){await t.unsetFlag(ID,"delay");throw err}
 })
 pendingTurns=job.catch(()=>{})
 return job
}
async function requestTurn(op){
 const c=game.combat,t=op==="end"&&game.user.isGM?c?.combatant:ownTurnToken(c,actor)
 if(c?.started&&turnKey&&turnKey!==turnStamp(c))return warn("The turn has changed")
 if(!t||!c?.started||!c.combatant)return warn("Select your combatant")
 if(op==="resume"){
 if(!waiting(c,t)||delayState(t).queued)return
 }else if(c.combatant.id!==t.id)return warn("It is not your turn")
 if(op==="delay"){
 if(spent||reaction||attackCount())return warn("You can delay only at the start of your turn")
 if(!await askDusk("Delay your turn? Resolve negative effects and end expiring benefits now. You cannot react until you return."))return
 }
 const req={op,id:t.id,stamp:turnStamp(c),nonce:Date.now()}
 if(game.user.isGM)return dispatchTurn(req,game.user)
 if(!game.users.activeGM)return op==="end"?c.nextTurn():warn("A GM must be online to delay")
 await game.user.setFlag(ID,"turnRequest",req)
}
function bindTurns(){
 Hooks.on("updateUser",moveRequest)
 Hooks.on("updateUser",receiveLayout)
 Hooks.on("updateUser",(user,changes,options,userId)=>{
 const req=changes.flags?.[ID]?.turnRequest&&user.getFlag(ID,"turnRequest")
 if(req&&game.users.activeGM?.id===game.user.id&&user.id===userId&&["delay","resume","end"].includes(req.op))dispatchTurn(req,user).catch(fail)
 })
 Hooks.on("updateCombat",(c,changes)=>{
 if(game.users.activeGM?.id!==game.user.id||!("turn" in changes||"round" in changes))return
 for(const t of c.turns)if(delayState(t)&&!waiting(c,t))t.unsetFlag(ID,"delay").catch(fail)
 })
}


function markTurns(c){
 if(!c?.started||!c.combatant){marks=[];return null}
 const current=c.combatant
 const shown=t=>!!t&&(game.user.isGM||(!t.hidden&&!t.token?.hidden))
 const active=t=>t.id===current.id
 const turns=c.turns.filter(t=>active(t)||(!t.isDefeated&&t.initiative!=null))
 const index=turns.findIndex(active)
 if(index<0){marks=[];return null}
 const next=turns.length>1?turns[(index+1)%turns.length]:null
 marks=[current,next].map(t=>shown(t)?t.tokenId:null)
 return {turns,active,shown,next}
}
function syncTurnChange(){
 if(!host||host.hidden||!globalThis.canvas?.ready)return
 markTurns(game.combat)
 trackSigils()
}
function combat(){
 turnRecord()
 const c=game.combat
 if(!c?.started||!c.combatant){marks=[];return ""}
 const key=turnStamp(c)
 if(turnKey!==key){spent=0;reaction=false;turnKey=key}
 if(actor)displayCounters()
 const order=markTurns(c)
 if(!order||!enabled("tracker"))return ""
 const {turns,active,shown,next}=order
 const visible=turns.filter(t=>active(t)||shown(t))
 const pos=visible.findIndex(active)
 const start=pos>0&&visible.length>=4?pos-1:pos
 const slots=Array.from({length:Math.min(7,visible.length)},(_,i)=>start+i)
 const portraits=slots.map((n,i)=>{
 const t=visible[n%visible.length],now=active(t),up=t===next
 const boundary=i>0&&n===visible.length
 const divider=boundary?`<span class="round-break" data-tip="Round ${esc(c.round+1)}"></span>`:""
 const marker=now?`<span class="turn-pointer" aria-hidden="true"></span><span class="round-label">Round ${esc(c.round)}</span>`:""
 if(!shown(t))return divider+`<div class="turn-face current concealed" aria-label="Hidden turn">?${marker}</div>`
 const portrait=img({img:t.token?.texture?.src||t.img||t.actor?.img||"icons/svg/mystery-man.svg"})
 const status=waiting(c,t)?`<span class="delay-mark">${delayState(t).queued?"↪":glyph("time")}</span>`:""
 const hint=[t.name,now?"Current turn":up?"Next turn":"",t.initiative!=null?"Initiative "+t.initiative:""].filter(Boolean).join(" · ")
 const state=now?" current":up?" next":n<pos?" previous":""
 return divider+btn("turn:"+t.id,portrait+status+marker,hint,"turn-face"+state)
 }).join("")
 return `<div class="order" role="group" aria-label="Initiative">${portraits}</div>`
}
function ritualRing(current){
 const g=new PIXI.Graphics()
 g.eventMode="none"
 const color=current?0x48beff:0xcacdd1
 const light=current?0xabeaff:0xe9edf2
 const point=(r,a)=>[r*Math.cos(a),r*Math.sin(a)]
 g.lineStyle(7,color,.11).drawCircle(0,0,85)
 g.lineStyle(1.6,color,.85).drawCircle(0,0,85)
 g.lineStyle(1,light,.55).drawCircle(0,0,81)
 const band=new PIXI.Graphics()
 band.eventMode="none"
 g.addChild(band)
 band.lineStyle(1.7,color,.85).drawCircle(0,0,93)
 for(let i=0;i<12;i++){
 const a=i*Math.PI/6
 band.lineStyle(1.6,light,.8).moveTo(...point(89,a)).lineTo(...point(93,a-.042))
 .lineTo(...point(97,a)).lineTo(...point(93,a+.042)).lineTo(...point(89,a))
 }
 const star=new PIXI.Graphics()
 star.eventMode="none"
 g.addChild(star)
 // Eight faceted points share a recessed base inside the token.
 const step=Math.PI/4
 for(let i=0;i<8;i++){
 const a=i*step,tip=point(100,a),base=point(46,a)
 const left=point(62,a-step/2),right=point(62,a+step/2)
 star.lineStyle(0).beginFill(color,.35)
 star.moveTo(...base).lineTo(...left).lineTo(...tip).lineTo(...base).endFill()
 star.beginFill(color,.13)
 star.moveTo(...base).lineTo(...right).lineTo(...tip).lineTo(...base).endFill()
 star.lineStyle(2.2,color,1).moveTo(...left).lineTo(...tip).lineTo(...right)
 star.lineStyle(1.3,light,.8).moveTo(...base).lineTo(...tip)
 }
 star.lineStyle(1.6,color,.9).drawCircle(0,0,46)
 g.parts={star,band,opacity:current ? .94 : .72}
 return g
}
let sigils=[],sigilTicker=null,frame=0,restoreButton,mutedMarker=null
function restoreMarker(){
 if(mutedMarker&&!mutedMarker.destroyed)mutedMarker.renderable=true
 mutedMarker=null
}
function stopTracking(){
 sigilTicker?.remove(syncSigils)
 sigilTicker=null
 if(frame)cancelAnimationFrame(frame)
 frame=0
 for(const {ring} of sigils){
 if(ring.destroyed)continue
 const parent=ring.parent
 if(parent){parent.removeChild(ring);parent.renderDirty=true}
 ring.destroy({children:true})
 }
 sigils=[]
 restoreMarker()
}
const ringMotionPreference=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")
function animateRing(ring,now){
 const reduced=ringMotionPreference?.matches&&ring.parts.opacity<.9
 const {star,band,opacity}=ring.parts
 const clock=reduced?0:now%60000
 const rotation=clock*Math.PI/(opacity>.9?7500:30000)
 const alpha=opacity*(.89+.11*Math.cos(clock*Math.PI/1500))
 if(star.rotation===rotation&&ring.alpha===alpha)return
 band.rotation=-rotation
 star.rotation=rotation
 if(opacity>.9)star.scale?.set?.(1+.036*Math.sin(clock*Math.PI/1500))
 ring.alpha=alpha
 ring.parent.renderDirty=true
}
function syncSigils(){
 if(host.hidden||!globalThis.canvas?.ready){stopTracking();return}
 let replacement=null
 const now=performance.now()
 for(const {id,ring,current} of sigils){
 if(ring.destroyed)continue
 const t=canvas.tokens?.get(id),parent=ring.parent
 if(!parent)continue
 const center=t?.center
 const d=t&&Math.max(t.w,t.h)*(current?1.28:1.20)
 const visible=!!(t?.visible&&center&&d>0&&Number.isFinite(center.x+center.y+d))
 if(ring.visible!==visible){ring.visible=visible;parent.renderDirty=true}
 if(!visible)continue
 if(current)replacement=t.turnMarker
 animateRing(ring,now)
 if(ring.x!==center.x||ring.y!==center.y||ring._d!==d){
 ring.position.set(center.x,center.y)
 ring.scale.set(d/200)
 ring._d=d
 parent.renderDirty=true
 }
 const elevation=t.mesh?.elevation??t.document?.elevation??0
 const layer=(t.mesh?.sortLayer??parent.constructor.SORT_LAYERS?.TOKENS??700)-1
 if(ring.elevation!==elevation||ring.sortLayer!==layer){
 ring.elevation=elevation;ring.sortLayer=layer
 parent.sortDirty=true;parent.renderDirty=true
 }
 }
 if(mutedMarker!==replacement)restoreMarker()
 if(replacement&&!replacement.destroyed&&replacement.renderable!==false){
 replacement.renderable=false
 mutedMarker=replacement
 canvas.primary.renderDirty=true
 }
}
function trackSigils(){
 if(!enabled("rings"))return stopTracking()
 const ready=globalThis.canvas?.ready&&canvas.primary&&!host.hidden&&globalThis.PIXI?.Graphics
 const ids=ready?(marks||[]):[]
 if(sigils.length&&sigils.length===ids.filter(Boolean).length&&sigils.every(s=>s.id===ids[s.current?0:1]&&!s.ring.destroyed&&s.ring.parent===canvas.primary)){
 syncSigils();return
 }
 stopTracking()
 if(!ids.some(Boolean))return
 try{
 for(const [index,id] of ids.entries()){
 if(!id)continue
 const current=index===0,ring=ritualRing(current)
 ring.visible=false
 ring.sort=current?1:0
 ring.zIndex=-1
 canvas.primary.addChild(ring)
 sigils.push({ring,id,current})
 }
 syncSigils()
 const ticker=canvas.app?.ticker
 if(ticker?.add){sigilTicker=ticker;ticker.add(syncSigils,undefined,-10)}
 else{
 const update=()=>{frame=0;syncSigils();if(sigils.length)frame=requestAnimationFrame(update)}
 frame=requestAnimationFrame(update)
 }
 }catch(err){stopTracking();console.warn(ID,"Turn marker unavailable",err)}
}
const scaleParts={all:"Overall scale",hud:"Bottom HUD",shelf:"Action counters",order:"Combat tracker",sheet:"Character sheet",menus:"Other menus",portrait:"Hover portrait",tip:"Tooltips"}
const scaleKey=()=>ID+".scale."+game.world?.id+"."+game.user.id
let uiSizes={}
function loadSizes(){
 try{uiSizes=JSON.parse(localStorage.getItem(scaleKey()))||{}}catch{uiSizes={}}
 if(typeof uiSizes!=="object"||Array.isArray(uiSizes))uiSizes={}
 uiSizes.sheet??=uiSizes.character??uiSizes.bag??uiSizes.book??uiSizes.level??100
 for(const k of ["character","bag","book","level"])delete uiSizes[k]
}
const percent=k=>Math.min(150,Math.max(60,Number(uiSizes[k])||100))
const screenFactor=()=>Math.min(3,Math.max(.7,Math.min(innerWidth/1920,innerHeight/1080)))
const factor=k=>screenFactor()*percent("all")*percent(k)/10000
function applySizes(right){
 if(!host)return
 const room=innerWidth-right-16
 const sheet=["study","bag","character","level","book","daily"].includes(tab)?"sheet":"menus"
 const sizes={
 hud:Math.min(factor("hud")*1.125,Math.max(.5,room/730),innerHeight/300),
 shelf:percent("shelf")/100,
 order:Math.min(factor("order"),room/530),
 sheet:Math.min(.99*factor(sheet),Math.max(.5,room/820),innerHeight/510),
 }
 for(const [k,v] of Object.entries(sizes))host.style.setProperty("--usi-"+k,String(v))
 if(tip)tip.style.transform="scale("+factor("tip")+")"
}
function openSizes(){
 if(document.getElementById("usi-scale"))return
 const d=document.createElement("dialog")
 d.id="usi-scale"
 const original={...uiSizes}
 d.innerHTML='<h2>Interface scale</h2><p>100% adapts to your window. Character sheet scales Character, Inventory, Spellbook and Advancement together.</p>'+Object.entries(scaleParts).map(([k,label])=>'<label>'+label+'<input type="range" min="60" max="150" step="5" data-size="'+k+'"><output></output></label>').join("")+'<footer><button type="button" data-reset>Reset</button><button type="button" data-cancel>Cancel</button><button type="button" data-apply>Apply</button></footer>'
 function preview(){
  for(const input of d.querySelectorAll("input")){
   input.value=percent(input.dataset.size)
   input.nextElementSibling.textContent=input.value+"%"
  }
  if(host){position();positionLayout();document.querySelector("#usi-hover-portrait")?.dispatchEvent(new Event("usi-position"))}
 }
 d.oninput=e=>{uiSizes[e.target.dataset.size]=+e.target.value;preview()}
 d.querySelector("[data-reset]").onclick=()=>{uiSizes={};preview()}
 d.querySelector("[data-cancel]").onclick=()=>d.close()
 d.querySelector("[data-apply]").onclick=()=>{
  try{localStorage.setItem(scaleKey(),JSON.stringify(uiSizes))}catch{ui.notifications.warn(game.i18n.localize("USIOptions.sessionScale"))}
  d.close("apply")
 }
 d.onclose=()=>{if(d.returnValue!=="apply")uiSizes=original;d.remove();if(host){position();refresh()}}
 usiRussianUI(d);document.body.append(d);preview();d.showModal()
}

function position(){
 let side=document.querySelector("#sidebar"),r=side?.getBoundingClientRect()
 const right=r&&r.width>0&&r.left>innerWidth/2&&!side.classList.contains("collapsed")?innerWidth-r.left+8:48
 applySizes(right)
 host.style.setProperty("--right",right+"px")
 restoreButton?.style.setProperty("--right",right+"px")
}
const initialWidths=Object.fromEntries(Object.keys(names).map(k=>[k,5]))
function fitHeroName(){
 const name=host.querySelector?.(".hero-panel .dusk-bio strong")
 if(!name?.clientWidth||name.scrollWidth<=name.clientWidth)return
 const size=parseFloat(getComputedStyle(name).fontSize)
 const fit=Math.floor(size*(name.clientWidth-3)/name.scrollWidth*10)/10
 const short=Array.from(name.textContent.trim()).length<=12
 name.style.fontSize=Math.max(short?0:15,fit)+"px"
}
function setHidden(hidden){
 if(hidden){clearTip();releaseInterface()}
 host.hidden=hidden
 if(diePreviews.size||diceView==="live")syncDiePreviews()
 if(restoreButton)restoreButton.hidden=!hidden
 if(hidden){stopTracking();document.body.classList.remove("dusk-active")}
}
function addRestore(){
 restoreButton=document.createElement("button")
 restoreButton.id="dusk-restore";restoreButton.type="button";restoreButton.hidden=true
 restoreButton.textContent="▴  Show HUD"
 restoreButton.title="Expand panel (Alt+D)"
 restoreButton.onclick=()=>{if(host.hidden)toggle()}
 document.body.append(restoreButton)
}
let sheetFolded=false
const sheetOffset={x:0,y:0}
function placeWindow(el,state){
 el.style.translate=state.x+"px "+state.y+"px"
 const r=el.getBoundingClientRect()
 state.x+=Math.max(0,-r.left)-Math.max(0,r.right-innerWidth)
 state.y+=Math.max(0,-r.top)-Math.max(0,Math.min(r.bottom,r.top+48)-innerHeight)
 el.style.translate=state.x+"px "+state.y+"px"
}
function moveWindow(e,el,state){
 if(e.button!==0||!el)return
 e.preventDefault()
 const dx=e.clientX-state.x,dy=e.clientY-state.y
 const move=ev=>{state.x=ev.clientX-dx;state.y=ev.clientY-dy;placeWindow(el,state)}
 const stop=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",stop);window.removeEventListener("pointercancel",stop)}
 window.addEventListener("pointermove",move)
 window.addEventListener("pointerup",stop)
 window.addEventListener("pointercancel",stop)
}
function positionSheet(){
 const el=host.querySelector(".windowD:not(.hud-settings)")
 if(!el?.style||!el.getBoundingClientRect)return
 if(sheetFolded!==el.classList.contains("usi-folded")){
 const y=el.getBoundingClientRect().top
 el.classList.toggle("usi-folded",sheetFolded)
 sheetOffset.y+=y-el.getBoundingClientRect().top
 }
 if(!sheetFolded){
 const r=el.getBoundingClientRect()
 if(r.bottom>innerHeight)sheetOffset.y-=r.bottom-innerHeight
 }
 placeWindow(el,sheetOffset)
}
function deskMovement(box){
 const header=box.querySelector("header")
 if(!header?.insertBefore)return
 const fold=document.createElement("button"),offset={x:0,y:0}
 fold.type="button";fold.title="Minimize";fold.textContent="−"
 header.insertBefore(fold,header.lastElementChild)
 header.onpointerdown=e=>{if(!e.target.closest("button"))moveWindow(e,box,offset)}
 fold.onclick=()=>{
 const y=box.getBoundingClientRect().top
 const small=box.classList.toggle("usi-folded")
 fold.title=small?"Restore":"Minimize";fold.textContent=small?"+":"−"
 box.close()
 if(small)box.show();else box.showModal()
 offset.y+=y-box.getBoundingClientRect().top
 placeWindow(box,offset)
 }
}
// Reconcile the live controls. Leave enrichment, filters and user input in place.
const gridMarkup=new WeakMap()
function reconcile(parent,next){
 let live=parent.firstChild
 for(const fresh of Array.from(next.childNodes)){
 if(!live){parent.append(fresh);continue}
 const after=live.nextSibling
 if(live.nodeName!==fresh.nodeName||live.nodeType===1&&(
 live.classList.contains("windowD")!==fresh.classList.contains("windowD")||
 live.classList.contains("baggrid")!==fresh.classList.contains("baggrid")||
 live.dataset.filterRail!==fresh.dataset.filterRail||
 live.classList.contains("dusk-reading")||
 live.dataset.dsnDie!==fresh.dataset.dsnDie||live.dataset.card!==fresh.dataset.card||live.dataset.k!==fresh.dataset.k)){
 live.replaceWith(fresh)
 }else if(live.nodeType!==1){
 if(live.nodeValue!==fresh.nodeValue)live.nodeValue=fresh.nodeValue
 }else if(live.matches(".baggrid")&&gridMarkup.get(live)===fresh.outerHTML){
 // Keep fitted filler cells, dimensions and the current scroll anchor.
 }else if(!live.isEqualNode(fresh)&&!live.matches(".lore-page,[data-filter-rail],[data-dsn-die]")){
 if(fresh.matches(".baggrid"))gridMarkup.set(live,fresh.outerHTML)
 const focused=live===document.activeElement&&live.matches("input,textarea,select")
 if(!focused){
 const sheet=live.classList.contains("windowD")
 if(sheet&&live.classList.contains("usi-folded"))fresh.classList.add("usi-folded")
 for(const attr of Array.from(live.attributes)){
 if(attr.name==="data-watched"&&live.matches(".baggrid"))continue
 if(!fresh.hasAttribute(attr.name)&&!(sheet&&attr.name==="style")&&!(attr.name==="open"&&live.matches("details")))live.removeAttribute(attr.name)
 }
 for(const attr of fresh.attributes)if(live.getAttribute(attr.name)!==attr.value)live.setAttribute(attr.name,attr.value)
 if(live.matches("input")){live.checked=fresh.checked;if(live.type!=="file"&&live.value!==fresh.value)live.value=fresh.value}
 const option=live.matches("select")?fresh.selectedIndex:null
 reconcile(live,fresh)
 if(option!==null)live.selectedIndex=option
 if(live.matches("textarea"))live.value=live.defaultValue
 }
 }
 live=after
 }
 while(live){const after=live.nextSibling;live.remove();live=after}
}
function paintBody(body,order){
 const temp=document.createElement("template")
 const strip=host.querySelector(".order")
 if(!temp.content||!host.insertBefore){
 host.innerHTML=(order||"")+body
 if(order===null&&strip)host.prepend(strip)
 return
 }
 temp.innerHTML=(order||"")+body
 usiRussianUI(temp.content)
 if(order===null&&strip)temp.content.prepend(strip.cloneNode(true))
 else if(strip&&!order)strip.remove()
 else if(!strip&&order)host.prepend(temp.content.firstElementChild.cloneNode(true))
 reconcile(host,temp.content)
 if(diceView==="live"||diePreviews.size)syncDiePreviews()
}
function recoveryPanel(error){
 console.error(ID,"Advancement view",error)
 const plan=buildPlan(actor)
 let content=""
 try{
 content=sub==="skill"?skillBoard(plan):sub==="boost"?attributeBoard():sub==="abilities"?abilitiesView(plan):checklist(plan,level)
 }catch(err){console.error(ID,err)}
 const nav=["abilities","overview","boost","skill"].map(k=>btn("sub:"+k,subs[k],"",sub===k?"on":"")).join("")
 return '<div class="usi-recovery"><div class="progress-links">'+nav+'</div><main data-scroll="recovery">'+(content||'<p>This section could not be loaded.</p>')+'</main>'+btn("native","Open PF2e sheet")+'</div>'
}
function safeAdvance(){
 try{return advance()}catch(err){return recoveryPanel(err)}
}
function showRecovery(error){
 const old=host.querySelector(".windowD")
 const html='<article class="windowD"><nav>'+availableTabs().map(([k,v])=>btn("tab:"+k,esc(v))).join("")+btn("close","×","Close")+'</nav>'+recoveryPanel(error)+'</article>'
 if(old)old.outerHTML=html
 else host.insertAdjacentHTML("beforeend",html)
}
function renderOrder(order,body){
 const previous=host.querySelector?.(".order")
 if(!previous||!order){
 paintBody(body,order)
 const first=order&&host.querySelector?.(".order")
 if(first){first.dataset.source=order;first.dataset.stamp=turnKey}
 return
 }
 if(previous.dataset.source===order){
 paintBody(body,null)
 return
 }
 const motion=previous.dataset.stamp!==turnKey&&!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches
 const old=new Map()
 if(motion)for(const el of previous.querySelectorAll("button.turn-face"))old.set(el.dataset.k,el.getBoundingClientRect())
 paintBody(body,order)
 const strip=host.querySelector(".order")
 if(!strip)return
 strip.dataset.stamp=turnKey
 strip.dataset.source=order
 if(!old.size||!strip.animate)return
 const timing={duration:245,easing:"cubic-bezier(.22,.75,.22,1)"}
 for(const el of strip.querySelectorAll("button.turn-face")){
 const from=old.get(el.dataset.k),to=el.getBoundingClientRect()
 if(!to.width)continue
 const dx=from?from.left-to.left:0
 const enter=!from||Math.abs(dx)>to.width*2.7
 const transform=enter?"translateX(24px) scale(.91)":`translateX(${dx}px) scale(${from.width/to.width})`
 el.animate([{transform,opacity:enter?0:1},{transform:"none",opacity:1}],timing)
 }
 for(const el of strip.querySelectorAll(".turn-pointer,.round-label,.round-break")){
 el.animate([{opacity:0},{opacity:1}],{duration:170,delay:75,fill:"backwards"})
 }
}
// Keep the live input attached, including selection and in-progress IME text.
function refreshSearch(field){
 const template=document.createElement("template")
 template.innerHTML=panel()
 let next=template.content.querySelector("[data-search]"),live=field
 if(!next||!host.contains(live))return
 const boundary=field.closest(".adv main,.dusk-actions,.inventory,.book-columns main,.windowD")
 while(live!==boundary&&live.parentElement&&next.parentElement){
 const range=document.createRange()
 range.setStartAfter(live)
 range.setEndAfter(live.parentNode.lastChild)
 range.deleteContents()
 while(next.nextSibling)live.parentNode.append(next.nextSibling)
 live=live.parentNode;next=next.parentNode
 }
 if(boundary?.matches(".windowD"))mountFilterRail()
 else if(tab==="bag")fitBagGrid()
 syncRailButton()
}
function captureSearch(){
 const input=document.activeElement
 if(!host.contains(input)||!input.matches("input[data-search],input[data-prep-search],input[data-find-shortcut],input[type=search]"))return
 const selector=["data-search","data-prep-search","data-find-shortcut"].find(key=>input.hasAttribute(key))
 const group=input.closest("[data-group]")?.dataset.group
 const start=input.selectionStart,end=input.selectionEnd,direction=input.selectionDirection
 const value=input.value,left=input.scrollLeft
 return ()=>{
 if(document.activeElement!==document.body&&document.activeElement!==input)return
 const field=selector?host.querySelector("input["+selector+"]"):group&&host.querySelector('[data-group="'+CSS.escape(group)+'"] input[type=search]')
 if(!field||field===input&&document.activeElement===input)return
 if(selector==="data-search"||selector==="data-prep-search"){
 if(field.value!==value)return
 }else if(field.value!==value){
 field.value=value;field.dispatchEvent(new Event("input",{bubbles:true}))
 }
 field.focus({preventScroll:true})
 field.setSelectionRange(start,end,direction)
 field.scrollLeft=left
 }
}
async function render(){
 if(host)position()
 let n=++epoch
 if(!host)return
 if(host.hidden){document.body.classList.remove("dusk-active");return}
 if(globalThis.canvas?.ready&&game.combat?.started&&game.combat.combatant?.tokenId!==marks?.[0])syncTurnChange()
 let a=choose()
 if(actor!==a)setup(a)
 else if(a&&seenLevel!==a.level){
 if(a.type==="familiar"){seenLevel=a.level;levelGlowStart=null}
 else{noteLevel(a.level);openLevel(a.level)}
 }
 if(a&&(enabled("hud")||tab)&&!await collect(a,n))return
 applySheetColor(a)
 if(tab==="character"&&host.contains(document.activeElement)&&document.activeElement?.matches("[data-pc-field]"))return
 for(let e of host.querySelectorAll("[data-scroll]"))scrolls[e.dataset.scroll]=[e.scrollLeft,e.scrollTop]
 clearTip()
 let order=globalThis.canvas?.ready?combat():""
 if(!globalThis.canvas?.ready)marks=[]
 host.classList.toggle("placing",!!placingMacro||!!drag&&cards[drag.key]?.kind==="macro")
 if(!a||(!tab&&host.classList.contains("dusk-raised")))releaseInterface()
 host.classList.toggle("dusk-raised",!!tab&&!!a)

 const priorInspection=host.querySelector(".pc-inspect.on")?.dataset.k
 const priorDetail=host.querySelector(".detail[data-description]")?.dataset.description
 const restoreSearch=captureSearch()
 renderOrder(order,(a&&enabled("hud")?hud():gmLauncher())+(tab&&a?panel():""))
 if(a&&page())fitPageColumns(page())
 positionSheet()
 if(tab==="notes")npcEnrich(a).catch(fail)
 if(tab==="famLibrary")famFilter()
 if(!enabled("checks"))for(const b of host.querySelectorAll('.pc-sheet button[data-k^="roll:"],.pc-sheet button[data-k^="pcCheck:"]')){b.disabled=true;b.removeAttribute("data-tip")}
 if(a&&tab)mountFilterRail()
 else sideContext=""
 fitSheetName()
 sizeLore()
 enrichRolls(host)
 const detailPane=selected&&host.querySelector(".detail:not(.prep-panel)")
 if(detailPane){
 detailPane.dataset.description=selected
 if(priorDetail!==selected)revealDescription(detailPane)
 }
 if(tab==="book"&&prep)filterPreparation()
 position();const preview=document.querySelector("#usi-hover-portrait:not([hidden])");if(preview)preview.dispatchEvent(new Event("usi-position"));if(a){fitHeroName();if(tab==="settings")positionLayout()}trackSigils()
 document.body.classList.toggle("dusk-active",!!a&&enabled("hud")&&!host.hidden)
 for(let e of host.querySelectorAll("[data-scroll]"))if(scrolls[e.dataset.scroll])e.scrollTo({left:scrolls[e.dataset.scroll][0],top:scrolls[e.dataset.scroll][1],behavior:"instant"})
 if(tab==="character"&&selected?.startsWith("pc:"))revealPCInspection(priorInspection)
 if(revealBagRows){revealBagRows=false;const grid=host.querySelector(".inventory .baggrid");if(grid)grid.scrollTop=grid.scrollHeight}
 revealEquipmentTile()
 restoreSearch?.()
 revealAdded()
 if(revealGear){
 const strip=host.querySelector('.hud-center main')
 if(strip)strip.scrollLeft=strip.scrollWidth
 revealGear=false
 }
 if(a){
 if((!layoutImported||p.autoWidth===true)&&game.user?.setFlag&&game.user.getFlag){
 p.autoWidth=false
 save()
 }else saveLocal()
 }
}
function refresh(){clearTimeout(timer);timer=setTimeout(()=>render().catch(e=>{
 if(tab==="character"){
 releaseInterface();tab="";pcEditor=null;busy=false;host.querySelector(".windowD")?.remove();host.classList.remove("dusk-raised","native-choice");refresh()
 }else if(tab==="level"&&actor){showRecovery(e)}else if(!host.childElementCount){stopTracking();document.body.classList.remove("dusk-active")}
 fail(e)
 }),60)}
function fail(e){console.error(ID,e);warn(e.message||"Action unavailable")}
function open(t,key=""){
 if(!t)sideContext=""
 if(actor?.type==="vehicle"&&["book","daily","level","study"].includes(t))t="character"
 if(actor?.type==="familiar"){
 if(["daily","bag","level","study","book"].includes(t))t="character"
 if(t==="famLibrary"){famSearch="";famPreview=null;void famLoad()}
 }
 if(actor?.type==="npc"&&(t==="level"||t==="study"))t="character"
 if(["npc","vehicle"].includes(actor?.type)&&t==="bag"&&key.startsWith("i:"))key="npc:"+key.slice(2)
 sheetFolded=false
 if(t==="book"||tab==="book")grRank="all"

 if(Object.hasOwn(tabs,t)&&(!enabled(t)||t==="level"&&actor?.type==="familiar")){actor?.sheet?.render({force:true});return}
 pcEditor=null
 placingMacro=popup=""
 if(t==="bag"){inspectedSocket=null;bagCategory="";folder=cards[key]?.x?.system?.containerId||""}
 if(t==="level"){
 const pending=outstanding(buildPlan(actor)).filter(t=>(t.left??1)>0)
 if(pending.length){
 const levels=pending.map(t=>t.n)
 openLevel(levels.includes(actor.level)?actor.level:Math.min(...levels))
 delete scrolls["adv--overview-"+level+"-0"]
 delete scrolls["adv-nav"]
 }else openAdvancementTab("abilities")
 }else resetBrowsers()
 if(t)raiseInterface();else releaseInterface()
 tab=t;query=prep="";selected=key;tip.hidden=true;refresh()
}
function toggle(){setHidden(!host.hidden);tip.hidden=true;refresh()}
const refunds=new WeakMap()
function resource(a,r){
 const e=a.items.get(r.entry),x=a.items.get(r.spell)
 if(!e||!x||x.system.location?.value!==r.entry)return null
 if(r.kind==="prepared"){
 const slot=e.system.slots?.["slot"+r.rank]?.prepared?.[r.index]
 if(slot?.id!==r.spell||!e.isPrepared||e.isFlexible)return null
 return {value:slot.expended?0:1,max:1,restore:()=>e.setSlotExpendedState(r.rank,r.index,false)}
 }
 const [doc,path,pool]=r.kind==="focus"?[a,"system.resources.focus.value",a.system.resources.focus]:
 r.kind==="innate"?[x,"system.location.uses.value",x.system.location.uses]:
 [e,"system.slots.slot"+r.rank+".value",e.system.slots?.["slot"+r.rank]]
 if(!Number.isInteger(pool?.value))return null
 return {value:pool.value,max:pool.max,restore:()=>doc.update({[path]:r.before})}
}
async function castTracked(a,c){
 const {x,e}=c,cost=x.system.cast?.focusPoints??(e.isFocusPool&&!c.can?1:0)
 const r={entry:e.id,spell:x.id,label:c.label,rank:c.rank,index:c.j,
 kind:cost>0?"focus":c.fixed?"prepared":e.isInnate?"innate":"rank"}
 const before=x.atWill||c.can&&!cost?null:resource(a,r)
 try{return await e.cast(x,{rank:c.rank,slotId:c.fixed?c.j:undefined})}
 finally{
 const after=before&&resource(a,r)
 if(after&&before.value-after.value===(cost||1)&&before.max===after.max){
 refunds.set(a,{...r,before:before.value,after:after.value,max:before.max})
 }else refunds.delete(a)
 }
}
// Character edits survive turn changes. Retain only changed fields and added/deleted sources.
const undoing=new WeakSet()
function pushEdit(a,label,restore){
 if(!enabled("undo"))return
 const stack=journal(a).stack
 stack.push({edit:true,label,restore})
 if(stack.length>40)stack.shift()
}
const sameData=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function sourceOf(x){
 const data=x.toObject?.()??x._source??{name:x.name,type:x.type,system:x.system,img:x.img,flags:x.flags}
 return JSON.parse(JSON.stringify({...data,_id:x.id}))
}
function editSnapshot(a,items){
 const s=a._source?.system??{},flags=a._source?.flags?.[ID]
 const fields={"system.details.languages.value":s.details?.languages?.value,"system.details.level.value":s.details?.level?.value,
 "system.details.keyability.value":s.details?.keyability?.value,"system.skills":s.skills,"system.abilities":s.abilities,
 "system.build.attributes":s.build?.attributes,["flags."+ID+".skillChoices"]:flags?.skillChoices,["flags."+ID+".spellSurplus"]:flags?.spellSurplus}
 return {fields:JSON.parse(JSON.stringify(fields)),items:new Map(items?Array.from(a.items.contents??a.items,x=>[x.id,sourceOf(x)]):[])}
}
function editDiff(before,after,path,out){
 if(sameData(before,after))return
 if(before&&after&&typeof before==="object"&&typeof after==="object"&&!Array.isArray(before)&&!Array.isArray(after)){
 for(const k of new Set([...Object.keys(before),...Object.keys(after)])){
 if(!path&&["_stats","_id"].includes(k))continue
 editDiff(before[k],after[k],path?path+"."+k:k,out)
 }
 }else out.push({path,before,after})
}
function reverseFields(list,source){
 const patch={}
 for(const {path,before,after} of list){
 if(!sameData(path.split(".").reduce((o,k)=>o?.[k],source),after))return null
 const parts=path.split("."),key=parts.pop()
 patch[before===undefined?[...parts,"-="+key].join("."):path]=before===undefined?null:structuredClone(before)
 }
 return patch
}
function editRecord(a,label,old,now){
 const removed=[],added=[],updates=[],fields=[]
 for(const k of new Set([...Object.keys(old.fields),...Object.keys(now.fields)]))editDiff(old.fields[k],now.fields[k],k,fields)
 for(const [id,x] of old.items){
 const y=now.items.get(id)
 if(!y){removed.push(x);continue}
 const diff=[]
 editDiff(x,y,"",diff)
 if(diff.length)updates.push({id,diff})
 }
 for(const [id,x] of now.items)if(!old.items.has(id))added.push(x)
 if(!(removed.length||added.length||updates.length||fields.length))return
 pushEdit(a,label,async()=>{
 const patch=reverseFields(fields,a._source),changes=[]
 if(!patch||removed.some(x=>a.items.get(x._id)))return false
 for(const x of added){
 const doc=a.items.get(x._id),diff=[]
 if(!doc)return false
 editDiff(x,sourceOf(doc),"",diff)
 if(diff.length)return false
 }
 for(const {id,diff} of updates){
 const doc=a.items.get(id),change=doc&&reverseFields(diff,sourceOf(doc))
 if(!change)return false
 changes.push({_id:id,...change})
 }
 // Recreate the entire grant tree together so PF2e can resolve the original IDs.
 if(removed.length){
 await a.createEmbeddedDocuments("Item",structuredClone(removed),{keepId:true,keepEmbeddedIds:true})
 if(removed.some(x=>!a.items.get(x._id)))return false
 }
 if(added.length){
 await a.deleteEmbeddedDocuments("Item",added.map(x=>x._id))
 if(added.some(x=>a.items.get(x._id)))return false
 }
 if(changes.length)await a.updateEmbeddedDocuments("Item",changes)
 if(fields.length)await a.update(patch)
 return true
 })
}
async function recordEdit(a,label,fn,items=true){
 if(!enabled("undo"))return fn()
 const before=editSnapshot(a,items)
 try{return await fn()}
 finally{editRecord(a,label,before,editSnapshot(a,items))}
}
function layoutState(){
 return JSON.stringify({...JSON.parse(layoutSnapshot()),bags:p.bags,presets:p.presets,extra:p.extra})
}
function saveEdit(before){
 const a=actor,old=JSON.parse(before),now=JSON.parse(layoutState())
 const keys=[...new Set([...Object.keys(old),...Object.keys(now)])].filter(k=>!["pageIndex","autoWidth"].includes(k)&&!sameData(old[k],now[k]))
 if(keys.length)pushEdit(a,"HUD layout",async()=>{
 if(actor!==a)return false
 for(const k of keys){
 if(Object.hasOwn(old,k))p[k]=old[k]
 else delete p[k]
 }
 if(keys.includes("pages"))p.pageIndex=old.pageIndex
 save()
 return true
 })
 save()
}


const journals=new WeakMap()
let pending=null
function journal(a){
 const c=globalThis.game?.combat,stamp=c?.started?turnStamp(c):"exploration"
 let j=journals.get(a)
 if(j?.stamp!==stamp){
 const same=c?.started&&j?.combat===c.id
 const own=c?.combatant?.actor?.uuid===a.uuid
 j={stamp,combat:c?.id,history:[],stack:j?.stack.filter(step=>step.edit)??[],ap:0,react:!!(same&&!own&&j.react)}
 journals.set(a,j)
 }
 return j
}
function counters(a){
 const j=journal(a)
 return {ap:j.ap,react:j.react,map:globalThis.game&&a===actor?attackCount():0}
}
function displayCounters(){
 const j=journal(actor)
 spent=j.ap;reaction=j.react
}
function remember(a,j,label,before,restore=null,logFree=false){
 if(journal(a)!==j||actor!==a)return
 const after=counters(a)
 const changed=JSON.stringify(before)!==JSON.stringify(after)
 if(!restore&&!changed&&!logFree)return
 const entry={label,before,after}
 j.history.push(entry)
 if(!enabled("undo")||!restore&&!changed){displayCounters();return}
 j.stack.push({label,before,after,restore,entry})
 if(j.stack.length>40)j.stack.shift()
 displayCounters()
}
function adjust(label,fn){
 const j=journal(actor),before=counters(actor)
 fn(j);remember(actor,j,label,before)
}
const moveKinds={stride:"walk",step:"step",crawl:"crawl",climb:"climb",swim:"swim",fly:"fly",burrow:"burrow"}
function moveSpeed(a,kind){
 const speeds=a.system.movement?.speeds,land=speeds?.land,legacy=a.system.attributes?.speed
 const speed=kind==="walk"?(land?.value??land?.total??legacy?.total??legacy?.value):
 kind==="step"||kind==="crawl"?(land?.[kind]??5):
 speeds?.[kind]?.value??legacy?.otherSpeeds?.find?.(s=>s.type===kind)?.total
 return Number(speed?.value??speed)||0
}
function movementState(j){
 return j.motion??={path:null,kind:null,travel:0,credits:[]}
}
function moveSegments(doc,m){
 const points=m.passed?.waypoints??[]
 const fallback=points.at(-1)?.action??(typeof doc.movementAction==="string"?doc.movementAction:"walk")
 const parts=[]
 for(const point of points){
 if(!(point.cost>0))continue
 const kind=point.action??fallback
 if(parts.at(-1)?.kind===kind)parts.at(-1).cost+=point.cost
 else parts.push({kind,cost:point.cost})
 }
 if(!parts.length&&m.passed?.cost>0)parts.push({kind:fallback,cost:m.passed.cost})
 return parts
}
function recordMovement(doc,m,operation={}){
 if(!enabled("movement"))return
 const combat=game.combat,t=combat?.combatant,a=t?.actor
 if(!combat?.started||!a?.isOwner||t.isDefeated||!doc.id||t.tokenId!==doc.id||doc.actor?.uuid!==a.uuid)return
 if(t.token?.parent?.id&&doc.parent?.id!==t.token.parent.id)return
 if(!m?.id||operation.isUndo||operation.teleport||m.method==="teleport")return
 const j=journal(a),seen=j.movements??=new Set()
 if(seen.has(m.id))return
 const parts=moveSegments(doc,m)
 if(!parts.length)return
 seen.add(m.id)
 const state=movementState(j),old=structuredClone(state),before=counters(a)
 let added=0
 for(const part of parts){
 let {kind,cost}=part
 if(kind==="stride"||kind==="land")kind="walk"
 if(!Object.values(moveKinds).includes(kind)||!Number.isFinite(cost))continue
 const path=m.subpathId??(m.split?m.id:state.path)
 if(state.path!==path||state.kind!==kind||m.split&&state.path===null){
 state.travel=0;state.path=path;state.kind=kind
 }
 const speed=moveSpeed(a,kind)
 if(speed<=0)continue
 if(kind==="walk"&&state.credits[0]==="step"&&cost<=moveSpeed(a,"step")){
 state.credits.shift();state.travel=0;continue
 }
 const used=Math.ceil(state.travel/speed)
 state.travel+=cost
 let actions=Math.ceil(state.travel/speed)-used
 while(actions>0&&state.credits.length){
 const index=state.credits.findIndex(k=>k===kind||k==="walk"&&kind==="step")
 if(index<0)break
 state.credits.splice(index,1);actions--
 }
 added+=actions
 }
 if(!added)return
 j.ap=Math.min(actor?.type==="familiar"?2:3,j.ap+added)
 if(a===actor){
 remember(a,j,"Movement",before,async()=>{j.motion=old;return true})
 refresh()
 }
}
function pay(j,cost){
 if(cost==="reaction")j.react=true
 else if(cost>0&&(!game.combat?.started||myRecord()||actor?.type==="familiar"&&actor.master?.id===game.combat.combatant?.actor?.id))j.ap=Math.min(actor?.type==="familiar"?2:3,j.ap+cost)
}
function price(c){
 if(c.s)return 1
 const x=c.x,sys=x?.system??{},slug=c.slug??sys.slug
 if(c.kind==="gear"&&x.type!=="consumable")return 0
 if(c.kind==="basic"||c.kind==="all"){
 if(["release","delay","treat-wounds"].includes(slug))return 0
 if(["grab-an-edge","arrest-a-fall","aid"].includes(slug))return "reaction"
 if(["ready","high-jump","long-jump","administer-first-aid"].includes(slug))return 2
 }
 if(isReaction(x,c.act))return "reaction"
 const type=sys.actionType?.value??x?.actionCost?.type
 if(["free","passive"].includes(type))return 0
 if(type==="reaction")return "reaction"
 const value=String(sys.time?.value??sys.actions?.value??x?.actionCost?.value??c.act?.cost??"").trim().toLowerCase()
 if(value==="reaction")return "reaction"
 if(/^(free|0)|minute|hour|day/.test(value))return 0
 if(/^[123](?:\s+actions?)?$/.test(value))return +value[0]
 if(/^[123]\s*(?:to|-|or|–)/.test(value))return value
 if(c.e)return 2
 return c.kind==="all"&&!type?0:1
}
function snapshotItem(a,x){
 if(!x||!a.items?.get?.(x.id))return null
 const fields=["quantity","uses.value","frequency.value","charges.value"]
 const read=doc=>Object.fromEntries(fields.map(k=>[k,k.split(".").reduce((o,v)=>o?.[v],doc?.system)]).filter(([,v])=>Number.isInteger(v)))
 const before=read(x),source=x.type==="consumable"?x.toObject?.():null
 return ()=>{
 const doc=a.items.get(x.id)
 if(!doc&&source)return async()=>{
 if(a.items.get(x.id))return false
 const [restored]=await a.createEmbeddedDocuments("Item",[source],{keepId:true})
 return restored?.id===x.id
 }
 if(!doc)return null
 const after=read(doc)
 if(JSON.stringify(before)===JSON.stringify(after))return null
 return async()=>{
 const live=a.items.get(x.id)
 if(!live||JSON.stringify(read(live))!==JSON.stringify(after))return false
 await live.update(Object.fromEntries(Object.entries(before).filter(([k,v])=>v!==after[k]).map(([k,v])=>["system."+k,v])))
 return JSON.stringify(read(a.items.get(x.id)))===JSON.stringify(before)
 }
 }
}
function undoSpell(a,r){
 return async()=>{
 const pool=resource(a,r)
 if(!pool||pool.value!==r.after||pool.max!==r.max||r.before>pool.max)return false
 await pool.restore()
 return resource(a,r)?.value===r.before
 }
}
async function tracked(c,event,index){
 if(!c||c.off||c.unready||["delay","strike"].includes(c.slug))return executeCard(c,event,index)
 const a=actor,j=journal(a),before=counters(a)
 const move=c.s?queuedMove(a):null,rule=move&&techniques[moveSlug(move)]
 if(rule){
 if(rule.melee&&(c.s.item?.isRanged||c.s.item?.isMelee===false||c.s.item?.system?.range&&!c.s.item?.isMelee))return warn("Choose a melee Strike or turn off "+move.name+".")
 if(game.combat?.started&&(!myRecord()||j.ap+rule.cost>3))return warn("Not enough actions for "+move.name+".")
 if(moveSlug(move)==="snagging-strike"&&a.handsFree===0)return warn("Keep one hand free for Snagging Strike.")
 }
 let cost=rule?.cost??price(c)
 if(typeof cost==="string"&&cost!=="reaction"){
 const answer=await askDusk("How many actions? ("+cost+")",cost[0])
 if(!answer||journal(a)!==j)return
 if(!/^[123]$/.test(answer))return warn("Choose 1, 2 or 3 actions.")
 cost=Number(answer)
 }
 if(cost==="reaction"&&waiting(game.combat,ownTurnToken(game.combat,a)))return warn("No reactions until you return")
 const target=c.s?.item?.ammo??c.x?.parentItem??c.x
 const check=snapshotItem(a,target)
 const tx=pending={a,j,posted:false}
 refunds.delete(a)
 try{
 const result=await executeCard(c,event,index)
 const spell=refunds.get(a),restore=spell?undoSpell(a,spell):check?.()
 refunds.delete(a)
 if(a!==actor||journal(a)!==j)return result
 const rolled=attackCount()!==before.map
 const canceled=result===false||result===null||Array.isArray(result)&&!result.length
 const failedCast=c.e&&!c.can&&!c.x.atWill&&!c.x.parentItem&&!spell&&!tx.posted&&!result
 if(!restore&&!rolled&&!tx.posted&&(canceled||failedCast||c.s&&!result||target?.type==="consumable"&&!result||c.act?.use&&result===undefined))return result
 if(move){
 if(canceled||!result&&!rolled&&!tx.posted)return result
 delete j.nextMove
 pay(j,cost)
 remember(a,j,move.name,before,async()=>{
 if(j.nextMove||restore&&!await restore())return false
 j.nextMove=move.id;return true
 })
 try{await move.toMessage?.(event)}catch(e){fail(e)}
 ui.notifications.info(rule.hint)
 return result
 }
 const kind=moveKinds[c.slug??c.x?.system?.slug]
 const previous=j.ap
 pay(j,cost)
 if(kind&&j.ap>previous&&game.combat?.started){
 const state=movementState(j),old=structuredClone(state)
 state.credits.push(kind)
 state.travel=0
 remember(a,j,c.label,before,async()=>{
 if(restore&&!await restore())return false
 j.motion=old;return true
 })
 }else remember(a,j,c.label,before,restore,true)
 return result
 }finally{if(pending===tx)pending=null}
}
function refundButton(){
 if(!enabled("undo"))return ""
 const stack=journal(actor).stack,last=stack.at(-1)??refunds.get(actor)
 return last?btn("refund","↶ Undo","Undo "+last.label+" · "+stack.length,"on"):btn("refund","Undo","Nothing to undo").replace("<button ","<button disabled ")
}
async function refund(a){
 if(!a.isOwner||undoing.has(a))return
 undoing.add(a)
 try{
 const j=journal(a),last=j.stack.at(-1)
 if(!last){
 const r=refunds.get(a);refunds.delete(a)
 if(r)await undoSpell(a,r)()
 return
 }
 if(last.edit){
 const restored=await last.restore()
 const live=journal(a).stack,i=live.indexOf(last)
 if(i>=0)live.splice(i,1)
 if(!restored)return warn("Changed since this edit. Skipped Undo to protect newer changes.")
 if(actor===a){closeReader();if(tab==="level"&&taskKey&&!liveTask(a))openLevel(Math.min(level,a.level))}
 ui.notifications.info("Undone: "+last.label)
 return
 }
 if(JSON.stringify(counters(a))!==JSON.stringify(last.after)||last.restore&&!await last.restore()){
 j.stack.pop()
 return warn("Resource changed. Skipped this step to protect newer changes.")
 }
 if(journal(a)!==j||a!==actor)return
 j.stack.pop()
 if(last.entry)j.history=j.history.filter(h=>h!==last.entry)
 j.ap=last.before.ap;j.react=last.before.react
 if(last.after.map!==last.before.map)changeCount(myRecord(),last.before.map-last.after.map)
 displayCounters()
 ui.notifications.info("Undone: "+last.label)
 }finally{undoing.delete(a)}
}
async function use(c,event){
 if(c?.reference&&!isReaction(c.x,c.act))return showActionInfo(c)
 if(tab==="actions"&&c?.slug!=="strike")dismissActionCatalog()
 if(c?.kind==="macro")return c.x.execute({actor,token:globalThis.canvas?.ready?canvas.tokens?.controlled?.find(t=>t.actor===actor):undefined})
 if(c?.kind==="feat"&&moveSlug(c.x))return chooseMove(c.x)
 if(isStance(c?.x))return stanceAction(c.x)
 return tracked(c,event)
}
async function executeCard(c,event,index){
 if(!c||c.off)return warn(cardReason(c)||"No uses remaining")
 let x=c.x
 if(c.e){
 if(x.parentItem?.consume){refunds.delete(actor);return x.parentItem.consume()}
 return castTracked(actor,c)
 }
 if(c.s||c.unready)return rollStrike(c,event,index)
 if(waiting(game.combat,ownTurnToken(game.combat,actor))&&(c.x?.system?.actionType?.value==="reaction"||c.x?.system?.time?.value==="reaction"))return warn("No reactions until you return")
 if(c.slug==="delay"&&game.combat?.started)return requestTurn("delay")
 if(c.slug==="strike"){filter="strike";open("actions");return}
 if(c.act?.use)return c.act.use({actors:[actor],event})
 if(c.kind==="basic"||c.kind==="all"){
 let doc=x?._id?await game.packs.get("pf2e.actionspf2e")?.getDocument(x._id):x?.uuid?await fromUuid(x.uuid):null
 if(doc?.toMessage)return doc.toMessage(event)
 warn("Resolve this action manually");return false
 }
 if(["npc","familiar"].includes(actor.type)&&x.type==="action")return npcNative(actor,"use-action",event,{itemId:x.id})
 if(x.type==="consumable")return x.consume()
 return x?.toMessage?x.toMessage(event):false
}
async function inventoryDrop(e,data,at){
 const a=actor,profile=p,bagId=folder
 if(!a?.isOwner||!a.inventory?.add)return warn("You cannot edit this inventory.")
 if(!data.uuid)return warn("This item has no source UUID.")
 const item=await fromUuid(data.uuid)
 if(!item?.isOfType?.("physical")&&item?.type!=="kit")return warn("Drop a physical item here.")
 if(actor!==a||p!==profile||tab!=="bag")return
 if(item.actor&&item.actor.uuid!==a.uuid){
 // Preserve PF2e's native quantity, transfer and merchant purchase dialogs.
 if(typeof a.sheet?._onDropItem!=="function")return warn("Open the PF2e sheet to transfer between actors.")
 return a.sheet._onDropItem(e,data)
 }
 const slot=at.equip, destination=slot?"":at.k?.startsWith("folder:")?at.k.slice(7):bagId
 const container=destination?a.items.get(destination):null
 if(destination&&container?.type!=="backpack")return warn("This container is no longer available.")
 if(slot&&!fitsEquipment(item,slot))return warn("This item does not fit that slot.")
 let added
 if(item.actor){
 if(!slot&&destination===bagId&&e.target?.closest?.(".inventory .baggrid")){
 await returnToBag(item,e.target.closest("[data-stack-id]")?.dataset.stackId,at.pos);saveLocal();return
 }
 added=item
 if(!slot&&(added.system.containerId||"")!==destination&&added!==container)await a.stowOrUnstow(added,container)
 }else if(data.usiCart){
 const created=await game.modules.get(ID).api.acceptCartDrop({uuid:data.uuid,actor:a,container})
 added=created?.[0]
 }else{
 const source=item.toObject()
 if(container&&source.system.equipped)source.system.equipped.carryType="stowed"
 const created=await a.inventory.add([source],{stack:!slot,container})
 added=created?.[0]
 }
 if(!added||actor!==a||p!==profile||tab!=="bag")return
 items=Array.from(a.inventory.contents)
 if(slot)await changeEquipment(()=>equip(added,slot,at.magicPos))
 if(actor!==a||p!==profile||tab!=="bag"||folder!==bagId)return
 if(destination===bagId&&at.pos!==undefined&&/^\d+$/.test(at.pos)&&!query&&!bagCategory&&!browseStates.get("bag")){
 const map=bagmap(),from=Object.keys(map).find(i=>map[i]===added.id)
 if(from!==undefined&&from!==at.pos&&!map[at.pos])swap(map,from,at.pos)
 }
 if(!slot&&destination===bagId)selected="i:"+added.id
}

async function changeEquipment(fn){
 const a=actor,layout=p,hands={...p.hands},accessories={...p.accessories},rack=magicAssignments(a).slice()
 const read=x=>JSON.stringify([x.system.equipped,x.system.containerId??null])
 const old=new Map(a.inventory.contents.map(x=>[x.id,read(x)]))
 const {active,used}=investment(a)
 await fn()
 const lost=active.filter(i=>!a.items.get(i.id)?.isInvested).length
 if(lost)await a.setFlag(ID,"spentInvestments",used+lost)
 const changes=a.inventory.contents.filter(x=>old.has(x.id)&&read(x)!==old.get(x.id)).map(x=>[x.id,read(x)])
 const afterRack=magicAssignments(a),rackChanged=!sameData(rack,afterRack)
 const afterHands={...layout.hands},moved=!sameData(hands,afterHands)
 const afterSlots={...layout.accessories},arranged=!sameData(accessories,afterSlots)
 if(!changes.length&&!lost&&!rackChanged&&!moved&&!arranged)return
 pushEdit(a,"Equipment",async()=>{
 if(arranged&&(actor!==a||!sameData({...p.accessories},afterSlots)))return false
 if(moved&&(actor!==a||!sameData(p.hands,afterHands)))return false
 if(rackChanged&&!sameData(magicAssignments(a),afterRack))return false
 if(lost&&investment(a).used!==used+lost)return false
 if(!changes.every(([id,value])=>a.items.get(id)&&read(a.items.get(id))===value))return false
 const updates=changes.map(([id])=>{
 const [equipped,container]=JSON.parse(old.get(id))
 return {_id:id,"system.equipped":equipped,"system.containerId":container}
 })
 if(updates.some(x=>x["system.containerId"]&&!a.items.get(x["system.containerId"])))return false
 if(updates.length)await a.updateEmbeddedDocuments("Item",updates)
 if(lost)await a.setFlag(ID,"spentInvestments",used)
 if(rackChanged)await a.setFlag(ID,"magicSlots",rack)
 if(arranged&&actor===a){p.accessories=accessories;saveLocal()}
 if(moved&&actor===a){p.hands=hands;saveLocal()}
 return true
 })
}
async function prepareTracked(a,q,s,v){
 const j=journal(a),before=counters(a),rank=q.g.id,entry=q.e.id,index=s.j
 const read=()=>a.items.get(entry)?.system.slots["slot"+(rank==="cantrips"?0:rank)]?.prepared?.[index]
 const old=read()?.id??null
 const prepare=(e,spell)=>e.spells?.prepareSpell?e.spells.prepareSpell(spell,rank,index):e.prepareSpell(spell,rank,index)
 await prepare(q.e,v?a.items.get(v):null)
 const after=JSON.stringify(read())
 if((read()?.id??null)===old)return
 remember(a,j,"Spell preparation",before,async()=>{
 if(JSON.stringify(read())!==after||old&&!a.items.get(old))return false
 await prepare(a.items.get(entry),old?a.items.get(old):null)
 return (read()?.id??null)===old
 })
}
async function equip(x,k,position){
 if(!x||!items.includes(x))return
 if(k==="magic")return equipMagic(x,position)
 if(!actor?.isOwner||actor.items.get(x.id)!==x)return
 if(k==="armor"&&x.type!=="armor")return warn("Only armor fits here.")
 if(canArrange(x,k)&&!(forearmItem(x)&&["armL","armR"].includes(k)))return placeAccessory(x,k)
 if(["L","R","2","armL","armR"].includes(k))return equipGrip(x,k)
 if(k!=="away"){
 if(x.system.usage?.type!=="worn"&&x.type!=="armor")return warn("Choose a wearable item")
 const other=wornConflict(x)
 if(other)return warn("Remove "+other.name+" first.")
 if(k!=="wear"&&wornPlace(x)!==k)return warn("Wrong equipment type")
 }
 const prior=x.system.equipped?.carryType==="held"?equippedHands(undefined,forearmItem(x)):null
 const layout=p,a=actor
 if(x.isInvested&&k==="away")await a.toggleInvested(x.id)
 if(actor!==a||layout!==p)return
 if(x.system.containerId)await a.stowOrUnstow(x,null)
 if(actor!==a||layout!==p||a.items.get(x.id)!==x)return
 // PF2e ignores inSlot on unslotted wearables. A worn item without a location is always equipped.
 if(k==="away"&&x.system.usage?.type==="worn"&&!x.system.usage.where){
 await a.updateEmbeddedDocuments("Item",[{_id:x.id,"system.equipped":{...x.system.equipped,carryType:"stowed",handsHeld:0,inSlot:false}}])
 }else await a.changeCarryType(x,{carryType:"worn",handsHeld:0,inSlot:k!=="away"})
 if(actor!==a||p!==layout)return
 if(k==="away"){
 if(p.accessories?.[x.id]){delete p.accessories[x.id];saveLocal()}
 await clearMagicAssignment(a,x.id)
 }
 if(prior&&layout===p&&prior.left&&prior.right&&prior.left!==prior.right){
 if(prior.left===x)p.hands[prior.right.id]="R"
 if(prior.right===x)p.hands[prior.left.id]="L"
 saveLocal()
 }
}
// PF2e stores grip count on items. The side is a per-character HUD preference.
async function equipGrip(x,k){
 const a=actor,layout=p,arm=forearmItem(x)
 if(!arm&&k.startsWith("arm"))return warn("Choose a buckler or free-hand item.")
 const side=requiresBothHands(x)?"2":k==="2"&&arm?"L":k.slice(-1)
 const {left,right}=equippedHands(undefined,arm)
 const target=side==="L"?left:right,opposite=side==="L"?right:left
 const both=left&&left===right
 // Exchanging two held items is purely a side change. Never stow the other item.
 if(!both&&side!=="2"&&(left===x||right===x)){
 if(target===x)return
 if(target)layout.hands[target.id]=side==="L"?"R":"L"
 layout.hands[x.id]=side;saveLocal();return
 }
 if(both&&left===x&&side==="2")return
 const displaced=[...new Set(side==="2"?[left,right]:[target])].filter(y=>y&&y!==x)
 if(displaced.some(y=>y.isRaised||y.shield?.isRaised))return warn("Lower the raised shield before putting it away.")
 const count=side==="2"?2:1
 // Keep the entire exchange in a single document update, including unpacking.
 const updates=[...displaced,x].map(y=>{
 const draw=y===x,unslotted=y.system.usage?.type==="worn"&&!y.system.usage.where
 const eq={...y.system.equipped,carryType:draw?"held":unslotted?"stowed":"worn",handsHeld:draw?count:0}
 if(y.system.usage?.where)eq.inSlot=false
 if(y.isInvested&&(!draw||y.system.usage?.type==="worn"))eq.invested=false
 return {_id:y.id,"system.equipped":eq,...(draw&&y.system.containerId?{"system.containerId":null}:{})}
 })
 await a.updateEmbeddedDocuments("Item",updates)
 if(actor!==a||layout!==p)return
 if(a.items.get(x.id)?.system.equipped?.carryType!=="held"||displaced.some(y=>a.items.get(y.id)?.system.equipped?.carryType==="held"))return warn("PF2e could not change this grip.")
 if(side!=="2"&&!both&&opposite&&opposite!==x)layout.hands[opposite.id]=side==="L"?"R":"L"
 for(const y of displaced)delete layout.hands[y.id]
 layout.hands[x.id]=side;saveLocal()
}
async function command(k,event){
 if(k==="scale")return openSizes()
 if(reader&&reader.key===k&&!reader.closing){collapseReader();return}
 const diceControl=k==="popup:dice"||popup==="dice"&&/^(?:popup:close|diceView:|die:|lessDie:|bonus:|lastDice|clearDice|rollDice)/.test(k)
 if(reader&&!diceControl&&k!=="addSpell"&&!k.startsWith("addSpell:"))closeReader()
 let [op,...rest]=k.split(":"),v=rest.join(":"),c=cards[selected],x=c?.x,a=actor
 switch(op){
 case "popup":
 if(v==="close"||v===popup){popup="";break}
 if(tab&&v!=="dice")open("")
 popup=v
 break
 case "fam":return famCommand(a,rest,event)
 case "vehicle":return vehicleCommand(a,v,event)
 case "npc":return npcCommand(a,rest,event)
 case "diceView":chooseDiceView(v);break
 case "die":case "lessDie":if(+v>=4&&+v<=20)dice[v]=Math.min(999,Math.max(0,(dice[v]||0)+(op==="die"?1:-1)));break
 case "bonus":if(Number.isSafeInteger(bonus+Number(v)))bonus+=Number(v);break
 case "lastDice":{const last=p?.lastRoll;if(last){dice={...last.dice};bonus=last.bonus}break}
 case "clearDice":dice={};bonus=0;break
 case "rollDice":return rollDice()
 case "newMacro":return newMacro()
 case "placeCard":return putShortcut(targetSlot,v)
 case "cycle":{
 const count=(p.pages?.length||0)+1
 const pos=page()?p.pageIndex+1:0
 return pageCommand("showPage",(pos+Number(v)+count)%count-1)}
 case "technique":return chooseMove(a.items.get(v))
 case "traitMode":return toggleTrait(+v)
 case "showPage":case "addPage":case "deletePage":case "namePage":case "namePart":case "deletePart":case "partLess":case "partMore":case "addPart":return pageCommand(op,v)
 case "option":return setOption(+v)
 case "stance":case "dismiss":return stanceAction(a.items.get(v),op==="dismiss")
 case "bam":return bam()
 case "toggle":toggle();break
 case "macro":{
 const name="Ultimate Slop Interface · All Actions"
 const command='game.modules.get("'+ID+'")?.api?.actions()'
 const existing=game.macros.getName(name)||game.macros.getName("Dusk · All Actions")
 if(existing?.isOwner&&existing.command==='game.modules.get("'+LEGACY_ID+'")?.api?.actions()')await existing.update({name,command})
 else if(!game.macros.getName(name))await Macro.create({name,type:"script",img:macroIcon,command})
 ui.notifications.info("Macro available in the macro directory");break
 }
 case "tab":open(v);break
 case "settings":open("settings");break
 case "close":open("");break
 case "open":if(v==="gear")return open("bag");if(v==="spell")return open("book");if(v==="feat"){if(a.type==="familiar")return open("famLibrary");if(a.type==="npc")return open("character");open("level");openAdvancementTab("abilities");return}if(v==="macro")return open("macros");filter=v;open("actions");break
 case "createBook":return recordEdit(a,"Spellbook",()=>makeClassBook(a,v))
 case "addSpellbook":return addSpellbook(a,event)
 case "rank":ritualCatalog=null;entry=v;prepQuery="";open("book");break
 case "native":open("");return a.sheet.render({force:true})
 case "removeOwned":{
 const doc=a.items.get(v)
 if(tab!=="level"||!overviewTypes.has(doc?.type))return
 const n=level
 if(await removeItem(a,doc)&&sub!=="abilities")returnToAdvancement(a,n)
 return}
 case "removeFeat":{
 if(tab!=="level")return
 const id=rest.shift()
 return removeChosenFeat(a,a.items.get(id),rest.join(":"))
 }
 case "doc":{
 const doc=a.items.get(v)
 if(!doc)return
 if(tab==="level"||tab==="study")return readOption(doc.uuid,doc)
 return doc.sheet.render({force:true})
 }
 case "gearLess":case "gearMore":resizeSection("gear",op==="gearMore"?1:-1);break
 case "autoColumns":if(!p.locked){const part=v.startsWith("custom")&&page()?.parts[Number(v.slice(6))];if(part)delete part.fixed;else if(p.manualWidths)delete p.manualWidths[v]}break
 case "splitPage":splitPage(page());break
 case "size":resizeSection(rest[0],Number(rest[1]));break
 case "pinAction":return toggleAction(v)
 case "sortActions":
 if(p.locked)return warn("Unlock the HUD first")
 if(await askDusk("Group your actions by category? This replaces manual positions in Actions.")){
 p.pinnedActions.sort((a,b)=>actionOrder.indexOf(a)-actionOrder.indexOf(b));p.slots.basic=Object.fromEntries(Object.entries(p.slots.basic||{}).filter(([,key])=>key.startsWith("macro:")));host.querySelector('.cells[data-scroll="basic"]')?.scrollTo(0,0);open("")
 }
 break
 case "refund":return refund(a)
 case "use":return use(cards[v],event)
 case "attack":dismissActionCatalog();return tracked(c,event,+v)
 case "map":adjust("MAP stage",()=>changeCount(myRecord(),+v));break
 case "damage":case "crit":dismissActionCatalog();return c.s[op==="crit"?"critical":"damage"]({event})
 case "forget":{
 const [id,spellId]=rest
 const book=entries.find(x=>x.id===id),spell=a.items.get(spellId)
 if(!(tab==="level"&&sub==="abilities")&&(tab!=="book"||book!==(entries.find(x=>x.id===entry)||entries[0])))return
 if(!book||!canForget(book,spell))return
 if(!await removeItem(a,spell))return
 if(actor===a&&cards[selected]?.x?.id===spellId)selected=""
 break}
 case "clearPrep":{
 const id=rest.pop(),key=rest.join(":"),card=cards[key]
 if(tab!=="book"||!a.isOwner||!card?.fixed||card.x.id!==id||card.e!==(entries.find(x=>x.id===entry)||entries[0]))return
 const q=groups.find(g=>g.list.includes(card))
 const pos=q?.can?0:q?.g.id
 if(!q||card.e.system.slots["slot"+pos]?.prepared?.[card.j]?.id!==id)return
 await prepareTracked(a,q,card,"")
 if(actor===a)prep=selected=""
 break}
 case "dismissSpell":selected="";break
 case "grRank":if(tab==="book"){grRank=v;selected=prep=prepQuery="";const main=host.querySelector(".book-columns main");if(main)main.scrollTop=0}break
 case "dismissPrep":prep=prepQuery="";break
 case "prep":prep=prep===v&&!selected?"":v;prepQuery=query=selected="";break
 case "assign":{
 if(tab!=="book"||!a.isOwner)return
 const q=groups.find(g=>g.fixed&&g.e===(entries.find(x=>x.id===entry)||entries[0])&&g.list.some(z=>z.key===prep))
 if(!q||v&&!prepOptions(q.e,q).some(x=>x.id===v))return
 const target=q.list.find(z=>z.key===prep)
 if(target.x?.id!==v)await prepareTracked(a,q,target,v)
 if(actor===a&&tab==="book"){selected=v?target.key:"";prep=prepQuery=""}break}
 case "turn":{let t=game.combat.combatants.get(v)?.token?.object;if(t?.visible)canvas.animatePan(t.center);break}
 case "end":case "delay":case "resume":return requestTurn(op)
 case "ap":adjust("Action count",j=>j.ap=j.ap===+v?+v-1:+v);break
 case "reaction":if(!waiting(game.combat,ownTurnToken(game.combat,actor)))adjust("Reaction",j=>j.react=!j.react);else warn("No reactions until you return");break
 case "lock":p.locked=!p.locked;break
 case "rows":if(!p.locked)p.rows=Math.min(6,Math.max(1,p.rows+Number(v)));break
 case "hide":p.hide=p.hide.includes(v)?p.hide.filter(i=>i!==v):[...p.hide,v];break
 case "reset":if(await askDusk("Reset button positions on the HUD?")){delete p.manualWidths;delete p.placedSections;p.slots={};p.hiddenCards=[];p.pinnedActions=[...essentials];p.hide=["macro"];p.moves={};p.autoWidth=true;p.width={...initialWidths}}break
 case "pinGear":return pinGear(c)
 case "clearGear":selected="";break
 case "bagCategory":inspectedSocket=null;bagCategory=v;selected="";break
 case "folder":enterBag(v);break
 case "more":case "fewer":{
 const grid=host.querySelector(".inventory .baggrid")
 if(!grid?.parentElement.querySelector(".bag-rows"))return
 const count=grid.querySelectorAll(":scope > .slot").length,floor=Number(grid.dataset.floor)||9
 if(op==="more"){p.extra=count+36;revealBagRows=true}
 else if(count>floor){if(count-36<=floor)delete p.extra;else p.extra=count-36}
 break}
 case "prototype":return editPrototype(a)
 case "craft":bagCategory="craft";selected=query="";craftSelection="";break
 case "craftBack":bagCategory=selected=query="";break
 case "morningOpen":return campActivity(a,"daily",event)
 case "morning":return morningAction(a,rest)
 case "recipe":if(tab==="daily"){open("bag");bagCategory="craft";query=""}craftSelection=v;break
 case "make":return craftAction(a,rest,event)
 case "bagPeek":{const item=a.items.get(v);if(item){enterBag(item.system.containerId||"");selected="i:"+v}break}
 case "ritualPick":selected=v;break
 case "ritual":return ritualAction(a,rest,event)
 case "turnLog":return turnDialog(a)
 case "gift":case "dropGear":return moveDialog(a,a.items.get(v),op==="dropGear")
 case "fold":sheetFolded=!sheetFolded;refresh();return
 case "wallet":return walletDialog(a)
 case "bio":return bioDialog(a)
 case "loadSet":return useSet(a,+v,!!event?.shiftKey)
 case "clearSet":return clearWeaponSet(a,+v)
 case "investmentLimit":{
 if(!a.isOwner)return
 const input=await askDusk("Daily investment warning · 0 resets to the PF2e default",String(investment(a).max))
 if(input===null||actor!==a)return
 if(!/^\d+$/.test(input)||!Number.isSafeInteger(+input))return warn("Enter a whole number.")
 return a.setFlag(ID,"investmentLimit",+input)
 }
 case "shop":if(tab==="bag")return game.modules.get(ID).api.openShop(a,["npc","vehicle"].includes(a.type)?"":inventoryShopSlot());return
 case "runes":{
 const item=a.items.get(v)
 if(tab==="bag"&&items.includes(item)&&game.settings.get(ID,"runeBrowser"))return game.modules.get(ID).api.openRunes(item)
 return}
 case "sort":{
 let sort=p.sort||"type",val=i=>sort==="price"?i.price?.value?.copperValue:sort==="bulk"?i.bulk?.toLightUnits?.()??String(i.bulk):i[sort]
 let sorted=Object.values(bagmap()).map(id=>a.items.get(id)).sort((a,b)=>typeof val(a)==="number"&&typeof val(b)==="number"?val(a)-val(b):String(val(a)).localeCompare(String(val(b)),undefined,{numeric:true})||a.name.localeCompare(b.name))
 p.bags[folder]=Object.assign({},sorted.map(i=>i.id));break}
 case "hand":return changeEquipment(()=>equip(x,v))
 case "invest":return changeEquipment(()=>investGear(x))
 case "dailyInvest":return dailyInvest(a)
 case "findMagic":bagCategory="magic";selected=query="";browseStates.delete("bag");break
 case "magicItems":bagCategory=bagCategory==="magic"?"":"magic";selected=query="";browseStates.delete("bag");break
 case "roll":{
 const stat=a.getStatistic?.(v)||a.skills?.[v]||a.saves?.[v]||a[v]
 if(stat?.roll)return stat.roll({event})
 if(stat?.check?.roll)return stat.check.roll({event})
 return warn("This check is unavailable.")
 }
 case "pcLanguages":if(pcUnlocked()){pcEditor=null;openLevel(1);tab="level";return command("task:lang",event)}return
 case "pcImage":return choosePortrait(a,event)
 case "pcClearDead":return clearPCDead(a)
 case "pcCheck":return rollPCAttribute(a,v)
 case "sheetColor":return colorMenu(a)
 case "pcLock":if(tab==="character"&&a.isOwner){pcEditor=pcUnlocked()?null:a}break
 case "sheetSection":pcEditor=null;if(["skill","boost","abilities"].includes(v)){openAdvancementTab(v);level=a.level;tab="level";selected=query=prep=""}break
 case "pcShield":return (a.heldShield||a.items.get(a.system.attributes.shield?.itemId))?.sheet?.render({force:true})
 case "pcIwr":if(tab==="character"||a.type==="npc")return openProtectionEditor(a,v);return
 case "pcCamp":if(tab==="character")return campActivity(a,v,event);return
 case "pcRecovery":return rollPCRecovery(a,event)
 case "inspectPC":selected=selected==="pc:"+v?"":"pc:"+v;break
 case "hp":case "hero":case "temporary":return adjustSheetPoints(a,op,Number(v))
 case "abilitySort":abilitySort=abilitySort==="level"?"name":"level";break
 case "foldAbilities":if(foldedAbilities.has(v))foldedAbilities.delete(v);else foldedAbilities.add(v);break
 case "createBonus":{
 const custom=await askDusk("Feat name","",true)
 if(custom)return addBonusFeat(a,null,custom)
 break}
 case "browseBonus":openAdvancementTab("bonusBrowse");return command("load",event)
 case "editBonus":return editBonusFeat(a,a.items.get(v))
 case "sub":openAdvancementTab(v);if(["feat","archetype","ancestry","class","background"].includes(v)&&game.packs?.filter)return command("load",event);break
 case "skillPage":lorePage=Number(v);break
 case "inspectLevel":level=+v;taskKey="";break
 case "level":openLevel(+v);break
 case "attribute":case "manualMode":case "altBoosts":case "legacyBoost":return recordEdit(a,"Attributes",()=>editAttribute(a,op,v))
 case "loreAdd":case "loreEdit":case "loreDelete":return editLore(a,op,v)
 case "lowerSkill":{
 const current=a._source.system.skills?.[v]?.rank
 if(a.isOwner&&tab==="level"&&sub==="skill"&&Object.hasOwn(a.skills,v)&&current>0)await recordEdit(a,"Skill · "+v,()=>a.update({["system.skills."+v+".rank"]:current-1}),false)
 return}
 case "train":{
 const [id,key]=v.split(":")
 const t=outstanding(buildPlan(a),a).find(t=>t.skill&&t.id===id)
 if(!t)return
 await resolveTask(a,key,t)
 return}
 case "archUpgrade":case "task":{
 const slotId=op==="archUpgrade"?rest.slice(1).join(":"):v
 const t=(slotId==="lang"?buildPlan(a):outstanding(buildPlan(a),a)).find(t=>t.id===slotId&&(t.n===level||t.skill||(sub==="abilities"&&t.group&&t.slot)))
 if(!t)return
 abilityOrigin=sub==="abilities"?{actor:a,id:t.id,level,query,abilityGroup,folds:[...foldedAbilities]}:null
 resetTask();taskKey=t.id;level=t.n
 if(sub==="abilities"&&t.group?.id==="archetype")archetypePath=op==="archUpgrade"?rest[0]:"new"
 if(t.options||t.skill||t.language){sub=t.skill?"skill":t.options?"boost":"overview";return}
 sub=t.kind==="heritage"?"ancestry":t.kind||"feat"
 return command("load",event)}
 case "spellList":{
 const e=entries.find(x=>x.id===v)
 if(!canStudy(e))return
 resetTask();sub="feat";spellTarget=entry=v;studyAccess=studySchool=false
 if(tab==="book"){tab="study";level=a.level;prep=""}
 const plan=spellPlan(e)
 if(plan.needGift)setRanks(1,1);else setRanks()
 return command("load",event)}
 case "schoolInfo":{
 const e=entries.find(x=>x.id===spellTarget),school=e&&spellPlan(e).school
 if(school)return readOption(school.uuid,school)
 return}
 case "studyAccess":case "studySchool":case "studyRank":
 if(op==="studyRank")setRanks(+v,+v)
 if(op==="studyAccess")studyAccess=!studyAccess
 if(op==="studySchool")studySchool=!studySchool
 resetBrowsers();advPage=0;selected=query="";break
 case "addSpell":{
 const e=entries.find(x=>x.id===spellTarget)
 const uuid=v||selected
 if(!canStudy(e)||!a.isOwner||!catalog.some(i=>i.type==="spell"&&i.uuid===uuid))return
 const spell=await fromUuid(uuid)
 const rank=learnRank(spellPlan(e),spell)
 const valid=()=>a===actor&&entries.includes(e)&&spell&&spellPlan(e).allowed(spell,rank)
 if(!valid())return warn("Spell unavailable. Check the tradition, rank and known spells.")
 const added=await recordEdit(a,spell.name,()=>e.spells.addSpell(spell,e.isSpontaneous&&rank?{groupId:rank}:{}))
 if(added&&actor===a){
 ui.notifications.info("Learned "+spell.name)
 const next=spellPlan(entries.find(x=>x.id===e.id)??e)
 if(!next.available.length||((next.spontaneous||next.bookClass)&&next.left===0&&!next.needGift)){
 entry=e.id
 resetTask()
 open("book")
 }else if(tab==="study"||next.needGift&&!next.left){
 selected=""
 if(next.needGift&&!next.left){setRanks(1,1);const main=host.querySelector(".adv main");if(main)main.scrollTop=0}
 else if(next.bookClass&&studyRank===0&&!next.leftCan)setRanks(1,Math.max(1,next.top))
 }
 else returnToAdvancement(a,level)
 return true
 }
 return}




 case "language":return chooseLanguages(a,v)
 case "saveLanguages":return chooseLanguages(a)
 case "allocate":return resolveTask(a,v)
 case "take":return resolveTask(a,selected)
 case "raise":return changeLevel(a,a.level+1)
 case "freeArchetype":return toggleFA()
 case "unmet":includeUnmet=!includeUnmet;advPage=0;selected="";break
 case "allArch":archetypePath="";advPage=0;query="";break
 case "classArch":classArchetypes=!classArchetypes;includeUnmet=true;selected=query="";advPage=0;browseStates.delete("advance");break
 case "featOrder":featDirection*=-1;advPage=0;break
 case "featReset":includeUnmet=true;mountedFilters=null;browseStates.delete("advance");featMin=1;featMax=0;advPage=0;featDirection=1;selected="";break
 case "moreResults":advPage++;break
 case "apply":return changeLevel(a,level)
 case "load":{
 let key=sub,types=spellTarget?["spell"]:key==="ancestry"?["ancestry","heritage"]:["class","background"].includes(key)?[key]:["feat"]
 let packs=game.packs.filter(j=>j.documentName==="Item"&&j.visible!==false&&(j.index.some(i=>types.includes(i.type))||(spellTarget?/spell/i:/feat|class|ancestr|heritage|background/i).test(j.collection)))
 let results=await Promise.allSettled(packs.map(j=>j.getIndex({fields:["system.level.value","system.traits.value","system.category","system.prerequisites.value","system.slug","system.maxTakable","system.onlyLevel1","system.ancestry","system.traits.rarity","system.publication.title","system.source.value","system.traits.traditions","system.traditions","system.ritual","system.trainedSkills.value","system.actionType.value","system.actions.value","system.time.value",...((enabled("search")||enabled("topics"))&&["feat","spell"].includes(types[0])?["system.description.value","system.damage","system.area.type","system.defense.save.statistic","flags.babele.originalName"]:[])]})))
 if(key===sub&&a===actor){
 catalog=results.flatMap((r,n)=>Array.from(r.value?.contents||[]).filter(i=>types.includes(i.type)).map(i=>({...i,packTitle:packs[n].title||packs[n].metadata?.label,uuid:i.uuid||"Compendium."+packs[n].collection+".Item."+i._id}))).sort((a,b)=>a.name.localeCompare(b.name))
 catalogKey=key;advPage=0;selected=""
 if(results.some(r=>r.status==="rejected"))warn("Some compendiums could not be loaded.")
 }
 break}
 case "pick":return readOption(v)
 }
}

const overviewTypes=new Set(["class","ancestry","background","heritage","feat","action","deity"])
function removalImpact(pc,root){
 const all=Array.from(pc.items.contents??pc.items)
 const flags=x=>({...x?.flags?.system,...x?.flags?.pf2e})
 const parent=x=>flags(x).grantedBy?.id||x.grantedBy?.id
 const grants=x=>Object.values(flags(x).itemGrants||{})
 const affected=new Map(),notes=new Set(),queue=[root],seen=new Set()
 const add=(doc,reason)=>{
 if(!doc?.id||doc.id===root.id||!pc.items.get(doc.id))return
 if(!affected.has(doc.id))affected.set(doc.id,doc.name+" ("+doc.type+") · "+reason)
 if(!seen.has(doc.id))queue.push(doc)
 }
 while(queue.length){
 const x=queue.shift()
 if(seen.has(x.id))continue
 seen.add(x.id)
 for(const i of x.getLinkedItems?.()||[])add(i,"linked item")
 for(const i of all){
 if(i===x)continue
 if(parent(i)===x.id||grants(x).some(g=>g.id===i.id)||i.sourceId&&Object.values(x.system?.items||{}).some(g=>g?.uuid===i.sourceId)){
 add(i,"granted by "+x.name)
 }else if(i.system?.location===x.id||i.system?.location?.value===x.id||i.system?.containerId===x.id){
 add(i,"attached to "+x.name)
 }
 if(x.type==="spell"&&i.type==="spellcastingEntry"){
 for(const [rank,slot] of Object.entries(i.system.slots||{})){
 for(const [j,p] of Object.entries(slot.prepared||{}))if(p?.id===x.id)notes.add(i.name+" · "+rankName(Number(rank.slice(4)))+" · slot "+(+j+1)+" ("+x.name+")")
 }
 }
 }
 const owner=(parent(x)&&pc.items.get(parent(x)))||all.find(i=>grants(i).some(g=>g.id===x.id))
 if(owner&&!seen.has(owner.id)){
 const link=grants(owner).find(g=>g.id===x.id)
 if(link?.onDelete==="cascade"||flags(x).grantedBy?.onDelete==="cascade"&&link?.onDelete==null)add(owner,"grants "+x.name)
 else notes.add(owner.name+" · grants "+x.name+" (link may break or block removal)")
 }
 if(["class","ancestry","background","heritage"].includes(x.type)){
 for(const [field,pool] of [["boost",x.system?.boosts],["flaw",x.system?.flaws]]){
 for(const b of Object.values(pool||{}))if(b.selected)notes.add(x.name+" · "+field+" "+b.selected.toUpperCase())
 }
 if(x.system?.keyAbility?.selected)notes.add(x.name+" · key attribute "+x.system.keyAbility.selected.toUpperCase())
 }
 }
 const lines=[...affected.values(),...notes].sort()
 return lines.length?"Remove "+root.name+"?\n\nPF2e may also remove or unlink these entries and reset the listed choices:\n• "+lines.join("\n• "):""
}
async function removeItem(pc,doc){
 const valid=()=>pc===actor&&pc.isOwner&&doc?.id&&pc.items.get(doc.id)===doc
 if(!valid())return false
 const message=removalImpact(pc,doc)
 if(message&&!await askDusk(message))return false
 if(!valid()||message!==removalImpact(pc,doc)){warn("Linked items changed. Review the removal again.");return false}
 await recordEdit(pc,"Remove · "+doc.name,()=>pc.deleteEmbeddedDocuments("Item",[doc.id]))
 if(pc.items.get(doc.id)){warn("PF2e did not remove "+doc.name+". Check its granting item.");return false}
 return pc===actor
}

function featCard(doc,card,plan){
 if(!actor.isOwner||!doc?.id||actor.items.get(doc.id)!==doc||!overviewTypes.has(doc.type))return card
 const slot=removableFeat(actor,doc,plan)
 const key=slot?"removeFeat:"+doc.id+":"+(slot.id||""):"removeOwned:"+doc.id
 return '<div class="owned-feat">'+card+btn(key,"×","Remove "+doc.name,"feat-cross")+'</div>'
}
async function removeChosenFeat(pc,doc,expected){
 const slot=removableFeat(pc,doc)
 if(!slot||(slot.id||"")!==expected)return warn("This feat is no longer in that slot.")
 if(!await removeItem(pc,doc))return

 if(sub==="abilities")closeReader();else returnToAdvancement(pc,slot.n)
 refresh()
}
function removableFeat(pc,doc,plan){
 if(pc!==actor||!pc.isOwner||doc?.type!=="feat"||!doc.id||pc.items.get(doc.id)!==doc)return null
 if(doc.grantedBy||doc.flags?.pf2e?.grantedBy||doc.flags?.system?.grantedBy||doc.isFeature||doc.system?.category?.endsWith("feature"))return null
 const slot=(plan||buildPlan(pc)).find(t=>t.group&&t.doc?.id===doc.id)
 if(slot)return slot
 if(isBonusFeat(doc,plan||buildPlan(pc)))return {n:level}
 return null
}
let reader=null
function collapseReader(){closeReader()}













function closeReader(){
 if(!reader)return
 const {panel,previous,active}=reader
 active?.classList.remove("reading-now")
 active?.removeAttribute("aria-expanded")




 reader=null
 if(previous&&panel.isConnected){panel.replaceWith(previous);mountJournal()}
 syncRailButton()
}
function mountReader(){
 if(!reader)return
 if(!reader.valid()){closeReader();return}
 if(reader.action){
 const rail=host.querySelector('.windowD > [data-filter-rail="basic"]')
 if(!rail)return
 reader.active=[...host.querySelectorAll(".dusk-actions [data-card]")].find(el=>el.dataset.card===reader.key)
 reader.active?.classList.add("reading-now")
 reader.active?.setAttribute("aria-expanded","true")
 reader.previous=rail
 rail.replaceWith(reader.panel)
 return
 }
 const previous=host.querySelector(".adv > :last-child")
 if(!previous||previous===reader.panel)return
 reader.active=[...host.querySelectorAll(".adv [data-k]")].find(b=>b.dataset.k===reader.key)
 reader.active?.classList.add("reading-now")
 reader.active?.setAttribute("aria-expanded","true")












 reader.previous=previous
 previous.replaceWith(reader.panel)
 syncRailButton()
}
async function readOption(uuid,provided){
 const item=provided||catalog.find(i=>i.uuid===uuid)
 const pc=actor,source=catalog,book=spellTarget,bounds=[rankLow,rankHigh,studyRank].join()
 const caster=book&&entries.find(e=>e.id===book),rank=caster?learnRank(spellPlan(caster),item):studyRank
 const valid=()=>pc===actor&&source===catalog&&bounds===[rankLow,rankHigh,studyRank].join()&&book===spellTarget
 if(!item)return
 closeReader()
 const dialog=document.createElement("aside")
 const inline=false
 dialog.className="dusk-reading"+(inline?" inline-feature":"")
 dialog.setAttribute("aria-label",item.name)
 dialog.innerHTML='<header><strong>'+esc(item.name)+'</strong><button type="button" aria-label="Close">×</button></header><section data-scroll="reading-'+esc(uuid)+'">Loading...</section>'
 const body=dialog.querySelector("section")
 const close=()=>{if(reader?.panel===dialog)closeReader()}
 dialog.querySelector("button").onclick=()=>{if(reader?.panel===dialog)collapseReader()}
 dialog.onclick=e=>e.stopPropagation()
 reader={panel:dialog,valid,inline,key:provided?"doc:"+provided.id:"pick:"+uuid}
 mountReader()
 try{
 const doc=provided||await fromUuid(uuid)
 if(!doc)throw Error()
 if(reader?.panel!==dialog)return
 const req=(doc.system?.prerequisites?.value||[]).map(r=>r.value).filter(Boolean)
 dialog.dataset.rarity=itemRarity(doc)
 const traits=traitList(doc.system?.traits?.value)
 const asBonus=sub==="bonusBrowse"&&!provided
 const featChoice=!provided&&!asBonus&&item.type==="feat"
 const slots=featChoice&&(!liveTask(pc))?upgradeSlots(pc,item,buildPlan(pc),featAccess(pc)):null
 const task=provided||asBonus?null:slots?slots[0]:liveTask(pc)||outstanding(buildPlan(pc),pc).find(t=>t.kind===item.type&&allowedItem(t,item))
 const status=featChoice?featStatus(pc,doc,task):null
 body.innerHTML='<div class="usi-feat-reasons">'+reasonHTML(status)+'</div>'+(traits.length||rarityTag(doc)?'<div class="dusk-traits">'+rarityTag(doc)+traits.map(t=>'<span>'+esc(ruleName(t))+'</span>').join("")+'</div>':"")+(req.length?'<p><b>Requires</b> '+esc(readableText(req.join(", ")))+'</p>':"")+descriptionHTML(doc)
 enrichRolls(body)
 if(provided&&sub==="abilities"&&pc.isOwner&&actionableAbility(doc)){
 const run=document.createElement("button")
 run.type="button";run.className="choose-option ability-use"
 const available=()=>pc.items.get(doc.id)
 const sync=()=>{
 const x=available()
 run.disabled=!x||x.suppressed||x.system.frequency?.value===0
 run.textContent=run.disabled?"Unavailable":"Use"
 }
 sync()
 run.onclick=async event=>{
 if(busy||run.disabled||!valid()||reader?.panel!==dialog)return
 const x=available()
 if(!x||!actionableAbility(x))return close()
 busy=true;run.disabled=true;host.classList.add("native-choice")
 try{await use(abilityCard(x),event)}
 catch(err){fail(err)}
 finally{host.classList.remove("native-choice");busy=false;sync();refresh()}
 }
 dialog.append(run)
 }
 const removable=provided&&removableFeat(pc,doc)
 if(removable){
 const remove=document.createElement("button")
 remove.type="button";remove.className="choose-option remove-feat"
 remove.textContent="Remove feat"
 remove.onclick=async()=>{
 if(busy)return
 busy=true;remove.disabled=true
 try{
 await removeChosenFeat(pc,doc,removable.id||"")
 }catch(err){fail(err)}
 finally{busy=false;remove.disabled=false}
 }
 dialog.append(remove)
 }
 let slotSelect
 if(slots){
 if(slots.length){
 slotSelect=document.createElement("select")
 slotSelect.setAttribute("aria-label","Use feat slot")
 for(const t of slots)slotSelect.add(new Option(t.title+" · Lv. "+t.n,t.id))
 body.prepend(slotSelect)
 }else body.insertAdjacentHTML("afterbegin",'<p class="upgrade-note">No matching free slot · '+esc(ruleName(item.system.category))+' feat · Lv. '+featLevel(item)+'+</p>')
 }
 const noSlot=featChoice&&slots?.length===0&&status?.missing.length&&pc.type==="character"
 if(!provided&&valid()&&pc.isOwner&&(!slots||slots.length||noSlot)){
 const spell=book&&item.type==="spell"
 const take=task&&allowedItem(task,item,!!task.group)
 const action=document.createElement("button")
 action.type="button";action.className="choose-option"
 action.textContent=slots?"Take upgrade":asBonus?"Add bonus feat":spell?(rank===1&&spellID(doc)===bardGift(entries.find(e=>e.id===spellTarget))?.slug?"Learn required muse spell":"Learn · "+rankName(rank)):take?"Choose "+task.title:"Choose on sheet"
 if(featChoice){
 const normal=action.textContent
 const updateWarning=()=>{
 const slot=slotSelect?slots[slotSelect.selectedIndex]:task
 const check=featStatus(pc,doc,slot)
 const unmet=check.missing.length>0
 body.querySelector(".usi-feat-reasons").innerHTML=reasonHTML(check)
 action.textContent=noSlot?"Take as bonus feat":unmet&&take?"Take anyway":normal
 action.classList.toggle("usi-take-anyway",unmet)
 }
 if(slotSelect)slotSelect.onchange=updateWarning
 updateWarning()
 }
 action.onclick=async()=>{
 if(busy||!valid()){if(!valid())close();return}
 busy=true;action.disabled=true
 const begin=()=>{close();host.classList.add("native-choice")}
 try{
 if(asBonus){begin();await addBonusFeat(pc,doc)}
 else if(spell){if(await command("addSpell:"+uuid))close()}
 else if(noSlot){
 if(await confirmUnmet(doc,null,featStatus(pc,doc,null).missing)&&valid()&&reader?.panel===dialog&&pc.isOwner){
 begin();if(await addBonusFeat(pc,doc,null,true)&&pc===actor)openAdvancementTab("abilities")
 }
 }
 else if(take)await resolveTask(pc,uuid,slots?slots[slotSelect.selectedIndex]:task,begin,()=>valid()&&reader?.panel===dialog)
 else{begin();open("");await pc.sheet.render({force:true});await doc.sheet.render({force:true})}
 }catch(err){fail(err)}
 finally{
 busy=false;action.disabled=false;host.classList.remove("native-choice")
 if(reader?.panel!==dialog)refresh()
 }
 }
 dialog.append(action)
 }
 revealDescription(dialog)
 const linked=doc.system?.selfEffect?.uuid
 if(linked){
 const effect=await fromUuid(linked).catch(()=>null)
 if(reader?.panel===dialog&&effect?.type==="effect"){
 const summary=effectSummary(effect)
 if(summary)body.querySelector(".dusk-copy").insertAdjacentHTML("afterbegin",'<div class="dusk-traits"><span>While active · '+esc(effect.name)+'</span></div>'+summary)
 }
 }
 }catch{body.textContent="Could not load this description."}
}

let tipTimer=0,tipTarget=null
function clearTip(){
 clearTimeout(tipTimer)
 tipTimer=0;tipTarget=null;hover=null
 if(tip)tip.hidden=true
}
function priceLabel(c){
 if(c.kind==="macro")return "Cost · Defined by macro"
 const sys=c.x?.system||{}
 if(c.unready)return "Equipment · Not ready"
 if(c.kind==="gear"&&c.x?.type!=="consumable")return "Show item · 0 actions"
 const time=String(sys.time?.value??"").trim()
 if(/minute|hour|day|round|\u043c\u0438\u043d\u0443\u0442|\u0447\u0430\u0441|\u0434\u0435\u043d\u044c|\u0440\u0430\u0443\u043d\u0434/i.test(time))return "Time · "+time
 if((c.slug??sys.slug)==="treat-wounds")return "Time · 10 minutes"
 const move=c.s?queuedMove(actor):c.kind==="feat"?c.x:null
 const cost=(move&&techniques[moveSlug(move)]?.cost)??price(c)
 if(cost==="reaction")return "Cost · Reaction"
 if(cost===0)return sys.actionType?.value==="passive"?"Passive · 0 actions":"Free · 0 actions"
 if(typeof cost==="string")return "Cost · "+cost.replace(/\s*actions?$/i,"")+" actions"
 return "Cost · "+cost+(cost===1?" action":" actions")
}
function showTip(el){
 if(document.querySelector(".usi-compare"))return clearTip()
 if(el!==tipTarget||!el.isConnected||host.hidden||drag||!host.contains(el))return clearTip()
 const c=cards[el.dataset.card??el.querySelector("[data-card]")?.dataset.card]
 hover=c
 const extra=c?.x?effectSummary(c.x,c,true):""
 const summary=c?.x?brief(c.x):""
 const trim=(text,n)=>text.length>n?text.slice(0,n-1).trimEnd()+"…":text
 const text=el.dataset.equip?gearHint(el):c?[c.label,el.closest(".inventory")?[el.dataset.equipped,el.dataset.pinned?"On HUD":"", c.x?.type==="backpack"?"Double-click to open · Right-click inside to return":"Click to inspect · Drag to equip or pin"].filter(Boolean).join(" · "):priceLabel(c),strikeTip(c),c.rank?"Rank "+c.rank:"",cardReason(c),ammoInfo(c.x)?.text,rangeHint(c),c.kind==="gear"?"Shift · Compare equipment":"",trim(extra||summary,100)].filter(Boolean).join("\n"):el.dataset.tip||el.textContent
 if(!text)return clearTip()
 tip.textContent=text+(el.dataset.k==="turnLog"?"\n"+turnLines(actor).slice(-6).join("\n"):"")
 if(c?.kind==="gear"){
  const value=itemValueHTML(c.x)
  if(value)tip.insertAdjacentHTML("beforeend",'<div class="gear-meta">'+value+'</div>')
 }
 if(c?.x){
 const detail=shopTags(c.x,traitList(c.x.system?.traits?.value).slice(0,6).map(ruleName),c.kind!=="gear")
 if(detail)tip.insertAdjacentHTML("beforeend",detail)
 }
 tip.hidden=false
 const r=el.getBoundingClientRect()
 const x=r.left+(r.width-tip.getBoundingClientRect().width)/2
 tip.style.left=Math.max(5,Math.min(innerWidth-tip.getBoundingClientRect().width-5,x))+"px"
 const y=r.top-tip.getBoundingClientRect().height-6
 tip.style.top=Math.max(5,Math.min(innerHeight-tip.getBoundingClientRect().height-5,y>=5?y:r.bottom+6))+"px"
}
function queueTip(e){
 if(!enabled("tips"))return
 const el=e.target.closest(".gear-socket,[data-equip=magic]")||e.target.closest("[data-card],[data-tip]")
 if(!el||drag||e.target.closest('.hud-popup[data-popup="dice"] .dice-list'))return clearTip()
 if(el===tipTarget)return
 clearTip();tipTarget=el
 const quick=el.matches(".pc-sheet .pc-value, .pc-sheet .pc-roll, .pc-sheet .pc-speed, .usi-check")
 tipTimer=setTimeout(()=>showTip(el),quick?150:el.dataset.equip?320:1000)
}
function dropOffHud(e){
 if(!drag?.from||drag.uuid!==actor?.uuid||p?.locked||!drag.shortcut)return
 const target=e.target
 if(target!==document.body&&target!==document.documentElement&&!target.matches?.("#board,#canvas,#interface,#dusk-root,#ui-bottom,#ui-middle"))return
 const dock=host.querySelector(".dock")?.getBoundingClientRect()
 if(dock&&e.clientX>=dock.left&&e.clientX<=dock.right&&e.clientY>=dock.top&&e.clientY<=dock.bottom)return
 e.preventDefault();e.stopPropagation()
 if(e.type!=="drop")return
 const d=drag;drag=null;host.classList.remove("placing")
 const before=layoutState()
 clearShortcut(d.from,d.key)
 if(layoutState()!==before){saveEdit(before);refresh()}
}
// The HUD is a persistent DOM overlay, not a framed ApplicationV2.
// Only user interaction and explicit opens may raise it, never a data refresh.
function raiseInterface(){
 if(!host||host.hidden||host.classList.contains("native-choice"))return
 const App=globalThis.foundry?.applications?.api?.ApplicationV2
 if(!Number.isFinite(App?._maxZ))return
 const previous=Number(host.style.getPropertyValue("--usi-window-z"))
 if(previous===App._maxZ&&previous>0)return
 const z=String(++App._maxZ)
 // Foundry v14 skips bringToFront for the previously active app while
 // ui.activeWindow still refers to it. Let its next click raise it normally.
 if(typeof ui!=="undefined"&&ui?.activeWindow)ui.activeWindow=null
 for(const el of [host,tip,picker])el?.style.setProperty("--usi-window-z",z)
}
function releaseInterface(){
 for(const el of [host,tip,picker])el?.style.removeProperty("--usi-window-z")
}

function bind(){
 bindInsights()
 host.addEventListener("pointerdown",raiseInterface,true)
 window.addEventListener("dragover",dropOffHud,true)
 window.addEventListener("drop",dropOffHud,true)
 bindPCFields()
 host.addEventListener("error",ev=>{
 let el=ev.target,card=cards[el.closest?.("[data-card]")?.dataset.card]
 if(el.tagName==="IMG"&&el.closest(".ability-row")){el.outerHTML=glyph("star");return}
 if(el.tagName==="IMG"&&el.closest(".prep-pick,.fixed-slots,.gr-card,.gr-cover,.usi-rituals")){el.outerHTML=glyph("book");return}
 if(el.tagName==="IMG"&&!card?.icon){el.outerHTML=glyph(el.closest(".bag-profile,.pc-portrait,.hero-face,.adv-id")?"user":"bag");return}
 if(el.tagName==="IMG"&&card?.icon){
 let label=document.createElement("b");label.textContent=card.label.slice(0,2);el.replaceWith(label)
 }
 },true)
 host.addEventListener("wheel",e=>{
 const cells=e.target.closest(".cells"),strip=e.target.closest(".dock main,.action-shelf .spell-meters")
 if(!strip||strip.scrollWidth<=strip.clientWidth)return
 if(cells&&!e.shiftKey&&!e.deltaX&&cells.scrollHeight>cells.clientHeight)return
 e.preventDefault()
 const delta=e.deltaX||e.deltaY
 strip.scrollLeft+=delta*(e.deltaMode===1?18:e.deltaMode===2?strip.clientWidth:1)
 if(strip.scrollLeft<2)strip.scrollLeft=0
 },{passive:false})
 host.onclick=async ev=>{
 const socket=ev.target.closest(".inventory .gear-socket")
 if(socket&&!busy){selectEquipment(socket);refresh();return}
 let el=ev.target.closest("button");if(!el||el.disabled)return
 const action=el.dataset.k||""
 if(action.startsWith("gm:")){
 if(!game.user.isGM)return
 const tool=action.slice(3)
 clearTip()
 if(tool==="menu"||tool==="close"){
 if(tab)open("")
 popup=tool==="menu"&&popup!=="gm"?"gm":""
 refresh();return
 }
 try{await game.modules.get(ID).api.gm(tool)}catch(e){fail(e)}
 return
 }
 if(action==="close"||action.startsWith("tab:")){
 clearTip();open(action==="close"?"":action.slice(4));return
 }
 if(el.dataset.track)return handleLifeTrack(ev,el)
 if(el.closest(".pc-sheet,.nc-sheet")&&/^(roll|pcCheck):/.test(action))return enabled("checks")&&runPCCheck(action,ev).catch(fail)
 if(busy)return
 if(tab==="character"&&(action==="refund"||action==="pcLock"||action==="pcClearDead"||action.startsWith("hero:")))await pcPending
 if(el.dataset.card&&el.closest(".dusk-actions"))return showActionInfo(cards[el.dataset.card],true).catch(fail)
 if(el.dataset.k?.startsWith("toggleRail:")){
 clearTip();filtersCollapsed=reader?false:!filtersCollapsed
 closeReader();syncRailButton();return
 }
 if(el.dataset.k?.startsWith("filters:")){clearTip();return showFilters(el.dataset.k.slice(8))}
 if(el.dataset.k?.startsWith("clearFilters:"))return commitFilters(el.dataset.k.slice(13),null)
 if((tab==="level"||tab==="study")&&el.dataset.k?.startsWith("doc:")){clearTip();return command(el.dataset.k,ev)}
 if(el.dataset.k?.startsWith("pick:")){clearTip();return command(el.dataset.k,ev)}
 clearTip()
 const original=p,before=p&&layoutState()
 const dialog=tab==="level"&&["take","apply","raise","addSpell","allocate"].includes(el.dataset.k?.split(":")[0])
 busy=true
 if(dialog)host.classList.add("native-choice")
 try{
 if(placingMacro&&el.dataset.place)placeMacro(el.dataset.place,placingMacro)
 else if(el.dataset.k)await command(el.dataset.k,ev)
 else if(!el.dataset.card&&el.dataset.place&&!p.locked){
 if(tab)open("");targetSlot=el.dataset.place;popup="pick"
 }
 else if(el.dataset.card){
 let key=el.dataset.card,c=cards[key]
 if(c?.kind==="macro"&&el.closest(".macro-grid")){if(p.locked)return warn("Unlock the HUD first.");open("");placingMacro=key}
 else if(el.closest(".dock"))await use(c,ev)
 else {if(tab==="bag")inspectedSocket=null;selected=key;prep=""}
 }
 }catch(e){fail(e)}finally{if(dialog)host.classList.remove("native-choice");busy=false;if(original===p&&p&&layoutState()!==before&&el.dataset.k!=="refund")saveEdit(before);refresh()}
 }
 host.ondblclick=e=>{
 const tile=e.target.closest(".inventory .baggrid [data-card]")
 const item=tile&&cards[tile.dataset.card]?.x
 if(item?.type!=="backpack"||!enabled("bag"))return
 e.preventDefault();e.stopPropagation();enterBag(item.id);refresh()
 }
 host.oncontextmenu=e=>{
 if(tab==="bag"&&folder&&e.target.closest(".inventory .pack")&&!e.target.closest("input,textarea,select")){
 e.preventDefault();e.stopPropagation();enterBag("");refresh();return
 }
 const preset=e.target.closest(".usi-sets button[data-k]")
 if(preset){
 e.preventDefault();e.stopPropagation();clearTip()
 if(busy||!actor?.isOwner)return
 busy=true
 return clearWeaponSet(actor,Number(preset.dataset.k.split(":")[1])).catch(fail).finally(()=>{busy=false;refresh()})
 }
 const socket=e.target.closest(".inventory .gear-socket")||e.target.closest('.inventory .invest-grid [data-card][data-equip="magic"]')
 if(socket){
 e.preventDefault();e.stopPropagation();return putAwayEquipment(socket)
 }
 const track=e.target.closest("button[data-track]")
 if(track){e.preventDefault();e.stopPropagation();return handleLifeTrack(e,track,true)}
 const die=e.target.closest('.dice-list [data-k^="die:"]')
 if(die){e.preventDefault();e.stopPropagation();if(!busy){command("lessDie:"+die.dataset.k.split(":")[1]).catch(fail);tip.hidden=true;refresh()}return}
 let b=e.target.closest("[data-card]");if(!b)return
 e.preventDefault();let k=b.dataset.card,c=cards[k]
 if(c?.x?.type==="backpack"&&b.closest(".inventory,.dock")&&enabled("bag")){
 if(tab!=="bag")open("bag")
 e.stopPropagation()
 enterBag(c.x.id)
 refresh()
 return
 }
 if(c&&b.closest(".dusk-actions")){e.stopPropagation();showActionInfo(c).catch(fail);return}
 if(e.shiftKey&&b.dataset.place&&!p.locked){
 const old=layoutState();clearShortcut(b.dataset.place,k)
 saveEdit(old);refresh();return
 }
 if(c.kind==="macro"){if(tab)open("");c.x.sheet.render({force:true});return}
 if(b.closest(".dock,.macro-grid")){e.stopPropagation();showActionInfo(c).catch(fail);return}
 if(c.kind==="gear")open("bag",k)
 else if(c.e){entry=c.e.id;open("book",k)}
 else {filter=c.kind;open("actions",k)}
 }
 host.oninput=e=>{
 const field=e.target
 if(field.dataset.famSearch!==undefined){famSearch=field.value;famFilter();return}
 if(field.dataset.prepSearch!==undefined){prepQuery=field.value;filterPreparation();host.querySelector(".prep-list").scrollTop=0;return}
 if(field.dataset.featRange){rangeInput(field);return}
 if(field.hasAttribute("data-find-shortcut")){
 for(const b of host.querySelectorAll(".dusk-palette button"))b.hidden=!b.textContent.toLowerCase().includes(field.value.toLowerCase())
 return
 }
 if(field.dataset.die!==undefined){
 const n=Math.trunc(Number(field.value)||0)
 if(field.dataset.die==="bonus")bonus=Number.isSafeInteger(n)?n:0
 else dice[field.dataset.die]=Math.max(0,Math.min(999,n))
 field.closest(".usi-poly-cell")?.classList.toggle("chosen",n>0)
 host.querySelector(".hud-popup output").textContent=formula()||(/^ru/i.test(game.i18n.lang)?"Выберите кости":"Choose dice")
 return
 }
 if(!field.hasAttribute("data-search"))return
 closeReader()
 if(tab==="level"||tab==="study"){advPage=0;const main=host.querySelector(".adv main");if(main)main.scrollTop=0}
 if(sub==="abilities")foldedAbilities.clear()
 if(tab==="book"){prep=prepQuery=selected=""}
 query=field.value
 clearTip()
 refreshSearch(field)
 if(tab==="book"||bagCategory==="craft"){enrichRolls(host);mountJournal()}
 }
 host.onchange=async e=>{
 let d=e.target.dataset
 if(actor?.type==="familiar"&&(d.famMaster!==undefined||d.famAttribute!==undefined)){
 const a=actor,changing=d.famMaster!==undefined
 const m=changing?game.actors.get(e.target.value):a.master
 const key=changing?(m?.system.details?.keyability?.value||a.system.master.ability):e.target.value
 try{await setFamiliarMaster(a,m?.id||null,key)}catch(err){fail(err)}finally{e.target.value=changing?a.system.master.id||"":a.system.master.ability||"";refresh()}
 return
 }
 if(d.npcInit!==undefined&&actor?.type==="npc"&&actor.isOwner){
 const value=e.target.value
 if(value==="perception"||Object.hasOwn(actor.system.skills||{},value))await actor.update({"system.initiative.statistic":value}).catch(fail)
 return refresh()
 }
 if(d.morning!==undefined&&tab==="daily"&&actor?.isOwner){
 const draft=morningDrafts.get(actor)??{}
 draft[d.morning]=e.target.value;morningDrafts.set(actor,draft);return
 }
 if(d.dailyFormula!==undefined&&e.target.value){
 const a=actor
 try{await craftAction(a,["choose",d.dailyFormula],e)}catch(error){fail(error)}finally{refresh()}
 return
 }
 if(d.skillLevel!==undefined&&sub==="skill"){const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=20){await command("inspectLevel:"+n);refresh()}return}
 if(d.abilityGroup!==undefined&&sub==="abilities"){closeReader();abilityGroup=e.target.value;foldedAbilities.clear();host.querySelector(".adv main").scrollTop=0;refresh();return}
 if(d.bookEntry!==undefined){
 const id=e.target.value
 if(!busy&&tab==="book"&&entries.some(x=>x.id===id))await command("rank:"+id)
 return
 }
 if(d.featRange){rangeInput(e.target);refresh();return}
 if(d.option!==undefined){setOption(+d.option,e.target.value).catch(fail).finally(refresh);return}
 if(d.extraDie!==undefined&&e.target.value){let k=e.target.value;dice[k]=Math.min(999,(dice[k]||0)+1)}
 if(d.die!==undefined){e.target.value=d.die==="bonus"?bonus:dice[d.die];return}
 if(d.sort!==undefined){p.sort=e.target.value;save()}
 if(d.skill||d.lore||d.ability){
 const a=actor,n=Number(e.target.value)
 try{
 if(!a?.isOwner||!Number.isInteger(n)||e.target.value==="")return
 if(d.ability&&attributes.includes(d.ability)&&a.system.build?.attributes?.manual)await recordEdit(a,"Attribute · "+d.ability,()=>a.update({["system.abilities."+d.ability+".mod"]:Math.max(-5,Math.min(10,n))}),false)
 else if(n>=0&&n<=4){
 const doc=d.lore?a.items.get(d.lore):null
 if(doc?.type==="lore")await recordEdit(a,doc.name,()=>doc.update({"system.proficient.value":n}))
 else if(d.skill&&Object.hasOwn(a.skills,d.skill)){
 await recordEdit(a,"Skill · "+d.skill,()=>a.update({["system.skills."+d.skill+".rank"]:n}),false)
 if(a.skills[d.skill].rank!==n)warn("PF2e features set a different proficiency rank.")
 }
 }
 }catch(err){fail(err)}finally{refresh()}
 return
 }
 refresh()
 }
 host.onpointerdown=e=>{
 if(e.target.closest(".windowD>nav")&&!e.target.closest("button,input,select"))return moveWindow(e,e.target.closest(".windowD"),sheetOffset)
 const track=e.target.closest(".level-track");if(track)return dragRange(e,track)
 let g=e.target.closest("[data-grip]");if(!g||p.locked||e.button!==0)return
 const q=page()
 if(q){
 const i=Number(g.dataset.grip),left=q.parts[i],right=q.parts[i+1]
 if(!left||!right)return
 const section=g.previousElementSibling,cell=section.querySelector(".slot")
 const pitch=(cell.offsetWidth+parseFloat(getComputedStyle(cell.parentElement).columnGap))*section.getBoundingClientRect().width/section.offsetWidth
 if(!(pitch>0))return
 e.preventDefault()
 const before=layoutState(),state=p,start=e.clientX,w=left.width,z=right.width
 const fixed=[left.fixed,right.fixed]
 const move=ev=>{
 if(state!==p||q!==page()||p.locked||q.parts[i]!==left||q.parts[i+1]!==right)return
 const dx=Math.max(1-w,Math.min(z-1,Math.round((ev.clientX-start)/pitch)))
 if(left.width===w+dx)return
 left.width=w+dx;right.width=z-dx
 left.fixed=dx?true:fixed[0];right.fixed=dx?true:fixed[1]
 const grids=g.closest(".grids")
 if(grids?.isConnected)reconcile(grids,customFragment())
 }
 function customFragment(){
 const temp=document.createElement("template")
 temp.innerHTML=customGrid(q)
 return temp.content
 }
 const finish=()=>{
 window.removeEventListener("pointermove",move)
 for(const type of ["pointerup","pointercancel","blur"])window.removeEventListener(type,finish)
 if(state===p&&q===page()&&w!==left.width)saveEdit(before)
 refresh()
 }
 window.addEventListener("pointermove",move)
 for(const type of ["pointerup","pointercancel","blur"])window.addEventListener(type,finish)
 return
 }
 let i=+g.dataset.grip,a=sections[i],b=sections[i+1],start=e.clientX,w=p.width[a],z=p.width[b],first=g.previousElementSibling.querySelector(".slot"),second=first.nextElementSibling,size=w>1&&second?second.getBoundingClientRect().left-first.getBoundingClientRect().left:first.getBoundingClientRect().width+2*(parseFloat(host.style.getPropertyValue("--usi-hud"))||1.125)
 e.preventDefault()
 const state=p,old=layoutState()
 let move=ev=>{
 if(state!==p||p.locked)return
 let dx=Math.max(1-w,Math.min(b?z-1:Math.max(32,w)-w,Math.round((ev.clientX-start)/size)))
 if(p.width[a]===w+dx)return
 p.autoWidth=false;p.width[a]=w+dx
 if(b)p.width[b]=z-dx
 else if(dx>0)revealGear=true
 p.manualWidths??={};p.manualWidths[a]=p.width[a];if(b)p.manualWidths[b]=p.width[b]
 refresh()
 }
 window.addEventListener("pointermove",move)
 const finish=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",finish);window.removeEventListener("pointercancel",finish);if(state===p)saveEdit(old);refresh()}
 window.addEventListener("pointerup",finish)
 window.addEventListener("pointercancel",finish)
 }
 host.ondragstart=e=>{
 let el=e.target.closest("[data-ability],[data-card]")||e.target.closest(".gear-socket")?.querySelector("[data-card]"),c=cards[el?.dataset.card]
 if(el?.dataset.ability){
 if(p.locked){e.preventDefault();return warn("Unlock the HUD first")}
 const doc=actor.items.get(el.dataset.ability)
 if(!doc){e.preventDefault();return}
 c=abilityCard(doc)
 host.classList.add("placing")
 }
 if(!c||p.locked&&el.closest(".dock,.macro-grid")){e.preventDefault();return}
 if(c.kind==="macro"||c.kind==="gear")host.classList.add("placing")
 drag={key:c.key,split:e.shiftKey&&!!el.closest(".inventory .baggrid"),pos:el.dataset.pos,from:el.dataset.place,uuid:actor.uuid,shortcut:!!el.closest(".dock")};clearTip()
 e.dataTransfer.setData("text/plain",JSON.stringify(c.x?.toDragData?.()||{type:"Item",uuid:c.x?.uuid}))
 }
 host.ondragend=()=>{drag=null;host.classList?.remove("placing")}
 host.ondragover=e=>{
 const picker=e.target.closest(".container-picker")
 if(picker&&drag){picker.open=true;e.preventDefault()}
 if(e.target.closest("[data-bonus-drop],[data-place],[data-pos],[data-equip],.pack,.inventory,.usi-rituals,.usi-morning,.nc-sheet,.grimoire:has(.nc-spell-tools)")){
 e.preventDefault();if(!drag&&e.dataTransfer&&e.target.closest(".inventory"))e.dataTransfer.dropEffect="copy"
 }}
 host.ondrop=async e=>{
 e.preventDefault();e.stopPropagation()
 if(e.target.closest("[data-bonus-drop]"))return bonusDrop(e).catch(fail)
 if(actor?.type==="npc"&&actor.isOwner&&tab==="book"&&e.target.closest(".grimoire")&&!e.target.closest(".usi-rituals")&&entry!=="rituals"&&entry!=="activations"){
 const a=actor,book=entries.find(x=>x.id===entry)||entries.find(x=>!itemCasting(x))
 const data=foundry.applications.ux.TextEditor.implementation.getDragEventData(e)
 const internal=drag;drag=null;host.classList.remove("placing")
 if(internal||data.type!=="Item"||!data.uuid||!book?.spells?.addSpell)return
 try{const x=await fromUuid(data.uuid);if(actor===a&&x?.type==="spell"&&!x.isRitual)await book.spells.addSpell(x,{})}catch(err){fail(err)}finally{refresh()}
 return
 }
 if(actor?.type==="familiar"&&actor.isOwner&&e.target.closest(".fm-sheet")){
 const a=actor,internal=drag;drag=null;host.classList.remove("placing")
 if(internal)return
 try{
 const data=foundry.applications.ux.TextEditor.implementation.getDragEventData(e)
 if(data.type!=="Item"||!data.uuid)return
 const item=await fromUuid(data.uuid)
 if(a!==actor||!item||item.actor===a)return
 if(item.type==="action")await famAdd(a,item)
 else if(["effect","condition","affliction"].includes(item.type))await a.sheet._onDropItem(e,data)
 else warn("Drop a familiar ability, condition or effect here.")
 }catch(err){fail(err)}finally{refresh()}
 return
 }
 if(["npc","vehicle"].includes(actor?.type)&&actor.isOwner&&e.target.closest(".nc-sheet")){
 const internal=drag;drag=null;host.classList.remove("placing")
 if(internal)return
 const data=foundry.applications.ux.TextEditor.implementation.getDragEventData(e)
 if(data.type==="Item"){
 try{
 if(data.usiCart&&data.uuid)await game.modules.get(ID).api.acceptCartDrop({uuid:data.uuid,actor,container:null})
 else await actor.sheet?._onDropItem?.(e,data)
 }catch(err){fail(err)}finally{refresh()}
 }
 return
 }
 if(tab==="daily"&&e.target.closest(".usi-morning")){
 const data=foundry.applications.ux.TextEditor.implementation.getDragEventData(e)
 drag=null;host.classList.remove("placing")
 if(data?.uuid&&data.type==="Item")await registerMorningEffect(actor,data.uuid).catch(fail).finally(refresh)
 return
 }
 if(tab==="bag"&&bagCategory==="craft"||tab==="book"&&(entry==="rituals"||!entries.length&&entry!=="activations")){
 const data=foundry.applications.ux.TextEditor.implementation.getDragEventData(e)
 drag=null;host.classList.remove("placing")
 if(data?.uuid&&data.type==="Item")await learnDrop(actor,data.uuid,tab==="book").catch(fail).finally(refresh)
 return
 }
 const original=p,before=p&&layoutState()
 let d=drag;drag=null;host.classList?.remove("placing")
 try{
 let el=e.target.closest("[data-place],[data-pos],[data-equip],[data-k]"),at=el?.dataset||{}
 if(!d){
 if(at.place&&!p.locked){
 const data=foundry.applications.ux.TextEditor.implementation.getDragEventData(e)
 if(data.uuid){
 const item=Object.values(cards).find(c=>c.x?.uuid===data.uuid&&["gear","macro","feat","spell"].includes(c.kind))
 if(item)d={key:item.key,uuid:actor.uuid}
 }
 }
 if(tab==="bag"&&e.target.closest(".inventory")){
 const data=foundry.applications.ux.TextEditor.implementation.getDragEventData(e)
 if(data.type==="Item")return await inventoryDrop(e,data,at)
 }
 if(!d)return}
 if(d.uuid!==actor.uuid)return
 let c=cards[d.key];if(!c)return
 if(at.place&&!p.locked){
 if(at.place.startsWith("custom"))return putShortcut(at.place,c.key,d.from)
 if(c.kind==="macro")return placeMacro(at.place,c.key,d.from)
 p.autoWidth=false
 let [k,b]=at.place.split("/"),src=p.moves?.[c.key]||hudKind(c.kind)
 let m=p.slots[k],origin=p.slots[src]||{},a=Object.keys(origin).find(i=>origin[i]===c.key)
 if(m[b]&&!cards[m[b]])delete m[b]
 if(src===k&&a)swap(m,a,b)
 else {
 p.moves??={}
 if(a!==undefined){if(m[b]){origin[a]=m[b];if(cards[m[b]]?.kind!=="macro")p.moves[m[b]]=src}else delete origin[a]}
 else if(m[b])return warn("Choose an empty slot")
 m[b]=c.key;p.moves[c.key]=k
 }
 keepPlacement(k);keepPlacement(src)
 restoreShortcut(c.key)
 }else if(c.kind==="gear"){
 if((d.split||e.shiftKey)&&c.x.quantity>1&&(at.pos!==undefined||at.k?.startsWith("folder:")||e.target.closest(".inventory .baggrid"))){
 d.splitting=true;await splitStack(actor,c.x,at);return
 }
 if(at.equip)await changeEquipment(()=>equip(c.x,at.equip,at.magicPos))
 else if(at.k?.startsWith("folder:")){
 const dest=actor.items.get(at.k.slice(7))||null
 if(dest!==c.x&&(dest?.id||"")!==(c.x.system.containerId||""))await changeEquipment(()=>actor.stowOrUnstow(c.x,dest))
 const picker=host.querySelector(".container-picker");if(picker)picker.open=false
 }
 else if(at.pos!==undefined||e.target.closest(".inventory .baggrid"))await returnToBag(c.x,e.target.closest("[data-stack-id]")?.dataset.stackId,at.pos)
 }
 }catch(err){fail(err)}finally{if(!d?.splitting&&original===p&&p&&layoutState()!==before)saveEdit(before);refresh()}
 }
 host.onpointermove=e=>{
 if(tipTarget&&tip?.hidden&&tipTarget.closest('.pc-sheet')&&(e.movementX||e.movementY)){clearTimeout(tipTimer);const el=tipTarget;tipTimer=setTimeout(()=>showTip(el),220)}
 }
 host.onmouseover=queueTip
 host.onmouseout=e=>{if(!tipTarget?.contains(e.relatedTarget))clearTip()}
 host.addEventListener("scroll",clearTip,true)
 window.addEventListener("blur",clearTip)
 window.addEventListener("keydown",pageHotkey,true)
 window.addEventListener("keydown",e=>{
 if(e.target.closest?.("dialog.usi-desk,dialog.usi-action-info,#aqd-overlay,.ats,.ats-picker-editor,.pf2e-equipment-browser,.pf2e-rune-browser")||e.altKey&&e.shiftKey&&e.code==="KeyT")return
 if(e.code==="Escape"&&popup==="dice"&&!closeQuestion){e.stopImmediatePropagation();popup="";refresh();return}
 if(e.code==="Escape"&&reader&&!closeQuestion){e.stopImmediatePropagation();collapseReader();return}
 if(closeQuestion||e.target.closest?.(".dusk-reading,.usi-filters"))return
 if(e.code==="Escape"&&placingMacro){e.stopImmediatePropagation();placingMacro="";refresh();return}
 if(e.code==="Escape"&&popup){e.stopImmediatePropagation();popup="";refresh();return}
 if(e.target.closest?.("input,textarea,select,[contenteditable=true]"))return
 if(e.code==="Escape"&&!picker.hidden){e.stopImmediatePropagation();picker.hidden=true;return}
 if(e.altKey&&e.code==="KeyD"&&(e.shiftKey?enabled("picker"):enabled("hud"))){
 e.preventDefault()
 if(e.repeat)return
 if(e.shiftKey){if(picker.hidden)showPicker();else picker.hidden=true}
 else toggle()
 }
 if(e.code==="Escape"&&tab){e.stopImmediatePropagation();open("")}
 if(e.code==="KeyT"&&!tip.hidden&&hover?.x?.sheet){e.stopImmediatePropagation();hover.x.sheet.render({force:true})}
 },true)
}
Hooks.once("ready",async()=>{
 loadSizes()
 if(game.system.id!=="pf2e")return
 restoreDiceView()
 Hooks.on("diceSoNiceReady",()=>{if(popup==="dice"&&diceView==="live")refresh()})
 if(game.modules.get(LEGACY_ID)?.active)return warn("Disable the old dusk-pf2e module before enabling Ultimate Slop Interface.")
 if(enabled("portraits"))bindTokenPortrait()
 document.body.classList.toggle("usi-show-hotbar",!enabled("hotbar"))
 document.body.classList.toggle("usi-no-theme",!enabled("theme"))
 host=document.createElement("div");host.id="dusk-root";tip=document.createElement("div");tip.id="dusk-tip";tip.hidden=true
 document.body.append(host,tip);addPicker();addRestore();bind();bindTurns();bindSheetShortcut()
 for(const h of ["createMacro","updateMacro","deleteMacro"])Hooks.on(h,refresh)
 Hooks.on("deleteCombat",c=>{for(const t of c.combatants)clearStances(t.actor,c.id).catch(fail)})
 Hooks.on("createItem",x=>{if(x.type==="condition"&&["unconscious","dead"].includes(slugOf(x)))clearStances(x.actor).catch(fail)})
 Hooks.on("pf2e.restForTheNight",a=>{
 if(!a?.isOwner||a.type!=="character")return
 const task=clearMorning(a).catch(fail).finally(()=>{if(morningResets.get(a)===task)morningResets.delete(a);refresh()})
 morningResets.set(a,task)
 })
 Hooks.on("createChatMessage",noteAttack)
 Hooks.on("createChatMessage",noteReaction)
 Hooks.on("moveToken",recordMovement)
 document.addEventListener("click",descriptionClick,true)
 Hooks.on("renderApplicationV2",positionChoicePrompt)
 Hooks.on("renderApplication",positionChoicePrompt)
 if(enabled("rollDialogs"))Hooks.on("renderApplication",styleRollDialog)
 Hooks.on("renderApplicationV2",sheetButton)
 Hooks.on("renderActorSheet",sheetButton)
 Hooks.on("renderActorSheetV2",sheetButton)
 Hooks.on("controlToken",selectHUDToken)
 Hooks.on("deleteActor",a=>{if(a===manual)manual=null;refresh()})
 Hooks.on("createActor",()=>refresh())
 Hooks.on("createItem",selectCreatedBook)
 Hooks.on("createItem",npcWeaponReceived)
 game.modules.get(ID).api={...game.modules.get(ID).api,prepareGM,open:(t="character",a=choose())=>launch(a,t),actions:()=>{filter="basic";launch(choose(),"actions")},toggle}
 for(let h of ["canvasReady","createCombat","updateCombat","deleteCombat","createCombatant","deleteCombatant","updateCombatant","updateToken","collapseSidebar","updateWorldTime"])Hooks.on(h,refresh)
 for(const h of ["createItem","deleteItem","updateItem"])Hooks.on(h,item=>{if(!actor||item.parent?.uuid===actor.uuid||item.parent?.id===actor.id||actor.type==="familiar"&&item.parent?.id===actor.system.master.id||actor.type==="character"&&item.parent?.type==="familiar"&&item.parent.system.master?.id===actor.id)refresh()})
 Hooks.on("updateActor",changed=>{if(!actor||changed.id===actor.id||game.combat?.started||actor.type==="familiar"||actor.type==="character"&&changed.type==="familiar")refresh()})
 Hooks.on("updateUser",(u,change)=>{if(!change.flags?.[ID]||Object.keys(change).some(k=>k!=="flags"&&k!=="_id"))refresh()})
 Hooks.on("canvasReady",position)
 // Hide the native marker before the asynchronous HUD refresh finishes.
 Hooks.on("updateCombat",syncTurnChange)
 Hooks.on("combatTurnChange",syncTurnChange)
 Hooks.on("refreshToken",t=>{
 const current=game.combat?.combatant
 if(current?.tokenId===t.id&&marks?.[0]!==t.id&&game.combat.started&&(game.user.isGM||(!current.hidden&&!current.token?.hidden)))syncTurnChange()
 else if(sigils.some(s=>s.id===t.id))syncSigils()
 })
 Hooks.on("canvasTearDown",()=>{closeQuestion?.();epoch++;stopTracking();manual=null;selectedHUDToken=null;host.replaceChildren();syncDiePreviews();tip.hidden=true;document.body.classList.remove("dusk-active");refresh()})
 window.addEventListener("resize",()=>{position();refresh()})
 const sidebar=document.querySelector("#sidebar")
 if(sidebar&&globalThis.ResizeObserver)new ResizeObserver(()=>{const last=host.style.getPropertyValue("--right");position();if(last!==host.style.getPropertyValue("--right"))refresh()}).observe(sidebar)
 refresh()
 try{
 let pack=game.packs.get("pf2e.actionspf2e");if(pack)actionIndex=(await pack.getIndex({fields:["system.slug","system.description.value","system.actionType.value","system.actions.value","system.traits.value","system.traits.rarity","system.publication.title"]})).contents
 refresh()}catch(e){console.warn(ID,e)}
})










// Inventory and character tools. Dialogs live outside the re-rendered HUD.
function desk(title,html,apply,init){
 const box=document.createElement("dialog")
 box.className="usi-desk";box.setAttribute("aria-label",title)
 box.innerHTML='<form><header><strong>'+esc(title)+'</strong><button type="button" aria-label="Close" data-close>×</button></header><main>'+html+'</main>'+(apply?'<footer><button type="button" data-close>Cancel</button><button type="submit">Save</button></footer>':'')+'</form>'
 usiRussianUI(box);document.body.append(box)
 const form=box.querySelector("form")
 box.onclose=()=>{if(!box.open)box.remove()}
 deskMovement(box)
 box.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>box.close())
 form.onsubmit=async e=>{
 e.preventDefault()
 if(!apply||form.inert)return
 const data=new FormData(form)
 form.inert=true
 try{if(await apply(data)!==false){box.close();refresh()}}
 catch(err){fail(err)}
 finally{form.inert=false}
 }
 init?.(form)
 clearTip()
 box.showModal()
}
const denominations=["pp","gp","sp","cp"]
function walletCounts(a){
 const balance=a.inventory.currency??a.inventory.coins
 return Object.fromEntries(denominations.map(k=>[k,Number(balance?.[k]??0)]))
}
async function setWallet(a,base,next){
 if(!a.isOwner||!sameData(walletCounts(a),base))return false
 const add={},take={}
 for(const k of denominations){
 if(!Number.isSafeInteger(next[k])||next[k]<0||next[k]>999999999)throw Error("Invalid coin count")
 const n=next[k]-base[k]
 if(n>0)add[k]=n
 if(n<0)take[k]=-n
 }
 const inv=a.inventory
 if(Object.keys(take).length&&await inv.removeCurrency(take,{byValue:false})===false)return false
 try{if(Object.keys(add).length)await inv.addCurrency(add)}
 catch(err){
 const now=walletCounts(a)
 if(denominations.every(k=>now[k]===base[k]-(take[k]||0))&&Object.keys(take).length)await inv.addCurrency(take)
 throw err
 }
 return sameData(walletCounts(a),next)
}
function walletInput(raw,base){
 let t=String(raw??"").trim().replaceAll("−","-").replaceAll("×","*").replaceAll("÷","/")
 if(t.length>128||/\d\s+\d/.test(t))return null
 t=t.replace(/\s/g,"")
 if(/^[+-]/.test(t))t=base+t
 if(!/^\d+(?:[+*/-]\d+)*$/.test(t))return null
 const parts=t.match(/\d+|[+*/-]/g)
 let sum=0,term=Number(parts[0])
 for(let i=1;i<parts.length;i+=2){
 const op=parts[i],v=Number(parts[i+1])
 if(!Number.isSafeInteger(v)||!Number.isSafeInteger(term))return null
 if(op==="*")term*=v
 else if(op==="/")term/=v
 else{sum+=term;term=op==="+"?v:-v}
 if(!Number.isSafeInteger(sum))return null
 }
 const n=sum+term
 return Number.isSafeInteger(n)&&n>=0&&n<=999999999?n:null
}
function walletDialog(a){
 const base=walletCounts(a)
 const read=get=>Object.fromEntries(denominations.map(k=>[k,walletInput(get(k),base[k])]))
 const rows=denominations.map(k=>'<label class="coin-'+k+'"><span>'+coinIcon(k)+esc(loc("USIWallet."+k))+' · '+k.toUpperCase()+'</span><input type="text" autocomplete="off" required name="'+k+'" value="'+base[k]+'" '+(!a.isOwner?'readonly':'')+'><small data-result="'+k+'"></small></label>').join("")
 desk(loc('USIWallet.title')+" · "+a.name,'<div class="usi-coins">'+rows+'</div><p data-total aria-live="polite"></p>',a.isOwner?async data=>{
 const next=read(k=>data.get(k))
 if(Object.values(next).includes(null)){warn("Enter a whole amount within your balance.");return false}
 if(sameData(base,next))return
 if(!await setWallet(a,base,next)){warn("Wallet changed. Reopen it to check the balance.");return false}
 pushEdit(a,"Wallet",()=>setWallet(a,next,base))
 }:null,form=>{
 form.oninput=()=>{
 const next=read(k=>form.elements[k].value)
 for(const k of denominations){
 const field=form.elements[k],n=next[k],input=String(field.value).trim()
 const message=n!==null?"":/^[−-]\d+$/.test(input)?"Not enough "+k.toUpperCase():"Enter a whole amount (0–999999999)"
 field.setCustomValidity(message)
 form.querySelector('[data-result="'+k+'"]').textContent=message||(/[+−×÷*/-]/.test(input)?base[k]+" → "+n+" "+k.toUpperCase():"")
 }
 const total=denominations.reduce((t,k)=>10*t+next[k],0)
 form.querySelector("[data-total]").textContent=loc("USIWallet.total")+" · "+(Object.values(next).includes(null)?"—":(total/100).toFixed(2)+" gp")
 }
 form.oninput()
 })
}
function bioDialog(a){
 if(!a.isOwner||a.type!=="character")return
 const prefix="system.details.",path=k=>k==="gallery"?"flags."+ID+".gallery":prefix+(["age","height","weight","gender","pronouns"].includes(k)?k+".value":"biography."+k)
 const fields={},rich=["appearance","backstory","campaignNotes","allies","enemies","organizations"]
 const value=k=>foundry.utils.getProperty(a,path(k))
 function field(k,name,large=false){
 const v=value(k)
 if(typeof v!=="string"&&!Array.isArray(v)&&k!=="gallery"&&v!=null)return ""
 if(v===undefined&&["gender","pronouns"].includes(k))return ""
 const original=Array.isArray(v)?v.join("\n"):v??""
 fields[k]={original,old:structuredClone(v),lines:["edicts","anathema","gallery"].includes(k)}
 const attr='name="'+k+'"'
 return '<label class="'+(large?"wide":"")+'">'+name+(large||fields[k].lines?'<textarea rows="'+(large?5:3)+'" '+attr+'>'+esc(original)+'</textarea>':'<input '+attr+' value="'+esc(original)+'">')+'</label>'
 }
 const details=field("age","Age")+field("height","Height")+field("weight","Weight")+field("birthPlace","Birthplace")+field("gender","Gender")+field("pronouns","Pronouns")
 const pages=[
 ["Identity",details+field("appearance","Appearance",true)+field("attitude","Attitude")+field("beliefs","Beliefs")+field("likes","Likes")+field("dislikes","Dislikes")+field("catchphrases","Catchphrases",true)],
 ["Story",field("backstory","Backstory",true)+field("edicts","Edicts · one per line")+field("anathema","Anathema · one per line")],
 ["Contacts",field("allies","Allies",true)+field("enemies","Enemies",true)+field("organizations","Organizations",true)],
 ["Notes",field("campaignNotes","Campaign notes",true)+field("gallery","Gallery · one image path per line",true)+'<div class="usi-gallery wide"></div>']
 ]
 const body='<div class="usi-bio"><aside>'+img(a)+'<strong>'+esc(a.name)+'</strong><small>'+esc(a.deity?.name??a.class?.name??"")+'</small>'+pages.map(([name],i)=>'<button type="button" data-page="'+i+'">'+name+'</button>').join("")+'</aside><section>'+pages.map(([,html])=>'<div class="usi-fields">'+html+'</div>').join("")+'</section></div>'
 desk("Biography",body,async data=>{
 const updates={}
 for(const [k,f] of Object.entries(fields)){
 const input=data.get(k)
 if(input===f.initial)continue
 if(!sameData(value(k),f.old)){warn("Biography changed on another sheet. Reopen it before saving.");return false}
 updates[path(k)]=f.lines?input.split(/\r?\n/).map(s=>s.trim()).filter(Boolean):rich.includes(k)&&!f.html?input.split(/\r?\n/).map(s=>"<p>"+esc(s)+"</p>").join(""):input
 }
 if(Object.keys(updates).length)await a.update(updates)
 },form=>{
 const gallery=()=>{const grid=form.querySelector(".usi-gallery");grid.replaceChildren()
 for(const path of form.elements.gallery.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)){
 if(!/^(https?:\/\/|[^:/\\][^:]*$|\/(?!\/))/i.test(path))continue
 const pic=document.createElement("img");pic.src=path;pic.loading="lazy";pic.alt="Artwork";grid.append(pic)
 }}
 form.elements.gallery.onchange=gallery
 const links=[...form.querySelectorAll("button[data-page]")]
 links.forEach((b,i)=>b.onclick=()=>{
 links.forEach(el=>el.classList.toggle("on",el===b))
 form.querySelectorAll(".usi-fields").forEach((el,j)=>el.hidden=j!==i)
 form.querySelector("section").scrollTop=0
 if(i===3)gallery()
 })
 for(const [k,f] of Object.entries(fields)){
 const el=form.elements[k]
 if(rich.includes(k)&&/<[a-z][\s\S]*?>/i.test(f.original)){
 const temp=document.createElement("template");temp.innerHTML=f.original.replace(/<br\s*\/?>|<\/(?:p|li|div)>/gi,"\n")
 const plain=temp.content.textContent.trimEnd()
 f.html=/<(?!\/?(?:p|br)\s*\/?>)[a-z]/i.test(f.original)
 if(!f.html)el.value=plain
 else{
 const preview=document.createElement("div");preview.className="usi-prose";preview.textContent=plain
 const edit=document.createElement("button");edit.type="button";edit.textContent="Edit formatted source"
 el.before(preview,edit);el.hidden=true
 edit.onclick=()=>{el.hidden=false;preview.remove();edit.remove();el.focus()}
 }
 }
 f.initial=el.value
 }
 links[0].click()
 })
}
function turnLines(a){
 const rows=journal(a).history
 return rows.length?rows.map(({label,before,after},i)=>{
 const delta=after.ap-before.ap
 return [i+1+". "+label,delta?sign(delta)+" AP spent":"",before.react!==after.react?(after.react?"Reaction":"Reaction restored"):"",before.map!==after.map?"MAP "+before.map+" → "+after.map:""].filter(Boolean).join(" · ")
 }):["No actions recorded yet."]
}
function turnDialog(a){
 const c=game.combat,j=journal(a)
 desk((c?.started?"Round "+c.round:"Exploration")+" · "+a.name,'<p>'+Math.max(0,(a.type==="familiar"?2:3)-j.ap)+' actions left · Reaction '+(j.react?'spent':'available')+' · MAP '+counters(a).map+'</p><div class="usi-history">'+turnLines(a).map(t=>'<div>'+esc(t)+'</div>').join("")+'</div><small>HUD actions this turn · Undo on the HUD reverses the last tracked change.</small>')
}

function handPair(){
 const {left,right}=equippedHands()
 return [left?.id??null,right?.id??null]
}
// Older sets may have stored a buckler in a hand. Leave that forearm independent once equipped.
function presetMatches(a,ids,pair){
 return ids.every((id,i)=>{
 const x=id&&a.items.get(id)
 return x&&forearmItem(x)?x.system.equipped?.carryType==="held"&&!pair[i]:pair[i]===id
 })
}
function weaponBar(a){
 if(!enabled("weaponSets"))return ""
 const current=handPair(),sets=a.getFlag?.(ID,"weaponSets")??{}
 return '<div class="usi-sets">'+glyph("sword")+["I","II","III"].map((name,i)=>{
 const ids=sets[i],title=ids?[...new Set(ids)].map(id=>id?a.items.get(id)?.name||"Missing":"Empty").join(" / "):"Empty preset"
 const hint=!a.isOwner?"":ids?" · Click to equip · Shift-click to overwrite · Right-click to clear":" · Click to save held items"
 const load=btn("loadSet:"+i,name,title+hint,ids&&presetMatches(a,ids,current)?"on":"")
 const clear=ids&&a.isOwner?btn("clearSet:"+i,"×","Clear weapon preset "+name+" · Keep equipment unchanged","usi-clear-set"):""
 return '<span class="usi-set'+(ids?" saved":"")+'">'+load+clear+'</span>'
 }).join("")+'</div>'
}
async function clearWeaponSet(a,i){
 if(a!==actor||!a?.isOwner||![0,1,2].includes(i))return
 const old=a.getFlag(ID,"weaponSets")?.[i]
 if(!old)return
 const saved=[...old],name="Weapon preset "+["I","II","III"][i]
 if(!enabled("undo")&&!await askDusk("Clear "+name+"? Your equipment will stay unchanged."))return
 if(a!==actor||!a.isOwner||!sameData(a.getFlag(ID,"weaponSets")?.[i],saved))return
 await a.unsetFlag(ID,"weaponSets."+i)
 if(a.getFlag(ID,"weaponSets")?.[i])return warn("Could not clear this preset.")
 pushEdit(a,"Clear "+name,async()=>{
 if(!a.isOwner||a.getFlag(ID,"weaponSets")?.[i])return false
 await a.setFlag(ID,"weaponSets",{[i]:saved})
 return sameData(a.getFlag(ID,"weaponSets")?.[i],saved)
 })
 ui.notifications.info(name+" cleared")
}
async function useSet(a,i,overwrite){
 if(!a.isOwner||![0,1,2].includes(i))return
 const sets=a.getFlag(ID,"weaponSets")??{},ids=sets[i],now=handPair()
 const name="Weapon set "+["I","II","III"][i]
 if(!ids||overwrite){
 await a.setFlag(ID,"weaponSets",{...sets,[i]:now})
 ui.notifications.info(name+" saved");return
 }
 if(presetMatches(a,ids,now))return
 const arms=equippedHands(undefined,true)
 const desired=[...new Set(ids.filter(Boolean))].filter(id=>{
 const x=a.items.get(id)
 return !forearmItem(x)||x.system.equipped?.carryType!=="held"
 })
 if(desired.some(id=>forearmItem(a.items.get(id))&&(ids[0]===id?arms.left:arms.right)))return warn("That forearm is occupied. Move the item or update this set with Shift-click.")
 const held=items.filter(x=>x.system.equipped?.carryType==="held"&&!forearmItem(x))
 const changed=[...new Set([...held.map(x=>x.id),...desired])].map(id=>a.items.get(id))
 if(changed.some(x=>!x||!items.includes(x)))return warn("Item missing. Shift-click to save a new set.")
 if(changed.some(x=>x.system.containerId||x.isInvested&&!desired.includes(x.id)||!desired.includes(x.id)&&(x.isRaised||x.shield?.isRaised)))return warn("Unpack stored items, lower raised shields or remove investments before switching.")
 if(desired.some(id=>requiresBothHands(a.items.get(id))&&ids[0]!==ids[1]))return warn("This weapon needs both hands. Save the set again.")
 const j=journal(a),before=counters(a),inCombat=game.combat?.started,layout=p
 const draws=desired.filter(id=>!now.includes(id)).length,stows=held.filter(x=>!desired.includes(x.id)).length
 const cost=inCombat?Math.max(draws,stows,ids[0]&&ids[0]===ids[1]&&now[0]!==now[1]?1:0):0
 if(cost){
 if(game.combat.combatant?.actor?.uuid!==a.uuid||j.ap+cost>3)return warn("Switching requires "+cost+" available actions on your turn.")
 if(!await askDusk(name+" · Spend "+cost+" action(s) to draw, swap or stow?"))return
 if(actor!==a||layout!==p||journal(a)!==j||j.ap!==before.ap||!sameData(handPair(),now)||changed.some(x=>a.items.get(x.id)!==x||x.system.containerId))return
 }
 const snapshot=()=>changed.map(x=>({_id:x.id,"system.equipped":structuredClone(a.items.get(x.id)?.system.equipped)}))
 const old=snapshot(),hands={...p.hands}
 const updates=changed.map(x=>{
 const count=ids.filter(id=>id===x.id).length
 return {_id:x.id,"system.equipped.carryType":count?"held":"worn","system.equipped.handsHeld":count,...(x.system.usage?.where?{"system.equipped.inSlot":false}:{})}
 })
 await a.updateEmbeddedDocuments("Item",updates)
 if(actor!==a||p!==layout)return
 for(const id of desired)p.hands[id]=ids[0]===ids[1]?"2":ids[0]===id?"L":"R"
 saveLocal()
 const after=snapshot()
 if(!presetMatches(a,ids,handPair()))return warn("PF2e could not equip this set. Check the character sheet.")
 const restore=async()=>{
 if(!sameData(snapshot(),after)||actor!==a||!presetMatches(a,ids,handPair()))return false
 await a.updateEmbeddedDocuments("Item",old)
 if(actor===a){p.hands=hands;saveLocal()}
 return true
 }
 if(journal(a)!==j)return pushEdit(a,name,restore)
 j.ap+=cost;remember(a,j,name,before,restore)
}
const splittingItems=new WeakSet()
async function splitStack(a,x,at){
 if(!a.isOwner||splittingItems.has(x))return
 if(x.type==="backpack"||x.subitems?.size||x.isInvested||x.parentItem||x.system?.equipped?.carryType==="attached")return warn("Unpack or unequip this item before splitting.")
 const total=x.quantity,layout=p,src=x.system.containerId||"",dst=at.k?.startsWith("folder:")?at.k.slice(7):src
 const dest=dst?a.items.get(dst):null
 if(dst&&dest?.type!=="backpack")return warn("Choose a backpack or a free slot.")
 splittingItems.add(x)
 try{
 const input=await askDusk("Split "+x.name+" · Quantity to move (1–"+(total-1)+")",String(Math.floor(total/2)))
 if(input==null)return
 const n=Number(input)
 if(!Number.isInteger(n)||n<=0||n>=total)return warn("Leave at least one item in each stack.")
 if(actor!==a||p!==layout||a.items.get(x.id)!==x||x.quantity!==total||(x.system.containerId||"")!==src||dst&&a.items.get(dst)!==dest)return warn("Stack changed. Try again.")
 const doc=x.toObject()
 delete doc._id
 doc.system.quantity=n;doc.system.containerId=dst||null
 doc.system.equipped={carryType:dest?.system.stowing?"stowed":"worn",handsHeld:0,inSlot:false}
 if(doc.system.uses?.max>1)doc.system.uses.value=doc.system.uses.max
 const original=total-n
 await x.update({"system.quantity":original})
 if(x.quantity!==original)return warn("Stack could not be changed.")
 let part
 try{
 ;[part]=await a.createEmbeddedDocuments("Item",[doc])
 if(!part)throw Error("PF2e did not create the second stack.")
 }catch(e){if(x.quantity===original)await x.update({"system.quantity":total});throw e}
 const mark=y=>JSON.stringify([y?.name,y?.system])
 const from=mark(x),to=mark(part)
 if(actor===a&&p===layout){
 const m=p.bags[dst]??={}
 if(at.pos!==undefined&&dst===folder&&!bagCategory&&!query&&!browseStates.get("bag")&&(!m[at.pos]||m[at.pos]===part.id)){
 for(const pos of Object.keys(m))if(m[pos]===part.id)delete m[pos]
 m[at.pos]=part.id
 }
 selected="i:"+part.id;save()
 }
 pushEdit(a,"Split "+x.name,async()=>{
 if(mark(a.items.get(x.id))!==from||mark(a.items.get(part.id))!==to)return false
 await x.update({"system.quantity":total})
 if(x.quantity!==total)return false
 try{await a.deleteEmbeddedDocuments("Item",[part.id])}
 finally{if(a.items.has(part.id)&&x.quantity===total)await x.update({"system.quantity":original})}
 return !a.items.has(part.id)
 })
 }finally{splittingItems.delete(x)}
}


// Details read from PF2e prepared statistics and inventory.
function abilityText(a,k){
 if(a.system.build?.attributes?.manual)return "Manual attribute · "+sign(a.system.abilities[k].mod)
 if(a.type!=="character")return "Base modifier · "+sign(a.system.abilities[k].mod)
 const rows=attributeRows(a).flatMap(r=>{
 const n=r.picked.filter(x=>x===k).length
 return n?[r.label+" · "+r.kind+(n>1?" ×"+n:"")]:[]
 })
 return rows.join("\n")||"No assigned boosts"
}
function statText(a,key,title,provided){
 const ac=key==="ac",dc=ac||key==="classDC"
 const stat=provided??(ac?a.armorClass:a.classDC)??a.system.attributes?.[key]
 const data=dc?stat?.dc??stat:stat?.check??stat
 const mods=Array.from(data?.modifiers??stat?.modifiers??[]).filter(m=>m.enabled!==false&&!m.ignored&&Number.isFinite(m.modifier))
 const parts=mods.map(m=>{
 const ability=({str:"Strength",dex:"Dexterity",con:"Constitution",int:"Intelligence",wis:"Wisdom",cha:"Charisma"})[m.ability||m.slug]
 const label=m.type==="ability"?ability:m.type==="proficiency"?proficiencyRanks[stat.rank]:null
 return (label||m.label||m.slug||m.type)+"  "+sign(m.modifier)
 })
 const sum=mods.reduce((n,m)=>n+m.modifier,0)
 const total=dc?data?.value??a.system.attributes?.[key]?.value:data?.mod??stat?.mod
 if(Number.isFinite(total)&&parts.length&&total!==sum)parts.unshift("Base  "+(total-sum))
 if(!parts.length)parts.push(data?.breakdown??stat?.breakdown??a.system.attributes?.[key]?.breakdown)
 return [title,...parts].filter(Boolean).join("\n")
}
function ammoInfo(x){
 if(x?.type!=="weapon"||!x.system?.ammo||x.system.ammo.builtIn)return null
 const reload=x.reload??x.system.reload?.value,manual=String(reload)!=="0"||gearTrait(x,"repeating")
 const shots=y=>{const u=y.system?.uses
 return u?.max>1?Math.max(0,y.quantity-1)*u.max+Number(u.value??u.max):Number(y.quantity??0)}
 const loaded=manual?Array.from(x.subitems?.values?.()??[]).filter(y=>y.type==="ammo"||y.type==="weapon"&&y.isAmmoFor?.(x)):[]
 if(!loaded.length&&x.ammo)loaded.push(x.ammo)
 const count=loaded.reduce((n,y)=>n+shots(y),0)
 const spare=(x.actor?.inventory?.contents??[]).filter(y=>y!==x&&y!==x.ammo&&["weapon","ammo"].includes(y.type)&&y.isAmmoFor?.(x)).reduce((n,y)=>n+shots(y),0)
 const needs=manual&&!count
 const desc=needs?(spare?"Reload required":"Empty · No compatible ammunition"):!count?(spare?"Select ammunition":"No ammunition"):(manual?"Loaded":"Selected")+" · "+count+" "+(loaded[0]?.name||"shots")
 return {empty:!count,short:manual?(needs?"↻":count)+"/"+spare:String(count),text:desc+(manual?" · Reload "+(reload??"–"):"")+" · Reserve "+spare}
}
function cardReason(c){
 if(!c)return ""
 const x=c.x
 if(c.off){
 if(c.e?.isFocusPool||x?.system?.cast?.focusPoints>0)return "Not enough Focus Points · Refocus"
 if(c.e&&c.fixed)return "Prepared slot spent · Prepare this spell again"
 if(c.e)return "No rank "+c.rank+" spell slots or uses left"
 return "No uses remaining"+(x?.system?.frequency?.per?" · Resets per "+ruleName(x.system.frequency.per):"")
 }
 if(c.unready){
 if(x?.system?.containerId)return "In a container · Draw this weapon first"
 if(x?.type==="weapon"&&requiresBothHands(x)&&x.handsHeld!==2)return "Requires both hands"
 return "Weapon not ready · Equip it in Inventory"
 }
 if(c.kind==="gear"||c.kind==="macro")return ""
 if(c.s){const ammo=ammoInfo(x);if(ammo?.empty)return ammo.text}
 const combat=game.combat,j=journal(actor)
 const stance=isStance(x),move=c.kind==="feat"&&moveSlug(x)
 if(stance){
 if(!combat?.started||!myRecord())return "Stances require your turn in an encounter"
 if(actor.hasCondition?.("dead")||actor.hasCondition?.("unconscious"))return "Cannot enter a stance while unconscious or dead"
 const last=actor.getFlag(ID,"lastStance")
 if(!currentStance(actor,x)&&last?.combat===combat.id&&last?.round===combat.round)return "Already entered a stance this round"
 }
 if(move==="snagging-strike"&&actor.handsFree===0)return "Requires a free hand"
 if(combat?.started){
 const cost=techniques[move]?.cost??price(c)
 if(cost==="reaction"&&j.react)return "Reaction already spent"
 if(move&&!myRecord())return "Choose a technique on your turn"
 const left=(actor?.type==="familiar"?2:3)-j.ap
 if(Number.isInteger(cost)&&cost>left&&myRecord())return "Needs "+cost+" actions · "+left+" left on the HUD"
 }
 return ""
}
function reachInfo(c,a){
 const x=c?.s?.item??c?.x
 if(!a||!x||!["spell","strike","gear"].includes(c.kind))return null
 const reach=()=>Number(a.getReach?.({action:"attack",weapon:c.kind==="spell"?undefined:x})??a.system.attributes?.reach?.base??5)
 if(c.kind==="spell"){
 const raw=String(x.system?.range?.value??"").trim().toLowerCase()
 if(/touch|касани|прикоснов/.test(raw))return {near:reach()}
 const match=raw.match(/^(\d+)\s*(ft\b|feet|foot|фут|фт|miles?\b|миль|мили|$)/i)
 if(!match)return null
 return {near:Number(match[1])*(/mile|мил/.test(match[2])?5280:1)}
 }
 if(c.kind==="gear"&&x.type!=="weapon")return null
 const near=x.range?.increment??x.range?.max??Number(x.system?.range)
 return {near:near||reach(),max:x.range?.max}
}
function rangeHint(c){
 const r=reachInfo(c,actor)
 return r?.near?"Range · "+r.near+" ft"+(r.max>r.near?" · Max "+r.max+" ft":""):""
}
let rangeGraphic=null
function removeRange(){
 const g=rangeGraphic;rangeGraphic=null
 if(g&&!g.destroyed){g.parent?.removeChild(g);g.destroy()}
}
function drawReach(c){
 removeRange()
 const cv=globalThis.canvas,r=reachInfo(c,actor)
 if(!cv?.ready||!r?.near||!globalThis.PIXI||r.near<=0||!Number.isFinite(r.near))return
 const token=cv.tokens.controlled.find(t=>t.actor===actor)??actor.getActiveTokens?.().find(t=>t.visible!==false)
 if(!token?.center)return
 const size=cv.dimensions.size,unit=cv.dimensions.distance||cv.scene.grid.distance
 if(!size||!unit)return
 const g=rangeGraphic=new PIXI.Graphics()
 g.eventMode="none";g.interactiveChildren=false
 cv.tokens.addChild(g)
 const {x,y}=token.center,w=Math.max(0,(token.w-size)/2),h=Math.max(0,(token.h-size)/2)
 const rim=(dist,color,fill)=>{
 const rad=dist*size/unit
 if(!(rad>0))return
 g.lineStyle(2,color,0.86);g.beginFill(color,fill)
 g.drawRoundedRect(x-w-rad,y-h-rad,2*(w+rad),2*(h+rad),rad)
 g.endFill()
 }
 if(r.max>r.near)rim(r.max,0xecc375,0.025)
 if(cv.scene.grid.type===1&&r.near/unit<=18&&cv.grid?.measurePath&&token.w>=size&&token.h>=size){
 const n=Math.floor(r.near/unit),cols=Math.round(token.w/size),rows=Math.round(token.h/size)
 g.lineStyle(1,0x68edd9,0.28);g.beginFill(0x55e6c6,0.14)
 for(let i=-n;i<cols+n;i++)for(let j=-n;j<rows+n;j++){
 const pos=(u,v)=>({x:token.x+(u+.5)*size,y:token.y+(v+.5)*size})
 const point=pos(i,j),from=pos(Math.min(cols-1,Math.max(0,i)),Math.min(rows-1,Math.max(0,j)))
 if(point.x===from.x&&point.y===from.y)continue
 if(cv.grid.measurePath([from,point]).distance<=r.near)g.drawRect(point.x-size/2+1,point.y-size/2+1,size-2,size-2)
 }
 g.endFill()
 }else rim(r.near,0x55ebcc,0.07)
}

function peersFor(a,x){
 const all=a.inventory.contents.filter(y=>y.id!==x.id&&y.isIdentified!==false&&y.isEquipped)
 if(["weapon","shield"].includes(x.type))return all.filter(y=>y.type===x.type&&y.system.equipped?.carryType==="held"&&forearmItem(x)===forearmItem(y))
 const where=wornPlace(x)
 return all.filter(y=>where?wornPlace(y)===where:y.type===x.type&&y.system.usage?.value===x.system.usage?.value)
}
function previewGear(a,x,prior){
 const docs=a.toObject().items
 const src=x.toObject(),held=["weapon","shield"].includes(x.type)||x.system.usage?.type==="held"
 const hands=held?(requiresBothHands(x)?2:1):0
 if(x.actor!==a)src._id=foundry.utils.randomID()
 let left=2-hands
 const list=docs.filter(d=>d._id!==src._id)
 for(const d of list){
 const gear=d.system?.equipped
 if(!gear)continue
 if(d._id!==prior?.id){
 if(!held||gear.carryType!=="held"||forearmItem(d)!==forearmItem(x))continue
 if((gear.handsHeld||1)<=left){left-=gear.handsHeld||1;continue}
 }
 Object.assign(gear,{carryType:"worn",handsHeld:0,inSlot:false,invested:false})
 }
 src.system.containerId=null
 src.system.equipped={carryType:held?"held":"worn",handsHeld:hands,inSlot:!held,invested:investable(x)}
 const copy=a.clone({items:[...list,src]},{keepId:true})
 copy.reset?.()
 return [copy,copy.items.get(src._id)]
}
function compareStats(a,x){
 const sys=x?.system??{},d=x?.baseDamage??sys.damage
 const strike=x&&a.system.actions?.find(s=>s.item?.id===x.id)
 const vals={
 "AC":a.armorClass?.dc?.value??a.armorClass?.value??a.system.attributes?.ac?.value,
 "Speed (ft)":a.movement?.speeds?.land?.total??a.movement?.speeds?.land?.value??a.system.movement?.speeds?.land?.value??a.system.attributes?.speed?.total,
 "Attack":strike?.totalModifier??strike?.mod,
 "Base damage":d?.die?(d.dice??1)+d.die+(d.modifier?sign(d.modifier):"")+" "+(d.damageType||""):null,
 "AC bonus":x?.acBonus??sys.acBonus,"DEX cap":sys.dexCap,"Hardness":sys.hardness,
 "Range (ft)":x?.range?.increment??x?.range?.max,
 "Potency":sys.runes?.potency,"Properties":sys.runes?.property?.map?.(ruleName).join(", ")||null,
 "Bulk":x?.bulk?.toString?.(),"Level":x?.level
 }
 for(const key of ["fortitude","reflex","will"])vals[ruleName(key)]=a.saves?.[key]?.mod
 for(const [key,skill] of Object.entries(a.skills??{}))vals[skill.lore?skill.label:ruleName(key)]=skill.mod
 return vals
}
function comparison(a,x){
 if(!a||!x||x.isIdentified===false||!["armor","shield","weapon","equipment"].includes(x.type))return ""
 const peers=peersFor(a,x)
 const blocks=(peers.length?peers:[null]).map(y=>{
 let target=a,candidate=x
 try{[target,candidate]=previewGear(a,x,y);if(!candidate)throw Error("No prepared copy")}
 catch{target=a;candidate=x}
 const old=compareStats(a,y),now=compareStats(target,candidate)
 const rows=Object.keys(now).map(k=>{
 const l=old[k],r=now[k]
 if(l==null&&r==null||l===r&&!["AC","Speed (ft)","Attack","Base damage","Level","Bulk"].includes(k))return ""
 const delta=typeof l==="number"&&typeof r==="number"?(r-l):0
 return '<tr><td>'+esc(k)+'</td><td>'+esc(l??"–")+'</td><td>'+esc(r??"–")+(delta?' <b class="'+((k==="Bulk"?-delta:delta)>0?'up':'down')+'">'+esc(sign(delta))+'</b>':'')+'</td></tr>'
 }).join("")
 return '<table><thead><tr><th>Equipped →</th><th'+rarityAttr(y)+'>'+esc(y?.name||"Empty")+'</th><th'+rarityAttr(x)+'>'+esc(x.name)+'</th></tr></thead><tbody>'+rows+'</tbody></table><small>'+(target===a?"Item values only · Character preview unavailable":"PF2e preview · Before situational modifiers"+(investable(x)?" · Assumes investment":""))+'</small>'
 })
 return blocks.join("")
}
function bindInsights(){
 let target=null,compare=null,timer=0,stamp=0
 function clearComparison(){
 ++stamp;clearTimeout(timer);compare?.remove();compare=null
 }
 function clear(){clearComparison();removeRange();target=null}
 function queue(){
 if(!target||compare||drag)return
 const el=target,c=cards[el.dataset.card],uuid=el.dataset.uuid
 if(!uuid&&c?.kind!=="gear")return
 const id=++stamp
 clearTimeout(timer)
 timer=setTimeout(async()=>{
 try{
 const a=uuid?game.modules.get(ID)?.api?.shopActor?.()??actor:actor
 const x=uuid?await fromUuid(uuid):c.x
 if(stamp!==id||!el.isConnected||!a?.isOwner)return
 const html=comparison(a,x)
 if(!html)return
 clearTip()
 compare=document.createElement("aside")
 compare.className="usi-compare";compare.innerHTML=html;document.body.append(compare)
 const r=el.getBoundingClientRect(),width=compare.offsetWidth
 compare.style.left=Math.max(6,Math.min(innerWidth-width-6,r.right+width+12<innerWidth?r.right+8:r.left-width-8))+"px"
 compare.style.top=Math.max(6,Math.min(innerHeight-compare.offsetHeight-6,r.top))+"px"
 }catch(err){console.debug(ID,"Item comparison",err)}
 },135)
 }
 document.addEventListener("pointerover",e=>{
 const el=e.target.closest?.("#dusk-root [data-card],.peb-row[data-uuid],.peb-detail-head[data-uuid]")
 if(el===target)return
 clear()
 if(!el||drag)return
 target=el
 const c=cards[el.dataset.card]
 if(c)try{drawReach(c)}catch(err){removeRange();console.debug(ID,"Range",err)}
 if(e.shiftKey)queue()
 },true)
 document.addEventListener("pointerout",e=>{if(target&&!target.contains(e.relatedTarget))clear()},true)
 window.addEventListener("keydown",e=>{if(e.key==="Shift"&&!e.repeat)queue()},true)
 window.addEventListener("keyup",e=>{if(e.key==="Shift")clearComparison()},true)
 window.addEventListener("blur",clear)
 document.addEventListener("dragstart",clear,true)
 document.addEventListener("scroll",clear,true)
 new MutationObserver(()=>{if(target&&!target.isConnected)clear()}).observe(host,{childList:true,subtree:true})
 Hooks.on("canvasTearDown",clear)
}


// Shared character shortcuts and PF2e spellcasting pages
function layoutLock(){
 return btn("lock",glyph(p.locked?"lock":"unlock"),p.locked?"Layout locked · Click to unlock":"Lock layout",p.locked?"on usi-locked":"").replace("<button ",'<button aria-pressed="'+!!p.locked+'" ')
}
function prototypeActor(a){
 return a?.isToken?a.token?.baseActor??game.actors?.get(a.id):a
}
function prototypeButton(){
 const a=prototypeActor(actor)
 if(!a?.isOwner||!a.prototypeToken)return ""
 return btn("prototype",glyph("prototype"),"Prototype Token · "+a.name,"usi-prototype")
}
function editPrototype(a){
 const source=prototypeActor(a)
 if(!source?.isOwner||!source.prototypeToken)return warn("The original actor is unavailable.")
 const Sheet=CONFIG.Token.prototypeSheetClass
 if(!Sheet)return warn("Prototype Token is unavailable.")
 return new Sheet({prototype:source.prototypeToken}).render({force:true})
}
function quickChecks(){
 if(!enabled("checks")||!actor?.isOwner)return ""
 const checks=[["perception","eye"],["fortitude","shield"],["reflex","reflex"],["will","will"]].map(([key,icon])=>{
 const stat=key==="perception"?actor.perception:actor.saves?.[key]
 if(!stat)return ""
 const title=checkTitle(key,stat),mod=sign(stat.mod??stat.check?.mod)
 return btn("roll:"+key,glyph(icon)+"<b>"+esc(mod)+"</b>",statText(actor,key,"Roll "+title+" "+mod,stat),"usi-check "+key+" usi-rank-"+(stat.rank??0))
 }).join("")
 return checks?'<span class="usi-quick" role="group" aria-label="Perception and saving throws">'+checks+'</span>':""
}
function isReaction(x,act){
 const sys=x?.system??{}
 return [sys.actionType?.value,sys.time?.value,x?.actionCost?.type,x?.actionCost?.value,act?.cost?.type,act?.cost,sys.actionType].some(v=>typeof v==="string"&&/^(?:1\s+)?(?:reaction|реакция|реакцию|r|↺)$/i.test(v.trim()))
}
function noteReaction(message){
 const a=actor
 if(!a?.isOwner||message.author?.id!==game.user?.id||!game.combat?.started||message.speaker?.actor!==a.id||pending?.a===a)return
 if(a.isToken&&a.token?.id!==message.speaker?.token)return
 if(message.isReroll||message.flags?.pf2e?.context?.isReroll||message.rolls?.length)return
 const x=message.item??a.items.get(message.flags?.pf2e?.origin?.uuid?.split(".").at(-1))
 if(!isReaction(x)||journal(a).react||waiting(game.combat,ownTurnToken(game.combat,a)))return
 adjust(x.name,j=>j.react=true)
 refresh()
}
let nameWatcher=null
function fitSheetName(){
 const field=host.querySelector(".pc-identity input.pc-name")
 if(nameWatcher&&nameWatcher.field===field)return nameWatcher.fit()
 nameWatcher?.observer?.disconnect();nameWatcher=null
 if(!field)return
 let previous=''
 const fit=()=>{
 if(!field.isConnected||!field.clientWidth)return
 const stamp=field.clientWidth+":"+field.value
 if(previous===stamp&&field.style.fontSize)return
 previous=stamp
 field.style.fontSize=""
 const style=getComputedStyle(field)
 let n=parseFloat(style.fontSize)
 const ctx=document.createElement("canvas").getContext("2d")
 const width=field.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-3
 const tooLong=()=>{
 if(!ctx)return field.scrollWidth>field.clientWidth+1
 ctx.font=style.fontWeight+" "+n+"px "+style.fontFamily
 return ctx.measureText(field.value).width>width
 }
 while(n>10&&tooLong())n--
 field.style.fontSize=n+"px"
 }
 fit()
 nameWatcher={field,fit}
 field.addEventListener("input",fit)
 if(globalThis.ResizeObserver){
 const watcher=new ResizeObserver(()=>{if(!field.isConnected)watcher.disconnect();else fit()})
 nameWatcher.observer=watcher;watcher.observe(field.parentElement)
 }
}
function proficiencyList(a){
 const prof=a.system.proficiencies
 if(!prof)return ""
 const names=proficiencyRanks
 const rows=[]
 for(const key of ["attacks","defenses","classDCs"]){
 const values=prof[key]??{}
 const list=Object.entries(values).filter(([,v])=>v?.rank>0).map(([k,v])=>{
 const cfg=globalThis.CONFIG?.PF2E
 const name=cfg?.weaponCategories?.[k]||cfg?.armorCategories?.[k]||cfg?.weaponGroups?.[k.replace("weapon-group-","")]||cfg?.baseWeaponTypes?.[k.replace("weapon-base-","")]||k
 return '<div class="usi-prof-row usi-rank-'+v.rank+'"><span>'+esc(ruleName(name))+'</span><b>'+esc(names[v.rank]??v.rank)+'</b></div>'
 }).join("")
 if(list)rows.push('<small>'+({attacks:"Weapons",defenses:"Armor",classDCs:"Class DC"})[key]+'</small>'+list)
 }
 const spells=prof.spellcasting?.rank
 if(spells)rows.push('<div class="usi-prof-row usi-rank-'+spells+'">Spellcasting<b>'+esc(names[spells])+'</b></div>')
 return rows.length?'<div class="pc-status-group usi-profs"><h3>Proficiencies</h3>'+rows.join("")+'</div>':""
}
function checkTitle(key,stat){
 const name=ruleName(key)
 return stat?.lore||!["perception","fortitude","reflex","will"].includes(key)&&!Object.values(skillNames).includes(name)?stat?.label||name:name
}
function bagPreview(x){
 const list=items.filter(y=>y.system.containerId===x.id)
 return '<div class="usi-contents"><h3>Contents · '+list.length+'</h3><div>'+list.map(y=>btn("bagPeek:"+y.id,img(y)+(y.quantity>1?"<small>"+y.quantity+"</small>":""),y.name+" · Inspect in backpack","usi-peek").replace("<button ","<button "+rarityAttr(y)+" ")).join("")+'</div></div>'
}
function selectCreatedBook(x,options,userId){
 if(tab!=="book"||x.type!=="spellcastingEntry"||!actor?.isOwner||x.actor!==actor||userId!==game.user.id)return
 entry=x.id
 ritualCatalog=null
 grRank="all"
 selected=query=prep=prepQuery=""
 refresh()
}
async function addSpellbook(a,event){
 if(tab!=="book"||!a?.isOwner||!["character","npc"].includes(a.type))return
 const sheet=a.sheet
 const target=document.createElement("section")
 target.dataset.action="spellcasting-create"
 const create=sheet.options?.actions?.["spellcasting-create"]??sheet.activateClickListener?.(target)?.["spellcasting-create"]
 const handler=typeof create==="function"?create:create?.handler
 if(!handler){
 warn("This sheet does not expose spellcasting creation. Open its Spells tab to add an entry.")
 return sheet.render({force:true})
 }
 const dialog=await handler.call(sheet,event,target)
 dialog?.bringToFront?.()
}
function spellOptions(a){
 if(!a.synthetics?.toggles)return ""
 const controls=rollToggles(a).map((t,index)=>{
 if(t.placement!=="spellcasting")return ""
 const label=esc(loc(t.label||t.option))
 const disabled=!a.isOwner||!t.enabled
 const button=btn("option:"+index,'<span aria-hidden="true">'+(t.checked?"✓":"")+'</span>'+label,t.option,"usi-casting-toggle"+(t.checked?" on":""))
 .replace("<button ",'<button aria-pressed="'+!!t.checked+'" '+(disabled||t.alwaysActive?"disabled ":""))
 const select=t.suboptions?.length?'<select data-option="'+index+'" aria-label="'+label+'" '+(disabled?"disabled":"")+'>'+t.suboptions.map(o=>'<option value="'+esc(o.value)+'" '+(o.selected?"selected":"")+'>'+esc(loc(o.label||String(o.value)))+'</option>').join("")+'</select>':""
 return '<div>'+button+select+'</div>'
 }).join("")
 return controls?'<div class="usi-casting-options" data-scroll="casting-options">'+controls+'</div>':""
}
function itemCasting(e){return e?.category==="items"||!!e?.isItems}
function activationPage(){
 const pools=groups.filter(q=>itemCasting(q.e)).map(q=>({q,list:q.list.filter(c=>!c.empty&&(!query||topicMatch(c.x,q.e.name)))})).filter(b=>b.list.length)
 const choices=pools.flatMap(b=>b.list)
 const reading=choices.find(c=>c.key===selected)||choices.find(c=>!c.off)||choices[0]
 const list=pools.map(({q,list})=>'<section class="gr-group"><header><h3>'+esc(q.e.name)+'</h3>'+spellDcBadge(q.e)+'</header><div class="gr-grid">'+list.map(c=>grCard(q,c,c===reading)).join("")+'</div></section>').join("")
 return '<section class="grimoire usi-rituals">'+spellPages("activations")+'<div class="gr-heading"><h2>Activations</h2>'+search()+'</div><div class="columns book-columns gr-body"><main data-scroll="gr-activations">'+(list||'<p>'+(query?"No matching spells.":"No item spells available. Check your wands and scrolls.")+'</p>')+'</main>'+(reading?grRead(reading):'<aside class="gr-blank">'+sideJournal()+'</aside>')+'</div></section>'
}

function spellPages(active){
 const list=[...entries.filter(e=>!e.isRitual&&!itemCasting(e)),{id:"rituals",name:"Rituals"}]
 if(actor.spellcasting?.collections||entries.some(itemCasting))list.push({id:"activations",name:"Activations"})
 const add=actor.isOwner&&["character","npc"].includes(actor.type)?btn("addSpellbook","+ Spellbook","Add a spellcasting entry · PF2e","usi-add-book"):""
 return '<div class="usi-spell-pages" data-scroll="casting-pages">'+list.map(e=>{
 const dc=e.statistic?.dc?.value,title=e.name+(dc!=null?" · DC "+dc:"")
 return btn("rank:"+e.id,esc(e.name),title,e.id===active?"on":"").replace("<button ",'<button aria-pressed="'+(e.id===active)+'" ')
 }).join("")+add+'</div>'+spellOptions(actor)
}
let ritualCatalog=null
function ritualPage(a){
 const known=(a.itemTypes?.spell??[]).filter(x=>x.isRitual||x.system.ritual)
 const study=!!ritualCatalog&&a.isOwner
 const catalog=study?ritualCatalog.filter(x=>!known.some(y=>y.sourceId===x.uuid||y.slug&&y.slug===x.system?.slug)):known
 const spells=catalog.filter(x=>match(x.name)).sort((x,y)=>(x.rank??x.system.level?.value??0)-(y.rank??y.system.level?.value??0)||x.name.localeCompare(y.name))
 const x=spells.find(x=>x.id===selected)||spells[0]
 const controls=btn("ritual:search",glyph("search")+"Search rituals","Search all rituals in the PF2e compendium browser. Drag a result here to learn it.","gr-ritual-search")+
 (a.isOwner?btn("ritual:library",study?"Known rituals":"Learn rituals",study?"Return to rituals":"Browse ritual spells","gr-learn"):"")
 const tiles=(!entries.length?classBookPrompt():"")+spells.map(y=>btn("ritualPick:"+y.id,img(y)+'<span><strong>'+esc(y.name)+'</strong><span>Rank '+esc(y.rank??y.system.level?.value)+'</span></span>',y.name,"gr-card"+(x===y?" chosen":"")).replace("<button ","<button "+rarityAttr(y)+" ")).join("")
 const r=x?.system.ritual
 const details=x?'<div class="gr-cover">'+img(x)+'<h2>'+esc(x.name)+'</h2></div><div class="gr-text" data-scroll="ritual-'+esc(x.id)+'"><dl>'+[["Cast",x.system.time?.value],["Cost",x.system.cost?.value],["Primary check",r?.primary?.check],["Secondary casters",r?.secondary?.casters],["Secondary checks",r?.secondary?.checks],["Duration",x.system.duration?.value]].filter(([,v])=>v).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join("")+'</dl>'+descriptionHTML(x,{x,kind:"spell",rank:x.rank??x.system.level?.value})+'</div><div class="gr-tools">'+(a.isOwner?btn("ritual:"+(study?"learn":"cast")+":"+x.id,study?"Learn":"Perform ritual","PF2e","gr-cast"):"")+btn("ritual:sheet:"+x.id,"Sheet")+'</div>':sideJournal()
 return '<section class="grimoire usi-rituals">'+spellPages("rituals")+'<div class="gr-heading"><h2>Rituals</h2>'+search()+controls+'</div><div class="columns book-columns gr-body"><main data-scroll="ritual-list-'+study+'"><div class="gr-grid">'+tiles+'</div>'+(tiles?"":'<p>'+(query?"No matching rituals.":study?"No new rituals found.":"Drop a ritual here or choose Learn rituals.")+'</p>')+'</main><aside class="detail gr-inspector"'+rarityAttr(x)+'>'+details+'</aside></div></section>'
}
async function ritualAction(a,[mode,id],event){
 if(mode==="search"){
 const browser=game.pf2e?.compendiumBrowser,spells=browser?.tabs?.spell
 const text=query.trim()
 if(spells?.getFilterData&&spells.open){
 const filter=await spells.getFilterData()
 if(a!==actor||tab!=="book"||(entry!=="rituals"&&entries.length))return
 const category=filter?.checkboxes?.category
 if(category?.options?.ritual){
 for(const [key,option] of Object.entries(category.options))option.selected=key==="ritual"
 category.selected=["ritual"]
 if(filter.search)filter.search.text=text
 releaseInterface()
 return spells.open({filter})
 }
 }
 if(browser?.openSpellTab){
 releaseInterface()
 return browser.openSpellTab({category:"ritual"},0)
 }
 if(!a.isOwner)return warn("PF2e compendium browser unavailable.")
 if(!ritualCatalog)await ritualAction(a,["library"],event)
 if(a===actor&&ritualCatalog)query=text
 return
 }
 if(mode==="library"){
 if(!a.isOwner)return
 if(ritualCatalog)ritualCatalog=null
 else{
 const pack=game.packs.get("pf2e.spells-srd")
 if(!pack)return warn("The PF2e spell collection is missing. Drag a ritual here instead.")
 const idx=await pack.getIndex({fields:["system.ritual","system.level.value"]})
 const list=idx.filter(x=>x.system?.ritual)
 const docs=list.length?await pack.getDocuments({_id:{$in:list.map(x=>x._id)}}):[]
 if(a!==actor||entry!=="rituals"&&entries.length)return
 ritualCatalog=docs.filter(x=>x.isRitual)
 }
 selected=query="";return
 }
 const x=ritualCatalog?.find(x=>x.id===id)??a.items.get(id)
 if(!x?.isRitual)return
 if(mode==="sheet")return x.sheet.render({force:true})
 if(!a.isOwner)return
 if(mode==="learn")return learnDrop(a,x.uuid,true)
 if(mode==="cast"&&x.actor===a){
 const rituals=a.spellcasting?.get?.("rituals")
 return rituals?.cast?rituals.cast(x):x.toMessage(event,{actualCast:true})
 }
}


// Crafting stays inside the inventory window. PF2e owns the formula list and resource usage.
let craftData=null,craftSelection=""
const craftingBusy=new WeakSet()
function craftLink(a){
 return a.type==="character"&&a.crafting?btn("craft",glyph("hammer")+"Craft","Open crafting · Recipes and preparation","usi-craft-link"):""
}
async function collectRecipes(a){
 if(!a.crafting)return
 const crafting=a.crafting
 try{
 const formulas=await crafting.getFormulas()
 const abilities=await Promise.all(Array.from(crafting.abilities?.values?.()??[]).map(async ability=>({ability,data:await ability.getSheetData()})))
 if(actor===a&&crafting===a.crafting)craftData={a,formulas,abilities}
 }catch(error){console.warn(ID,"Crafting data",error);craftData={a,formulas:[],abilities:[],error:true}}
}
async function learnDrop(a,uuid,ritual){
 if(!a?.isOwner||craftingBusy.has(a))return
 craftingBusy.add(a)
 try{
 const doc=await fromUuid(uuid)
 if(actor!==a||!doc)return
 if(ritual){
 if(!doc.isRitual||doc.type!=="spell")return warn("Drop a ritual spell here.")
 if(a.itemTypes.spell.some(y=>y.uuid===uuid||y.sourceId===uuid||y.isRitual&&doc.slug&&doc.slug===y.slug))return warn("Ritual already known.")
 const src=doc.toObject()
 delete src._id
 src.system.location={value:"rituals"}
 const [added]=await a.createEmbeddedDocuments("Item",[src])
 if(added&&actor===a){entry="rituals";ritualCatalog=null;selected=added.id;query=""}
 return
 }
 if(!doc.isOfType?.("physical")||doc.isIdentified===false||doc.isCurrency)return warn("Drop an identified physical item to learn its formula.")
 const id=doc.actor?doc.sourceId:doc.uuid
 const source=doc.actor&&id?await fromUuid(id):doc
 if(!id||!source?.isOfType?.("physical")||source.actor)return warn("Drop the original item from a compendium or the Items directory.")
 const list=structuredClone(a.system.crafting.formulas??[])
 if(!list.some(f=>f.uuid===id))await a.update({"system.crafting.formulas":[...list,{uuid:id}]})
 if(actor===a){craftSelection=id;query=""}
 }finally{craftingBusy.delete(a)}
}
// Standalone morning preparations. PF2e owns the spell, crafting and equipment data.
function dailyAPI(){
 const api=game.dailies?.api??game.modules?.get?.("pf2e-dailies")?.api
 return typeof api?.openDailiesInterface==="function"?api:null
}
const morningBusy=new WeakSet()
const morningState=a=>a.getFlag(ID,"morning")??{}
const morningItems=a=>Array.from(a.items.contents??a.items.values())
const morningSlug=x=>x.slug||slugOf(x)
const dayTag=x=>x.flags?.[ID]?.morningSource
const dayStaff=x=>x.isIdentified!==false&&x.type==="weapon"&&(x.system.traits?.value?.includes("staff")||x.system.traits?.value?.includes("magical")&&x.system.baseItem==="staff")
const dayFood=x=>x.type==="consumable"&&/^rations?(-|$)/.test(morningSlug(x)??"")&&x.quantity>0
const dayTime=()=>Number(game.time?.worldTime??0)
function dayChoices(a){
 const all=morningItems(a),options=[]
 const features=all.filter(x=>["feat","heritage","equipment","action"].includes(x.type)&&!dayTag(x))
 const skillOptions=Object.entries(a.skills??{}).filter(([k,s])=>!s.lore&&s.rank===0&&/^[a-z-]+$/.test(k)).map(([k,s])=>[k,ruleName(k)])
 const languages=Object.entries(globalThis.CONFIG?.PF2E?.languages??{}).filter(([k])=>!Array.from(a.system.details?.languages?.value??[]).includes(k))
 const tags=rollToggles(a)
 for(const x of features){
 const slug=morningSlug(x)
 const native=tags.some(t=>t.itemId===x.id&&t.suboptions?.length)
 if(native)continue
 if(["ancestral-longevity","flexible-studies"].includes(slug))options.push({x,kind:"skill",list:skillOptions})
 if(slug==="ancestral-linguistics")options.push({x,kind:"language",list:languages})
 }
 return options
}
function dailySlots(){
 const slots=[]
 let rank=0
 for(const e of entries){
 if(e.isFocusPool||e.isInnate||e.isRitual||e.isItems||!(e.isPrepared||e.isSpontaneous))continue
 for(const [key,slot] of Object.entries(e.system?.slots??{})){
 const r=Number(key.replace("slot",""))
 if(!Number.isInteger(r)||r<=0||!slot.max)continue
 rank=Math.max(rank,r)
 if(e.isPrepared&&!e.isFlexible)for(const [i,p] of (slot.prepared??[]).entries()){
 if(p?.id&&!p.expended)slots.push({e,r,i,id:p.id,value:e.id+"-"+r+"-"+i,label:e.name+" · "+r+" · "+(actor.items.get(p.id)?.name||"Slot "+(i+1))})
 }
 }
 }
 return {rank,slots}
}
function daySelect(key,caption,list,def=""){
 return '<label>'+esc(caption)+'<select data-morning="'+esc(key)+'"><option value="">–</option>'+list.map(([k,label])=>'<option value="'+esc(k)+'" '+(k===def?"selected":"")+'>'+esc(label)+'</option>').join("")+'</select></label>'
}
const morningDrafts=new WeakMap()
async function registerMorningEffect(a,uuid){
 if(!a?.isOwner||a.type!=="character")return
 const doc=await fromUuid(uuid)
 if(!doc||a!==actor||tab!=="daily")return
 if(doc.type!=="effect"||doc.actor||doc.visible===false)return warn("Drop an effect from Items or a visible compendium.")
 const list=a.getFlag(ID,"morningEffects")??[]
 if(list.some(x=>x.uuid===uuid))return
 await a.setFlag(ID,"morningEffects",[...list,{uuid,name:doc.name}])
}
function morningEffects(a){
 const options=a.getFlag(ID,"morningEffects")??[]
 return options.map(({uuid,name},i)=>{
 const current=morningItems(a).find(x=>dayTag(x)===a.uuid&&x.flags[ID].morningEffect===uuid)
 return '<div class="usi-day-line">'+btn("morning:effect:"+i,(current?"✓ ":"")+esc(name),current?"Open active effect":"Apply until expiration or next rest",current?"on":"")+btn("morning:forgetEffect:"+i,"×","Remove from daily list")+'</div>'
 }).join("")+'<small>Drop a PF2e effect here to save it as a daily option. Click its name to apply it.</small>'
}
function dayPanel(a){
 if(a.type!=="character"||!a.isOwner)return ""
 const {formulas=[],abilities:preparations=[],error}=craftData?.a===a?craftData:{}
 const inv=investment(a),state=morningState(a),draft=morningDrafts.get(a)??{}
 const stuff=a.inventory.contents,food=stuff.filter(dayFood),staves=stuff.filter(dayStaff)
 const {rank,slots}=dailySlots()
 const heading=(icon,title)=>'<h3>'+glyph(icon)+esc(title)+'</h3>'
 const linked=(key,x,sub="")=>btn(key,img(x)+'<span>'+esc(x.name)+'</span><small>'+esc(sub)+'</small>',x.name,"usi-day-link")
 const spells=entries.filter(e=>e.isPrepared).map(e=>{
 const list=groups.filter(g=>g.e.id===e.id&&g.fixed).flatMap(g=>g.list)
 return linked("morning:book:"+e.id,e,list.filter(y=>!y.empty).length+" / "+list.length)
 }).join("")
 const investments=stuff.filter(investable).map(x=>linked("morning:invest:"+x.id,x,x.isInvested?"Invested ✓":"Invest")).join("")
 const staff=stuff.find(x=>x.id===state.staff)
 const abilities=rollToggles(a).map((t,i)=>{
 if(!t.suboptions?.length)return ""
 return '<label>'+esc(loc(t.label||t.option))+'<select data-option="'+i+'" '+(!t.enabled?"disabled":"")+'>'+t.suboptions.map(o=>'<option value="'+esc(o.value)+'" '+(o.selected?"selected":"")+'>'+esc(loc(o.label))+'</option>').join("")+'</select></label>'
 }).join("")
 const special=morningItems(a).filter(x=>!dayTag(x)&&["feat","action","equipment","heritage"].includes(x.type)&&/daily preparations?|ежедневн.{0,4} подготов/i.test(x.system.description?.value??""))
 const choices=dayChoices(a).map(({x,list})=>daySelect(x.id,x.name,list,draft[x.id])).join("")
 const custom=a.getFlag(ID,"dailyTasks")??[]
 const tasks=custom.map((name,i)=>'<div class="usi-day-line">'+btn("morning:task:"+i,(state.tasks?.includes(name)?"✓ ":"")+esc(name),"Toggle daily task",state.tasks?.includes(name)?"on":"")+btn("morning:remove:"+i,"×","Remove task")+'</div>').join("")
 const familiar=a.familiar
 const familiarPanel=familiar?heading("user","Familiar · "+familiar.name)+btn("morning:familiar","Familiar sheet")+(familiar.isOwner?btn("morning:familiarAdd","+ Ability"):"")+morningItems(familiar).filter(x=>x.type==="action").map(x=>'<div class="usi-day-line">'+linked("morning:familiarSheet:"+x.id,x)+(familiar.isOwner&&dayTag(x)?btn("morning:familiarRemove:"+x.id,"×","Remove daily ability"):"")+'</div>').join(""):""
 const pending=choices+(rank&&staves.length?daySelect("staff","Prepare staff · "+rank+" charges",staves.map(x=>[x.id,x.name]),draft.staff)+(slots.length?daySelect("slot","Optional extra spell slot",slots.map(s=>[s.value,s.label]),draft.slot):""):"")+(food.length?daySelect("food","Consume one ration",food.map(x=>[x.id,x.name]),draft.food):"")
 const result=(state.summary??[]).map(t=>'<p>'+esc(t)+'</p>').join("")
 const staffPanel=staff&&dayTime()-state.time<86400?heading("crystal",staff.name)+'<div class="usi-day-line">'+btn("morning:less","−","Spend one charge")+'<b>'+state.charges+' / '+state.max+' charges</b>'+btn("morning:more","+","Restore one charge")+'</div>'+btn("doc:"+staff.id,"Staff sheet"):""
 const tools=btn("tab:character","Character")+btn("morning:craft",glyph("hammer")+"Craft")+btn("tab:book","Spellbook")+(dailyAPI()?btn("morning:external","PF2e Dailies","Open class-specific preparations"):"")
 return '<div class="usi-morning"><header><h2>'+glyph("coffee")+' Daily Prep</h2>'+tools+'</header><div class="usi-day-columns">'+
 '<aside data-scroll="day-preparation">'+heading("coffee","Daily preparations")+(state.done?'<strong>Prepared · until next rest</strong>'+result+staffPanel:'<p>Daily choices apply together. Crafting and equipment use their own controls.</p>'+pending+btn("morning:apply","Complete preparations","Confirm daily choices","on"))+
 flexControls(a)+heading("scroll","Checklist")+tasks+btn("morning:add","+ Daily task")+heading("star","Daily effects")+morningEffects(a)+(abilities?heading("settings","Character options")+abilities:"")+familiarPanel+'</aside>'+
 '<aside class="usi-preparation" data-scroll="day-craft">'+craftPreparation(a,formulas,preparations,error)+btn("morning:craft","Manage formulas")+'</aside>'+
 '<aside data-scroll="day-magic">'+heading("book","Prepared spells")+(spells||btn("tab:book","Open spellbook"))+heading("attune","Investments · "+inv.total+" / "+inv.max)+investments+btn("morning:magic","Magic Items")+(special.length?heading("feather","Daily abilities")+special.map(x=>linked("doc:"+x.id,x)).join(""):"")+'</aside></div></div>'
}
async function clearMorning(a){
 if(!a?.isOwner||a.type!=="character")return
 for(const target of [a,a.familiar]){
 if(!target?.isOwner)continue
 const ids=morningItems(target).filter(x=>dayTag(x)===a.uuid).map(x=>x.id)
 if(ids.length)await target.deleteEmbeddedDocuments("Item",ids)
 }
 if(a.getFlag(ID,"morning"))await a.unsetFlag(ID,"morning")
 if(investment(a).used)await dailyInvest(a)
 morningDrafts.delete(a)
}
async function applyMorning(a){
 if(morningState(a).done)return
 const draft={...morningDrafts.get(a)},rules=[],summary=[]
 for(const {x,kind,list} of dayChoices(a)){
 const choice=list.find(([k])=>k===draft[x.id])
 if(!choice)continue
 const [value,name]=choice
 rules.push(kind==="skill"?{key:"ActiveEffectLike",mode:"upgrade",path:"system.skills."+value+".rank",value:1}:{key:"ActiveEffectLike",mode:"add",path:"system.details.languages.value",value})
 summary.push(x.name+" · "+name)
 }
 const staff=draft.staff?a.items.get(draft.staff):null,food=draft.food?a.items.get(draft.food):null,{rank,slots}=dailySlots()
 const slot=slots.find(s=>s.value===draft.slot)
 if(draft.staff&&(!staff||!dayStaff(staff)||!rank)||draft.food&&(!food||!dayFood(food))||draft.slot&&(!staff||!slot))return warn("Review your daily choices and available spell slots.")
 const max=staff?rank+(slot?.r??0):0
 if(staff)summary.push(staff.name+" · "+max+" charges"+(slot?" · Spend "+slot.label:""))
 if(food)summary.push(food.name+" · 1 serving")
 if(!await askDusk(["Finish preparations until the next long rest?",...summary,staff?"Confirm that your spell list includes a spell from this staff.":""].filter(Boolean).join("\n")))return
 if(actor!==a||!a.isOwner||morningState(a).done)return
 if(staff&&(staff!==a.items.get(staff.id)||dailySlots().rank!==rank))return warn("Staff or spell slots changed.")
 if(slot&&!dailySlots().slots.some(s=>s.value===slot.value&&s.id===slot.id))return warn("The selected spell slot changed.")
 if(food&&(!a.items.has(food.id)||!dayFood(food)))return warn("Rations changed.")
 let effect,spent=false,committed=false
 try{
 if(rules.length)[effect]=await a.createEmbeddedDocuments("Item",[{type:"effect",name:"Daily preparations",img:"icons/svg/book.svg",flags:{[ID]:{morningSource:a.uuid}},system:{duration:{value:-1,unit:"unlimited",expiry:null},tokenIcon:{show:false},rules}}])
 if(rules.length&&!effect)throw Error("PF2e could not apply the daily choices.")
 if(slot){await slot.e.setSlotExpendedState(slot.r,slot.i,true);spent=true}
 await a.setFlag(ID,"morning",{done:true,time:dayTime(),staff:staff?.id??null,charges:max,max,summary})
 committed=true
 if(food){
 if(food.uses?.value>1)await food.update({"system.uses.value":food.uses.value-1})
 else if(food.quantity>1)await food.update({"system.quantity":food.quantity-1,...(food.uses?.max?{"system.uses.value":food.uses.max}:{})})
 else await food.delete()
 }
 morningDrafts.delete(a)
 }catch(err){
 if(committed)await a.update({["flags."+ID+".morning.done"]:false})
 if(spent)await slot.e.setSlotExpendedState(slot.r,slot.i,false)
 if(effect)await effect.delete()
 throw err
 }
}
async function morningAction(a,[op,id]){
 if(a!==actor||!a.isOwner||a.type!=="character"||tab!=="daily"||morningBusy.has(a))return
 morningBusy.add(a)
 try{
 if(op==="external"&&dailyAPI()){releaseInterface();return await dailyAPI().openDailiesInterface(a)}
 if(op==="book"){entry=id;return open("book")}
 if(op==="craft"||op==="magic"){open("bag");bagCategory=op;return}
 if(op==="invest"){const x=a.items.get(id);if(x&&investable(x))return await changeEquipment(()=>investGear(x));return}
 if(op==="flex")return await prepareFlex(a,Number(id))
 if(op==="effect"||op==="forgetEffect"){
 const list=a.getFlag(ID,"morningEffects")??[],option=list[Number(id)]
 if(!option)return
 if(op==="forgetEffect")return await a.setFlag(ID,"morningEffects",list.filter(x=>x.uuid!==option.uuid))
 const current=morningItems(a).find(x=>dayTag(x)===a.uuid&&x.flags[ID].morningEffect===option.uuid)
 if(current)return current.sheet.render({force:true})
 const doc=await fromUuid(option.uuid)
 if(!doc||doc.type!=="effect"||doc.actor||doc.visible===false)return warn("This effect is no longer available.")
 if(!await askDusk("Apply "+doc.name+" until expiration or the next rest?")||actor!==a||!a.isOwner)return
 const src=doc.toObject();delete src._id
 src.flags??={};src.flags[ID]={morningSource:a.uuid,morningEffect:option.uuid}
 return await a.createEmbeddedDocuments("Item",[src])
 }
 if(op==="apply")return await applyMorning(a)
 const state=morningState(a)
 if(op==="more"||op==="less"){
 if(!state.staff||!state.done||dayTime()-state.time>=86400)return
 return await a.setFlag(ID,"morning.charges",Math.min(state.max,Math.max(0,state.charges+(op==="more"?1:-1))))
 }
 const list=a.getFlag(ID,"dailyTasks")??[]
 if(op==="add"){
 const name=(await askDusk("Daily task",""))?.trim()
 if(name&&a===actor&&!list.includes(name))await a.setFlag(ID,"dailyTasks",[...list,name])
 return
 }
 if(op==="remove"||op==="task"){
 const name=list[Number(id)]
 if(!name)return
 const set=new Set(state.tasks??[])
 if(op==="remove"){await a.setFlag(ID,"dailyTasks",list.filter(t=>t!==name));set.delete(name)}
 else if(set.has(name))set.delete(name);else set.add(name)
 return await a.setFlag(ID,"morning.tasks",[...set])
 }
 const f=a.familiar
 if(!f)return
 if(op==="familiar")return eligible(f)?launch(f):f.sheet.render({force:true})
 if(op==="familiarSheet")return f.items.get(id)?.sheet.render({force:true})
 if(!f.isOwner)return
 if(op==="familiarRemove"&&dayTag(f.items.get(id)??{})===a.uuid)return await f.deleteEmbeddedDocuments("Item",[id])
 if(op==="familiarAdd"){
 const pack=game.packs.get("pf2e.familiar-abilities")
 if(!pack||pack.visible===false)return warn("Familiar abilities compendium unavailable.")
 const limit=a.system.attributes.familiarAbilities?.value??0
 const current=morningItems(f).filter(x=>x.type==="action")
 if(limit&&current.length>=limit)return warn("Familiar ability limit reached.")
 const options=Array.from((await pack.getIndex()).values()).filter(x=>x.type==="action"&&!current.some(y=>y.sourceId===x.uuid||y.name===x.name)).sort((x,y)=>x.name.localeCompare(y.name))
 if(!options.length)return warn("No available abilities.")
 releaseInterface()
 const pick=await foundry.applications.api.DialogV2.prompt({window:{title:"Select familiar ability"},content:'<select name="ability">'+options.map(x=>'<option value="'+esc(x._id)+'">'+esc(x.name)+'</option>').join("")+'</select>',ok:{label:"Prepare",callback:(_,b)=>b.form.elements.ability.value},rejectClose:false})
 if(!pick||a!==actor||a.familiar!==f||!f.isOwner)return
 const doc=await pack.getDocument(pick)
 if(!doc||doc.type!=="action")return
 const src=doc.toObject();delete src._id
 src.flags??={};src.flags[ID]={morningSource:a.uuid}
 await f.createEmbeddedDocuments("Item",[src])
 }
 }finally{morningBusy.delete(a)}
}


async function chooseDailyItem(title,choices,help){
 if(!choices.length)return warn("No available choices.")
 const content='<p>'+esc(help)+'</p><select name="choice" style="width:100%">'+choices.map(([id,label])=>'<option value="'+esc(id)+'">'+esc(label)+'</option>').join("")+'</select>'
 releaseInterface()
 return foundry.applications.api.DialogV2.prompt({window:{title},content,ok:{label:"Prepare",callback:(_,b)=>b.form.elements.choice.value},rejectClose:false})
}
const hasDayFeature=(a,slug)=>morningItems(a).some(x=>x.type==="feat"&&morningSlug(x)===slug&&!dayTag(x))
async function commonTalisman(a,ability){
 if(!hasDayFeature(a,"talisman-dabbler-dedication")||!ability?.isDailyPrep)return
 const pack=game.packs.get("pf2e.equipment-srd")
 if(!pack||pack.visible===false)return warn("Equipment compendium unavailable.")
 const idx=await pack.getIndex({fields:["system.traits.value","system.traits.rarity","system.level.value"]})
 const cap=Math.min(a.level,ability.maxItemLevel)
 const eligible=Array.from(idx.values()).filter(x=>x.system?.traits?.value?.includes("talisman")&&x.system.traits.rarity==="common"&&x.system.level?.value<=cap)
 eligible.sort((x,y)=>x.system.level.value-y.system.level.value||x.name.localeCompare(y.name))
 const id=await chooseDailyItem("Talisman Dabbler",eligible.map(t=>[t._id,"Lv. "+t.system.level.value+" · "+t.name]),"Choose a common talisman. Its formula will be added to your list if needed.")
 if(!id||!eligible.some(x=>x._id===id))return
 const item=await pack.getDocument(id)
 if(!item||actor!==a||!a.isOwner||!ability.canCraft(item,{warn:true})||!hasDayFeature(a,"talisman-dabbler-dedication"))return
 const formulas=a.system.crafting.formulas
 if(!formulas.some(f=>f.uuid===item.uuid))await a.update({"system.crafting.formulas":[...formulas,{uuid:item.uuid}]})
 if(actor!==a)return
 const current=a.crafting.abilities.get(ability.slug)
 if(current?.canCraft(item,{warn:true}))await current.prepareFormula(item.uuid)
}
function flexibleSlots(a){
 const enhanced=hasDayFeature(a,"improved-flexibility")
 return enhanced?[8,14]:hasDayFeature(a,"combat-flexibility")?[8]:[]
}
async function prepareFlex(a,limit){
 if(!flexibleSlots(a).includes(limit)||morningState(a).done)return
 const occupied=()=>morningItems(a).some(x=>dayTag(x)===a.uuid&&x.flags[ID].flexLevel===limit)
 if(occupied())return
 const pack=game.packs.get("pf2e.feats-srd")
 if(!pack||pack.visible===false)return warn("Feat compendium unavailable.")
 const index=await pack.getIndex({fields:["system.slug","system.traits.value","system.category","system.level.value","system.prerequisites.value","system.onlyLevel1"]})
 const list=Array.from(index.values()).filter(f=>f.type==="feat"&&f.system?.category==="class"&&f.system.traits.value.includes("fighter")&&f.system.level.value<=limit&&!a.itemTypes.feat.some(x=>x.sourceId===f.uuid||x.slug&&x.slug===f.system.slug))
 list.sort((l,r)=>l.system.level.value-r.system.level.value||l.name.localeCompare(r.name))
 const id=await chooseDailyItem("Combat Flexibility",list.map(f=>[f._id,"Lv. "+f.system.level.value+" · "+f.name]),"Choose a fighter feat for today. Check prerequisites before confirming.")
 if(!id||!list.some(t=>t._id===id))return
 const doc=await pack.getDocument(id)
 if(!doc||a!==actor||!a.isOwner)return
 const status=featStatus(a,doc,{n:a.level,group:{id:"class"}})
 if(status.missing.length)return warn(status.missing.join(" · "))
 const required=(doc.system.prerequisites?.value??[]).map(x=>x.value)
 if(!await askDusk("Prepare "+doc.name+" until your next rest?"+(required.length?"\nRequires "+required.join(", "):"")))return
 if(a!==actor||!a.isOwner||occupied()||morningState(a).done||!flexibleSlots(a).includes(limit))return
 const src=doc.toObject();delete src._id
 src.system.location=null
 src.flags??={};src.flags[ID]={morningSource:a.uuid,flexLevel:limit}
 await a.createEmbeddedDocuments("Item",[src])
}
function flexControls(a){
 return flexibleSlots(a).map(limit=>{
 const item=morningItems(a).find(x=>dayTag(x)===a.uuid&&x.flags[ID].flexLevel===limit)
 return item?btn("doc:"+item.id,esc(item.name),"Prepared fighter feat"):morningState(a).done?"":btn("morning:flex:"+limit,"+ Combat Flexibility · Lv. "+limit)
 }).join("")
}

function isDailyAbility({ability,data}){
 return !!(ability.isDailyPrep||data.isDailyPrep||data.isAlchemical||ability.isAlchemical)
}
function dailyCraftState(a,abilities){
 const entries=abilities.filter(isDailyAbility),complete=!!a.flags?.pf2e?.dailyCraftingComplete
 let total=0,problem=""
 const costs=new Map()
 for(const {ability,data} of entries){
 const batches=data.prepared.reduce((n,f)=>n+(f.batches??1),0)
 if(data.insufficient||data.maxSlots>0&&batches>data.maxSlots)problem="Too many batches · "+data.label
 for(const f of data.prepared){
 if(f.expended)continue
 if(!ability.canCraft(f.item,{warn:false}))problem="Check formula · "+f.item.name
 total+=f.quantity??1
 }
 if(ability.resource){
 const key=ability.resource
 costs.set(key,(costs.get(key)??0)+(data.resourceCost??0))
 }
 }
 for(const [key,cost] of costs){
 const res=a.getResource?.(key)
 if(!res||cost>res.value)problem="Not enough "+(res?.label?loc(res.label):key)+" · "+(res?.value??0)+" / "+cost
 }
 const status=complete?"Completed · Rest to prepare again":!entries.length?"No daily crafting ability":problem||(!total?"Choose formulas to prepare":total+" temporary item"+(total===1?"":"s")+" ready")
 return {entries,complete,problem,total,status,ready:!complete&&!!total&&!problem}
}
function dailyCraftRow(a,abilities){
 const state=dailyCraftState(a,abilities)
 const action=(key,label,enabled,tip)=>btn("make:"+key,label,tip,enabled?"on":"").replace("<button ","<button "+(enabled&&a.isOwner?"":"disabled "))
 return '<section class="usi-day-craft"><h3>'+glyph("hammer")+' Daily Craft</h3><small class="'+(state.problem&&!state.complete?"warn":"")+'">'+esc(state.status)+'</small><div>'+
 action("daily","Perform Daily Crafting",state.ready,"Create all prepared temporary items with PF2e")+
 action("reset","Reset",state.complete,"Remove temporary items and restore daily crafting resources")+'</div></section>'
}
async function runDailyCraft(a,op){
 const api=a.crafting
 const getState=async()=>{
 const entries=Array.from(api.abilities.values()).filter(x=>x.isDailyPrep||x.isAlchemical)
 return dailyCraftState(a,await Promise.all(entries.map(async ability=>({ability,data:await ability.getSheetData()}))))
 }
 const state=await getState()
 if(a!==actor||api!==a.crafting||!a.isOwner)return
 if(op==="reset"){
 if(!state.complete)return
 if(await askDusk("Reset daily crafting? PF2e will delete all temporary items in this inventory and restore daily crafting resources.")&&actor===a&&a.isOwner&&api===a.crafting&&a.flags?.pf2e?.dailyCraftingComplete)await api.resetDailyCrafting()
 return
 }
 if(!state.ready)return warn(state.status)
 const summary=s=>s.entries.flatMap(r=>[
 ...r.data.prepared.filter(f=>!f.expended).map(f=>r.data.label+" · "+f.item.name+" ×"+f.quantity),
 ...(r.ability.resource?[r.ability.resource+" −"+r.data.resourceCost]:[])
 ]).join("\n")
 if(!await askDusk("Create these temporary items and spend the listed resources?\n"+summary(state)))return
 const live=await getState()
 if(actor!==a||!a.isOwner||a.crafting!==api)return
 if(!live.ready||summary(live)!==summary(state))return warn("Daily preparation changed. Review it and try again.")
 await api.performDailyCrafting()
}
function craftPreparation(a,formulas,abilities,error){
 const section=({ability,data},i)=>{
 const daily=isDailyAbility({ability,data})
 const title=esc(data.label||ability.slug),res=data.resource
 const cost=res?'<small>'+esc(loc(res.label||ability.resource))+' · '+esc(res.value)+' / '+esc(res.max)+' · Cost '+esc(data.resourceCost)+'</small>':""
 const count=data.prepared.reduce((n,f)=>n+(f.batches??1),0)
 const limit=[Number.isFinite(data.maxItemLevel)?"Up to level "+Math.floor(data.maxItemLevel):"",data.maxSlots?count+" / "+data.maxSlots+" batches":""].filter(Boolean).join(" · ")
 const prepared=data.prepared.map((f,j)=>{
 const ctl=(k,text,title)=>a.isOwner?btn("make:"+k+":"+i+":"+j,text,title):""
 return '<div class="usi-prepared'+(f.expended?" expended":"")+'">'+btn("recipe:"+f.uuid,img(f.item)+'<span>'+esc(f.item.name)+'</span><b>×'+esc(f.quantity)+'</b>',f.item.name,"usi-prep-name").replace("<button ","<button "+rarityAttr(f.item)+" ")+'<div>'+(!daily&&!f.expended?ctl("produce","Create","Craft from the prepared formula"):"")+ctl("expended",f.expended?"Restore":"Spend","Toggle formula use")+(data.isAlchemical?ctl("signature",f.isSignatureItem?"★":"☆","Signature item"):"")+ctl("less","−","Decrease quantity")+ctl("more","+","Increase quantity")+ctl("remove","×","Unprepare")+'</div></div>'
 }).join("")
 const eligible=daily&&a.isOwner?formulas.filter(f=>ability.canCraft(f.item,{warn:false})).sort((x,y)=>x.item.name.localeCompare(y.item.name)):[]
 const talismans=daily&&a.isOwner&&hasDayFeature(a,"talisman-dabbler-dedication")&&/talisman/i.test(ability.slug)&&!(data.maxSlots&&count>=data.maxSlots)?btn("make:talisman:"+i,"+ Common talisman","Choose an eligible common talisman"):""
 const choose=!daily||!a.isOwner?"":eligible.length?'<select data-daily-formula="'+i+'" aria-label="Add formula to '+title+'" '+(data.maxSlots&&count>=data.maxSlots?"disabled":"")+'><option value="">+ Prepare formula</option>'+eligible.map(f=>'<option value="'+esc(f.uuid)+'">'+esc(f.item.name)+' · Lv. '+esc(f.item.level)+'</option>').join("")+'</select>':'<small>No eligible formulas yet. Drop a formula into Craft.</small>'
 return '<section class="usi-day-ability"><h3>'+title+'</h3><small>'+esc(limit)+'</small>'+cost+prepared+choose+talismans+'</section>'
 }
 const draw=daily=>abilities.map((row,i)=>isDailyAbility(row)===daily?section(row,i):"").join("")
 return (error?'<p>Could not load formulas.</p>':"")+dailyCraftRow(a,abilities)+draw(true)+draw(false)
}

function craftPanel(a){
 const {formulas,abilities,error}=craftData?.a===a?craftData:{formulas:[],abilities:[]}
 const active=formulas.filter(f=>match(f.item.name)).sort((u,v)=>u.item.level-v.item.level||u.item.name.localeCompare(v.item.name))
 const picked=active.find(f=>f.uuid===craftSelection)??active[0]
 const controls=(k,text,tip="",cls="")=>a.isOwner?btn("make:"+k,text,tip,cls):""
 const preparation=craftPreparation(a,formulas,abilities,error)
 const stats='<div class="usi-bench-top">'+btn("craftBack",glyph("bag")+"Inventory","Back to inventory")+btn("roll:crafting",'Crafting <span class="usi-rank-'+(a.skills?.crafting?.rank??0)+'">'+sign(a.skills?.crafting?.mod)+'</span>',"Roll Crafting")+btn("wallet",shopCoins(a.inventory.currency??a.inventory.coins),"Edit wallet")+btn("shop","Shop","Drag an item here to learn the formula")+'</div>'
 const list=active.map(f=>btn("recipe:"+f.uuid,img(f.item)+'<span>'+esc(f.item.name)+'</span><small>Lv. '+esc(f.item.level)+' · DC '+esc(f.dc)+'</small>',f.item.name,"usi-recipe"+(f===picked?" on":"")).replace("<button ","<button "+rarityAttr(f.item)+" ")).join("")
 let detail=sideJournal()
 if(picked){
 const f=picked,x=f.item
 const options=abilities.map(({ability,data},i)=>ability.canCraft(x,{warn:false})?controls((data.isPrepared||data.isDailyPrep?"prepare":"direct")+":"+i,(data.isPrepared||data.isDailyPrep?"Prepare · ":"Create · ")+esc(data.label)):"").join("")
 const action=a.isOwner?'<div class="usi-craft-controls"><label>Quantity<input data-craft-count type="number" step="1" min="1" max="9999" value="'+esc(f.batchSize??1)+'"></label>'+controls("roll","Craft · DC "+esc(f.dc),"Roll Crafting using PF2e","on")+options+controls("sheet","Sheet")+controls("forget","Forget")+'</div>':""
 detail='<div class="bag-profile">'+img(x)+'<div><strong>'+esc(x.name)+'</strong><span>Level '+esc(x.level)+' · Batch '+esc(f.batchSize)+'</span></div></div><div class="usi-recipe-scroll" data-scroll="recipe-'+esc(f.uuid)+'"><div class="gear-stats">'+itemValueHTML(x)+'</div>'+descriptionHTML(x,{x,kind:"gear"})+'</div>'+action
 }
 const info=error?"Could not load formulas. Check the PF2e sheet.":query?"No matching formulas.":"Drag items from the shop or a compendium here to learn their formulas."
 return '<div class="inventory usi-workbench"><aside class="usi-preparation" data-scroll="crafting-abilities"><h2>Preparation</h2>'+preparation+btn("morningOpen","Daily Prep")+btn("native","PF2e sheet")+'</aside><main class="pack">'+stats+'<header><h2>Formulas</h2>'+search()+'<b>'+active.length+' / '+formulas.length+'</b></header><div class="usi-recipes" data-scroll="craft-recipes">'+(list||'<p>'+info+'</p>')+'</div><small>Drop an item here to learn its formula.</small></main><aside class="gear-info detail"'+rarityAttr(picked?.item)+' data-recipe="'+esc(picked?.uuid||"")+'">'+detail+'</aside></div>'
}
async function craftAction(a,[op,index,position],event){
 if(!a.isOwner||!a.crafting||craftData?.a!==a||craftingBusy.has(a))return
 craftingBusy.add(a)
 try{
 const api=a.crafting,ref=craftData.abilities[+index]
 if(ref&&api.abilities.get(ref.ability.slug)!==ref.ability)return warn("Preparation changed. Try again.")
 if(op==="daily"||op==="reset")return await runDailyCraft(a,op)
 if(op==="talisman"&&ref)return await commonTalisman(a,api.abilities.get(ref.ability.slug))
 if(op==="choose"){
 const ability=ref&&api.abilities.get(ref.ability.slug),uuid=event?.target?.value
 const f=(await api.getFormulas()).find(x=>x.uuid===uuid)
 if(actor!==a||api!==a.crafting||!ability||!isDailyAbility(ref)||!f||!ability.canCraft(f.item,{warn:true}))return
 return await ability.prepareFormula(f.uuid)
 }
 const id=host.querySelector("[data-recipe]")?.dataset.recipe
 const f=(await api.getFormulas()).find(f=>f.uuid===id)
 const ability=ref&&api.abilities.get(ref.ability.slug)
 if(actor!==a||api!==a.crafting)return
 if(position!==undefined){
 const n=Number(position),row=ref?.data.prepared[n]
 if(!row||!ability||ability.preparedFormulaData[n]?.uuid!==row.uuid)return warn("Preparation changed. Try again.")
 if(op==="expended")return await ability.toggleFormulaExpended(n)
 if(op==="signature")return await ability.toggleSignatureItem(row.uuid)
 if(op==="remove")return await ability.unprepareFormula(n)
 if(op==="less"||op==="more")return await ability.setFormulaQuantity(n,op==="less"?"decrease":"increase")
 if(op==="produce"){
 if(isDailyAbility(ref))return warn("Use Perform Daily Crafting.")
 if(row.expended||ability.resource&&!a.getResource(ability.resource)?.value)return warn("No uses remaining.")
 return await ability.craft(n,{consume:true})
 }
 return
 }
 if(!f)return warn("Select a known formula.")
 if(op==="sheet")return f.item.sheet.render({force:true})
 if(op==="forget"){
 if(craftData.abilities.some(r=>r.data.prepared.some(p=>p.uuid===id)))return warn("Unprepare this formula first.")
 if(await askDusk("Forget the formula for "+f.item.name+"?"))await a.update({"system.crafting.formulas":a.system.crafting.formulas.filter(g=>g.uuid!==id)})
 return
 }
 if(op==="roll"){
 const quantity=Number(host.querySelector("[data-craft-count]")?.value)
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>9999)return warn("Enter a quantity from 1 to 9999.")
 return await game.pf2e.actions.craft({item:f.item,quantity,actors:a,event,difficultyClass:{value:f.dc,visible:true,scope:"check"}})
 }
 if(!ability?.canCraft(f.item,{warn:true}))return
 if(op==="prepare")return await ability.prepareFormula(id)
 if(op==="direct"&&!ability.isPrepared&&!isDailyAbility(ref))return await ability.craft(f.item,{consume:true})
 }finally{craftingBusy.delete(a)}
}

function usiRussianText(value,dict){
 if(!value)return value
 const key=value.trim().replace(/\s+/g," ").replace(/^End turn$/, "End Turn")
 let out=Object.hasOwn(dict,key)?dict[key]:null
 if(!out)out=key.replace(/^Level (\d+) choices$/,"Выбор на $1-м уровне")
 .replace(/^Features & feats at level (\d+)$/,"Умения и способности · Уровень $1")
 .replace(/^Current · Level (\d+)/,"Текущий уровень · $1")
 .replace(/ · (\d+) (remaining|left)$/," · Осталось $1")
 .replace(/(\d+)% HP$/,"$1% ОЗ")
 .replace(/^(Walk|Fly|Climb|Swim|Burrow) (\d+) ft$/,(_,mode,n)=>dict[mode]+" "+n+" фт")
 .replace(/^([A-Za-z]+) · (Prepared|Spontaneous) · (Primal|Arcane|Divine|Occult) · ([A-Z]{3})$/,m=>m.split(" · ").map(k=>dict[k]||k).join(" · "))
 .replace(/^(Level|Rank|Lore|Total|Magic Items|Hardness|AC|Shield|Current level)(\s*[·:]?\s+\d.*)$/i,(_,k,n)=>({
 "level":"Уровень","rank":"Ранг","lore":"Знания","total":"Итого","magic items":"Магические предметы","hardness":"Твёрдость","ac":"КБ","shield":"Щит","current level":"Текущий уровень"
 })[k.toLowerCase()]+n)
 .replace(/^(\d+) remaining$/,"Осталось $1")
 .replace(/^Level up · (\d+)$/,"Повысить уровень до $1")
 .replace(/^([+−–-]) More rows$/,"$1 Добавить ряд")
 .replace(/^([+−–-]) Fewer rows$/,"$1 Убрать ряд")
 .replace(/^(\d+) ft$/,"$1 фт")
 if(out===key)return value
 return value.replace(value.trim(),out)
}
function usiRussianUI(root){
 if(!/^ru(?:-|$)/i.test(game.i18n?.lang||""))return
 const dict=game.i18n.translations?.USIRussian
 if(!dict)return
 const skip='[contenteditable=true],input,textarea,script,style,svg,code,pre,blockquote,.lore-page,.pc-copy,.nc-prose,.dusk-reading,.item-description,.description,[data-description],.pc-identity h2,.pc-origin-card:not(.unchosen) strong,.dusk-bio,.adv-id strong,[data-card],.quick-name,.nc-item,.gear-socket:not(.empty) small,.bag-profile strong,.turn-face,.tone-title'
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 for(let node;node=walk.nextNode();){
  const parent=node.parentElement
  if(!parent||!/[a-z]/i.test(node.data)||parent.closest(skip))continue
  if(parent.closest("option:not([value])"))continue
  const next=usiRussianText(node.data,dict)
  if(next!==node.data)node.data=next
 }
 for(const el of root.querySelectorAll("[placeholder],[data-tip],[aria-label]")){
  if(el.closest("[data-card],.pc-copy,.nc-prose,.dusk-reading"))continue
  for(const key of ["placeholder","data-tip","aria-label"]){
   const text=el.getAttribute(key)
   if(text)el.setAttribute(key,usiRussianText(text,dict))
  }
 }
}
