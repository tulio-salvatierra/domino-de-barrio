import {requireChatGPTUser,chatGPTSignOutPath} from '../chatgpt-auth';
import {isDashboardOwner} from '../../lib/admin-access';
import Dashboard from './dashboard';
export const dynamic='force-dynamic';
export default async function Admin(){const user=await requireChatGPTUser('/admin');if(!isDashboardOwner(user))return <main className="admin-shell"><h1>Acceso reservado</h1><p>Este panel es solo para el propietario.</p><a href={chatGPTSignOutPath('/admin')} target="_top">Cambiar cuenta</a><a href="/">Volver al juego</a></main>;return <Dashboard/>;}
