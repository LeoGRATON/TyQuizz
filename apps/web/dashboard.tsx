import {useEffect,useState} from 'react';
import type {DashboardData,GameStats,HistoryEntry,Level} from '../../packages/shared/dashboard';
import {labels} from '../../packages/shared/match';
import {CrownIcon,GameMark,StarIcon} from './symbols';
import {Confetti} from './effects';
import {getFirebaseAuth} from './auth/firebase';
import {useAuth} from './auth';

const gameName=(game:string)=>labels[game as keyof typeof labels]??game;
const plural=(n:number,word:string)=>word+(n>1?'s':'');
const rate=(entry:Pick<HistoryEntry,'correct'|'incorrect'>)=>entry.correct+entry.incorrect?Math.round(100*entry.correct/(entry.correct+entry.incorrect)):0;
const day=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'});
function when(iso:string){
 const date=new Date(iso),today=new Date();today.setHours(0,0,0,0);
 const days=Math.round((today.getTime()-new Date(date).setHours(0,0,0,0))/864e5);
 return days===0?'Aujourd’hui':days===1?'Hier':day.format(date);
}
const ordinal=(place:number)=>place===1?'1er':place+'e';
// Taux de réussite lissé (+1 bonne, +1 mauvaise) : 1 sur 1 ne passe pas devant 9 sur 10, et le volume de réponses du petit bac ne compte plus.
const podiumScore=(game:GameStats)=>(game.correct+1)/(game.correct+game.incorrect+2);

function XpBar({level}:{level:Level}){
 const percent=Math.min(100,Math.round(100*level.into/level.needed));
 return <div className="player-xp">
  <div className="player-xp-track" role="progressbar" aria-label={'Progression vers le niveau '+(level.level+1)} aria-valuemin={0} aria-valuemax={level.needed} aria-valuenow={level.into} aria-valuetext={`${level.into} XP sur ${level.needed}`}><span style={{width:percent+'%'}}/></div>
  <div className="player-xp-label"><span>{level.into} / {level.needed} XP</span><span>Niveau {level.level+1}</span></div>
 </div>;
}

function Record({data}:{data:DashboardData}){
 return <div className="player-stats">
  <div className="stat-tile stat-tile--stars"><StarIcon className="stat-tile-icon"/><strong>{data.stars}</strong><span className="stat-tile-label">{plural(data.stars,'Étoile')}</span></div>
  <div className="stat-tile stat-tile--wins"><CrownIcon className="stat-tile-icon"/><strong>{data.wins}</strong><span className="stat-tile-label">{plural(data.wins,'Victoire')} <small>sur {data.participations} {plural(data.participations,'partie')}</small></span></div>
 </div>;
}

function Progress({data}:{data:DashboardData}){
 const games=[...data.history].reverse();
 return <section className="player-panel player-panel--teal" aria-labelledby="player-streak-title"><h2 id="player-streak-title">Séries</h2>
  <div className="player-streaks">
   <div className={data.streak.current>=2?'is-hot':undefined}><span>En cours</span><strong>{data.streak.current}</strong><small>{plural(data.streak.current,'victoire')} d’affilée</small></div>
   <div><span>Record</span><strong>{data.streak.best}</strong><small>{plural(data.streak.best,'victoire')} d’affilée</small></div>
  </div>
  {games.length>1?<figure className="player-chart">
   <figcaption>Bonnes réponses sur tes {games.length} dernières parties</figcaption>
   <div className="player-chart-plot"><div className="player-chart-scale" aria-hidden="true"><span>100 %</span><span>50 %</span><span>0 %</span></div><ol className="player-chart-bars">{games.map((game,i)=>{const value=rate(game);return <li key={game.at+i} className={game.won?'is-win':undefined} tabIndex={0} aria-label={`${when(game.at)} : ${value} % de bonnes réponses${game.won?', victoire':''}`}>
    <span className="player-chart-bar" style={{height:Math.max(value,2)+'%'}}/>
    <span className="player-chart-tip" aria-hidden="true"><b>{value} %</b>{when(game.at)}{game.won?' · victoire':''}</span>
   </li>})}</ol></div>
   <div className="player-chart-axis" aria-hidden="true"><span>Plus ancienne</span><span>Dernière</span></div>
  </figure>:<p className="player-progress-note">Ta courbe de progression apparaîtra après deux parties.</p>}
 </section>;
}

function History({history}:{history:HistoryEntry[]}){
 return <section className="player-panel" aria-labelledby="player-history-title"><h2 id="player-history-title">Journal</h2>
  {history.length?<ol className="player-history-list">{history.map((game,i)=><li key={game.at+i} className={game.won?'is-win':''}>
   <span className="player-history-place">{game.won?<CrownIcon/>:game.place===1?'=':game.place?ordinal(game.place):'—'}</span>
   <div className="player-history-main"><strong>{game.won?'Victoire':game.place===1?'Égalité':game.place&&game.players?`${ordinal(game.place)} sur ${game.players}`:'Partie terminée'}</strong><small>{when(game.at)} · {game.correct} {plural(game.correct,'bonne')} · {rate(game)} %</small></div>
   <div className="player-history-gain">{game.score!=null&&<span>{game.score} pts</span>}<b>+{game.xp} XP</b></div>
  </li>)}</ol>:<div className="player-home-empty"><strong>Aucune partie pour l’instant.</strong><p>Tes 10 dernières parties s’afficheront ici.</p></div>}
 </section>;
}

function PodiumStep({stats,place}:{stats:GameStats,place:number}){
 return <li className={'podium-step podium-step--'+place}>
  <div className="podium-game">
   {place===1&&<CrownIcon className="podium-crown"/>}
   <span className="podium-icon"><GameMark game={stats.game as keyof typeof labels}/></span>
   <h3>{gameName(stats.game)}</h3>
   <p><strong>{rate(stats)} %</strong> de réussite</p><small>{stats.correct} / {stats.correct+stats.incorrect}</small>
  </div>
  <div className="podium-block" aria-hidden="true">{place}</div>
 </li>;
}

type Props={onPlay:()=>void,secret:boolean,secretBurst:boolean,onTrophyTap:()=>void};
export function Dashboard({onPlay,secret,secretBurst,onTrophyTap}:Props){
 const {user}=useAuth();
 const [data,setData]=useState<DashboardData>();
 const [error,setError]=useState('');
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();let active=true;
  async function load(){try{
   const token=await getFirebaseAuth().currentUser?.getIdToken();
   if(!token)throw Error('Reconnecte-toi pour voir ton palmarès.');
   const response=await fetch('/api/dashboard',{headers:{'X-Firebase-Token':token},cache:'no-store',signal:controller.signal});
   const body=await response.json();if(!response.ok)throw Error(body.message??'Palmarès indisponible.');
   if(active){setData(body as DashboardData);setError('')}
  }catch(e){if(active&&!controller.signal.aborted)setError((e as Error).message)}}
  void load();return()=>{active=false;controller.abort()};
 },[retry]);
 const firstName=user?.displayName?.trim().split(/\s+/)[0]??'Joueur';
 const bestGames=[...(data?.games??[])].filter(game=>game.correct>0).sort((a,b)=>podiumScore(b)-podiumScore(a)||b.correct-a.correct||a.game.localeCompare(b.game)).slice(0,3);
 return <div className={'player-home'+(secret?' player-home--secret':'')}>
  <section className="player-home-hero" aria-labelledby="player-home-title">
   <div className="player-home-copy">
    {data&&<span className="player-level"><b>{data.level.level}</b>Niveau</span>}
    <h1 id="player-home-title">À toi de jouer,<br/><em>{firstName}.</em></h1>
    <p>20 questions pour grimper au classement.</p>
    <button className="player-home-play" onClick={onPlay}>Jouer</button>
    {data&&<XpBar level={data.level}/>}
   </div>
   <div className="player-home-trophy"><button type="button" className="player-trophy-button" onClick={onTrophyTap} aria-label="Couronne" title="Un vieux code de jeu sommeille ici…"><CrownIcon className="trophy"/></button>{secret&&<span className="player-trophy-caption">MODE ARCADE DÉBLOQUÉ</span>}</div>
   {secretBurst&&<Confetti/>}
  </section>

  <section className="player-panel" aria-labelledby="player-record-title"><h2 id="player-record-title">Palmarès</h2>
   {error?<div className="player-home-message" role="alert">{error} <button type="button" onClick={()=>{setError('');setRetry(n=>n+1)}}>Réessayer</button></div>:!data?<div className="player-home-message">Chargement du palmarès…</div>:<Record data={data}/>}
  </section>

  {data&&<div className="player-duo"><Progress data={data}/><History history={data.history}/></div>}

  <section className="player-panel" aria-labelledby="player-podium-title"><h2 id="player-podium-title">Ton podium</h2>
   {bestGames.length?<ol className="podium">{bestGames.map((stats,i)=><PodiumStep key={stats.game} stats={stats} place={i+1}/>)}</ol>:data?<div className="player-home-empty"><strong>Podium vide pour l’instant.</strong><p>Termine une partie pour y monter tes meilleurs jeux.</p><button className="primary-action" onClick={onPlay}>Jouer</button></div>:null}
  </section>
 </div>;
}
