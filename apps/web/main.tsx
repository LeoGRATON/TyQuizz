import '@fontsource-variable/work-sans/wght.css';
import '@fontsource/barlow-condensed/latin-400.css';
import './style.css';
import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Trophy,GameMark} from './symbols';
import {labels,type Ticket} from '../../packages/shared/match';
import {Room,request} from './room';
import {AuthProvider,LoginPage,UserMenu,useAuth} from './auth';

type Page='home'|'play'|'explain';
const modes=[
 {game:'trueFalse',description:'Choisis si une affirmation est vraie ou fausse avant la fin du chrono. Une bonne réponse vaut jusqu’à 4 points.'},
 {game:'general',description:'Réponds librement à une question de culture générale.'},
 {game:'whoAmI',description:'Découvre la réponse grâce aux indices qui apparaissent progressivement, puis écris-la.'},
 {game:'moreOrLess',description:'Compare deux valeurs et choisis celle qui répond à la question.'},
 {game:'ranking',description:'Remets cinq éléments dans le bon ordre avec les flèches.'},
 {game:'flag',description:'Observe le drapeau et écris le nom du pays ou du territoire.'},
 {game:'petitBac',description:'Trouve un mot par catégorie avec la lettre imposée.'},
 {game:'map',description:'Place la préfecture ou la sous-préfecture demandée sur la carte de France.'},
 {game:'definition',description:'Écris avec tes mots le sens du terme affiché.'},
] as const;
function pageFromHash():Page{return location.hash==='#explications'?'explain':location.hash==='#play'?'play':'home'}
function App(){
 const [page,setPage]=useState<Page>(pageFromHash);
 const [ticket,setTicket]=useState<Ticket|null>(null);
 const [name,setName]=useState(''),[code,setCode]=useState(''),[join,setJoin]=useState(false),[busy,lock]=useState(false),[error,setError]=useState('');
 const pending=useRef(0);
 useEffect(()=>{const sync=()=>{pending.current++;lock(false);setTicket(null);setPage(pageFromHash());setError('')};window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);return()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync)}},[]);
 function navigate(next:Page){pending.current++;lock(false);setTicket(null);setPage(next);setError('');setJoin(false);history.pushState(null,'',next==='home'?location.pathname+location.search:'#'+(next==='explain'?'explications':'play'))}
 async function enter(create:boolean){
  if(busy)return;
  const nonce=++pending.current;lock(true);setError('');
  try{
   const next=await request<Ticket>(create?'':'/'+encodeURIComponent(code.trim().toUpperCase())+'/join',create?{}:{name});
   if(nonce===pending.current){setTicket(next);setJoin(false);history.pushState(null,'','#salon/'+next.code)}
  }catch(e){if(nonce===pending.current)setError((e as Error).message)}finally{if(nonce===pending.current)lock(false)}
 }
 function leave(expired=false){pending.current++;lock(false);setTicket(null);setPage('play');setJoin(false);setError(expired?'Ce salon a expiré. Tu peux en créer un nouveau ou en rejoindre un.':'');history.replaceState(null,'','#play')}
 const nav=(next:Page,label:string)=><a href={next==='home'?'./':'#'+(next==='play'?'play':'explications')} aria-current={!ticket&&page===next?'page':undefined} onClick={event=>{event.preventDefault();navigate(next)}}>{label}</a>;
 return <><aside><a className="brand" href="./" onClick={event=>{event.preventDefault();navigate('home')}} aria-label="TyQuizz, accueil"><span aria-hidden="true">✦</span> TyQuizz</a><nav aria-label="Navigation du jeu">{nav('home','Accueil')}{nav('play','Jouer')}{nav('explain','Explications')}</nav><div className="account"><UserMenu/></div></aside><main className={ticket?'room-page':'site-page'}><div className="topline">TYQUIZZ <span>/</span> {ticket?'Salon de jeu':page==='home'?'Accueil':page==='play'?'Jouer':'Explications'}</div>
 {ticket?<Room ticket={ticket} leave={leave}/>:page==='home'?<section className="hero home-hero"><div><p className="mode">PARTIE CLASSIQUE</p><h1>Une partie,<br/>plein de défis.</h1><p className="details">20 questions <b>·</b> {modes.length} jeux <b>·</b> Correction ensemble à la fin</p><button className="primary-action" onClick={()=>navigate('play')}>Jouer →</button></div><Trophy/></section>:page==='play'?<section className="entry-panel"><div className="entry-intro"><span className="eyebrow">PARTIE CLASSIQUE</span><h1>Prêt à jouer ?</h1><p>Crée un salon et partage son code, ou rejoins tes amis avec le leur. Chaque joueur doit se déclarer prêt avant le départ.</p></div><div className="entry-actions"><button className="primary-action" disabled={busy} onClick={()=>void enter(true)}>{busy&&!join?'Création…':'Créer un salon →'}</button><button className="secondary-action" disabled={busy} onClick={()=>{setJoin(!join);setError('')}}>{join?'Annuler':'Rejoindre un salon'}</button></div>{join&&<form className="join-form" onSubmit={event=>{event.preventDefault();void enter(false)}}><label>Code du salon<input required maxLength={6} value={code} onChange={event=>setCode(event.target.value)} placeholder="ABC123"/></label><label>Pseudo<input required maxLength={32} value={name} onChange={event=>setName(event.target.value)} placeholder="Ton pseudo"/></label><button className="primary-action" disabled={busy}>Rejoindre →</button></form>}{error&&<p role="alert" className="game-error">{error}</p>}</section>:<section className="explain-panel"><div className="explain-intro"><span className="eyebrow">COMMENT JOUER</span><h1>Les règles du jeu</h1><p>Une partie compte 20 questions, dont au maximum deux cartes de France. Le Petit bac rapporte 1 point par case validée. Les autres questions valent jusqu’à 4 points, rapidité comprise. Réponds avant la fin du chrono, ou passe une question. Les réponses et les scores sont révélés ensemble à la fin, question par question.</p><p>Pour commencer, crée ou rejoins un salon. Tous les joueurs doivent cliquer sur « Je suis prêt » avant que l’hôte lance la partie.</p></div><div className="explain-grid">{modes.map(({game,description})=><article key={game}><div className={'poster '+game} aria-hidden="true"><GameMark game={game}/></div><div><h2>{labels[game]}</h2><p>{description}</p></div></article>)}</div><p className="explain-map-score">Carte : jusqu’à 10 km, 4 points ; 50 km, 3 points ; 100 km, 2 points ; 150 km, 1 point ; au-delà, 0 point.</p><button className="primary-action" onClick={()=>navigate('play')}>Jouer →</button></section>}
 </main></>;
}
function AuthGate(){const {user,loading}=useAuth();if(loading)return <div className="gak-page"><span className="gak-spinner gak-spinner--lg" aria-label="Vérification de la session"/></div>;return user?<App key={user.uid}/>:<LoginPage appName="TyQuizz" tagline="Connecte-toi avec Google pour jouer"/>}
const configured=['VITE_FIREBASE_API_KEY','VITE_FIREBASE_AUTH_DOMAIN','VITE_FIREBASE_PROJECT_ID','VITE_FIREBASE_APP_ID'].every(key=>Boolean(import.meta.env[key]));
createRoot(document.getElementById('root')!).render(configured?<AuthProvider><AuthGate/></AuthProvider>:<main className="setup-message" role="alert"><h1>Connexion Google à configurer</h1><p>Renseigne les paramètres Firebase dans le fichier .env pour activer TyQuizz.</p></main>);
