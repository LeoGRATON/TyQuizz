import {randomUUID} from 'node:crypto';
import {and,desc,eq,inArray,sql} from 'drizzle-orm';
import type {FastifyInstance} from 'fastify';
import {db,images,questions} from './db';
import type {Playable} from '../../packages/shared/quiz';
import {MAX_ALIASES,MAX_IMAGE_BYTES,RANKING_SIZE,blurLevels,imageTypes,rebusKinds,whoAmICategories,type BlurLevel,type RebusKind,type Submission,type WhoAmICategory} from '../../packages/shared/submissions';

const sources={pending:'submission:pending',accepted:'submission:accepted',rejected:'submission:rejected'};
const IMAGE_PATH='/api/images/';
// Signature binaire attendue en tête de fichier : on ne se fie pas au type annoncé par le client.
const signatures:Record<typeof imageTypes[number],number[]>={'image/png':[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a],'image/jpeg':[0xff,0xd8,0xff],'image/gif':[0x47,0x49,0x46,0x38],'image/webp':[0x52,0x49,0x46,0x46]};
type Raw={[key:string]:unknown};
type Image={id:string,mime:string,data:Buffer};
function fail(message:string,statusCode:number):never{throw Object.assign(new Error(message),{statusCode})}
function text(value:unknown,label:string,max=500){
 const s=typeof value==='string'?value.trim():'';
 if(!s||s.length>max)fail(`Renseigne ${label} (${max} caractères maximum).`,400);
 return s;
}
function optional(value:unknown,label:string,max:number){
 return typeof value==='string'&&value.trim()?text(value,label,max):undefined;
}
// Autres réponses acceptées : facultatives, nettoyées et dédoublonnées.
function aliasList(value:unknown,answer:string){
 if(value===undefined)return undefined;
 if(!Array.isArray(value)||value.length>MAX_ALIASES)fail(`Donne au plus ${MAX_ALIASES} autres réponses.`,400);
 const list=[...new Set(value.filter(v=>typeof v==='string'&&v.trim()).map(v=>text(v,'une autre réponse',100)))].filter(v=>v.toLowerCase()!==answer.toLowerCase());
 return list.length?list:undefined;
}
function side(value:unknown,unit:string,label:string){
 const raw=(value??{}) as Raw;
 if(typeof raw.value!=='number'||!Number.isFinite(raw.value))fail(`Renseigne une valeur numérique pour ${label}.`,400);
 return {label:text(raw.label,'le nom de '+label,100),value:raw.value,displayValue:`${raw.value.toLocaleString('fr-FR')} ${unit}`.trim()};
}
function image(value:unknown):Image{
 const match=typeof value==='string'?/^data:(image\/[a-z]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value):null;
 const mime=match?.[1] as typeof imageTypes[number]|undefined;
 if(!match||!mime||!imageTypes.includes(mime))fail('Ajoute une image PNG, JPEG, WebP ou GIF.',400);
 const data=Buffer.from(match[2],'base64');
 if(data.length>MAX_IMAGE_BYTES)fail('Image trop lourde (2 Mo maximum).',400);
 const webp=mime!=='image/webp'||data.subarray(8,12).toString('latin1')==='WEBP';
 if(!signatures[mime].every((byte,i)=>data[i]===byte)||!webp)fail('Le fichier ne correspond pas à une image valide.',400);
 return {id:randomUUID(),mime,data};
}
function makeQuestion(input:unknown):{question:Playable,picture?:Image}{
 const body=(input??{}) as Raw;
 const base={id:'submission-'+randomUUID(),difficulty:2 as const};
 switch(body.game){
  case 'general':return {question:{...base,game:'general',question:text(body.prompt,'la question'),answer:text(body.answer,'la réponse')}};
  case 'definition':return {question:{...base,game:'definition',word:text(body.prompt,'le mot',100),definition:text(body.answer,'la définition')}};
  case 'trueFalse':{
   const statement=text(body.prompt,"l'affirmation");
   if(body.answer!=='Vrai'&&body.answer!=='Faux')fail('Choisis Vrai ou Faux.',400);
   return {question:{...base,game:'trueFalse',statement,answer:body.answer==='Vrai',explanation:''}};
  }
  case 'whoAmI':{
   if(!whoAmICategories.includes(body.category as WhoAmICategory))fail('Catégorie inconnue.',400);
   if(!Array.isArray(body.clues)||body.clues.length!==5)fail('Donne exactement 5 indices.',400);
   const clues=body.clues.map((clue,i)=>text(clue,`l'indice ${i+1}`,200)) as [string,string,string,string,string];
   return {question:{...base,game:'whoAmI',category:body.category as WhoAmICategory,clues,answer:text(body.answer,'la réponse',100)}};
  }
  case 'moreOrLess':{
   const unit=typeof body.unit==='string'?body.unit.trim():'';
   if(unit.length>20)fail("L'unité fait 20 caractères maximum.",400);
   const a=side(body.a,unit,'la proposition A'),b=side(body.b,unit,'la proposition B');
   if(a.value===b.value)fail('Les deux valeurs doivent être différentes.',400);
   return {question:{...base,game:'moreOrLess',question:text(body.prompt,'la question',200),a,b,unit,answer:a.value>b.value?'a':'b'}};
  }
  case 'ranking':{
   const order=body.order;
   if(order!=='asc'&&order!=='desc')fail('Choisis le sens du classement.',400);
   if(!Array.isArray(body.items)||body.items.length!==RANKING_SIZE)fail(`Donne exactement ${RANKING_SIZE} éléments.`,400);
   const items=body.items.map((raw,i)=>{
    const item=(raw??{}) as Raw;
    if(typeof item.value!=='number'||!Number.isFinite(item.value))fail(`Renseigne une valeur numérique pour l'élément ${i+1}.`,400);
    return {label:text(item.label,`le nom de l'élément ${i+1}`,100),value:item.value,displayValue:optional(item.displayValue,`l'affichage de l'élément ${i+1}`,60)};
   });
   if(new Set(items.map(item=>item.value)).size!==items.length)fail('Deux éléments ont la même valeur : le classement serait ambigu.',400);
   // Les éléments sont stockés dans le bon ordre ; le jeu les mélange à l'affichage.
   items.sort((a,b)=>order==='asc'?a.value-b.value:b.value-a.value);
   return {question:{...base,game:'ranking',title:text(body.title,'le titre',200),order,items}};
  }
  case 'logic':{
   const answer=text(body.answer,'la réponse',200);
   return {question:{...base,game:'logic',question:text(body.prompt,"l'énoncé"),answer,aliases:aliasList(body.aliases,answer),explanation:optional(body.explanation,"l'explication",500)}};
  }
  case 'animal':case 'logo':{
   const answer=text(body.answer,'la réponse',100),picture=image(body.image);
   const question=body.game==='animal'?'Quel animal vois-tu ?':'À quelle marque appartient ce logo ?';
   return {picture,question:{...base,game:body.game,question,answer,aliases:aliasList(body.aliases,answer),imageUrl:IMAGE_PATH+picture.id}};
  }
  case 'blurPhoto':{
   if(!Object.hasOwn(blurLevels,String(body.blur)))fail('Choisis un niveau de flou.',400);
   const answer=text(body.answer,'la réponse',100),picture=image(body.image);
   return {picture,question:{...base,game:'blurPhoto',answer,aliases:aliasList(body.aliases,answer),imageUrl:IMAGE_PATH+picture.id,blurPx:blurLevels[body.blur as BlurLevel].px}};
  }
  case 'rebus':{
   if(!rebusKinds.includes(body.kind as RebusKind))fail('Type de rébus inconnu.',400);
   const answer=text(body.answer,'la réponse',200);
   const decomposition=typeof body.decomposition==='string'&&body.decomposition.trim()?text(body.decomposition,'la décomposition',200):undefined;
   const picture=image(body.image);
   return {picture,question:{...base,game:'rebus',kind:body.kind as RebusKind,imageUrl:IMAGE_PATH+picture.id,answer,decomposition}};
  }
  default:return fail('Type de question inconnu.',400);
 }
}
function summary(row:typeof questions.$inferSelect):Submission{
 const q=row.payload;
 const status=row.source===sources.pending?'pending':row.source===sources.accepted?'accepted':'rejected';
 const base={id:q.id,status} as const;
 switch(q.game){
  case 'definition':return {...base,game:q.game,prompt:q.word,answer:q.definition};
  case 'trueFalse':return {...base,game:q.game,prompt:q.statement,answer:q.answer?'Vrai':'Faux'};
  case 'general':return {...base,game:q.game,prompt:q.question,answer:q.answer};
  case 'whoAmI':return {...base,game:q.game,prompt:q.clues[0],answer:q.answer,details:['Catégorie : '+q.category,...q.clues.map((clue,i)=>`Indice ${i+1} : ${clue}`)]};
  case 'moreOrLess':return {...base,game:q.game,prompt:q.question,answer:q[q.answer].label,details:[`A · ${q.a.label} : ${q.a.displayValue}`,`B · ${q.b.label} : ${q.b.displayValue}`]};
  case 'rebus':return {...base,game:q.game,prompt:`Rébus (${q.kind})`,answer:q.answer,image:status==='rejected'?undefined:q.imageUrl,details:q.decomposition?['Décomposition : '+q.decomposition]:undefined};
  case 'ranking':return {...base,game:q.game,prompt:q.title,answer:q.items.map(item=>item.label).join(' › '),details:[q.order==='asc'?'Du plus petit au plus grand':'Du plus grand au plus petit',...q.items.map((item,i)=>`${i+1}. ${item.label} : ${item.displayValue??item.value}`)]};
  case 'logic':return {...base,game:q.game,prompt:q.question,answer:q.answer,details:[...(q.aliases?.length?['Aussi accepté : '+q.aliases.join(', ')]:[]),...(q.explanation?['Explication : '+q.explanation]:[])]};
  case 'animal':case 'logo':return {...base,game:q.game,prompt:q.game==='animal'?'Animal à identifier':'Logo à identifier',answer:q.answer,image:status==='rejected'?undefined:q.imageUrl,details:q.aliases?.length?['Aussi accepté : '+q.aliases.join(', ')]:undefined};
  case 'blurPhoto':return {...base,game:q.game,prompt:'Photo floue',answer:q.answer,image:status==='rejected'?undefined:q.imageUrl,blurPx:q.blurPx,details:[`Flou : ${q.blurPx} px`,...(q.aliases?.length?['Aussi accepté : '+q.aliases.join(', ')]:[])]};
  default:throw Error('Format de proposition inconnu');
 }
}
export async function listPending(){
 const rows=await db.select().from(questions).where(eq(questions.source,sources.pending)).orderBy(desc(questions.created_at));
 return rows.map(summary);
}
export async function decide(id:string,status:'accepted'|'rejected'){
 await db.transaction(async tx=>{
  const rows=await tx.update(questions).set({active:status==='accepted',source:sources[status]})
   .where(and(eq(questions.id,id),eq(questions.source,sources.pending))).returning();
  if(!rows.length)fail('Cette proposition a déjà été traitée ou est introuvable.',409);
  // Une question refusée ne sera jamais affichée : on libère la place occupée par son image.
  const q=rows[0].payload;
  const url='imageUrl' in q?q.imageUrl:undefined;
  if(status==='rejected'&&url?.startsWith(IMAGE_PATH))await tx.delete(images).where(eq(images.id,url.slice(IMAGE_PATH.length)));
 });
}
export function registerSubmissions(app:FastifyInstance,moderators:Set<string>){
 app.addHook('onReady',async()=>{
  await db.execute(sql`CREATE TABLE IF NOT EXISTS images(id text PRIMARY KEY, mime text NOT NULL, data bytea NOT NULL, author text, created_at timestamp DEFAULT now())`);
 });
 app.get('/api/submissions',async(req,reply)=>{
  reply.header('Cache-Control','no-store');
  const moderator=moderators.has(req.firebaseEmail??'');
  const rows=await db.select().from(questions).where(and(eq(questions.author,req.firebaseUid!),inArray(questions.source,Object.values(sources)))).orderBy(desc(questions.created_at));
  return {moderator,mine:rows.map(summary),pending:moderator?await listPending():[]};
 });
 // 2 Mo d'image deviennent ~2,7 Mo une fois encodés en base64 : on relève la limite de 1 Mo de Fastify pour cette route.
 app.post('/api/submissions',{bodyLimit:3*1024*1024},async(req,reply)=>{
  const {question:q,picture}=makeQuestion(req.body);
  const row=await db.transaction(async tx=>{
   if(picture)await tx.insert(images).values({...picture,author:req.firebaseUid!});
   const [inserted]=await tx.insert(questions).values({id:q.id,game:q.game,payload:q,difficulty:q.difficulty,source:sources.pending,active:false,author:req.firebaseUid!}).returning();
   return inserted;
  });
  return reply.code(201).send(summary(row));
 });
 app.post<{Params:{id:string},Body:{status?:string}}>('/api/submissions/:id/decision',async(req,reply)=>{
  if(!moderators.has(req.firebaseEmail??''))fail('Action réservée aux modérateurs.',403);
  const status=req.body?.status;
  if(status!=='accepted'&&status!=='rejected')fail('Décision invalide.',400);
  await decide(req.params.id,status);
  return reply.code(204).send();
 });
 // Public (une balise <img> n'envoie pas le jeton Firebase) ; les identifiants sont des UUID non devinables.
 app.get<{Params:{id:string}}>('/api/images/:id',async(req,reply)=>{
  const [row]=await db.select().from(images).where(eq(images.id,req.params.id));
  if(!row)fail('Image introuvable.',404);
  return reply.header('Cache-Control','public, max-age=31536000, immutable').header('X-Content-Type-Options','nosniff').type(row.mime).send(Buffer.from(row.data));
 });
}
