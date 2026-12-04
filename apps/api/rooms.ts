import {matchesText} from './text';
import {randomBytes,randomUUID,randomInt} from 'node:crypto';
import type {FastifyInstance} from 'fastify';
import type {Playable} from '../../packages/shared/quiz';
import type {Challenge,Mark,Player,Sheet,Snapshot} from '../../packages/shared/match';
import {PETIT_BAC_CATEGORIES,haversineKm,mapScore} from '../../packages/shared/quiz';
import {initializeApp,getApps} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
declare module 'fastify' {
 interface FastifyRequest {firebaseUid?:string;firebaseName?:string;firebaseEmail?:string}
}
const durations={flag:30,petitBac:60,map:30,definition:30,ranking:45,whoAmI:45,general:30,moreOrLess:20,trueFalse:20,rebus:45};
type Turn={map?:Sheet['map'],detail?:string,drafts:Map<string,Mark>,public:Challenge,solution:string,accept:(s:string)=>boolean,marks:Map<string,Mark>};
type Room={admin:string,adminUid:string,players:Map<string,Player>,playerUids:Map<string,string>,phase:Snapshot['phase'],turns:Turn[],index:number,reviewIndex:number,round:number,start:number,activity:number};
type Identity={uid:string,name?:string,email?:string,provider:string};
function fail(message:string,statusCode=400):never {throw Object.assign(new Error(message),{statusCode})}
function normalize(s:string){return s.trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ')}
export const mapPoints=mapScore;
function turn(q:Playable):Turn {
 let title:string,solution:string,choices:string[]|undefined,clues:string[]|undefined,aliases:string[]=[];
 let judge:Turn['accept']|undefined;
 let image:string|undefined,picture:string|undefined,detail:string|undefined,letter:string|undefined,context:string|undefined,choiceImages:Record<string,string>|undefined;
 switch(q.game){
 case 'petitBac':letter=q.letter;title='Petit bac · Lettre '+letter;solution='Un mot de la bonne catégorie commençant par '+letter;break;
 case 'definition':title='Que signifie « '+q.word+' » ?';solution=q.definition;break;
 case 'flag':title='À quel pays appartient ce drapeau ?';image=q.code;solution=q.answer;aliases=q.aliases;break;
 case 'map':title='Place '+q.city+' sur la carte';solution=q.city+' · '+q.department;break;
 case 'trueFalse':title=q.statement;choices=['Vrai','Faux'];solution=choices[q.answer?0:1];break;
 case 'moreOrLess':title=q.question;choices=[q.a.label,q.b.label];solution=q[q.answer].label;break;
 case 'general':title=q.question;solution=q.answer;aliases=q.aliases??[];choices=q.choices;break;
 case 'whoAmI':title='Qui suis-je ?';solution=q.answer;aliases=q.aliases??[];clues=q.clues;break;
 case 'rebus':title=(q.kind==='mot'?'Quel mot':q.kind==='expression'?'Quelle expression':'Quelle citation')+' se cache derrière ce rébus ?';solution=q.answer;picture=q.imageUrl;detail=q.decomposition;break;
 case 'ranking':{
 title=q.title;choices=q.items.map(x=>x.label);choiceImages=Object.fromEntries(q.items.map(item=>[item.label,item.imageUrl||'/games/ranking-placeholder.svg']));
 for(let i=choices.length-1;i>0;i--){const j=randomInt(i+1);[choices[i],choices[j]]=[choices[j],choices[i]]}
 const sorted=[...q.items].sort((a,b)=>q.order==='asc'?a.value-b.value:b.value-a.value);
 solution=sorted.map(x=>x.label).join(' → ');
 const values=new Map(q.items.map(x=>[x.label,x.value]));
 judge=s=>s.split(' → ').every((label,i)=>values.get(label)===sorted[i]?.value);break}
 }
 return {map:q.game==='map'?{lat:q.lat,lng:q.lng,department:q.department}:undefined,detail,drafts:new Map(),public:{game:q.game,title,context,choices,choiceImages,clues,image,picture,letter},solution,marks:new Map(),accept:judge??(s=>[solution,...aliases].some(a=>choices?normalize(a)===normalize(s):matchesText(s,a)))};
}
function duration(r:Room){return durations[r.turns[r.index].public.game]*1000}
function advance(r:Room,start:number){const t=r.turns[r.index];for(const [id,m] of t.drafts)if(!t.marks.has(id))t.marks.set(id,m);if(r.index+1===r.turns.length){r.phase='review';r.reviewIndex=0}else {r.index++;r.start=start}}
function tick(r:Room,now:number){while(r.phase==='playing'&&now>=r.start+duration(r))advance(r,r.start+duration(r))}
function sheet(t:Turn):Sheet {
 const marks:Sheet['marks']={};let rank=0;
 for(const [id,m] of [...t.marks].sort((a,b)=>a[1].elapsed-b[1].elapsed)){
  let points=0;
  if(m.cells)points=m.cells.filter(cell=>cell.correct).length;
  else if(m.distanceKm!==undefined)points=mapPoints(m.distanceKm);
  else if(m.correct)points=rank++===0?4:3;
  marks[id]={...m,points};
 }
 return {editable:!t.public.choices&&!t.map,map:t.map,flag:t.public.image,picture:t.public.picture,title:t.public.title,solution:t.solution,detail:t.detail,clues:t.public.clues,marks};
}
export function registerRooms(app:FastifyInstance,draw:()=>Promise<Playable[]>,firebaseProjectId:string,verifyIdentity?:(token:string)=>Promise<Identity>){
 const verify=verifyIdentity??(async(token:string)=>{
  const firebaseAdmin=getApps()[0]??initializeApp({projectId:firebaseProjectId});
  const decoded=await getAuth(firebaseAdmin).verifyIdToken(token);
  return {uid:decoded.uid,email:decoded.email_verified?decoded.email?.toLowerCase():undefined,name:typeof decoded.name==='string'?decoded.name:undefined,provider:decoded.firebase.sign_in_provider};
 });
 const badges=new Map<string,NonNullable<Player['badge']>>();
 const rooms=new Map<string,Room>();
 const clean=setInterval(()=>{for(const [code,r] of rooms)if(Date.now()-r.activity>86400000)rooms.delete(code)},3600000);
 clean.unref();app.addHook('onClose',async()=>clearInterval(clean));
 app.addHook('onRequest',async(req,reply)=>{
  if(!req.url.startsWith('/api/rooms')&&!req.url.startsWith('/api/submissions'))return;
  const token=req.headers['x-firebase-token'];
  if(typeof token!=='string')return reply.code(401).send({message:'Connecte-toi avec Google pour jouer.'});
  try{
   const identity=await verify(token);
   if(identity.provider!=='google.com')return reply.code(403).send({message:'Connexion Google requise.'});
   req.firebaseUid=identity.uid;
   req.firebaseName=identity.name;
   req.firebaseEmail=identity.email;
  }catch{return reply.code(401).send({message:'Session Google invalide ou expirée.'})}
 });
 app.post('/api/rooms',async(req)=>{
  let code:string;do{code=randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));
  const admin=randomUUID(),hostId=randomUUID();
  const hostName=req.firebaseName?.trim().slice(0,32)||'Hôte';
  rooms.set(code,{admin,adminUid:req.firebaseUid!,players:new Map([[admin,{id:hostId,name:hostName,ready:false,badge:badges.get(req.firebaseUid!)}]]),playerUids:new Map([[admin,req.firebaseUid!]]),phase:'lobby',turns:[],index:0,reviewIndex:0,round:1,start:0,activity:Date.now()});
  return {code,token:admin,id:hostId};
 });
 app.all<{Params:{code:string,action:string},Body:Record<string,unknown>}>('/api/rooms/:code/:action',async(req,reply)=>{
  reply.header('Cache-Control','no-store');
  const {code,action}=req.params,r=rooms.get(code);if(!r)fail('Salon introuvable.',404);
  if(req.method!==(action==='state'?'GET':'POST'))fail('Méthode invalide.',405);
  const now=Date.now();tick(r,now);const b=req.body??{};
  if(action==='join'){
   if(r.phase!=='lobby')fail('La partie a déjà commencé.');
   if(typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>32)fail('Choisis un pseudo de 1 à 32 caractères.');
   const name=b.name.trim();if([...r.players.values()].some(p=>normalize(p.name)===normalize(name)))fail('Ce pseudo est déjà pris.');
   const token=randomUUID(),id=randomUUID();r.players.set(token,{id,name,ready:false,badge:badges.get(req.firebaseUid!)});r.playerUids.set(token,req.firebaseUid!);r.activity=now;return {code,token,id};
  }
  const token=req.headers.authorization?.replace(/^Bearer /,''),admin=token===r.admin&&req.firebaseUid===r.adminUid,player=r.playerUids.get(token??'')===req.firebaseUid?r.players.get(token??''):undefined;
  if(!admin&&!player)fail('Accès au salon refusé.',403);
  r.activity=now;
  if(['start','verdict','next','restart'].includes(action)&&!admin)fail('Action réservée à l’admin.',403);
  if(action==='ready'){
   if(r.phase!=='lobby'||typeof b.ready!=='boolean'||!player)fail('État de préparation invalide.');
   player.ready=b.ready;
  }else if(action==='start'){
   if(!r.players.size||r.phase!=='lobby')fail('Il faut un joueur dans un salon en attente.');
   if([...r.players.values()].some(p=>!p.ready))fail('Tous les joueurs doivent être prêts.');
   const pool=await draw();if(pool.length!==20)fail('Il faut 20 questions actives.');
   if(r.phase!=='lobby')fail('Partie déjà lancée.');
   if([...r.players.values()].some(p=>!p.ready))fail('Tous les joueurs doivent être prêts.');
   r.turns=pool.map(turn);r.phase='playing';r.start=Date.now();
  }else if(action==='answer'||action==='draft'){
   if(!player||r.phase!=='playing'||b.index!==r.index)fail('Question fermée.');
   const t=r.turns[r.index];if(t.marks.has(player.id))fail('Réponse déjà enregistrée.');
   if(typeof b.value!=='string'||b.value.length>2000)fail('Réponse invalide.');
   const value=b.value.trim(),skipped=action==='answer'&&!value,options=t.public.choices;
   if(!skipped&&options){const parts=t.public.game==='ranking'?value.split(' → '):[value];
    if(!parts.every(x=>options.includes(x))||(t.public.game==='ranking'&&(parts.length!==options.length||new Set(parts).size!==options.length)))fail('Choix invalide.');}
   const mark:Mark={value,elapsed:now-r.start,correct:!skipped&&t.accept(value),points:0};
   if(action==='draft'&&!t.public.letter)fail('Brouillon indisponible.');
   if(action==='draft'&&!value)fail('Brouillon invalide.');
   if(!skipped&&t.public.letter){
    let words:unknown;try{words=JSON.parse(value)}catch{fail('Grille invalide.')}
    if(!Array.isArray(words)||words.length!==PETIT_BAC_CATEGORIES.length||!words.every(w=>typeof w==='string'&&w.length<=80))fail('Grille invalide.');
    mark.cells=words.map(word=>({word:word.trim(),correct:false}));mark.value='Grille';
   }
   if(!skipped&&t.map){
    const coords=value.split(',').map(Number);
    if(coords.length!==2||!coords.every(Number.isFinite)||coords[0]<41||coords[0]>52||coords[1]<-6||coords[1]>11)fail('Position invalide.');
    const km=haversineKm(coords[0],coords[1],t.map.lat,t.map.lng);
    mark.distanceKm=km;mark.correct=mapPoints(km)>0;mark.value=value;
   }
   if(action==='draft')t.drafts.set(player.id,mark);else t.marks.set(player.id,mark);
   if(t.marks.size===r.players.size)advance(r,now);
  }else if(action==='verdict'){
   if(r.phase!=='review'||b.index!==r.reviewIndex||typeof b.player!=='string'||typeof b.correct!=='boolean')fail('Correction invalide.');
   const m=r.turns[b.index]?.marks.get(b.player);if(!m)fail('Réponse absente.');if(r.turns[b.index].public.choices||r.turns[b.index].map||(!m.value&&!m.cells))fail('Réponse évaluée automatiquement.');if(m.cells){if(typeof b.cell!=='number'||!m.cells[b.cell]?.word)fail('Case vide ou invalide.');m.cells[b.cell].correct=b.correct}else m.correct=b.correct;
  }else if(action==='restart'){
   // Nouvelle partie avec les mêmes joueurs, sans repasser par la salle d'attente.
   if(r.phase!=='published')fail('La partie n’est pas terminée.');
   const pool=await draw();if(pool.length!==20)fail('Il faut 20 questions actives.');
   if(r.phase!=='published')fail('Nouvelle partie déjà lancée.');
   r.turns=pool.map(turn);r.index=0;r.reviewIndex=0;r.round++;r.phase='playing';r.start=Date.now();
  }else if(action==='next'){if(r.phase!=='review')fail('Correction indisponible.');if(r.reviewIndex+1===r.turns.length){
    r.phase='published';
    const sheets=r.turns.map(sheet);
    const scores=new Map([...r.players.values()].map(p=>[p.id,sheets.reduce((sum,s)=>sum+(s.marks[p.id]?.points??0),0)]));
    const first=Math.max(...scores.values()),last=Math.min(...scores.values());
    for(const [key,p] of r.players){
     const score=scores.get(p.id),uid=r.playerUids.get(key)!;
     p.badge=first===last?undefined:score===first?'👑':score===last?'💩':undefined;
     if(p.badge)badges.set(uid,p.badge);else badges.delete(uid);
    }
   }else r.reviewIndex++}
  else if(action!=='state')fail('Action inconnue.',404);
  const t=r.turns[r.index];
  const state:Snapshot={phase:r.phase,admin,players:[...r.players.values()],round:r.round,index:r.index,total:20,answered:!!player&&!!t?.marks.has(player.id),seconds:0};
  if(r.phase==='playing'){
   const elapsed=Math.max(0,Date.now()-r.start);
   state.seconds=Math.max(0,Math.ceil((duration(r)-elapsed)/1000));
   state.duration=duration(r)/1000;
   // Un joueur qui a répondu ne peut plus changer sa réponse : il voit tous les indices.
   state.question={...t.public,clues:state.answered?t.public.clues:t.public.clues?.slice(0,1+Math.floor(elapsed/9000))};
  }
  if(r.phase==='review'||r.phase==='published'){
   const allSheets=r.turns.map(sheet);
   state.scores=Object.fromEntries(state.players.map(p=>[p.id,allSheets.reduce((sum,s)=>sum+(s.marks[p.id]?.points??0),0)]));
   if(r.phase==='review'){state.reviewIndex=r.reviewIndex;state.review=allSheets[r.reviewIndex]}
  }
  return state;
 });
}
