import {useEffect,useState} from 'react';
import type {DashboardData,GameStats,HistoryEntry,Level} from '../../packages/shared/dashboard';
import {labels} from '../../packages/shared/match';
import {GameMark,Trophy} from './symbols';
import {Confetti} from './effects';
import {getFirebaseAuth} from './auth/firebase';
import {useAuth} from './auth';

const gameName=(game:string)=>labels[game as keyof typeof labels]??game;

function GameResult({stats,place}:{stats:GameStats,place:number}){
 return <article className={'player-game player-game--'+place}>
  <div className="player-game-art"><span className="player-game-place">#{place}</span><span className="player-game-icon"><GameMark game={stats.game as keyof typeof labels}/></span></div>
  <h3>{gameName(stats.game)}</h3>
  <div className="player-game-score"><span><strong>{stats.correct}</strong> bonne{stats.correct>1?'s':''}</span><span><strong>{stats.incorrect}</strong> mauvaise{stats.incorrect>1?'s':''}</span></div>
 </article>;
}

const rate=(entry:Pick<HistoryEntry,'correct'|'incorrect'>)=>entry.correct+entry.incorrect?Math.round(100*entry.correct/(entry.correct+entry.incorrect)):0;
const day=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'});
function when(iso:string){
 const date=new Date(iso),today=new Date();today.setHours(0,0,0,0);
 const days=Math.round((today.getTime()-new Date(date).setHours(0,0,0,0))/864e5);
 return days===0?'Aujourd’hui':days===1?'Hier':day.format(date);
}
const ordinal=(place:number)=>place===1?'1er':place+'e';

function XpBar({level}:{level:Level}){
 const percent=Math.min(100,Math.round(100*level.into/level.needed));
 return <div className="player-xp">
  <div className="player-xp-level"><small>NIV.</small><strong>{level.level}</strong></div>
  <div className="player-xp-body">
   <div className="player-xp-label"><span>{level.into} / {level.needed} XP</span><span>{level.needed-level.into} XP avant le niveau {level.level+1}</span></div>
   <div className="player-xp-track" role="progressbar" aria-label={'Progression vers le niveau '+(level.level+1)} aria-valuemin={0} aria-valuemax={level.needed} aria-valuenow={level.into} aria-valuetext={`${level.into} XP sur ${level.needed}`}><span style={{width:percent+'%'}}/></div>
  </div>
 </div>;
}

function Progress({data}:{data:DashboardData}){
 const games=[...data.history].reverse();
 return <section className="player-progress" aria-label="Séries et progression"><div className="player-section-head"><span>02 / EN FORME ?</span><h2>Séries</h2></div>
  <div className="player-streaks">
   <div><span>SÉRIE EN COURS</span><strong>{data.streak.current}<b aria-hidden="true">{data.streak.current>=2?'🔥':''}</b></strong><small>victoire{data.streak.current>1?'s':''} d’affilée</small></div>
   <div><span>MEILLEURE SÉRIE</span><strong>{data.streak.best}</strong><small>victoire{data.streak.best>1?'s':''} d’affilée</small></div>
  </div>
  {games.length>1?<figure className="player-chart">
   <figcaption>Bonnes réponses sur tes {games.length} dernières parties</figcaption>
   <div className="player-chart-plot"><div className="player-chart-scale" aria-hidden="true"><span>100 %</span><span>50 %</span><span>0 %</span></div><ol className="player-chart-bars">{games.map((game,i)=>{const value=rate(game);return <li key={game.at+i} tabIndex={0} aria-label={`${when(game.at)} : ${value} % de bonnes réponses${game.won?', victoire':''}`}>
    <span className="player-chart-bar" style={{height:Math.max(value,2)+'%'}}/>
    <span className="player-chart-tip" aria-hidden="true"><b>{value} %</b>{when(game.at)}{game.won?' · 👑':''}</span>
   </li>})}</ol></div>
   <div className="player-chart-axis" aria-hidden="true"><span>Plus ancienne</span><span>Dernière</span></div>
  </figure>:<p className="player-progress-note">Ta courbe de progression apparaîtra après deux parties.</p>}
 </section>;
}

function History({history}:{history:HistoryEntry[]}){
 return <section className="player-history" aria-label="Dernières parties"><div className="player-section-head"><span>03 / JOURNAL</span><h2>Dernières parties</h2></div>
  {history.length?<ol className="player-history-list">{history.map((game,i)=><li key={game.at+i} className={game.won?'is-win':''}>
   <span className="player-history-place">{game.won?'👑':game.place===1?'=':game.place?ordinal(game.place):'—'}</span>
   <div className="player-history-main"><strong>{game.won?'Victoire':game.place===1?'Égalité':game.place&&game.players?`${ordinal(game.place)} sur ${game.players}`:'Partie terminée'}</strong><small>{when(game.at)} · {game.correct} bonne{game.correct>1?'s':''} · {rate(game)+' %'}</small></div>
   <div className="player-history-gain">{game.score!=null&&<span>{game.score} pts</span>}<b>+{game.xp} XP</b></div>
  </li>)}</ol>:<div className="player-home-empty"><strong>Aucune partie pour l’instant.</strong><p>Tes 10 dernières parties s’afficheront ici.</p></div>}
 </section>;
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
 const bestGames=[...(data?.games??[])].filter(game=>game.correct>0).sort((a,b)=>b.correct-a.correct||b.correct/(b.correct+b.incorrect)-a.correct/(a.correct+a.incorrect)||a.game.localeCompare(b.game)).slice(0,3);
 return <div className={'player-home'+(secret?' player-home--secret':'')}>
  <section className="player-home-hero" aria-labelledby="player-home-title">
   <div className="player-home-copy"><span className="player-home-kicker">TYQUIZZ <span>✦</span> PROFIL JOUEUR</span><h1 id="player-home-title">À toi de jouer,<br/><em>{firstName}.</em></h1><p>20 questions pour grimper au classement.</p><button className="player-home-play" onClick={onPlay}>Lancer une partie <span aria-hidden="true">↗</span></button>{data&&<XpBar level={data.level}/>}</div>
   <div className="player-home-trophy"><button type="button" className="player-trophy-button" onClick={onTrophyTap} aria-label="Trophée" title="Un vieux code de jeu sommeille ici…"><Trophy/></button>{secret&&<span className="player-trophy-caption">MODE ARCADE DÉBLOQUÉ ✦</span>}</div>
   {secretBurst&&<Confetti/>}
  </section>

  <section className="player-record" aria-label="Ton score"><div className="player-section-head"><span>01 / PALMARÈS</span><h2>Ton score</h2></div>
   {error?<div className="player-home-message" role="alert">{error} <button type="button" onClick={()=>{setError('');setRetry(n=>n+1)}}>Réessayer</button></div>:!data?<div className="player-home-message">Chargement du palmarès…</div>:<>
    <div className="player-scoreboard">
     <div className="player-scoreboard-stars"><span aria-hidden="true">★</span><strong>{data.stars}</strong><small>ÉTOILES</small></div>
     <div className="player-scoreboard-other"><div><span><b aria-hidden="true">👑</b> VICTOIRES</span><strong>{data.wins}</strong></div><div><span>PARTIES TERMINÉES</span><strong>{data.participations}</strong></div></div>
    </div>
   </>}
  </section>

  {data&&<div className="player-duo"><Progress data={data}/><History history={data.history}/></div>}

  <section className="player-games" aria-label="Tes trois meilleurs jeux"><div className="player-section-head"><span>04 / TES RÉUSSITES</span><h2>Top 3 des jeux</h2></div>
   {bestGames.length?<div className="player-game-list">{bestGames.map((stats,i)=><GameResult key={stats.game} stats={stats} place={i+1}/>)}</div>:data?<div className="player-home-empty"><strong>Pas encore de bonne réponse.</strong><p>Termine une partie pour remplir ton top 3.</p><button onClick={onPlay}>Jouer ↗</button></div>:null}
  </section>
 </div>;
}
