import { roomRequest } from '../../../../lib/rooms';
export const dynamic='force-dynamic';
async function handler(request:Request,{params}:{params:Promise<{code:string}>}) {return roomRequest(request,(await params).code);}
export const GET=handler;
export const POST=handler;
