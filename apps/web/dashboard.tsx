import {useEffect,useState} from 'react';
import type {DashboardData,GameStats} from '../../packages/shared/dashboard';
import {labels} from '../../packages/shared/match';
import {GameMark} from './symbols';
import {getFirebaseAuth} from './auth/firebase';
import {useAuth} from './auth';

const gameName=(game:string)=>labels[game as keyof typeof labels]??game;

function GameResult({stats,rank}:{stats:GameStats,rank?:number}){
 const answers=stats.correct+stats.incorrect,rate=answers?Math.round(stats.correct/answers*100):0;
 return <article className={'dashboard-game'+(rank?' dashboard-game--favorite':'')}>
  <div className="dashboard-game-top"><span className="dashboard-game-icon"><GameMark game={stats.game as keyof typeof labels}/></span><div><h3>{gameName(stats.game)}</h3><span>{stats.played} défi{stats.played>1?'s':''} joué{stats.played>1?'s':''}</span></div>{rank&&<strong className="dashboard-game-rank">#{rank}</strong>}</div>
  <div className="dashboard-game-numbers"><span><b>{stats.correct}</b> bonne{stats.correct>1?'s':''}</span><span><b>{stats.incorrect}</b> mauvaise{stats.incorrect>1?'s':''}</span></div>
  <div className="dashboard-game-bar" role="img" aria-label={`${rate} % de bonnes réponses`}><span style={{width:rate+'%'}}/></div>
 </article>;
}

export function Dashboard(){
 const {user}=useAuth();
 const [data,setData]=useState<DashboardData>();
 const [error,setError]=useState('');
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();let active=true;
  async function load(){try{
   const token=await getFirebaseAuth().currentUser?.getIdToken();
   if(!token)throw Error('Reconnecte-toi pour voir tes statistiques.');
   const response=await fetch('/api/dashboard',{headers:{'X-Firebase-Token':token},cache:'no-store',signal:controller.signal});
   const body=await response.json();if(!response.ok)throw Error(body.message??'Statistiques indisponibles.');
   if(active){setData(body as DashboardData);setError('')}
  }catch(e){if(active&&!controller.signal.aborted)setError((e as Error).message)}}
  void load();return()=>{active=false;controller.abort()};
 },[retry]);
 return <section className="dashboard-page">
  <header className="dashboard-hero"><div><span className="eyebrow">TON PARCOURS</span><h1>Tableau de bord.</h1><p>{user?.displayName??'Joueur'}, voici tes résultats depuis le début de ton suivi.</p></div><div className="dashboard-hero-star" aria-hidden="true">★</div></header>
  {error?<div className="dashboard-state" role="alert"><p>{error}</p><button type="button" className="secondary-action" onClick={()=>{setError('');setRetry(n=>n+1)}}>Réessayer</button></div>:!data?<div className="dashboard-state">Chargement de tes statistiques…</div>:<>
   <div className="dashboard-metrics">
    <article><span>PARTICIPATIONS</span><strong>{data.participations}</strong><small>partie{data.participations>1?'s':''} terminée{data.participations>1?'s':''}</small></article>
    <article><span>VICTOIRES <b aria-hidden="true">👑</b></span><strong>{data.wins}</strong><small>couronne{data.wins>1?'s':''} remportée{data.wins>1?'s':''}</small></article>
    <article className="dashboard-metric-stars"><span>ÉTOILES <b aria-hidden="true">★</b></span><strong>{data.stars}</strong><small>{data.wins} victoire{data.wins>1?'s':''} + {data.exactColors} couleur{data.exactColors>1?'s':''} parfaite{data.exactColors>1?'s':''}</small></article>
   </div>
   <div className="dashboard-section-heading"><div><span className="eyebrow">TES JEUX</span><h2>Tes jeux préférés</h2><p>Ceux que tu as le plus joués, avec tes bonnes et mauvaises réponses.</p></div></div>
   {data.games.length?<><div className="dashboard-favorites">{data.games.slice(0,3).map((stats,i)=><GameResult key={stats.game} stats={stats} rank={i+1}/>)}</div>{data.games.length>3&&<><h3 className="dashboard-all-title">Tous tes résultats</h3><div className="dashboard-all-games">{data.games.slice(3).map(stats=><GameResult key={stats.game} stats={stats}/>)}</div></>}</>:<div className="dashboard-state dashboard-empty"><strong>Ton aventure commence ici.</strong><p>Termine une partie pour voir tes résultats et gagner tes premières étoiles.</p></div>}
   <p className="dashboard-footnote">Une étoile par victoire et par couleur reproduite exactement. Les cases du petit bac sont comptées séparément.</p>
  </>}
 </section>;
}
