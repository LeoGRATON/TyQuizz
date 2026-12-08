import {readFile} from 'node:fs/promises';
import {sql,and,eq} from 'drizzle-orm';
import {db,questions,close} from '../apps/api/db';
import {games,type Playable} from '../packages/shared/quiz';
try {
 await db.execute(sql`CREATE TABLE IF NOT EXISTS questions (
 id text PRIMARY KEY, game text NOT NULL, theme text, difficulty integer NOT NULL CHECK(difficulty BETWEEN 1 AND 3),
 payload jsonb NOT NULL, source text NOT NULL, author text, active boolean NOT NULL DEFAULT true, created_at timestamp DEFAULT now())`);
 for (const game of games) {
  const rows:Playable[] = JSON.parse(await readFile(game+'.json','utf8'));
  if(rows.some(q=>q.game!==game)||new Set(rows.map(q=>q.id)).size!==rows.length) throw Error('Fichier invalide : '+game);
  if(game==='map'){
   await db.update(questions).set({active:false}).where(and(eq(questions.game,'map'),eq(questions.source,'seed')));
   for(const q of rows)await db.insert(questions).values({id:q.id,game,theme:q.theme,difficulty:q.difficulty,payload:q,source:'seed',active:true}).onConflictDoUpdate({target:questions.id,set:{payload:q,theme:q.theme,difficulty:q.difficulty,active:true}});
  }else if(['logic','animal','blurPhoto','logo'].includes(game)){
   for(const q of rows)await db.insert(questions).values({id:q.id,game,theme:q.theme,difficulty:q.difficulty,payload:q,source:'seed'}).onConflictDoUpdate({target:questions.id,set:{payload:q,theme:q.theme,difficulty:q.difficulty,active:true}});
  }else await db.insert(questions).values(rows.map(q=>({id:q.id,game,theme:q.theme,difficulty:q.difficulty,payload:q,source:'seed'}))).onConflictDoNothing();
  console.log(game, rows.length);
 }
} finally {await close()}
