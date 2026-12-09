export type GameStats={game:string,played:number,correct:number,incorrect:number};
export type CompletedResult={code:string,round:number,uid:string,won:boolean,exactColors:number,games:GameStats[],score?:number,place?:number,players?:number};
export type HistoryEntry={at:string,won:boolean,correct:number,incorrect:number,xp:number,score?:number,place?:number,players?:number};
export type Level={level:number,xp:number,into:number,needed:number};
export type DashboardData={participations:number,wins:number,exactColors:number,stars:number,games:GameStats[],level:Level,streak:{current:number,best:number},history:HistoryEntry[]};

// Barème d'XP d'une partie terminée.
export const XP={finished:20,correct:10,win:50,exactColor:15};
// XP nécessaire pour passer du niveau 1 au niveau 2 ; chaque niveau suivant en demande le double.
export const FIRST_LEVEL_XP=100;

export function resultXp(r:Pick<CompletedResult,'won'|'exactColors'|'games'>){
 const correct=r.games.reduce((sum,game)=>sum+game.correct,0);
 return XP.finished+correct*XP.correct+(r.won?XP.win:0)+r.exactColors*XP.exactColor;
}

export function levelFor(xp:number):Level{
 let level=1,into=xp,needed=FIRST_LEVEL_XP;
 while(into>=needed){into-=needed;level++;needed*=2}
 return {level,xp,into,needed};
}
