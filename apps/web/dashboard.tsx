import {useEffect,useState} from 'react';
import type {DashboardData,GameStats} from '../../packages/shared/dashboard';
import {labels} from '../../packages/shared/match';
import {GameMark,Trophy} from './symbols';
import {Confetti} from './effects';
import {getFirebaseAuth} from './auth/firebase';
import {useAuth} from './auth';

const gameName=(game:string)=>labels[game as keyof typeof labels]??game;

function GameResult({stats,place}:{stats:GameStats,place:number}){
 const answers=stats.correct+stats.incorrect,rate=answers?Math.round(stats.correct/answers*100):0;
 return <article className="player-game">
  <span className="player-game-place">{String(place).padStart(2,'0')}</span>
  <span className="player-game-icon"><GameMark game={stats.game as keyof typeof labels}/></span>
  <div className="player-game-info"><h3>{gameName(stats.game)}</h3><span>{stats.played} défi{stats.played>1?'s':''} joué{stats.played>1?'s':''}</span></div>
  <div className="player-game-score"><strong>{stats.correct}<small> bonnes</small></strong><span>{stats.incorrect} mauvaise{stats.incorrect>1?'s':''}</span></div>
  <div className="player-game-meter" role="img" aria-label={`${rate} % de bonnes réponses`}><span style={{width:rate+'%'}}/></div>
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
 return <div className={'player-home'+(secret?' player-home--secret':'')}>
  <section className="player-home-hero" aria-labelledby="player-home-title">
   <div className="player-home-copy"><span className="player-home-kicker">TYQUIZZ <span>✦</span> PROFIL JOUEUR</span><h1 id="player-home-title">À toi de jouer,<br/><em>{firstName}.</em></h1><p>20 questions pour grimper au classement.</p><button className="player-home-play" onClick={onPlay}>Lancer une partie <span aria-hidden="true">↗</span></button></div>
   <div className="player-home-trophy"><button type="button" className="player-trophy-button" onClick={onTrophyTap} aria-label="Trophée mystérieux" title="Un vieux code de jeu sommeille ici…"><Trophy/></button><span className="player-trophy-caption">{secret?'MODE ARCADE DÉBLOQUÉ ✦':'TROPHÉE MYSTÈRE'}</span></div>
   {secretBurst&&<Confetti/>}
  </section>

  <section className="player-record" aria-label="Ton palmarès"><div className="player-section-head"><span>01 / PALMARÈS</span><h2>Ta vitrine</h2></div>
   {error?<div className="player-home-message" role="alert">{error} <button type="button" onClick={()=>{setError('');setRetry(n=>n+1)}}>Réessayer</button></div>:!data?<div className="player-home-message">Chargement du palmarès…</div>:<>
    <div className="player-record-grid">
     <div className="player-record-cell player-record-cell--star"><span className="player-record-symbol" aria-hidden="true">★</span><strong>{data.stars}</strong><div><b>ÉTOILES</b><small>{data.wins} victoire{data.wins>1?'s':''} + {data.exactColors} couleur{data.exactColors>1?'s':''} parfaite{data.exactColors>1?'s':''}</small></div></div>
     <div className="player-record-cell"><span className="player-record-symbol" aria-hidden="true">👑</span><strong>{data.wins}</strong><div><b>VICTOIRES</b><small>couronne{data.wins>1?'s':''} remportée{data.wins>1?'s':''}</small></div></div>
     <div className="player-record-cell"><span className="player-record-symbol" aria-hidden="true">✦</span><strong>{data.participations}</strong><div><b>PARTIES</b><small>partie{data.participations>1?'s':''} terminée{data.participations>1?'s':''}</small></div></div>
    </div>
   </>}
  </section>

  <section className="player-games" aria-label="Tes résultats par jeu"><div className="player-section-head"><span>02 / RÉSULTATS</span><h2>Tes jeux</h2></div>
   {data?.games.length?<><div className="player-game-list">{data.games.slice(0,3).map((stats,i)=><GameResult key={stats.game} stats={stats} place={i+1}/>)}</div>{data.games.length>3&&<details className="player-game-more"><summary>Voir tous les jeux <span>{data.games.length-3} autres</span></summary><div className="player-game-list">{data.games.slice(3).map((stats,i)=><GameResult key={stats.game} stats={stats} place={i+4}/>)}</div></details>}</>:data?<div className="player-home-empty"><strong>Pas encore de score à afficher.</strong><p>Termine une partie : tes jeux et tes étoiles apparaîtront ici.</p><button onClick={onPlay}>Première partie ↗</button></div>:null}
   <p className="player-games-note">Une étoile par victoire ou couleur reproduite exactement. Les cases du petit bac comptent chacune comme une réponse.</p>
  </section>
 </div>;
}
