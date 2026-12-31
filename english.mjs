export function english(key){
 const i=game.i18n
 if(/^ru(?:-|$)/i.test(i.lang)&&/^(USI|EquipmentBrowser\.|RuneBrowser\.)/.test(key))return i.localize(key)
 const value=i.lang!=="en"&&typeof key==="string"?key.split(".").reduce((o,k)=>o?.[k],i._fallback):null
 return typeof value==="string"?value:i.localize(key)
}
