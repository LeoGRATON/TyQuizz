import '@fontsource-variable/work-sans/wght.css';
import '@fontsource/barlow-condensed/latin-400.css';
import './style.css';
import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Trophy} from './symbols';
import {Confetti} from './effects';
import {type Ticket} from '../../packages/shared/match';
import {Room,request} from './room';
import {AuthProvider,LoginPage,UserMenu,useAuth} from './auth';

import {Submissions} from './submissions';
import {Rules,modes} from './rules';
import {Dashboard} from './dashboard';

type Page='home'|'play'|'explain'|'submit'|'dashboard';
const hashes={home:'',play:'#play',explain:'#explications',submit:'#proposer',dashboard:'#dashboard'};
function pageFromHash():Page{return location.hash===hashes.dashboard?'dashboard':location.hash===hashes.submit?'submit':location.hash==='#explications'?'explain':location.hash==='#play'?'play':'home'}
function App(){
 const [page,setPage]=useState<Page>(pageFromHash);
 const [ticket,setTicket]=useState<Ticket|null>(null);
 const [name,setName]=useState(''),[code,setCode]=useState(''),[join,setJoin]=useState(false),[busy,lock]=useState(false),[error,setError]=useState('');
 const pending=useRef(0);
 const [secret,setSecret]=useState(()=>sessionStorage.getItem('tyquizz-arcade')==='1');
 const [secretBurst,setSecretBurst]=useState(false);
 const secretProgress=useRef(0),trophyTaps=useRef(0),burstTimer=useRef<ReturnType<typeof setTimeout>>(undefined);
 function revealSecret(){setSecret(true);setSecretBurst(true);sessionStorage.setItem('tyquizz-arcade','1');clearTimeout(burstTimer.current);burstTimer.current=setTimeout(()=>setSecretBurst(false),2500)}
 useEffect(()=>{if(page!=='home'||ticket)return;const sequence=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];const onKey=(event:KeyboardEvent)=>{if((event.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]'))return;const key=event.key.length===1?event.key.toLowerCase():event.key;secretProgress.current=key===sequence[secretProgress.current]?secretProgress.current+1:key===sequence[0]?1:0;if(secretProgress.current===sequence.length){secretProgress.current=0;revealSecret()}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[page,ticket]);
 useEffect(()=>()=>clearTimeout(burstTimer.current),[]);
 useEffect(()=>{const sync=()=>{pending.current++;lock(false);setTicket(null);setPage(pageFromHash());setError('')};window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);return()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync)}},[]);
 function navigate(next:Page){pending.current++;lock(false);setTicket(null);setPage(next);setError('');setJoin(false);history.pushState(null,'',next==='home'?location.pathname+location.search:hashes[next])}
 async function enter(create:boolean){
  if(busy)return;
  const nonce=++pending.current;lock(true);setError('');
  try{
   const next=await request<Ticket>(create?'':'/'+encodeURIComponent(code.trim().toUpperCase())+'/join',create?{}:{name});
   if(nonce===pending.current){setTicket(next);setJoin(false);history.pushState(null,'','#salon/'+next.code)}
  }catch(e){if(nonce===pending.current)setError((e as Error).message)}finally{if(nonce===pending.current)lock(false)}
 }
 function leave(expired=false){pending.current++;lock(false);setTicket(null);setPage('play');setJoin(false);setError(expired?'Ce salon a expiré. Tu peux en créer un nouveau ou en rejoindre un.':'');history.replaceState(null,'','#play')}
 const nav=(next:Page,label:string)=><a href={next==='home'?'./':hashes[next]} aria-current={!ticket&&page===next?'page':undefined} onClick={event=>{event.preventDefault();navigate(next)}}>{label}</a>;
 return <><aside><a className="brand" href="./" onClick={event=>{event.preventDefault();navigate('home')}} aria-label="TyQuizz, accueil"><span aria-hidden="true">✦</span> TyQuizz</a><nav aria-label="Navigation du jeu">{nav('home','Accueil')}{nav('play','Jouer')}{nav('dashboard','Dashboard')}{nav('explain','Explications')}{nav('submit','Proposer')}</nav><div className="account"><UserMenu/></div></aside><main className={ticket?'room-page':'site-page'}><div className="topline">TYQUIZZ <span>/</span> {ticket?'Salon de jeu':page==='home'?'Accueil':page==='dashboard'?'Tableau de bord':page==='play'?'Jouer':page==='submit'?'Proposer une question':'Explications'}</div>
 {ticket?<Room ticket={ticket} leave={leave}/>:page==='home'?<section className={'hero home-hero'+(secret?' secret-active':'')}><div><p className="mode">{secret?'MODE ARCADE DÉBLOQUÉ ✦':'PARTIE CLASSIQUE'}</p><h1>Une partie,<br/>plein de défis.</h1><p className="details">20 questions <b>·</b> {modes.length} jeux <b>·</b> Correction ensemble à la fin</p><button className="primary-action" onClick={()=>navigate('play')}>Jouer →</button>{secret&&<p className="secret-note" role="status">Tu as trouvé le code caché !</p>}</div><button type="button" className="trophy-trigger" aria-label="Trophée mystérieux" title="Un vieux code de jeu sommeille ici…" onClick={()=>{trophyTaps.current++;if(trophyTaps.current>=7){trophyTaps.current=0;revealSecret()}}}><Trophy/></button>{secretBurst&&<Confetti/>}</section>:page==='play'?<section className="entry-panel"><div className="entry-intro"><span className="eyebrow">PARTIE CLASSIQUE</span><h1>Prêt à jouer ?</h1><p>Crée un salon et partage son code, ou rejoins tes amis avec le leur. Chaque joueur doit se déclarer prêt avant le départ.</p></div><div className="entry-actions"><button className="primary-action" disabled={busy} onClick={()=>void enter(true)}>{busy&&!join?'Création…':'Créer un salon →'}</button><button className="secondary-action" disabled={busy} onClick={()=>{setJoin(!join);setError('')}}>{join?'Annuler':'Rejoindre un salon'}</button></div>{join&&<form className="join-form" onSubmit={event=>{event.preventDefault();void enter(false)}}><label>Code du salon<input required maxLength={6} value={code} onChange={event=>setCode(event.target.value)} placeholder="ABC123"/></label><label>Pseudo<input required maxLength={32} value={name} onChange={event=>setName(event.target.value)} placeholder="Ton pseudo"/></label><button className="primary-action" disabled={busy}>Rejoindre →</button></form>}{error&&<p role="alert" className="game-error">{error}</p>}</section>:page==='submit'?<Submissions/>:page==='dashboard'?<Dashboard/>:<Rules onPlay={()=>navigate('play')}/>}
 </main></>;
}
function AuthGate(){const {user,loading}=useAuth();if(loading)return <div className="gak-page"><span className="gak-spinner gak-spinner--lg" aria-label="Vérification de la session"/></div>;return user?<App key={user.uid}/>:<LoginPage appName="TyQuizz" tagline="Connecte-toi avec Google pour jouer"/>}
const configured=['VITE_FIREBASE_API_KEY','VITE_FIREBASE_AUTH_DOMAIN','VITE_FIREBASE_PROJECT_ID','VITE_FIREBASE_APP_ID'].every(key=>Boolean(import.meta.env[key]));
createRoot(document.getElementById('root')!).render(configured?<AuthProvider><AuthGate/></AuthProvider>:<main className="setup-message" role="alert"><h1>Connexion Google à configurer</h1><p>Renseigne les paramètres Firebase dans le fichier .env pour activer TyQuizz.</p></main>);
