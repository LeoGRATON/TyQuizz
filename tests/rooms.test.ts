import assert from 'node:assert/strict';
import {test} from 'node:test';
import Fastify from 'fastify';
import {mapPoints,registerRooms} from '../apps/api/rooms';
import type {Playable} from '../packages/shared/quiz';
import type {Snapshot,Ticket} from '../packages/shared/match';

test('barème de la carte aux limites de distance',()=>{
 assert.deepEqual([0,10,10.01,50,50.01,100,100.01,150,150.01,200,201].map(mapPoints),[4,4,3,3,2,2,1,1,0,0,0]);
});

test('réponse vide, correction commune et avance synchronisée',async()=>{
 const app=Fastify();
 const questions:Playable[]=Array.from({length:20},(_,i)=>({id:`general-test-${i}`,game:'general',difficulty:1,question:`Question ${i+1}`,answer:'Réponse',choices:['Réponse','Autre']}));
 questions[0]={id:'who-test',game:'whoAmI',difficulty:1,category:'autre',clues:['Indice 1','Indice 2','Indice 3','Indice 4','Indice 5'],answer:'Réponse',choices:['Réponse','Autre']};
 questions[1]={id:'definition-test',game:'definition',difficulty:1,word:'Mot',definition:'Sens du mot',distractors:['Faux 1','Faux 2','Faux 3']};
 registerRooms(app,async()=>questions,'test-project',async token=>({uid:token,name:token,provider:'google.com'}));
 await app.ready();
 try{
  const call=async(method:'GET'|'POST',url:string,user:string,roomToken?:string,body?:object)=>{
   const response=await app.inject({method,url,headers:{'x-firebase-token':user,...(roomToken?{authorization:`Bearer ${roomToken}`}:{})},payload:body});
   return {status:response.statusCode,data:response.json() as Snapshot & Ticket};
  };
  const created=await call('POST','/api/rooms','host',undefined,{});
  assert.equal(created.status,200);
  const {code,token:hostToken}=created.data;
  const joined=await call('POST',`/api/rooms/${code}/join`,'guest',undefined,{name:'Invité'});
  assert.equal(joined.status,200);
  const guestToken=joined.data.token;
  const premature=await call('POST',`/api/rooms/${code}/start`,'host',hostToken,{});
  assert.equal(premature.status,400);
  const hostReady=await call('POST',`/api/rooms/${code}/ready`,'host',hostToken,{ready:true});
  assert.equal(hostReady.data.players.find(player=>player.id===created.data.id)?.ready,true);
  assert.equal((await call('POST',`/api/rooms/${code}/start`,'host',hostToken,{})).status,400);
  const guestReady=await call('POST',`/api/rooms/${code}/ready`,'guest',guestToken,{ready:true});
  assert.equal(guestReady.data.players.every(player=>player.ready),true);
  const started=await call('POST',`/api/rooms/${code}/start`,'host',hostToken,{});
  assert.equal(started.data.phase,'playing');
  assert.equal(started.data.question?.choices,undefined);
  assert.equal(started.data.scores,undefined);
  assert.equal(started.data.review,undefined);
  for(let i=0;i<20;i++){
   if(i===1){
    const definition=await call('GET',`/api/rooms/${code}/state`,'host',hostToken);
    assert.equal(definition.data.question?.game,'definition');
    assert.equal(definition.data.question?.choices,undefined);
   }
   const host=await call('POST',`/api/rooms/${code}/answer`,'host',hostToken,{index:i,value:''});
   assert.equal(host.status,200);
   const guest=await call('POST',`/api/rooms/${code}/answer`,'guest',guestToken,{index:i,value:''});
   assert.equal(guest.status,200);
  }
  const hostReview=await call('GET',`/api/rooms/${code}/state`,'host',hostToken);
  const guestReview=await call('GET',`/api/rooms/${code}/state`,'guest',guestToken);
  assert.equal(hostReview.data.phase,'review');
  assert.equal(guestReview.data.phase,'review');
  assert.equal(hostReview.data.reviewIndex,0);
  assert.deepEqual(hostReview.data.review?.clues,['Indice 1','Indice 2','Indice 3','Indice 4','Indice 5']);
  assert.deepEqual(guestReview.data.review,hostReview.data.review);
  assert.deepEqual(Object.values(hostReview.data.scores??{}),[0,0]);
  assert.equal((await call('POST',`/api/rooms/${code}/next`,'guest',guestToken,{})).status,403);
  for(let i=1;i<=20;i++){
   const next=await call('POST',`/api/rooms/${code}/next`,'host',hostToken,{});
   assert.equal(next.status,200);
   assert.equal(next.data.phase,i===20?'published':'review');
   if(i<20)assert.equal(next.data.reviewIndex,i);
  }
  const published=await call('GET',`/api/rooms/${code}/state`,'guest',guestToken);
  assert.equal(published.data.phase,'published');
  assert.deepEqual(Object.values(published.data.scores??{}),[0,0]);
 }finally{await app.close()}
});
