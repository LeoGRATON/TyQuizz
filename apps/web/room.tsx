import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {project} from '../../packages/shared/map';
import {WORLD_WIDTH,WORLD_HEIGHT} from '../../packages/shared/world';
import {Clues,Flag,Game} from './games';
import type {Snapshot,Ticket} from '../../packages/shared/match';
import {PETIT_BAC_CATEGORIES} from '../../packages/shared/quiz';
import {getFirebaseAuth} from './auth/firebase';
import {Confetti} from './effects';
import {PlayerBadge} from './symbols';

export async function request<T>(path:string,body?:object,token?:string):Promise<T>{
 const firebaseToken=await getFirebaseAuth().currentUser?.getIdToken();
 if(!firebaseToken)throw Error('Session Google expirée. Reconnecte-toi.');
 const res=await fetch('/api/rooms'+path,{
  method:body?'POST':'GET',
  headers:{'X-Firebase-Token':firebaseToken,...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
  body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(10000),
 }).catch(()=>{throw Error('Connexion au serveur impossible. Réessaie dans un instant.')});
 const data=await res.json().catch(()=>{throw Error('Serveur de jeu indisponible. Réessaie dans un instant.')});
 if(!res.ok)throw Object.assign(Error(data.message??'Serveur indisponible.'),{status:res.status});
 return data;
}

/** Fait défiler un nombre de l'ancienne valeur vers la nouvelle (ease-out, 0,9 s). */
function CountUp({value}:{value:number}){
 const [shown,setShown]=useState(value);const from=useRef(value);
 useEffect(()=>{
  const start=from.current,t0=performance.now();let frame=0;
  const step=(t:number)=>{const k=Math.min(1,(t-t0)/900),v=Math.round(start+(value-start)*(1-(1-k)**3));from.current=v;setShown(v);if(k<1)frame=requestAnimationFrame(step)};
  frame=requestAnimationFrame(step);return()=>cancelAnimationFrame(frame);
 },[value]);
 return <>{shown}</>;
}

function Scoreboard({state,myId}:{state:Snapshot,myId?:string}){
 const scores=state.scores??{};
 const ranked=[...state.players].sort((a,b)=>(scores[b.id]??0)-(scores[a.id]??0)||a.name.localeCompare(b.name,'fr'));
 return <section className="score-panel" aria-label="Classement et points">
  <div className="score-panel-head"><span className="eyebrow">TABLEAU DES SCORES</span><span>{state.players.length} joueur{state.players.length>1?'s':''}</span></div>
  <div className="my-score"><span>Mes points</span><strong><CountUp value={myId?scores[myId]??0:0}/></strong><small>pts</small></div>
  <ol className="score-list">{ranked.map((player,i)=>{const gain=state.phase==='review'?state.review?.marks[player.id]?.points:undefined;return <li className={player.id===myId?'is-me':''} key={player.id}><span className="score-rank">{String(i+1).padStart(2,'0')}</span><span className="score-name">{player.badge&&<PlayerBadge badge={player.badge}/>}{player.name}{player.id===myId&&<small> · toi</small>}</span>{gain?<span key={state.reviewIndex} className={'score-gain'+(gain<0?' is-negative':'')}>{gain>0?'+':''}{gain}</span>:null}<strong><CountUp value={scores[player.id]??0}/></strong></li>})}</ol>
 </section>;
}

// Pas de vert : il est réservé à la ville recherchée.
const PIN_COLORS=['#fd4e94','#ffd23f','#4fc3f7','#ff8a3d','#b98cff','#ffffff','#ff5a5f'];

function VerdictButton({valid,onClick,disabled}:{valid:boolean,onClick:()=>void,disabled:boolean}){
 return <button type="button" className={'verdict-button '+(valid?'verdict-cancel':'verdict-validate')} disabled={disabled} onClick={onClick}>{valid?'Annuler':'Valider'}</button>;
}

function Review({state,busy,act,myId}:{myId?:string,state:Snapshot,busy:boolean,act:(action:string,body?:object)=>Promise<void>}){
 const sheet=state.review;
 const index=state.reviewIndex??0;
 const perfectColor=Boolean(sheet?.color&&Object.values(sheet.marks).some(mark=>mark.value.toLowerCase()===sheet.color!.toLowerCase()));
 const perfectRanking=Boolean(sheet?.rankingImages?.length===5&&Object.values(sheet.marks).some(mark=>mark.quality===1));
 const [colorBurst,setColorBurst]=useState(false);
 useEffect(()=>{setColorBurst(perfectColor);if(!perfectColor)return;const timer=setTimeout(()=>setColorBurst(false),2200);return()=>clearTimeout(timer)},[index,perfectColor]);
 if(!sheet)return <div className="status-card"><h2>Correction en cours…</h2></div>;
 const pin=sheet.map&&project(sheet.map.lat,sheet.map.lng);
 // Un repère par joueur : le mien en rose, les autres avec une couleur fixe selon leur ordre dans le salon.
 let other=0;
 const pins=state.players.flatMap(player=>{
  const me=player.id===myId,color=me?PIN_COLORS[0]:PIN_COLORS[1+other++%(PIN_COLORS.length-1)];
  const mark=sheet.marks[player.id];
  if(mark?.distanceKm===undefined)return [];
  const [lat,lng]=mark.value.split(',').map(Number);
  return [{id:player.id,name:me?'Moi':player.name,me,color,km:Math.round(mark.distanceKm),...project(lat,lng)}];
 });
 return <>
  <div className="review-card">
   {colorBurst&&<Confetti/>}
   <div className="review-top"><span className="eyebrow">CORRECTION {index+1} / {state.total}</span><h2>{sheet.title}</h2>{sheet.flag&&<Flag code={sheet.flag}/>}{sheet.picture&&<img className="quiz-picture" src={sheet.picture} alt="Rébus"/>}{sheet.worldPoint&&<figure className="world-review"><svg role="img" aria-label={`${sheet.solution} sur la carte du monde`} viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}><image href="/games/world.svg" width={WORLD_WIDTH} height={WORLD_HEIGHT}/><circle cx={sheet.worldPoint.x} cy={sheet.worldPoint.y} r="11" fill="rgb(255 255 255 / .4)"/><circle cx={sheet.worldPoint.x} cy={sheet.worldPoint.y} r="5" fill="#f0563a" stroke="#fff" strokeWidth="2"/></svg></figure>} {sheet.map&&pin&&<figure className="map-result"><svg className="review-map" role="img" aria-label={sheet.solution+(pins.length?` avec ${pins.length} repère${pins.length>1?'s':''}`:'')} viewBox="0 0 320 300">
    <rect width="320" height="300" fill="#184763"/><image href="/games/france.svg" width="320" height="300"/>
    {[...pins].sort((a,b)=>Number(a.me)-Number(b.me)).map(p=><circle key={p.id} cx={p.x} cy={p.y} r={p.me?8:6} fill="none" stroke={p.color} strokeWidth="3"><title>{p.name} · {p.km} km</title></circle>)}
    <circle cx={pin.x} cy={pin.y} r="4" fill="#128545" stroke="white" strokeWidth="1.5"/>
   </svg><figcaption><span className="solution-key">Ville recherchée</span>{pins.length?pins.map(p=><span key={p.id} className="player-key" style={{'--pin':p.color} as CSSProperties}>{p.name} · {p.km} km</span>):<span>Aucun repère placé</span>}</figcaption></figure>}{sheet.clues&&<div className="review-clues"><span className="eyebrow">LES INDICES</span><ol>{sheet.clues.map((clue,i)=><li key={i}><span>{String(i+1).padStart(2,'0')}</span>{clue}</li>)}</ol></div>}<p className="official-answer">Réponse officielle {sheet.color&&<span className="review-color-swatch" style={{backgroundColor:sheet.color}} aria-label={'Couleur cible '+sheet.color}/>}<strong>{sheet.solution}</strong>{sheet.detail&&<small> · {sheet.detail}</small>}</p>{sheet.rankingImages&&<ol className={"review-ranking"+(perfectRanking?" is-perfect":"")}>{sheet.rankingImages.map((item,i)=><li key={item.label} style={{"--rank-index":i} as CSSProperties}><img src={item.url} alt=""/><span>{item.label}</span></li>)}</ol>}</div>
   <ul className="review-list">{state.players.map(player=>{const mark=sheet.marks[player.id];return <li key={player.id}>
   <div className="review-player"><strong>{player.name}</strong>{mark?.cells?.length&&mark.cells.every(cell=>cell.correct)?<span className="grand-chelem">Grand chelem</span>:null}{sheet.color&&mark?.value.toLowerCase()===sheet.color.toLowerCase()&&<span className="perfect-label">Couleur parfaite</span>}{sheet.rankingImages&&mark?.quality===1&&<span className="perfect-label">Ordre parfait</span>}{sheet.away?.includes(player.id)&&<span className="away-label" title="A changé d’onglet ou d’application avant de répondre">👀 A quitté l’écran</span>}{mark?.distanceKm!==undefined&&<span>Écart : {Math.round(mark.distanceKm)} km</span>}</div>
    {mark?.cells?<ul className="review-cells">{mark.cells.map((cell,k)=><li key={k}><span className="review-response">{(sheet.categories??PETIT_BAC_CATEGORIES)[k]} · {cell.word||'—'}</span><div className="review-actions"><strong>{cell.correct?'✓':'—'}</strong>{state.admin&&cell.word&&<VerdictButton valid={cell.correct} disabled={busy} onClick={()=>void act('verdict',{index,player:player.id,cell:k,correct:!cell.correct})}/>}</div></li>)}<li><strong>Total : {mark.points} pts</strong></li></ul>
    :<div className="review-answer"><span className="review-response">{sheet.color&&mark?.value?<span className="review-color-swatch" style={{backgroundColor:mark.value}} aria-label={'Couleur choisie '+mark.value}/>:null}{mark?.distanceKm!==undefined?'Repère placé':mark?.value||'Aucune réponse'}{mark&&mark.distanceKm===undefined&&mark.value?` · ${(mark.elapsed/1000).toFixed(2)} s`:''}</span><div className="review-actions"><strong>{mark?.points??0} pts</strong>{state.admin&&sheet.editable&&mark?.value&&mark.distanceKm===undefined&&<VerdictButton valid={mark.correct} disabled={busy} onClick={()=>void act('verdict',{index,player:player.id,correct:!mark.correct})}/>}</div></div>}
   </li>})}</ul>
  </div>
  <div className="review-footer">{state.admin?<><button className="secondary-action" disabled={busy||index===0} onClick={()=>void act('previous')}>← Correction précédente</button><button className="primary-action" disabled={busy} onClick={()=>void act('next')}>{index+1===state.total?'Voir le classement final':'Correction suivante →'}</button></>:<p>En attente de l’admin pour la correction suivante…</p>}</div>
 </>;
}

export function Room({ticket,leave}:{ticket:Ticket,leave:(expired?:boolean)=>void}){
 const [state,set]=useState<Snapshot>(),[error,setError]=useState(''),[busy,lock]=useState(false),[copied,setCopied]=useState(false);
 const version=useRef(0),working=useRef(false),draftRevision=useRef(0);
 const path='/'+ticket.code+'/';
 useEffect(()=>{
  let active=true;let timer:ReturnType<typeof setTimeout>;
  async function poll(){
   const current=version.current;
   if(!working.current)try{
    const next=await request<Snapshot>(path+'state',undefined,ticket.token);
    if(active&&current===version.current)set(next);
   }catch(e){if(active){setError((e as Error).message);if([403,404].includes((e as {status?:number}).status??0)){leave(true);return}}}
   if(active)timer=setTimeout(poll,500);
  }
  void poll();return ()=>{active=false;clearTimeout(timer)};
 },[path,ticket.token]);
 // Anti-triche : signale au serveur, une fois par question, que le joueur a quitté l'écran avant de répondre.
 const watching=state?.phase==='playing'&&!state.answered?state.round+'-'+state.index:'';
 useEffect(()=>{
  if(!watching||!state)return;
  const index=state.index;let sent=false;
  const report=()=>{if(sent)return;sent=true;void request(path+'away',{index},ticket.token).catch(()=>{})};
  const onVisibility=()=>{if(document.hidden)report()};
  document.addEventListener('visibilitychange',onVisibility);window.addEventListener('blur',report);
  return()=>{document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('blur',report)};
 },[watching]);
 async function act(action:string,body:object={}){
  if(working.current)return;
  working.current=true;version.current++;lock(true);setError('');
  try{set(await request<Snapshot>(path+action,body,ticket.token))}catch(e){setError((e as Error).message)}finally{working.current=false;lock(false)}
 }
 const duration=state?.duration??1;
 const timeLeft=state?.seconds??0;
 const remaining=Math.max(0,Math.min(100,timeLeft/duration*100));
 const me=state?.players.find(player=>player.id===ticket.id);
 const allReady=!!state?.players.length&&state.players.every(player=>player.ready);
 async function copyCode(){try{await navigator.clipboard.writeText(ticket.code);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{setError('Copie impossible. Sélectionne le code pour le copier.')}}
 // Anti-triche : pas de menu clic droit / appui long (« Rechercher avec Google Lens », « Ouvrir l'image »…) ni de glisser d'image, sauf dans les champs de saisie.
 return <section className={'game-shell phase-'+(state?.phase??'loading')} onContextMenu={event=>{if(!(event.target as HTMLElement).closest('input,textarea'))event.preventDefault()}} onDragStart={event=>{if((event.target as HTMLElement).tagName==='IMG')event.preventDefault()}}>
  <div className="game-toolbar"><button className="text-action" onClick={()=>leave()}>← Retour au jeu</button><span>Partie classique</span></div>
  {error&&<p className="game-error" role="alert">{error}</p>}
  {!state?<div className="status-card"><p>Connexion au salon…</p></div>:<>
   {state.phase==='lobby'&&<div className="game-layout lobby-layout"><div className="lobby-card"><span className="eyebrow">SALLE D’ATTENTE</span><h1>Prêts pour jouer ?</h1><p>Partage ce code avec les autres joueurs. Chacun doit se déclarer prêt avant le départ.</p><div className="lobby-code"><div><small>CODE DU SALON</small><strong>{ticket.code}</strong></div><button type="button" className="secondary-action" onClick={()=>void copyCode()}>{copied?'Copié !':'Copier le code'}</button></div><div className="lobby-count"><strong>{state.players.filter(player=>player.ready).length} / {state.players.length}</strong><span>joueurs prêts</span></div><div className="lobby-players">{state.players.map(player=><span className={player.ready?'is-ready':''} key={player.id}>{player.badge&&<PlayerBadge badge={player.badge}/>}{player.name} <small>{player.ready?'Prêt':'En attente'}</small></span>)}</div><p className="lobby-rules">À chaque question, les bonnes réponses sont classées : le premier marque le plus de points. Les réponses et les points sont dévoilés à la fin de la manche.</p><div className="lobby-actions"><button className={me?.ready?'secondary-action':'primary-action'} disabled={busy} onClick={()=>void act('ready',{ready:!me?.ready})}>{me?.ready?'Annuler ma préparation':'Je suis prêt'}</button>{state.admin?<button className="primary-action" disabled={busy||!allReady} onClick={()=>void act('start')}>Lancer les 20 questions →</button>:<p className="waiting-note">{allReady?'En attente du départ donné par l’hôte…':'En attente des autres joueurs…'}</p>}</div></div></div>}
   {state.phase==='playing'&&state.question&&<div className="game-layout playing-layout"><div className="game-main">
    <div className="round-hud"><div className="round-counter"><span className="eyebrow">QUESTION</span><strong>{String(state.index+1).padStart(2,'0')}<small> / {state.total}</small></strong></div>{state.question.reflexMode!=='chrono'&&<div className={'round-timer'+(timeLeft<=10?' is-urgent':'')} role="timer" aria-label={`Temps restant : ${timeLeft} secondes`}><span>Temps restant</span><strong>{timeLeft}<small> s</small></strong></div>}</div>
    {state.question.reflexMode!=='chrono'&&<div className="timer-track" role="progressbar" aria-label="Temps restant" aria-valuenow={timeLeft} aria-valuemax={duration} aria-valuemin={0}><span style={{width:remaining+'%'}}/></div>}
    <div className="question-card">{state.answered?<>
     <div className={'answer-confirmation'+(state.question.clues?' with-clues':'')}><span aria-hidden="true">✓</span><h2>Réponse enregistrée</h2><p>{state.question.clues?'Voici tous les indices, en attendant les autres joueurs.':'La question suivante arrive quand tout le monde a répondu ou à la fin du chrono.'}</p></div>
     {state.question.clues&&<Clues clues={state.question.clues}/>}
    </>:<Game key={state.round+'-'+state.index} q={state.question} storageKey={ticket.code+'-'+ticket.id+'-'+state.round+'-'+state.index} save={async value=>{try{await request(path+'draft',{index:state.index,value,revision:++draftRevision.current},ticket.token)}catch(e){if(!String(e).includes('fermée')&&!String(e).includes('déjà enregistrée'))setError('Sauvegarde de la réponse interrompue.')}}} busy={busy||timeLeft===0} send={value=>void act('answer',{index:state.index,value})}/>}
    </div>
   </div></div>}
   {state.phase==='review'&&<div className="game-layout review-layout"><div className="game-main"><Review myId={ticket.id} state={state} busy={busy} act={act}/></div><Scoreboard state={state} myId={ticket.id}/></div>}
   {state.phase==='published'&&<div className="game-layout published-layout"><div className="result-heading">{me?.badge==='👑'?<span className="win-badge">Victoire !</span>:<span className="eyebrow">PARTIE TERMINÉE</span>}<h1>Classement final</h1><p>Merci d’avoir joué !</p><div className="result-actions">{state.admin?<button className="primary-action" disabled={busy} onClick={()=>void act('restart')}>Nouvelle partie →</button>:<p className="waiting-note">L’hôte peut relancer une nouvelle partie avec les mêmes joueurs.</p>}</div></div><Scoreboard state={state} myId={ticket.id}/></div>}
  </>}
 </section>;
}
