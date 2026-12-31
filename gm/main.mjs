import {quickDirectories} from "./directories.mjs"
import {openStudio, installStudio} from "./studio.mjs"
import {installPicker} from "./picker-editor.mjs"

const id="ultimate-slop-interface", catalog="aftermath-quick-directories", studio="aftermath-token-studio"
const feature=k=>game.modules.get(id)?.api?.enabled?.(k)!==false
const active=key=>game.modules.get(key)?.active

Hooks.once("init",()=>{
 if(feature("directories")&&!active(catalog))quickDirectories.init()
 if(!active(studio)){
  if(feature("studio"))installStudio()
  if(feature("imageEditor"))installPicker()
 }
})

// Copy only existing, compatible client preferences. Leave the originals intact.
async function importPreferences(){
 for(const key of ["favorites","recent","viewMode","actorTileSize","sceneTileSize","itemTileSize","lastTab","collapsedFolders","sidebarWidths","windowSizes"]){
  try{
   if(localStorage.getItem(id+"."+key)!==null)continue
   const raw=localStorage.getItem(catalog+"."+key)
   if(raw===null)continue
   const value=JSON.parse(raw), current=game.settings.get(id,key)
   if(value===null||typeof value!==typeof current||Array.isArray(value))continue
   await game.settings.set(id,key,value)
  }catch(error){console.warn(id,"Could not import directory preference",key,error)}
 }
}

Hooks.once("ready",()=>{
 if(!game.user.isGM)return
 if(feature("directories")&&!active(catalog)){
  quickDirectories.ready()
  void importPreferences()
 }
 const mod=game.modules.get(id)
 mod.api={...mod.api,gm:tool=>{
  if(!game.user.isGM)return
  if(["actors","scenes","items"].includes(tool)){
   if(!feature("directories"))return
   if(feature("directories")&&!active(catalog))return quickDirectories.open(tool)
   mod.api.prepareGM?.()
   return globalThis.AftermathQuickDirectories.open(tool)
  }
  if(!feature("studio"))return
  if(tool!=="maps"&&tool!=="tokens")return
  const mode=tool==="maps"?"maps":"actors"
  if(!active(studio))return openStudio(mode)
  mod.api.prepareGM?.()
  globalThis.AftermathQuickDirectories?.close()
  return game.modules.get(studio).api.open(mode)
 }}
})
