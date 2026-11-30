import {getChatGPTUser} from '../../../chatgpt-auth';
import {isDashboardOwner} from '../../../../lib/admin-access';
import {dashboardStats} from '../../../../lib/dashboard';
export const dynamic='force-dynamic';
export async function GET(){const user=await getChatGPTUser();const headers={'Cache-Control':'private, no-store','Vary':'Cookie'};if(!user)return Response.json({error:'Sign in required.'},{status:401,headers});if(!isDashboardOwner(user))return Response.json({error:'Owner access only.'},{status:403,headers});try{return Response.json(await dashboardStats(),{headers});}catch{return Response.json({error:'No se pudieron cargar las estadísticas.'},{status:503,headers});}}
