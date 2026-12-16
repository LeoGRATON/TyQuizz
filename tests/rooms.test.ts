import assert from 'node:assert/strict';
import {test} from 'node:test';
import Fastify from 'fastify';
import {registerRooms} from '../apps/api/rooms';
import {registerDashboard,summarizeDashboard} from '../apps/api/dashboard';
import {levelFor,resultXp} from '../packages/shared/dashboard';
import type {CompletedResult,GameStats} from '../packages/shared/dashboard';
import type {Playable} from '../packages/shared/quiz';
import type {Snapshot,Ticket} from '../packages/shared/match';
import {colorPoints,colorQuality,coefFor,familyOf,placePoints,rankPoints} from '../packages/shared/scoring';
import {logicSequences,mathQuestions} from '../apps/api/generated-questions';
import {WORLD_WIDTH,WORLD_HEIGHT,worldPoint} from '../packages/shared/world';

const entry=(id:string,time:number,scores=true,score=1)=>({id,scores,score,time});

test('dashboard : participations, couronnes et étoiles par compte',async()=>{
 const app=Fastify();const recorded:CompletedResult[]=[];
 const pool:Playable[]=[{id:'color-dashboard',game:'color',difficulty:1,hex:'#ff0080'},...Array.from({length:19},(_,i)=>({id:'general-dashboard-'+i,game:'general' as const,difficulty:1 as const,question:'Question '+i,answer:'Oui'}))];
 registerRooms(app,async()=>pool,'test-project',async token=>({uid:token,provider:'google.com'}),async rows=>{recorded.push(...rows)});
 registerDashboard(app,async uid=>recorded.filter(row=>row.uid===uid));
 await app.ready();
 try{
  const call=async(method:'GET'|'POST',path:string,uid:string,token?:string,body:object={})=>app.inject({method,url:'/api/'+path,headers:{'x-firebase-token':uid,...(token?{authorization:'Bearer '+token}:{})},payload:method==='POST'?body:undefined});
  const host=(await call('POST','rooms','host')).json() as Ticket;
  const guest=(await call('POST',`rooms/${host.code}/join`,'guest',undefined,{name:'Invité'})).json() as Ticket;
  await call('POST',`rooms/${host.code}/ready`,'host',host.token,{ready:true});
  await call('POST',`rooms/${host.code}/ready`,'guest',guest.token,{ready:true});
  await call('POST',`rooms/${host.code}/start`,'host',host.token);
  for(let i=0;i<20;i++){
   await call('POST',`rooms/${host.code}/answer`,'host',host.token,{index:i,value:i===0?'#ff0080':'Oui'});
   await call('POST',`rooms/${host.code}/answer`,'guest',guest.token,{index:i,value:i===0?'#00ff00':'Non'});
  }
  for(let i=0;i<19;i++)await call('POST',`rooms/${host.code}/next`,'host',host.token);
  assert.equal(recorded.length,0,'la manche ne compte qu’une fois la correction terminée');
  assert.equal((await call('POST',`rooms/${host.code}/next`,'host',host.token)).statusCode,200);
  assert.equal((await call('POST',`rooms/${host.code}/next`,'host',host.token)).statusCode,400);
  assert.equal(recorded.length,2);
  const winner=(await call('GET','dashboard','host')).json();
  assert.deepEqual({participations:winner.participations,wins:winner.wins,exactColors:winner.exactColors,stars:winner.stars},{participations:1,wins:1,exactColors:1,stars:2});
  assert.deepEqual(winner.games.find((game:{game:string})=>game.game==='color'),{game:'color',played:1,correct:1,incorrect:0});
  const loser=(await call('GET','dashboard','guest')).json();
  assert.deepEqual({participations:loser.participations,wins:loser.wins,stars:loser.stars},{participations:1,wins:0,stars:0});
  assert.deepEqual(loser.games.find((game:{game:string})=>game.game==='color'),{game:'color',played:1,correct:0,incorrect:1});
  assert.deepEqual({score:winner.history[0].score>loser.history[0].score,place:winner.history[0].place,players:winner.history[0].players},{score:true,place:1,players:2});
  assert.equal(loser.history[0].place,2);
  assert.deepEqual(winner.streak,{current:1,best:1});
  assert.equal(winner.level.xp,winner.history[0].xp);
  assert.equal((await app.inject({method:'GET',url:'/api/dashboard'})).statusCode,401);
  assert.deepEqual(summarizeDashboard([]),{participations:0,wins:0,exactColors:0,stars:0,games:[],level:{level:1,xp:0,into:0,needed:100},streak:{current:0,best:0},history:[]});
 }finally{await app.close()}
});
test('dashboard : chaque niveau demande le double d’XP du précédent',()=>{
 assert.deepEqual(levelFor(99),{level:1,xp:99,into:99,needed:100});
 assert.deepEqual(levelFor(100),{level:2,xp:100,into:0,needed:200});
 assert.deepEqual(levelFor(299),{level:2,xp:299,into:199,needed:200});
 assert.deepEqual(levelFor(300),{level:3,xp:300,into:0,needed:400});
 assert.deepEqual(levelFor(700),{level:4,xp:700,into:0,needed:800});
});
test('dashboard : XP, séries de victoires et historique récent',()=>{
 const game=(correct:number):GameStats[]=>[{game:'general',played:20,correct,incorrect:20-correct}];
 const outcomes=[true,true,true,false,true,true,false,false,true,false,false,true];
 const rows=outcomes.map((won,i)=>({won,exactColors:i===0?1:0,games:game(10),createdAt:new Date(Date.UTC(2026,0,i+1))}));
 const data=summarizeDashboard(rows);
 assert.equal(resultXp(rows[0]),20+100+50+15);
 assert.equal(resultXp(rows[3]),20+100);
 assert.deepEqual(data.streak,{current:1,best:3});
 assert.equal(data.history.length,10);
 assert.equal(data.history[0].at,new Date(Date.UTC(2026,0,12)).toISOString(),'la partie la plus récente vient en premier');
 assert.equal(data.history[0].correct,10);
 assert.equal(data.level.xp,rows.reduce((sum,row)=>sum+resultXp(row),0));
 assert.equal(data.history[0].score,undefined,'les anciennes parties n’ont pas de score');
});
test('la couleur rapporte selon sa proximité, même pour le premier joueur',()=>{
 const target='#ff0080';
 const exact=colorPoints(colorQuality(target,target));
 const near=colorPoints(colorQuality(target,'#f00080'));
 const far=colorPoints(colorQuality(target,'#00ff00'));
 assert.equal(exact,10);
 assert.ok(near>0&&near<exact);
 assert.equal(far,0);
});
test('banques de suites et de calculs',()=>{
 assert.equal(logicSequences.length,100);
 assert.equal(mathQuestions.filter(q=>q.id.startsWith('math-root-')).length,10);
 assert.equal(mathQuestions.filter(q=>q.id.startsWith('math-square-')).length,100);
 assert.equal((mathQuestions.find(q=>q.id==='math-root-100') as Extract<Playable,{game:'math'}>)?.answer,'10');
 assert.ok(mathQuestions.filter(q=>q.id.startsWith('math-root-')).every(q=>Number(q.id.slice(10))<=100));
 assert.equal(mathQuestions.filter(q=>q.id.startsWith('math-identity-')).length,30);
 assert.equal(mathQuestions.filter(q=>q.id.startsWith('math-mental-')).length,0);
 assert.equal((mathQuestions.find(q=>q.id==='math-square-100') as Extract<Playable,{game:'math'}>)?.answer,'10000');
});
test('capitales du monde : carte, réponse et correction',async()=>{
 const capitals=JSON.parse(readFileSync('worldCapital.json','utf8')) as Extract<Playable,{game:'worldCapital'}>[];
 assert.ok(capitals.length>=80);
 assert.ok(readFileSync('public/games/world.svg','utf8').includes('<svg'));
 assert.ok(capitals.every(capital=>{const p=worldPoint(capital.lat,capital.lng);return p.x>=0&&p.x<=WORLD_WIDTH&&p.y>=0&&p.y<=WORLD_HEIGHT}));
 const london=capitals.find(capital=>capital.answer==='Londres');assert.ok(london);
 const app=Fastify();
 const pool:Playable[]=[london,{id:'animal-blur',game:'animal',difficulty:1,question:'Quel animal ?',answer:'Chat',imageUrl:'/games/animals/chat.webp'},mathQuestions[0],...Array.from({length:17},(_,i)=>({id:'cap-test-'+i,game:'general' as const,difficulty:1 as const,question:'Question',answer:'oui'}))];
 registerRooms(app,async()=>pool,'test-project',async()=>({uid:'cap-user',provider:'google.com'}));
 await app.ready();
 try{
  const call=async(path:string,token?:string,body:object={})=>app.inject({method:'POST',url:'/api/rooms'+path,headers:{'x-firebase-token':'cap-user',...(token?{authorization:'Bearer '+token}:{})},payload:body});
  const ticket=(await call('')).json() as Ticket;
  await call(`/${ticket.code}/ready`,ticket.token,{ready:true});
  const started=(await call(`/${ticket.code}/start`,ticket.token)).json() as Snapshot;
  assert.equal(started.duration,40);
  assert.equal(started.question?.game,'worldCapital');
  assert.ok(started.question?.worldPoint);
  assert.ok(!JSON.stringify(started.question).includes('Londres'));
  const animal=(await call(`/${ticket.code}/answer`,ticket.token,{index:0,value:'London'})).json() as Snapshot;
  assert.equal(animal.question?.blurPx,8);
  const math=(await call(`/${ticket.code}/answer`,ticket.token,{index:1,value:''})).json() as Snapshot;
  assert.equal(math.duration,45);
  for(let i=2;i<20;i++)await call(`/${ticket.code}/answer`,ticket.token,{index:i,value:''});
  const reviewed=(await app.inject({method:'GET',url:`/api/rooms/${ticket.code}/state`,headers:{'x-firebase-token':'cap-user',authorization:'Bearer '+ticket.token}})).json() as Snapshot;
  assert.equal(reviewed.review?.solution,'Londres');
  assert.ok(reviewed.review?.worldPoint);
  assert.equal(reviewed.review?.marks[ticket.id!].correct,true);
 }finally{await app.close()}
});
test('points selon la place et le nombre de joueurs',()=>{
 assert.deepEqual([1,2,3,4].map(p=>Math.round(placePoints(p,4))),[10,8,5,3]);
 assert.deepEqual([1,2].map(p=>Math.round(placePoints(p,2))),[10,5]);
 const twelve=rankPoints(Array.from({length:12},(_,i)=>entry('p'+i,i)),12,1);
 assert.equal(new Set(Object.values(twelve)).size,12,'au-delà de 10 joueurs, chaque place reste distincte');
});
test('une saisie non validée est retenue à la fin du chrono',async()=>{
 const app=Fastify();
 const pool:Playable[]=Array.from({length:20},(_,i)=>({id:'draft-'+i,game:'general',difficulty:1,question:'Question '+i,answer:'Oui'}));
 registerRooms(app,async()=>pool,'test-project',async()=>({uid:'draft-user',provider:'google.com'}));
 await app.ready();
 const originalNow=Date.now;
 try{
  const call=async(path:string,token?:string,body:object={})=>app.inject({method:'POST',url:'/api/rooms'+path,headers:{'x-firebase-token':'draft-user',...(token?{authorization:'Bearer '+token}:{})},payload:body});
  const ticket=(await call('')).json() as Ticket;
  await call(`/${ticket.code}/ready`,ticket.token,{ready:true});
  await call(`/${ticket.code}/start`,ticket.token);
  assert.equal((await call(`/${ticket.code}/draft`,ticket.token,{index:0,value:'Oui',revision:2})).statusCode,200);
  assert.equal((await call(`/${ticket.code}/draft`,ticket.token,{index:0,value:'Non',revision:1})).statusCode,200);
  const atStart=originalNow();Date.now=()=>atStart+31_000;
  const state=(await app.inject({method:'GET',url:`/api/rooms/${ticket.code}/state`,headers:{'x-firebase-token':'draft-user',authorization:'Bearer '+ticket.token}})).json() as Snapshot;
  assert.equal(state.index,1);
  for(let i=1;i<20;i++)await call(`/${ticket.code}/answer`,ticket.token,{index:i,value:''});
  const review=(await app.inject({method:'GET',url:`/api/rooms/${ticket.code}/state`,headers:{'x-firebase-token':'draft-user',authorization:'Bearer '+ticket.token}})).json() as Snapshot;
  assert.equal(review.review?.marks[ticket.id!].value,'Oui');
  assert.equal(review.review?.marks[ticket.id!].points,10);
 }finally{Date.now=originalNow;await app.close()}
});
test('petit bac : un point par case et bonus seulement sur grille complète',async()=>{
 const app=Fastify();
 const pool:Playable[]=[{id:'bac-hard',game:'petitBac',difficulty:3,letter:'LA',durationSec:60},...Array.from({length:19},(_,i)=>({id:'skip-'+i,game:'general' as const,difficulty:1 as const,question:'Question',answer:'oui'}))];
 registerRooms(app,async()=>pool,'test-project',async()=>({uid:'bac-user',provider:'google.com'}));
 await app.ready();
 try{
  const call=async(path:string,token?:string,body:object={})=>app.inject({method:'POST',url:'/api/rooms'+path,headers:{'x-firebase-token':'bac-user',...(token?{authorization:'Bearer '+token}:{})},payload:body});
  const ticket=(await call('')).json() as Ticket;
  await call(`/${ticket.code}/ready`,ticket.token,{ready:true});await call(`/${ticket.code}/start`,ticket.token);
  await call(`/${ticket.code}/answer`,ticket.token,{index:0,value:JSON.stringify(Array(7).fill('Lama'))});
  for(let i=1;i<20;i++)await call(`/${ticket.code}/answer`,ticket.token,{index:i,value:''});
  for(let i=0;i<7;i++){
   const state=(await call(`/${ticket.code}/verdict`,ticket.token,{index:0,player:ticket.id,cell:i,correct:true})).json() as Snapshot;
   assert.equal(state.review?.marks[ticket.id!].points,i===6?9:i+1);
  }
 }finally{await app.close()}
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
  const colorReview=(await call(route+'/next',created.token)).json() as Snapshot;
  assert.equal(colorReview.review?.color,'#ff0080');
  assert.equal(colorReview.review?.marks[created.id!].value,'#ff0080');
  assert.equal(colorReview.review?.marks[created.id!].points,10);
  const second=(await call('')).json() as Ticket;
  await call(second.code+'/ready',second.token,{ready:true});await call(second.code+'/start',second.token);
  await call(second.code+'/answer',second.token,{index:0,value:''});
  await call(second.code+'/answer',second.token,{index:1,value:'#00ff00'});
  await new Promise(resolve=>setTimeout(resolve,1550));
  for(let i=2;i<20;i++)await call(second.code+'/answer',second.token,{index:i,value:''});
  const farReview=(await call(second.code+'/next',second.token)).json() as Snapshot;
  assert.equal(farReview.review?.marks[second.id!].points,0);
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
  assert.equal((await call('POST',`/api/rooms/${code}/join`,'guest',undefined,{name:'Autre pseudo'})).status,409);
  assert.equal((await call('POST',`/api/rooms/${code}/join`,'host',undefined,{name:'Hôte bis'})).status,409);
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
   const guest=await call('POST',`/api/rooms/${code}/answer`,'guest',guestToken,{index:i,value:i===2?'Vrai':i===3?'Réponse':i===4?JSON.stringify(Array(7).fill('A')):''});
   assert.equal(guest.status,200);
  }
  const hostReview=await call('GET',`/api/rooms/${code}/state`,'host',hostToken);
  const guestReview=await call('GET',`/api/rooms/${code}/state`,'guest',guestToken);
  assert.equal(hostReview.data.phase,'review');
  assert.equal(guestReview.data.phase,'review');
  assert.equal(hostReview.data.reviewIndex,0);
  assert.equal((await call('POST',`/api/rooms/${code}/previous`,'host',hostToken,{})).data.reviewIndex,0);
  assert.deepEqual(hostReview.data.review?.clues,['Indice 1','Indice 2','Indice 3','Indice 4','Indice 5']);
  assert.deepEqual(guestReview.data.review,hostReview.data.review);
  // Correction 1 : seuls les points de la question 0 sont comptés (les deux ont passé).
  assert.equal(hostReview.data.scores?.[created.data.id!],0);
  assert.equal(hostReview.data.scores?.[joined.data.id!],0);
  assert.equal((await call('POST',`/api/rooms/${code}/next`,'guest',guestToken,{})).status,403);
  for(let i=1;i<=20;i++){
   const next=await call('POST',`/api/rooms/${code}/next`,'host',hostToken,{});
   assert.equal(next.status,200);
   assert.equal(next.data.phase,i===20?'published':'review');
   if(i===4){
    for(let cell=0;cell<7;cell++){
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
   if(i===1){assert.equal((await call('POST',`/api/rooms/${code}/previous`,'host',hostToken,{})).data.reviewIndex,0);assert.equal((await call('POST',`/api/rooms/${code}/next`,'host',hostToken,{})).data.reviewIndex,1)}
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

test('orthographe et nombres',()=>{
 assert.ok(matchesText('La Cote d Ivoire','Côte d’Ivoire'));
 assert.ok(matchesText('Finlnade','Finlande'));
 assert.ok(!matchesText('Irak','Iran'));
 assert.ok(!matchesText('1.5','15'));
});

test('deux manches variées et sans répétition',()=>{
 const pool=games.flatMap(game=>JSON.parse(readFileSync(game+'.json','utf8')) as Playable[]).concat(flagQuestions,JSON.parse(readFileSync('worldCapital.json','utf8')) as Playable[]);
 const first=drawRound(pool),second=drawRound(pool,first.map(q=>q.id));
 assert.equal(flagQuestions.length,195);
 for(let n=0;n<100;n++){
  const round=drawRound(pool);
  assert.equal(round.length,20);
  assert.ok(round.filter(q=>q.game==='map').length<=2);
  assert.equal(round.filter(q=>q.game==='petitBac').length,PETIT_BAC_PER_ROUND);
  assert.ok(round.some(q=>q.game==='worldCapital'));
 }
 assert.equal(first.length,20);
 assert.equal(second.length,20);
 assert.equal(new Set(first.map(q=>q.id)).size,20);
 const onlyFlags=drawRound(flagQuestions,PETIT_BAC_LETTERS.map(letter=>'petitBac-'+letter));
 assert.equal(onlyFlags.filter(q=>q.game==='flag').length,20-PETIT_BAC_PER_ROUND-4);
 // Les lettres jouées le plus récemment (fin de l'historique) ne reviennent pas tout de suite.
 assert.ok(onlyFlags.filter(q=>q.game==='petitBac'&&q.letter.length===2).length<=1);
 assert.ok(onlyFlags.some(q=>q.game==='petitBac'&&q.letter.length===1&&PETIT_BAC_LETTERS.indexOf(q.letter)<PETIT_BAC_PER_ROUND));
 assert.ok(!second.some(q=>q.game!=='petitBac'&&first.some(prev=>prev.id===q.id)));
});
test('chaque image du classement existe',()=>{
 const rows=JSON.parse(readFileSync('ranking.json','utf8')) as Extract<Playable,{game:'ranking'}>[];
 assert.equal(rows.length,40);
 for(const q of rows)for(const item of q.items){
  assert.ok(item.imageUrl,`${q.id} · ${item.label}`);
  assert.ok(item.imageUrl.startsWith('/games/ranking/'),item.label);
  assert.ok(readFileSync('public'+item.imageUrl).length>0,item.label);
 }
});
test('les images de classement sont envoyées aux joueurs',async()=>{
 const app=Fastify();
 const ranking=(JSON.parse(readFileSync('ranking.json','utf8')) as Extract<Playable,{game:'ranking'}>[])[0];
 const pool:Playable[]=[ranking,...Array.from({length:19},(_,i)=>({id:'rank-test-'+i,game:'general' as const,difficulty:1 as const,question:'Question',answer:'oui'}))];
 registerRooms(app,async()=>pool,'test-project',async()=>({uid:'rank-user',provider:'google.com'}));
 await app.ready();
 try{
  const call=async(path:string,token?:string,body:object={})=>app.inject({method:'POST',url:'/api/rooms'+path,headers:{'x-firebase-token':'rank-user',...(token?{authorization:'Bearer '+token}:{})},payload:body});
  const ticket=(await call('')).json() as Ticket;
  await call(`/${ticket.code}/ready`,ticket.token,{ready:true});
  const started=(await call(`/${ticket.code}/start`,ticket.token)).json() as Snapshot;
  assert.equal(started.question?.game,'ranking');
  assert.equal(Object.keys(started.question?.choiceImages??{}).length,ranking.items.length);
  assert.ok(started.question?.choices?.every(label=>started.question?.choiceImages?.[label]));
  for(let i=0;i<20;i++)await call(`/${ticket.code}/answer`,ticket.token,{index:i,value:''});
  const reviewed=(await app.inject({method:'GET',url:`/api/rooms/${ticket.code}/state`,headers:{'x-firebase-token':'rank-user',authorization:'Bearer '+ticket.token}})).json() as Snapshot;
  assert.equal(reviewed.review?.rankingImages?.length,ranking.items.length);
 }finally{await app.close()}
});
test('la banque de logos est large et sans doublon',()=>{
 const rows=JSON.parse(readFileSync('logo.json','utf8')) as Playable[];
 assert.ok(rows.length>=70);
 assert.equal(new Set(rows.map(q=>q.id)).size,rows.length);
});
test('les nouvelles banques ont des réponses et des images disponibles',()=>{
 assert.equal((JSON.parse(readFileSync('animal.json','utf8')) as Playable[]).length,7);
 assert.ok((JSON.parse(readFileSync('blurPhoto.json','utf8')) as Playable[]).length>=100);
 for(const game of ['logic','animal','blurPhoto','logo'] as const){
  const rows=JSON.parse(readFileSync(game+'.json','utf8')) as Playable[];
  assert.ok(rows.length>=2);
  for(const q of rows){
   assert.equal(q.game,game);
   if(q.game==='animal')assert.equal(q.choices,undefined,'Les animaux se répondent sans propositions.');
   if(q.game==='animal')assert.ok(q.imageUrl?.startsWith('/games/animals/'),q.id);
   if(q.game==='logic'||q.game==='animal'||q.game==='logo'){
    if(q.choices)assert.ok(q.choices.includes(q.answer),q.id);
   }
   if('imageUrl' in q&&q.imageUrl?.startsWith('/games/'))assert.ok(readFileSync('public'+q.imageUrl).length>0,q.id);
   if(q.game==='logo'){
    assert.equal(q.choices,undefined,'Les logos se répondent en texte libre.');
    const slug=q.imageUrl!.match(/logos\/([a-z0-9]+)\.svg$/)?.[1];assert.ok(slug,q.id);
    const puzzle=readFileSync('public'+q.imageUrl,'utf8');
    assert.ok(puzzle.includes('<path'),q.id);
    assert.ok(!puzzle.includes('<clipPath'),q.id);
   }
  }
 }
});
test('anti-triche : départ de l’écran signalé avant la réponse uniquement',async()=>{
 const app=Fastify();
 const pool:Playable[]=Array.from({length:20},(_,i)=>({id:'general-away-'+i,game:'general' as const,difficulty:1 as const,question:'Question '+i,answer:'Oui'}));
 registerRooms(app,async()=>pool,'test-project',async token=>({uid:token,provider:'google.com'}));
 await app.ready();
 try{
  const call=async(method:'GET'|'POST',path:string,uid:string,token?:string,body:object={})=>app.inject({method,url:'/api/'+path,headers:{'x-firebase-token':uid,...(token?{authorization:'Bearer '+token}:{})},payload:method==='POST'?body:undefined});
  const host=(await call('POST','rooms','host')).json() as Ticket;
  const guest=(await call('POST',`rooms/${host.code}/join`,'guest',undefined,{name:'Invité'})).json() as Ticket;
  assert.equal((await call('POST',`rooms/${host.code}/away`,'guest',guest.token,{index:0})).statusCode,400,'pas de signalement hors question');
  await call('POST',`rooms/${host.code}/ready`,'host',host.token,{ready:true});
  await call('POST',`rooms/${host.code}/ready`,'guest',guest.token,{ready:true});
  await call('POST',`rooms/${host.code}/start`,'host',host.token);
  assert.equal((await call('POST',`rooms/${host.code}/away`,'guest',guest.token,{index:0})).statusCode,200);
  await call('POST',`rooms/${host.code}/answer`,'host',host.token,{index:0,value:'Oui'});
  await call('POST',`rooms/${host.code}/away`,'host',host.token,{index:0});
  assert.equal((await call('POST',`rooms/${host.code}/away`,'guest',guest.token,{index:1})).statusCode,400,'seulement la question en cours');
  for(let i=0;i<20;i++){
   if(i>0)await call('POST',`rooms/${host.code}/answer`,'host',host.token,{index:i,value:'Oui'});
   await call('POST',`rooms/${host.code}/answer`,'guest',guest.token,{index:i,value:'Oui'});
  }
  const review=(await call('GET',`rooms/${host.code}/state`,'host',host.token)).json() as Snapshot;
  assert.equal(review.phase,'review');
  assert.deepEqual(review.review?.away,[guest.id],'l’hôte a quitté après avoir répondu : non signalé');
  await call('POST',`rooms/${host.code}/next`,'host',host.token);
  assert.deepEqual(((await call('GET',`rooms/${host.code}/state`,'guest',guest.token)).json() as Snapshot).review?.away,[]);
 }finally{await app.close()}
});
