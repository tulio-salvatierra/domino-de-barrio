/** Sites identity is trusted only behind Sites dispatch, never on workers.dev. */
export function standaloneRequest(request:Request):Request|Response{
 const url=new URL(request.url);
 let pathname:string;try{pathname=decodeURIComponent(url.pathname);}catch{return new Response('Invalid path',{status:400});}
 const privatePath=/^\/(?:admin|api\/admin|character-builder)(?:\/|$)/i.test(pathname)||/^\/(?:signin-with-chatgpt|signout-with-chatgpt|callback)(?:\/|$)/i.test(pathname);
 if(privatePath)return new Response('El acceso privado no está disponible en esta dirección. Vuelve al juego.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'private, no-store'}});
 const headers=new Headers(request.headers);
 for(const name of [...headers.keys()])if(name.toLowerCase().startsWith('oai-authenticated-user-'))headers.delete(name);
 return new Request(request,{headers});
}
