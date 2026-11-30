/** Dispatch verifies these identity headers; room bearer tokens grant no admin access. */
export function isDashboardOwner(user:{userId:string;email:string}|null){return !!user?.userId&&user.email.trim().toLowerCase()==='salvacorp@gmail.com';}
