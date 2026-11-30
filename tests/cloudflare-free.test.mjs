import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleURL} from './load-ts.mjs';
const {roomPollDelay}=await import(moduleURL('../lib/room-polling.ts'));
const {standaloneRequest}=await import(moduleURL('../cloudflare/request-policy.ts'));
test('closed tables stop recurring requests; waiting players stay responsive with slower own-turn and lobby polls',()=>{
 assert.equal(roomPollDelay({phase:'closed',turn:0,seat:0}),null);
 assert.equal(roomPollDelay({phase:'playing',turn:0,seat:0}),4000);
 assert.equal(roomPollDelay({phase:'playing',turn:0,seat:2}),1000);
 assert.equal(roomPollDelay({phase:'lobby',turn:0,seat:2}),3000);
 assert.equal(roomPollDelay({phase:'hand-end',turn:0,seat:2}),1000);
});
test('standalone host blocks private routes and strips spoofed Sites identity without breaking room bearer sessions',async()=>{
 for(const path of ['/admin','/api/admin/stats','/character-builder','/character-builder/','/%61dmin','/signin-with-chatgpt','/callback']){
  const response=standaloneRequest(new Request('https://game.test'+path,{headers:{'oai-authenticated-user-email':'salvacorp@gmail.com'}}));assert.ok(response instanceof Response);assert.equal(response.status,503);
 }
 const response=standaloneRequest(new Request('https://game.test/api/rooms/ABC1234',{headers:{Authorization:'Bearer synthetic','oai-authenticated-user-id':'fake','oai-authenticated-user-email':'fake@example.test','oai-authenticated-user-unknown':'fake'}}));assert.ok(response instanceof Request);assert.equal(response.headers.get('Authorization'),'Bearer synthetic');assert.equal([...response.headers.keys()].some(k=>k.startsWith('oai-authenticated-user-')),false);
});
