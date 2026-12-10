import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import Fastify from 'fastify';
import {sql,eq} from 'drizzle-orm';
import {registerRooms} from '../apps/api/rooms';

test('propositions privées, décision unique et sélection des questions actives',async()=>{
 const original=process.cwd();
 const dir=await mkdtemp(join(tmpdir(),'quiz-submissions-'));
 delete process.env.DATABASE_URL; // Ce processus de test utilise uniquement sa base temporaire.
 process.chdir(dir);
 const {db,questions,close}=await import('../apps/api/db');
 const {registerSubmissions}=await import('../apps/api/submissions');
 const app=Fastify();
 try{
  await db.execute(sql`CREATE TABLE questions(id text PRIMARY KEY, game text NOT NULL, theme text, difficulty integer NOT NULL,payload jsonb NOT NULL,source text NOT NULL,author text,active boolean NOT NULL DEFAULT true,created_at timestamp DEFAULT now())`);
  registerRooms(app,async()=>[],'test',async uid=>({uid,email:uid+'@test.invalid',provider:'google.com'}));
  registerSubmissions(app,new Set(['mod@test.invalid']));
  const call=(user:string,path='',body?:object)=>app.inject({method:body?'POST':'GET',url:'/api/submissions'+path,headers:user?{'x-firebase-token':user}:{},payload:body});
  assert.equal((await call('')).statusCode,401);
  assert.equal((await call('alice','',{game:'general',prompt:' ',answer:'A'})).statusCode,400);
  const post=await call('alice','',{game:'definition',prompt:'Pérenne',answer:'Durable'});
  assert.equal(post.statusCode,201);
  const {id}=post.json();
  const rejected=(await call('alice','',{game:'trueFalse',prompt:'Un siècle dure cent ans.',answer:'Vrai'})).json().id;
  assert.equal((await call('bob')).json().mine.length,0);
  assert.equal((await call('alice')).json().pending.length,0);
  assert.equal((await call('mod')).json().pending.length,2);
  assert.equal((await call('alice','/'+id+'/decision',{status:'accepted'})).statusCode,403);
  const active=()=>db.select().from(questions).where(eq(questions.active,true));
  assert.equal((await active()).length,0);
  assert.equal((await call('mod','/'+id+'/decision',{status:'accepted'})).statusCode,204);
  assert.equal((await call('mod','/'+id+'/decision',{status:'rejected'})).statusCode,409);
  assert.equal((await call('mod','/'+rejected+'/decision',{status:'rejected'})).statusCode,204);
  assert.deepEqual((await active()).map(row=>row.payload.id),[id]);
  assert.deepEqual((await call('alice')).json().mine.map((q:{status:string})=>q.status).sort(),['accepted','rejected']);
  assert.equal((await call('carol','',{game:'whoAmI',category:'animal',clues:['A','B','C','D'],answer:'Chat'})).statusCode,400);
  assert.equal((await call('carol','',{game:'whoAmI',category:'inconnue',clues:['A','B','C','D','E'],answer:'Chat'})).statusCode,400);
  const who=await call('carol','',{game:'whoAmI',category:'animal',clues:['Je dors 15 h par jour.','B','C','D','Je miaule.'],answer:' Chat '});
  assert.equal(who.statusCode,201);
  assert.equal(who.json().answer,'Chat');
  assert.equal((await call('carol','',{game:'moreOrLess',prompt:'Lequel est le plus haut ?',unit:'m',a:{label:'A',value:10},b:{label:'B',value:10}})).statusCode,400);
  assert.equal((await call('carol','',{game:'moreOrLess',prompt:'Lequel est le plus haut ?',unit:'m',a:{label:'A',value:'10'},b:{label:'B',value:20}})).statusCode,400);
  const more=await call('carol','',{game:'moreOrLess',prompt:'Lequel est le plus haut ?',unit:'m',a:{label:'Tour Montparnasse',value:210},b:{label:'Tour Eiffel',value:330}});
  assert.equal(more.statusCode,201);
  assert.equal(more.json().answer,'Tour Eiffel');
  const [stored]=await db.select().from(questions).where(eq(questions.id,more.json().id));
  assert.equal(stored.active,false);
  assert.deepEqual(stored.payload.game==='moreOrLess'&&[stored.payload.answer,stored.payload.b.displayValue],['b','330 m']);
  assert.equal((await call('mod')).json().pending.length,2);
  const png=(size:number)=>'data:image/png;base64,'+Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),Buffer.alloc(size-8)]).toString('base64');
  const rebus=(image:string)=>call('dave','',{game:'rebus',kind:'mot',image,answer:'chapeau',decomposition:'chat + pot'});
  assert.equal((await rebus('data:image/svg+xml;base64,'+Buffer.from('<svg/>').toString('base64'))).statusCode,400);
  assert.equal((await rebus('data:image/png;base64,'+Buffer.from('pas une image').toString('base64'))).statusCode,400);
  assert.equal((await rebus(png(2*1024*1024+1))).statusCode,400);
  const kept=await rebus(png(2*1024*1024));
  assert.equal(kept.statusCode,201);
  const picture=await app.inject({url:kept.json().image});
  assert.equal(picture.statusCode,200);
  assert.equal(picture.headers['content-type'],'image/png');
  assert.equal(picture.rawPayload.length,2*1024*1024);
  const dropped=(await rebus(png(64))).json();
  assert.equal((await call('mod','/'+dropped.id+'/decision',{status:'rejected'})).statusCode,204);
  assert.equal((await app.inject({url:dropped.image})).statusCode,404);
  assert.equal((await call('mod','/'+kept.json().id+'/decision',{status:'accepted'})).statusCode,204);
  const [accepted]=await db.select().from(questions).where(eq(questions.id,kept.json().id));
  assert.deepEqual(accepted.active&&accepted.payload.game==='rebus'&&[accepted.payload.imageUrl,accepted.payload.decomposition],[kept.json().image,'chat + pot']);

  // Classement : 5 éléments aux valeurs distinctes, stockés dans l'ordre attendu.
  const items=[{label:'Arsenal',value:1886},{label:'Manchester United',value:1878,displayValue:'fondé en 1878'},{label:'PSG',value:1970},{label:'OM',value:1899},{label:'Real Madrid',value:1902}];
  const ranking=(body:object)=>call('erin','',{game:'ranking',title:'Du plus récent au plus ancien',order:'desc',items,...body});
  assert.equal((await ranking({items:items.slice(0,4)})).statusCode,400);
  assert.equal((await ranking({items:[...items.slice(0,4),{label:'Doublon',value:1886}]})).statusCode,400);
  assert.equal((await ranking({order:'random'})).statusCode,400);
  const ranked=await ranking({});
  assert.equal(ranked.statusCode,201);
  const [rankingRow]=await db.select().from(questions).where(eq(questions.id,ranked.json().id));
  assert.deepEqual(rankingRow.payload.game==='ranking'&&rankingRow.payload.items.map(item=>item.value),[1970,1902,1899,1886,1878]);
  assert.equal(ranked.json().answer,'PSG › Real Madrid › OM › Arsenal › Manchester United');

  // Logique : autres réponses nettoyées, sans doublon ni répétition de la réponse.
  const logic=await call('erin','',{game:'logic',prompt:'Quelle est la suite de 2, 4, 8 ?',answer:'16',aliases:[' seize ','16','seize',''],explanation:'Chaque nombre double.'});
  assert.equal(logic.statusCode,201);
  const [logicRow]=await db.select().from(questions).where(eq(questions.id,logic.json().id));
  assert.deepEqual(logicRow.payload.game==='logic'&&[logicRow.payload.aliases,logicRow.payload.explanation],[['seize'],'Chaque nombre double.']);

  // Animaux, logo, photo floue : une vraie image est obligatoire.
  assert.equal((await call('erin','',{game:'animal',image:'',answer:'Renard'})).statusCode,400);
  const logo=await call('erin','',{game:'logo',image:png(64),answer:'Michelin',aliases:['Bibendum']});
  assert.equal(logo.statusCode,201);
  assert.equal((await app.inject({url:logo.json().image})).statusCode,200);
  assert.equal((await call('erin','',{game:'blurPhoto',image:png(64),answer:'Zidane',blur:'extrême'})).statusCode,400);
  const blurred=await call('erin','',{game:'blurPhoto',image:png(64),answer:'Zinédine Zidane',aliases:['Zizou'],blur:'strong'});
  assert.equal(blurred.statusCode,201);
  assert.equal(blurred.json().blurPx,8);
  assert.equal((await call('mod','/'+blurred.json().id+'/decision',{status:'rejected'})).statusCode,204);
  assert.equal((await app.inject({url:blurred.json().image})).statusCode,404);
  assert.equal((await call('mod','/'+logo.json().id+'/decision',{status:'accepted'})).statusCode,204);
  const [logoRow]=await db.select().from(questions).where(eq(questions.id,logo.json().id));
  assert.deepEqual(logoRow.active&&logoRow.payload.game==='logo'&&[logoRow.payload.question,logoRow.payload.aliases],['À quelle marque appartient ce logo ?',['Bibendum']]);
 }finally{await app.close();await close();process.chdir(original);await rm(dir,{recursive:true,force:true})}
});
