export const ROOM_READ_TIMEOUT_MS = 8000;
export const ROOM_ACTION_TIMEOUT_MS = 10000;
export class RoomRequestTimeout extends Error {
  constructor() { super('La respuesta tardó demasiado. Estamos comprobando la mesa.'); }
}
export class RoomRequestCancelled extends Error {}

/** Bound both headers and body reads; a late mutation is reconciled, never retried. */
export async function roomJSON<T>(url:string, init:RequestInit={}, timeoutMs=ROOM_READ_TIMEOUT_MS, fetcher:typeof fetch=fetch):Promise<{response:Response;data:T}> {
  const controller=new AbortController();
  let rejectStop:(reason:Error)=>void=()=>{};
  const stopped=new Promise<never>((_,reject)=>{rejectStop=reject;});
  const cancel=()=>{rejectStop(new RoomRequestCancelled());controller.abort();};
  const timer=setTimeout(()=>{rejectStop(new RoomRequestTimeout());controller.abort();},timeoutMs);
  init.signal?.addEventListener('abort',cancel,{once:true});
  if(init.signal?.aborted)cancel();
  try {
    const work=async()=>{if(controller.signal.aborted)throw new RoomRequestCancelled();const response=await fetcher(url,{...init,signal:controller.signal});const data=await response.json() as T;return {response,data};};
    return await Promise.race([work(),stopped]);
  } finally {clearTimeout(timer);init.signal?.removeEventListener('abort',cancel);}
}

/** A read superseded by an action, visibility change or newer read cannot affect UI. */
export class LatestRoomRead {
  private controller:AbortController|null=null;
  begin() {
    this.invalidate();const controller=new AbortController();this.controller=controller;
    return {signal:controller.signal,current:()=>this.controller===controller&&!controller.signal.aborted};
  }
  invalidate() {this.controller?.abort();this.controller=null;}
}
