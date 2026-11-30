import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const {roomJSON,LatestRoomRead,RoomRequestTimeout,RoomRequestCancelled}=await import(moduleURL('../lib/room-transport.ts'));
const never=()=>new Promise(()=>{});
test('a request that never returns headers releases its caller at the deadline',async()=>{
 let signal;await assert.rejects(roomJSON('/test',{},10,async(_,init)=>{signal=init.signal;return never();}),RoomRequestTimeout);assert.equal(signal.aborted,true);
});
test('deadline covers a response body stalled after successful headers',async()=>{
 await assert.rejects(roomJSON('/test',{},10,async()=>({ok:true,json:never})),RoomRequestTimeout);
});
test('a timed-out mutation is sent once; a separate read can reconcile a committed result',async()=>{
 let writes=0;await assert.rejects(roomJSON('/test',{method:'POST'},10,async()=>{writes++;return {json:never};}),RoomRequestTimeout);
 const result=await roomJSON('/test',{},50,async()=>Response.json({revision:8,hand:2}));assert.equal(writes,1);assert.deepEqual(result.data,{revision:8,hand:2});
});
test('action invalidation prevents old read success or error from overwriting current state',async()=>{
 const gate=new LatestRoomRead(),read=gate.begin();let state='new-action';gate.invalidate();assert.equal(read.signal.aborted,true);if(read.current())state='old-read';assert.equal(state,'new-action');
});
test('a newer read cancels the old read without reporting lost connection',async()=>{
 const gate=new LatestRoomRead(),old=gate.begin();const pending=roomJSON('/test',{signal:old.signal},100,never);const rejection=assert.rejects(pending,RoomRequestCancelled);const current=gate.begin();await rejection;assert.equal(old.current(),false);assert.equal(current.current(),true);
});
test('visibility/exit cancellation also interrupts a stalled response body',async()=>{
 const controller=new AbortController();const pending=roomJSON('/test',{signal:controller.signal},100,async()=>({json:never}));const rejection=assert.rejects(pending,RoomRequestCancelled);controller.abort();await rejection;
});
test('successful responses keep status and body for conflict handling',async()=>{
 const result=await roomJSON('/test',{},100,async()=>Response.json({error:'Updating'},{status:409}));assert.equal(result.response.status,409);assert.equal(result.data.error,'Updating');
});
