import {requireChatGPTUser,chatGPTSignOutPath} from '../chatgpt-auth';
import {isDashboardOwner} from '../../lib/admin-access';
import Studio from './studio';
export const dynamic='force-dynamic';
export default async function CharacterBuilder(){
 const user=await requireChatGPTUser('/character-builder');
 if(!isDashboardOwner(user))return <main className="admin-shell"><h1>Owner access only</h1><p>This studio is private.</p><a href={chatGPTSignOutPath('/character-builder')} target="_top">Switch account</a><p><a href="/">Back to game</a></p></main>;
 return <Studio ownerId={user.userId}/>;
}
