import assert from 'node:assert/strict';
import {test} from 'node:test';
import Fastify from 'fastify';
import {registerRooms} from '../apps/api/rooms';
import type {Playable} from '../packages/shared/quiz';
import type {Snapshot,Ticket} from '../packages/shared/match';
import {coefFor,familyOf,placePoints,rankPoints} from '../packages/shared/scoring';

const entry=(id:string,time:number,scores=true,score=1)=>({id,scores,score,time});
test('points selon la place et le nombre de joueurs',()=>{
 assert.deepEqual([1,2,3,4].map(p=>Math.round(placePoints(p,4))),[10,8,5,3]);
 assert.deepEqual([1,2].map(p=>Math.round(placePoints(p,2))),[10,5]);
 const twelve=rankPoints(Array.from({length:12},(_,i)=>entry('p'+i,i)),12,1);
 assert.equal(new Set(Object.values(twelve)).size,12,'au-delà de 10 joueurs, chaque place reste distincte');
});
test('coefs réservés aux jeux de rapidité',()=>{
 assert.equal(coefFor(familyOf('trueFalse',true),1),1.2);
 assert.equal(coefFor(familyOf('general',true),3),1.5);
 assert.equal(coefFor(familyOf('general',false),3),1);
 assert.equal(coefFor(familyOf('whoAmI',false),2),1.2*1.1);
 assert.equal(coefFor(familyOf('map',false),3),1);
});
test('exemples de docs/points.md',()=>{
 assert.deepEqual(rankPoints([entry('Léa',3100),entry('Tom',5800),entry('Inès',9000),entry('Max',2000,false)],4,1.5),{Léa:15,Tom:11,Inès:8,Max:0});
 assert.deepEqual(rankPoints([entry('Léa',2000),entry('Tom',4500),entry('Inès',3000,false),entry('Max',0,false)],4,1.2,-1),{Léa:12,Tom:9,Inès:-1,Max:-1});
 assert.deepEqual(rankPoints([entry('Tom',9000,true,-12),entry('Léa',9500,true,-12),entry('Max',1000,true,-90),entry('Inès',1000,false)],4,1),{Tom:10,Léa:8,Max:5,Inès:0});
 // Égalité parfaite : même place partagée.
 assert.deepEqual(rankPoints([entry('a',1000),entry('b',1000),entry('c',2000)],3,1),{a:10,b:10,c:3});
});
test('angle, couleur, mémoire et réflexe sont corrigés par le serveur',async()=>{
 const app=Fastify();
 const questions:Playable[]=[
  {id:'a',game:'angle',difficulty:2,degrees:90},
  {id:'c',game:'color',difficulty:2,hex:'#ff0080'},
  {id:'r',game:'reflex',difficulty:2,mode:'firstKey',key:'T'},
  {id:'m',game:'memory',difficulty:2,count:12,dots:Array.from({length:12},(_,i)=>({x:10+i*7,y:40}))},
  ...Array.from({length:16},(_,i)=>({id:'g'+i,game:'general' as const,difficulty:1 as const,question:'Question',answer:'oui'}))
 ];
 registerRooms(app,async()=>questions,'test-project',async()=>({uid:'host',name:'Hôte',provider:'google.com'}));
 await app.ready();
 try{
  const call=async(action:string,token?:string,body:object={})=>app.inject({method:'POST',url:'/api/rooms'+(action?'/'+action:''),headers:{'x-firebase-token':'host',...(token?{authorization:'Bearer '+token}:{})},payload:body});
  const created=(await call('')).json() as Ticket;const route=created.code;
  await call(route+'/ready',created.token,{ready:true});await call(route+'/start',created.token);
  assert.equal((await call(route+'/answer',created.token,{index:0,value:'361'})).statusCode,400);
  assert.equal((await call(route+'/answer',created.token,{index:0,value:'92'})).statusCode,200);
  assert.equal((await call(route+'/answer',created.token,{index:1,value:'#gggggg'})).statusCode,400);
  assert.equal((await call(route+'/answer',created.token,{index:1,value:'#ff0080'})).statusCode,200);
  assert.equal((await call(route+'/answer',created.token,{index:2,value:'T'})).statusCode,400);
  await new Promise(resolve=>setTimeout(resolve,1550));
  assert.equal((await call(route+'/answer',created.token,{index:2,value:'X'})).statusCode,400);
  assert.equal((await call(route+'/answer',created.token,{index:2,value:'T'})).statusCode,200);
  assert.equal((await call(route+'/answer',created.token,{index:3,value:'12'})).statusCode,400);
  await new Promise(resolve=>setTimeout(resolve,3100));
  assert.equal((await call(route+'/answer',created.token,{index:3,value:'12'})).statusCode,200);
  for(let i=4;i<20;i++)assert.equal((await call(route+'/answer',created.token,{index:i,value:''})).statusCode,200);
  const review=(await app.inject({method:'GET',url:`/api/rooms/${route}/state`,headers:{'x-firebase-token':'host',authorization:'Bearer '+created.token}})).json() as Snapshot;
  assert.equal(review.phase,'review');assert.ok((review.scores?.[created.id!]??0)>0);
 }finally{await app.close()}
});

test('réponse vide, correction commune et avance synchronisée',async()=>{
 const app=Fastify();
 const questions:Playable[]=Array.from({length:20},(_,i)=>({id:`general-test-${i}`,game:'general',difficulty:1,question:`Question ${i+1}`,answer:'Réponse',choices:['Réponse','Autre']}));
 questions[0]={id:'who-test',game:'whoAmI',difficulty:1,category:'autre',clues:['Indice 1','Indice 2','Indice 3','Indice 4','Indice 5'],answer:'Réponse',choices:['Réponse','Autre']};
 questions[1]={id:'definition-test',game:'definition',difficulty:1,word:'Mot',definition:'Sens du mot',distractors:['Faux 1','Faux 2','Faux 3']};
 questions[2]={id:'tf',game:'trueFalse',difficulty:1,statement:'Deux et deux font quatre.',answer:true,explanation:'2 + 2 = 4.'};
 questions[4]={id:'bac',game:'petitBac',difficulty:2,letter:'A',durationSec:60};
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
   const host=await call('POST',`/api/rooms/${code}/answer`,'host',hostToken,{index:i,value:i===2?'Faux':''});
   assert.equal(host.status,200);
   if(i===0){
    // Qui a répondu voit tous les indices ; celui qui réfléchit encore ne voit que le premier.
    assert.deepEqual(host.data.question?.clues,['Indice 1','Indice 2','Indice 3','Indice 4','Indice 5']);
    assert.equal((await call('GET',`/api/rooms/${code}/state`,'guest',guestToken)).data.question?.clues?.length,1);
   }
   const guest=await call('POST',`/api/rooms/${code}/answer`,'guest',guestToken,{index:i,value:i===2?'Vrai':i===3?'Réponse':i===4?JSON.stringify(Array(8).fill('A')):''});
   assert.equal(guest.status,200);
  }
  const hostReview=await call('GET',`/api/rooms/${code}/state`,'host',hostToken);
  const guestReview=await call('GET',`/api/rooms/${code}/state`,'guest',guestToken);
  assert.equal(hostReview.data.phase,'review');
  assert.equal(guestReview.data.phase,'review');
  assert.equal(hostReview.data.reviewIndex,0);
  assert.deepEqual(hostReview.data.review?.clues,['Indice 1','Indice 2','Indice 3','Indice 4','Indice 5']);
  assert.deepEqual(guestReview.data.review,hostReview.data.review);
  // L'hôte s'est trompé au Vrai/Faux : −1.
  assert.equal(hostReview.data.scores?.[created.data.id!],-1);
  assert.ok((hostReview.data.scores?.[joined.data.id!]??0)>0);
  assert.equal((await call('POST',`/api/rooms/${code}/next`,'guest',guestToken,{})).status,403);
  for(let i=1;i<=20;i++){
   const next=await call('POST',`/api/rooms/${code}/next`,'host',hostToken,{});
   assert.equal(next.status,200);
   assert.equal(next.data.phase,i===20?'published':'review');
   if(i===4){
    for(let cell=0;cell<8;cell++){
     const verdict=await call('POST',`/api/rooms/${code}/verdict`,'host',hostToken,{index:i,player:joined.data.id,cell,correct:true});
     assert.ok((verdict.data.review?.marks[joined.data.id!].points??0)>=cell+1);
    }
   }
   if(i===3)assert.ok((next.data.review?.marks[joined.data.id!].points??0)>0);
   if(i===2){
    assert.equal(next.data.review?.editable,false);
    assert.equal(next.data.review?.marks[joined.data.id!].points,12);
    assert.equal(next.data.review?.marks[created.data.id!].points,-1);
    assert.equal((await call('POST',`/api/rooms/${code}/verdict`,'host',hostToken,{index:2,player:created.data.id,correct:true})).status,400);
   }
   if(i<20)assert.equal(next.data.reviewIndex,i);
  }
  const published=await call('GET',`/api/rooms/${code}/state`,'guest',guestToken);
  assert.equal(published.data.phase,'published');
  assert.deepEqual(published.data.players.map(p=>p.badge),['💩','👑']);
  const again=await call('POST','/api/rooms','guest',undefined,{});
  const lobby=await call('GET',`/api/rooms/${again.data.code}/state`,'guest',again.data.token);
  assert.equal(lobby.data.players[0].badge,'👑');
  assert.equal(published.data.scores?.[created.data.id!],-1);
  assert.ok((published.data.scores?.[joined.data.id!]??0)>(hostReview.data.scores?.[joined.data.id!]??0));
  assert.equal(published.data.round,1);
  assert.equal((await call('POST',`/api/rooms/${code}/restart`,'guest',guestToken,{})).status,403);
  const restarted=await call('POST',`/api/rooms/${code}/restart`,'host',hostToken,{});
  assert.equal(restarted.data.phase,'playing');
  assert.equal(restarted.data.round,2);
  assert.equal(restarted.data.index,0);
  assert.equal(restarted.data.answered,false);
  assert.equal(restarted.data.players.length,2);
  assert.equal((await call('POST',`/api/rooms/${code}/restart`,'host',hostToken,{})).status,400);
  assert.equal((await call('POST',`/api/rooms/${code}/answer`,'guest',guestToken,{index:0,value:'Réponse'})).status,200);
 }finally{await app.close()}
});

import {PREFECTURE_CODES} from '../packages/shared/prefectures';
test('la banque de villes contient uniquement les chefs-lieux répertoriés',()=>{
 const cities=JSON.parse(readFileSync('map.json','utf8')) as Extract<Playable,{game:'map'}>[];
 assert.deepEqual(new Set(cities.map(q=>q.inseeCode)),PREFECTURE_CODES);
 assert.ok(cities.every(q=>q.role==='préfecture'||q.role==='sous-préfecture'));
});

import {matchesText} from '../apps/api/text';
import {flagQuestions} from '../apps/api/flags';
import {drawRound,PETIT_BAC_PER_ROUND} from '../apps/api/draw';
import {games,PETIT_BAC_LETTERS} from '../packages/shared/quiz';
import {readFileSync} from 'node:fs';
import * as simpleIcons from 'simple-icons';

test('orthographe et nombres',()=>{
 assert.ok(matchesText('La Cote d Ivoire','Côte d’Ivoire'));
 assert.ok(matchesText('Finlnade','Finlande'));
 assert.ok(!matchesText('Irak','Iran'));
 assert.ok(!matchesText('1.5','15'));
});

test('deux manches variées et sans répétition',()=>{
 const pool=games.flatMap(game=>JSON.parse(readFileSync(game+'.json','utf8')) as Playable[]).concat(flagQuestions);
 const first=drawRound(pool),second=drawRound(pool,first.map(q=>q.id));
 assert.equal(flagQuestions.length,195);
 for(let n=0;n<100;n++){
  const round=drawRound(pool);
  assert.equal(round.length,20);
  assert.ok(round.filter(q=>q.game==='map').length<=2);
  assert.equal(round.filter(q=>q.game==='petitBac').length,PETIT_BAC_PER_ROUND);
 }
 assert.equal(first.length,20);
 assert.equal(second.length,20);
 assert.equal(new Set(first.map(q=>q.id)).size,20);
 const onlyFlags=drawRound(flagQuestions,PETIT_BAC_LETTERS.map(letter=>'petitBac-'+letter));
 assert.equal(onlyFlags.filter(q=>q.game==='flag').length,20-PETIT_BAC_PER_ROUND-4);
 // Les lettres jouées le plus récemment (fin de l'historique) ne reviennent pas tout de suite.
 assert.ok(onlyFlags.every(q=>q.game!=='petitBac'||PETIT_BAC_LETTERS.indexOf(q.letter)<PETIT_BAC_PER_ROUND));
 assert.ok(!second.some(q=>q.game!=='petitBac'&&first.some(prev=>prev.id===q.id)));
});
test('chaque image du classement existe',()=>{
 const rows=JSON.parse(readFileSync('ranking.json','utf8')) as Extract<Playable,{game:'ranking'}>[];
 for(const q of rows)for(const item of q.items)if(item.imageUrl){
  assert.ok(item.imageUrl.startsWith('/games/ranking/'),item.label);
  assert.ok(readFileSync('public'+item.imageUrl).length>0,item.label);
 }
});
test('la banque de logos est large et sans doublon',()=>{
 const rows=JSON.parse(readFileSync('logo.json','utf8')) as Playable[];
 assert.ok(rows.length>=150);
 assert.equal(new Set(rows.map(q=>q.id)).size,rows.length);
});
test('les nouvelles banques ont des réponses et des images disponibles',()=>{
 for(const game of ['logic','animal','blurPhoto','logo'] as const){
  const rows=JSON.parse(readFileSync(game+'.json','utf8')) as Playable[];
  assert.ok(rows.length>=2);
  for(const q of rows){
   assert.equal(q.game,game);
   if(q.game==='animal')assert.equal(q.choices,undefined,'Les animaux se répondent sans propositions.');
   if(q.game==='logic'||q.game==='animal'||q.game==='logo'){
    if(q.choices)assert.ok(q.choices.includes(q.answer),q.id);
   }
   if('imageUrl' in q&&q.imageUrl?.startsWith('/games/'))assert.ok(readFileSync('public'+q.imageUrl).length>0,q.id);
   if(q.game==='logo'){
    assert.equal(q.choices,undefined,'Les logos se répondent en texte libre.');
    const slug=q.imageUrl!.match(/logos\/([a-z0-9]+)\.svg$/)?.[1];assert.ok(slug,q.id);
    const icon=Object.values(simpleIcons).find(i=>typeof i==='object'&&i.slug===slug);assert.ok(icon,q.id);
    const puzzle=readFileSync('public'+q.imageUrl,'utf8');
    assert.ok(puzzle.includes(icon.path),q.id);
    assert.ok(puzzle.includes('<clipPath'),q.id);
   }
  }
 }
});
