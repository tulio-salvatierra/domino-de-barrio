/** Preserve old same-tab credentials while preferring durable same-browser recovery. */
export function readSeatSession(key:string){for(const kind of ['localStorage','sessionStorage'] as const){try{const value=window[kind].getItem(key);if(value)return value;}catch{}}return null;}
export function saveSeatSession(key:string,value:string){let saved=false;for(const kind of ['localStorage','sessionStorage'] as const){try{window[kind].setItem(key,value);saved=true;}catch{}}if(!saved)throw new Error('Este navegador bloquea guardar tu asiento. Activa el almacenamiento e intenta de nuevo.');}
export function clearSeatSession(key:string){for(const kind of ['localStorage','sessionStorage'] as const)try{window[kind].removeItem(key);}catch{}}
