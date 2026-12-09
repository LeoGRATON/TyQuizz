import {useEffect,useState} from 'react';
import type {DashboardData,GameStats} from '../../packages/shared/dashboard';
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
   <div className="player-home-copy"><span className="player-home-kicker">TYQUIZZ <span>✦</span> PROFIL JOUEUR</span><h1 id="player-home-title">À toi de jouer,<br/><em>{firstName}.</em></h1><p>20 questions pour grimper au classement.</p><button className="player-home-play" onClick={onPlay}>Lancer une partie <span aria-hidden="true">↗</span></button></div>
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

  <section className="player-games" aria-label="Tes trois meilleurs jeux"><div className="player-section-head"><span>02 / TES RÉUSSITES</span><h2>Top 3 des jeux</h2></div>
   {bestGames.length?<div className="player-game-list">{bestGames.map((stats,i)=><GameResult key={stats.game} stats={stats} place={i+1}/>)}</div>:data?<div className="player-home-empty"><strong>Pas encore de bonne réponse.</strong><p>Termine une partie pour remplir ton top 3.</p><button onClick={onPlay}>Jouer ↗</button></div>:null}
  </section>
 </div>;
}
