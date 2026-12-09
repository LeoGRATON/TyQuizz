import type {FastifyInstance} from 'fastify';
import {eq,sql} from 'drizzle-orm';
import {boolean,integer,jsonb,pgTable,primaryKey,text,timestamp} from 'drizzle-orm/pg-core';
import {db} from './db';
import type {CompletedResult,DashboardData,GameStats} from '../../packages/shared/dashboard';

const results=pgTable('dashboard_results',{
 code:text('code').notNull(),round:integer('round').notNull(),uid:text('uid').notNull(),
 won:boolean('won').notNull(),exactColors:integer('exact_colors').notNull(),
 games:jsonb('games').$type<GameStats[]>().notNull(),createdAt:timestamp('created_at').defaultNow(),
},table=>[primaryKey({columns:[table.code,table.round,table.uid]})]);

export async function ensureDashboardTable(){
 await db.execute(sql`CREATE TABLE IF NOT EXISTS dashboard_results (
  code text NOT NULL, round integer NOT NULL, uid text NOT NULL,
  won boolean NOT NULL, exact_colors integer NOT NULL, games jsonb NOT NULL,
  created_at timestamp DEFAULT now(), PRIMARY KEY (code, round, uid)
 )`);
 await db.execute(sql`CREATE INDEX IF NOT EXISTS dashboard_results_uid_idx ON dashboard_results (uid)`);
}

export async function recordCompletedResults(rows:CompletedResult[]){
 if(rows.length)await db.insert(results).values(rows).onConflictDoNothing();
}

export function summarizeDashboard(rows:Pick<CompletedResult,'won'|'exactColors'|'games'>[]):DashboardData{
 const totals=new Map<string,GameStats>();
 for(const row of rows)for(const game of row.games){
  const total=totals.get(game.game)??{game:game.game,played:0,correct:0,incorrect:0};
  total.played+=game.played;total.correct+=game.correct;total.incorrect+=game.incorrect;
  totals.set(game.game,total);
 }
 const wins=rows.filter(row=>row.won).length,exactColors=rows.reduce((sum,row)=>sum+row.exactColors,0);
 return {participations:rows.length,wins,exactColors,stars:wins+exactColors,games:[...totals.values()].sort((a,b)=>b.played-a.played||b.correct-a.correct||a.game.localeCompare(b.game))};
}

export function registerDashboard(app:FastifyInstance,load=async(uid:string)=>db.select({won:results.won,exactColors:results.exactColors,games:results.games}).from(results).where(eq(results.uid,uid))){
 app.get('/api/dashboard',async(req,reply)=>{
  reply.header('Cache-Control','private, no-store');
  if(!req.firebaseUid)return reply.code(401).send({message:'Connecte-toi avec Google pour consulter ton tableau de bord.'});
  return summarizeDashboard(await load(req.firebaseUid));
 });
}
