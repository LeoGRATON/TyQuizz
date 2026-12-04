import {PGlite} from '@electric-sql/pglite';
import {drizzle as embedded} from 'drizzle-orm/pglite';
import {drizzle as postgres} from 'drizzle-orm/node-postgres';
import {pgTable,text,jsonb,integer,boolean,timestamp,customType} from 'drizzle-orm/pg-core';
import pg from 'pg';
import type {Playable} from '../../packages/shared/quiz';
export const questions = pgTable('questions',{
 id:text().primaryKey(), game:text().notNull(), theme:text(), difficulty:integer().notNull(),
 payload:jsonb().$type<Playable>().notNull(), source:text().notNull(),author:text(),
 active:boolean().notNull().default(true),created_at:timestamp().defaultNow()
});
const bytea=customType<{data:Uint8Array}>({dataType:()=>'bytea'});
export const images = pgTable('images',{
 id:text().primaryKey(), mime:text().notNull(), data:bytea().notNull(), author:text(), created_at:timestamp().defaultNow()
});
const pool = process.env.DATABASE_URL ? new pg.Pool({connectionString:process.env.DATABASE_URL}) : undefined;
const local = pool ? undefined : new PGlite('.quiz-db');
export const db = pool ? postgres(pool) : embedded(local!);
export const close = () => pool ? pool.end() : local!.close();