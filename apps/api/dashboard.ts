import type {FastifyInstance} from 'fastify';
import {asc,eq,sql} from 'drizzle-orm';
import {boolean,integer,jsonb,pgTable,primaryKey,text,timestamp} from 'drizzle-orm/pg-core';
import {db} from './db';
import {levelFor,resultXp} from '../../packages/shared/dashboard';
import type {CompletedResult,DashboardData,GameStats,HistoryEntry} from '../../packages/shared/dashboard';

const HISTORY_SIZE=10;

const results=pgTable('dashboard_results',{
 code:text('code').notNull(),round:integer('round').notNull(),uid:text('uid').notNull(),
 won:boolean('won').notNull(),exactColors:integer('exact_colors').notNull(),
 games:jsonb('games').$type<GameStats[]>().notNull(),
 score:integer('score'),place:integer('place'),players:integer('players'),
 createdAt:timestamp('created_at').defaultNow(),
},table=>[primaryKey({columns:[table.code,table.round,table.uid]})]);

export async function ensureDashboardTable(){
 await db.execute(sql`CREATE TABLE IF NOT EXISTS dashboard_results (
  code text NOT NULL, round integer NOT NULL, uid text NOT NULL,
  won boolean NOT NULL, exact_colors integer NOT NULL, games jsonb NOT NULL,
  created_at timestamp DEFAULT now(), PRIMARY KEY (code, round, uid)
 )`);
 // Colonnes ajoutées après coup : les anciennes parties les ont à NULL.
 for(const column of ['score','place','players'])await db.execute(sql.raw(`ALTER TABLE dashboard_results ADD COLUMN IF NOT EXISTS ${column} integer`));
 await db.execute(sql`CREATE INDEX IF NOT EXISTS dashboard_results_uid_idx ON dashboard_results (uid)`);
}

export async function recordCompletedResults(rows:CompletedResult[]){
 if(rows.length)await db.insert(results).values(rows).onConflictDoNothing();
}

export type DashboardRow=Pick<CompletedResult,'won'|'exactColors'|'games'>&{score?:number|null,place?:number|null,players?:number|null,createdAt?:Date|null};

// Les lignes doivent arriver de la plus ancienne à la plus récente.
export function summarizeDashboard(rows:DashboardRow[]):DashboardData{
 const totals=new Map<string,GameStats>();
 let xp=0,current=0,best=0;
 const history:HistoryEntry[]=[];
 for(const row of rows){
  for(const game of row.games){
   const total=totals.get(game.game)??{game:game.game,played:0,correct:0,incorrect:0};
   total.played+=game.played;total.correct+=game.correct;total.incorrect+=game.incorrect;
   totals.set(game.game,total);
  }
  const gained=resultXp(row);xp+=gained;
  current=row.won?current+1:0;best=Math.max(best,current);
  history.push({
   at:(row.createdAt??new Date(0)).toISOString(),won:row.won,xp:gained,
   correct:row.games.reduce((sum,game)=>sum+game.correct,0),incorrect:row.games.reduce((sum,game)=>sum+game.incorrect,0),
   ...(row.score!=null?{score:row.score}:{}),...(row.place!=null?{place:row.place}:{}),...(row.players!=null?{players:row.players}:{}),
  });
 }
 const wins=rows.filter(row=>row.won).length,exactColors=rows.reduce((sum,row)=>sum+row.exactColors,0);
 return {
  participations:rows.length,wins,exactColors,stars:wins+exactColors,
  games:[...totals.values()].sort((a,b)=>b.played-a.played||b.correct-a.correct||a.game.localeCompare(b.game)),
  level:levelFor(xp),streak:{current,best},history:history.slice(-HISTORY_SIZE).reverse(),
 };
}

const loadRows=async(uid:string):Promise<DashboardRow[]>=>db.select({won:results.won,exactColors:results.exactColors,games:results.games,score:results.score,place:results.place,players:results.players,createdAt:results.createdAt})
 .from(results).where(eq(results.uid,uid)).orderBy(asc(results.createdAt),asc(results.round));

export function registerDashboard(app:FastifyInstance,load:(uid:string)=>Promise<DashboardRow[]>=loadRows){
 app.get('/api/dashboard',async(req,reply)=>{
  reply.header('Cache-Control','private, no-store');
  if(!req.firebaseUid)return reply.code(401).send({message:'Connecte-toi avec Google pour consulter ton tableau de bord.'});
  return summarizeDashboard(await load(req.firebaseUid));
 });
}
