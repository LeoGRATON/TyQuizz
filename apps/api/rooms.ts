import {matchesText} from './text';
import {randomBytes,randomUUID,randomInt} from 'node:crypto';
import type {FastifyInstance} from 'fastify';
import type {Playable} from '../../packages/shared/quiz';
import type {Challenge,Mark,Player,Sheet,Snapshot} from '../../packages/shared/match';
import {PETIT_BAC_CATEGORIES,haversineKm} from '../../packages/shared/quiz';
import {worldPoint} from '../../packages/shared/world';
import type {CompletedResult,GameStats} from '../../packages/shared/dashboard';
import {MAP_MAX_KM,TRUE_FALSE_PENALTY,DIFFICULTY_COEF,colorPoints,colorQuality,coefFor,familyOf,rankPoints} from '../../packages/shared/scoring';
import {initializeApp,getApps} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
declare module 'fastify' {
 interface FastifyRequest {firebaseUid?:string;firebaseName?:string;firebaseEmail?:string}
}
const durations={flag:30,petitBac:60,map:30,worldCapital:40,definition:30,ranking:45,whoAmI:45,general:30,moreOrLess:20,trueFalse:20,rebus:45,logic:30,animal:25,blurPhoto:30,logo:25,angle:25,reflex:15,color:30,memory:15,math:45};
type Turn={map?:Sheet['map'],detail?:string,drafts:Map<string,Mark>,draftRevisions:Map<string,number>,public:Challenge,solution:string,accept:(s:string)=>boolean,placed?:(s:string)=>number,coef:number,marks:Map<string,Mark>,away:Set<string>};
type Room={id:string,admin:string,adminUid:string,players:Map<string,Player>,playerUids:Map<string,string>,phase:Snapshot['phase'],turns:Turn[],index:number,reviewIndex:number,round:number,start:number,activity:number};
type Identity={uid:string,name?:string,email?:string,provider:string};
function fail(message:string,statusCode=400):never {throw Object.assign(new Error(message),{statusCode})}
function normalize(s:string){return s.trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ')}
function turn(q:Playable):Turn {
 let title:string,solution:string,choices:string[]|undefined,clues:string[]|undefined,aliases:string[]=[];
 let judge:Turn['accept']|undefined,placed:Turn['placed'];
 let image:string|undefined,picture:string|undefined,detail:string|undefined,letter:string|undefined,context:string|undefined,choiceImages:Record<string,string>|undefined,categories:string[]|undefined,sequence:string[]|undefined;
 switch(q.game){
 case 'petitBac':letter=q.letter;categories=q.categories??[...PETIT_BAC_CATEGORIES];title='Petit bac · '+letter;solution='Un mot de la bonne catégorie commençant par '+letter;break;
 case 'definition':title='Que signifie « '+q.word+' » ?';solution=q.definition;break;
 case 'flag':title='À quel pays appartient ce drapeau ?';image=q.code;solution=q.answer;aliases=q.aliases;break;
 case 'map':title='Place '+q.city+' sur la carte';solution=q.city+' · '+q.department;break;
 case 'worldCapital':title='Quelle capitale est indiquée sur la carte ?';solution=q.answer;aliases=q.aliases??[];detail=q.country;break;
 case 'trueFalse':title=q.statement;choices=['Vrai','Faux'];solution=choices[q.answer?0:1];break;
 case 'moreOrLess':title=q.question;choices=[q.a.label,q.b.label];solution=q[q.answer].label;break;
 case 'general':title=q.question;solution=q.answer;aliases=q.aliases??[];choices=q.choices;break;
 case 'logic':case 'animal':case 'logo':title=q.game==='logic'&&q.id.startsWith('logic-suite-')?'Quel nombre complète la suite ?':q.question;solution=q.answer;aliases=q.aliases??[];choices=q.choices;picture=q.imageUrl;detail=q.explanation;sequence=q.game==='logic'?q.question.match(/-?\d+(?:\s*[,;→]\s*-?\d+){2,}/)?.[0].split(/\s*[,;→]\s*/):undefined;break;
 case 'math':title=q.question;solution=q.answer;detail=q.explanation;break;
 case 'blurPhoto':title='Quelle personnalité se cache derrière cette photo floue ?';solution=q.answer;aliases=q.aliases??[];picture=q.imageUrl;detail=q.imageCredit;break;
 case 'angle':title='Dessine un angle de '+q.degrees+'°';solution=q.degrees+'°';break;
 case 'color':title='Reproduis cette couleur';solution=q.hex.toUpperCase();break;
 case 'memory':title='Combien de ronds blancs as-tu vus ?';solution=String(q.count);break;
 case 'reflex':title=q.mode==='firstKey'?'Sois le premier à appuyer sur la touche '+q.key+' !':'Clique au bout de '+q.target+' seconde'+(q.target!>1?'s':'')+' pile !';solution=q.mode==='firstKey'?q.key!:'Clic à '+q.target+' s';break;
 case 'whoAmI':title='Qui suis-je ?';solution=q.answer;aliases=q.aliases??[];clues=q.clues;break;
 case 'rebus':title=(q.kind==='mot'?'Quel mot':q.kind==='expression'?'Quelle expression':'Quelle citation')+' se cache derrière ce rébus ?';solution=q.answer;picture=q.imageUrl;detail=q.decomposition;break;
 case 'ranking':{
 title=q.title;choices=q.items.map(x=>x.label);choiceImages=Object.fromEntries(q.items.filter(item=>item.imageUrl).map(item=>[item.label,item.imageUrl!]));
 for(let i=choices.length-1;i>0;i--){const j=randomInt(i+1);[choices[i],choices[j]]=[choices[j],choices[i]]}
 const sorted=[...q.items].sort((a,b)=>q.order==='asc'?a.value-b.value:b.value-a.value);
 solution=sorted.map(x=>x.label).join(' → ');
 const values=new Map(q.items.map(x=>[x.label,x.value]));
 judge=s=>s.split(' → ').every((label,i)=>values.get(label)===sorted[i]?.value);
 placed=s=>s.split(' → ').filter((label,i)=>values.get(label)===sorted[i]?.value).length/sorted.length;break}
 }
 return {map:q.game==='map'?{lat:q.lat,lng:q.lng,department:q.department}:undefined,detail,drafts:new Map(),draftRevisions:new Map(),public:{game:q.game,title,context,choices,choiceImages,clues,image,picture,letter,categories,sequence,angle:q.game==='angle'?q.degrees:undefined,color:q.game==='color'?q.hex:undefined,worldPoint:q.game==='worldCapital'?worldPoint(q.lat,q.lng):undefined,dots:q.game==='memory'?q.dots:undefined,reflexMode:q.game==='reflex'?q.mode:undefined,key:q.game==='reflex'?q.key:undefined,target:q.game==='reflex'?q.target:undefined,blurPx:q.game==='blurPhoto'?q.blurPx:q.game==='animal'?8:undefined},solution,placed,coef:q.game==='petitBac'?DIFFICULTY_COEF[q.difficulty]:coefFor(familyOf(q.game,!!choices),q.difficulty),marks:new Map(),away:new Set(),accept:judge??(s=>[solution,...aliases].some(a=>choices?normalize(a)===normalize(s):matchesText(s,a)))};
}
function duration(r:Room){return durations[r.turns[r.index].public.game]*1000}
function advance(r:Room,start:number){const t=r.turns[r.index];for(const [id,m] of t.drafts)if(!t.marks.has(id))t.marks.set(id,m);if(r.index+1===r.turns.length){r.phase='review';r.reviewIndex=0}else {r.index++;r.start=start+(r.turns[r.index].public.game==='reflex'?1500:0)}}
function tick(r:Room,now:number){while(r.phase==='playing'&&now>=r.start+duration(r))advance(r,r.start+duration(r))}
/** Barème : docs/points.md. Chaque question classe les bonnes réponses entre elles. */
function sheet(t:Turn,players:string[]):Sheet {
 const marks:Sheet['marks']={},trueFalse=t.public.game==='trueFalse';
 const entries=players.map(id=>{
  const m=t.marks.get(id);
  if(!m)return {id,scores:false,score:0,time:0};
  // Critère principal : cases validées, distance, précision, ou simplement bonne réponse.
  const score=m.cells?m.cells.filter(cell=>cell.correct).length:m.distanceKm!==undefined?-m.distanceKm:m.quality??(m.correct?1:0);
  const scores=m.cells||m.quality!==undefined?score>0:m.correct;
  // Départage au plus rapide.
  return {id,scores,score,time:m.elapsed};
 });
 const points=rankPoints(entries,players.length,t.coef,trueFalse?TRUE_FALSE_PENALTY:0);
 if(t.public.game==='petitBac')for(const id of players){const cells=t.marks.get(id)?.cells;points[id]=cells?cells.filter(cell=>cell.correct).length+(cells.length>0&&cells.every(cell=>cell.correct)?Math.round(cells.length*(t.coef-1)):0):0}
 if(t.public.game==='color')for(const id of players)points[id]=colorPoints(t.marks.get(id)?.quality??0);
 for(const id of players){
  const m=t.marks.get(id);
  if(m)marks[id]={...m,points:points[id]};
  else if(trueFalse)marks[id]={value:'',correct:false,elapsed:durations.trueFalse*1000,points:TRUE_FALSE_PENALTY};
 }
 return {editable:!t.public.choices&&!t.map&&!['angle','color','memory','reflex','math','worldCapital'].includes(t.public.game),map:t.map,worldPoint:t.public.worldPoint,flag:t.public.image,color:t.public.color,picture:t.public.picture,title:t.public.title,solution:t.solution,detail:t.detail,clues:t.public.clues,categories:t.public.categories,rankingImages:t.public.game==='ranking'?t.solution.split(' → ').map(label=>({label,url:t.public.choiceImages?.[label]??''})).filter(item=>item.url):undefined,marks,away:players.filter(id=>t.away.has(id))};
}
export function registerRooms(app:FastifyInstance,draw:()=>Promise<Playable[]>,firebaseProjectId:string,verifyIdentity?:(token:string)=>Promise<Identity>,recordCompleted?:(rows:CompletedResult[])=>Promise<void>){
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
  if(!req.url.startsWith('/api/rooms')&&!req.url.startsWith('/api/submissions')&&!req.url.startsWith('/api/dashboard'))return;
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
  rooms.set(code,{id:randomUUID(),admin,adminUid:req.firebaseUid!,players:new Map([[admin,{id:hostId,name:hostName,ready:false,badge:badges.get(req.firebaseUid!)}]]),playerUids:new Map([[admin,req.firebaseUid!]]),phase:'lobby',turns:[],index:0,reviewIndex:0,round:1,start:0,activity:Date.now()});
  return {code,token:admin,id:hostId};
 });
 app.all<{Params:{code:string,action:string},Body:Record<string,unknown>}>('/api/rooms/:code/:action',async(req,reply)=>{
  reply.header('Cache-Control','no-store');
  const {code,action}=req.params,r=rooms.get(code);if(!r)fail('Salon introuvable.',404);
  if(req.method!==(action==='state'?'GET':'POST'))fail('Méthode invalide.',405);
  const now=Date.now();tick(r,now);const b=req.body??{};
  if(action==='join'){
   if(r.phase!=='lobby')fail('La partie a déjà commencé.');
   if([...r.playerUids.values()].includes(req.firebaseUid!))fail('Ce compte participe déjà à ce salon.',409);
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
   r.turns=pool.map(turn);r.phase='playing';r.start=Date.now()+(r.turns[0].public.game==='reflex'?1500:0);
  }else if(action==='answer'||action==='draft'){
   if(!player||r.phase!=='playing'||b.index!==r.index)fail('Question fermée.');
   const t=r.turns[r.index];if(t.marks.has(player.id))fail('Réponse déjà enregistrée.');
   if(t.public.game==='reflex'&&now<r.start)fail('Attends le signal de départ.');
   if(typeof b.value!=='string'||b.value.length>2000)fail('Réponse invalide.');
   const value=b.value.trim(),skipped=action==='answer'&&!value,options=t.public.choices;
   if(!skipped&&options){const parts=t.public.game==='ranking'?value.split(' → '):[value];
    if(!parts.every(x=>options.includes(x))||(t.public.game==='ranking'&&(parts.length!==options.length||new Set(parts).size!==options.length)))fail('Choix invalide.');}
   const mark:Mark={value,elapsed:now-r.start,correct:!skipped&&t.accept(value),points:0};
   if(!skipped&&t.public.game==='angle'){
    const guess=Number(value);if(!/^\d{1,3}$/.test(value)||guess>360)fail('Angle invalide.');
    const target=t.public.angle!;const error=Math.min(Math.abs(guess-target),360-Math.abs(guess-target));
    mark.quality=Math.max(0,1-error/45);mark.correct=error<=5;
   }
   if(!skipped&&t.public.game==='color'){
    if(!/^#[0-9a-f]{6}$/i.test(value))fail('Couleur invalide.');
    mark.quality=colorQuality(t.public.color!,value);
    mark.correct=mark.quality>0;
   }
   if(!skipped&&t.public.game==='memory'){
    if(now-r.start<3000)fail('Attends la fin de l’image.');
    if(!/^\d{1,2}$/.test(value)||Number(value)>99)fail('Nombre invalide.');
    const error=Math.abs(Number(value)-t.public.dots!.length);mark.quality=Math.max(0,1-error/10);mark.correct=error===0;
   }
   if(!skipped&&t.public.game==='reflex'){
    if(t.public.reflexMode==='firstKey'&&value!==t.public.key||t.public.reflexMode==='chrono'&&value!=='clic')fail('Action de réflexe invalide.');
    mark.correct=true;
    if(t.public.reflexMode==='chrono'){
     // Plus on est proche de la cible, meilleure est la qualité ; 5 s d'écart ou plus = 0.
     const error=Math.abs(mark.elapsed-t.public.target!*1000);
     mark.quality=Math.max(0,1-error/5000);mark.correct=error<=1000;
     mark.value='Écart '+(error/1000).toFixed(2)+' s';
    }
   }
   if(!skipped&&t.placed)mark.quality=t.placed(value);
   if(!skipped&&t.public.letter){
    let words:unknown;try{words=JSON.parse(value)}catch{fail('Grille invalide.')}
    if(!Array.isArray(words)||words.length!==t.public.categories?.length||!words.every(w=>typeof w==='string'&&w.length<=80))fail('Grille invalide.');
    mark.cells=words.map(word=>({word:word.trim(),correct:false}));mark.value='Grille';
   }
   if(!skipped&&t.map){
    const coords=value.split(',').map(Number);
    if(coords.length!==2||!coords.every(Number.isFinite)||coords[0]<41||coords[0]>52||coords[1]<-6||coords[1]>11)fail('Position invalide.');
    const km=haversineKm(coords[0],coords[1],t.map.lat,t.map.lng);
    mark.distanceKm=km;mark.correct=km<=MAP_MAX_KM;mark.value=value;
   }
   if(action==='draft'){
    const revision=typeof b.revision==='number'&&Number.isSafeInteger(b.revision)&&b.revision>=0?b.revision:0;
    if(revision>=(t.draftRevisions.get(player.id)??-1)){t.drafts.set(player.id,mark);t.draftRevisions.set(player.id,revision)}
   }else t.marks.set(player.id,mark);
   if(t.marks.size===r.players.size)advance(r,now);
  }else if(action==='away'){
   // Anti-triche : le joueur a quitté l'écran (autre onglet, autre appli, Google Lens…) avant d'avoir répondu.
   if(!player||r.phase!=='playing'||b.index!==r.index)fail('Question fermée.');
   const t=r.turns[r.index];if(!t.marks.has(player.id))t.away.add(player.id);
  }else if(action==='verdict'){
   if(r.phase!=='review'||b.index!==r.reviewIndex||typeof b.player!=='string'||typeof b.correct!=='boolean')fail('Correction invalide.');
   const m=r.turns[b.index]?.marks.get(b.player);if(!m)fail('Réponse absente.');if(r.turns[b.index].public.choices||r.turns[b.index].map||['angle','color','memory','reflex','math','worldCapital'].includes(r.turns[b.index].public.game)||(!m.value&&!m.cells))fail('Réponse évaluée automatiquement.');if(m.cells){if(typeof b.cell!=='number'||!m.cells[b.cell]?.word)fail('Case vide ou invalide.');m.cells[b.cell].correct=b.correct}else m.correct=b.correct;
  }else if(action==='restart'){
   // Nouvelle partie avec les mêmes joueurs, sans repasser par la salle d'attente.
   if(r.phase!=='published')fail('La partie n’est pas terminée.');
   const pool=await draw();if(pool.length!==20)fail('Il faut 20 questions actives.');
   if(r.phase!=='published')fail('Nouvelle partie déjà lancée.');
   r.turns=pool.map(turn);r.index=0;r.reviewIndex=0;r.round++;r.phase='playing';r.start=Date.now()+(r.turns[0].public.game==='reflex'?1500:0);
  }else if(action==='previous'){if(r.phase!=='review')fail('Correction indisponible.');r.reviewIndex=Math.max(0,r.reviewIndex-1)
  }else if(action==='next'){if(r.phase!=='review')fail('Correction indisponible.');if(r.reviewIndex+1===r.turns.length){
    const ids=[...r.players.values()].map(p=>p.id),sheets=r.turns.map(t=>sheet(t,ids));
    const scores=new Map([...r.players.values()].map(p=>[p.id,sheets.reduce((sum,s)=>sum+(s.marks[p.id]?.points??0),0)]));
    const first=Math.max(...scores.values()),last=Math.min(...scores.values());
    const completed:CompletedResult[]=[...r.players].map(([key,p])=>{
     const byGame=new Map<string,GameStats>();let exactColors=0;
     for(let i=0;i<r.turns.length;i++){
      const turn=r.turns[i],mark=sheets[i].marks[p.id],game=turn.public.game;
      const stats=byGame.get(game)??{game,played:0,correct:0,incorrect:0};stats.played++;
      if(game==='petitBac'){
       const cells=mark?.cells??[];stats.correct+=cells.filter(cell=>cell.correct).length;
       stats.incorrect+=(turn.public.categories?.length??PETIT_BAC_CATEGORIES.length)-cells.filter(cell=>cell.correct).length;
      }else if(mark?.correct)stats.correct++;else stats.incorrect++;
      if(game==='color'&&mark?.value.toLowerCase()===turn.public.color?.toLowerCase())exactColors++;
      byGame.set(game,stats);
     }
     const score=scores.get(p.id)!,place=1+[...scores.values()].filter(other=>other>score).length;
     return {code:r.id,round:r.round,uid:r.playerUids.get(key)!,won:first!==last&&score===first,exactColors,games:[...byGame.values()],score,place,players:scores.size};
    });
    await recordCompleted?.(completed);
    r.phase='published';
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
   state.question={...t.public,elapsed:Date.now()-r.start,clues:state.answered?t.public.clues:t.public.clues?.slice(0,1+Math.floor(elapsed/9000))};
  }
  if(r.phase==='review'||r.phase==='published'){
   const ids=state.players.map(p=>p.id),allSheets=r.turns.map(t=>sheet(t,ids));
   // Pendant la correction, seules les questions déjà corrigées comptent : le total grimpe au fil des corrections.
   const counted=r.phase==='review'?allSheets.slice(0,r.reviewIndex+1):allSheets;
   state.scores=Object.fromEntries(state.players.map(p=>[p.id,counted.reduce((sum,s)=>sum+(s.marks[p.id]?.points??0),0)]));
   if(r.phase==='review'){state.reviewIndex=r.reviewIndex;state.review=allSheets[r.reviewIndex]}
  }
  return state;
 });
}
