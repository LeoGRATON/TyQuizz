export type GameStats={game:string,played:number,correct:number,incorrect:number};
export type CompletedResult={code:string,round:number,uid:string,won:boolean,exactColors:number,games:GameStats[]};
export type DashboardData={participations:number,wins:number,exactColors:number,stars:number,games:GameStats[]};
