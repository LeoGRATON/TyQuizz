import {useEffect,useState} from 'react';
import {useAuth} from './auth';
import {PageBanner} from './page-banner';
import {MAX_IMAGE_BYTES,imageTypes,rebusKinds,submissionGames,whoAmICategories,type RebusKind,type Submission,type SubmissionGame,type SubmissionInput,type SubmissionList,type WhoAmICategory} from '../../packages/shared/submissions';

const statuses={pending:'En attente',accepted:'Acceptée',rejected:'Refusée'};
const emptyClues=['','','','',''];
const emptySide={label:'',value:''};
const filled=(s:string)=>s.trim()!=='';
const numeric=(s:string)=>filled(s)&&Number.isFinite(Number(s));

export function Submissions(){
 const {getIdToken}=useAuth();
 const [list,setList]=useState<SubmissionList>(),[game,setGame]=useState<SubmissionGame>('general');
 const [prompt,setPrompt]=useState(''),[answer,setAnswer]=useState('');
 const [clues,setClues]=useState(emptyClues),[category,setCategory]=useState<WhoAmICategory>('personnalité');
 const [unit,setUnit]=useState(''),[a,setA]=useState(emptySide),[b,setB]=useState(emptySide);
 const [kind,setKind]=useState<RebusKind>('mot'),[image,setImage]=useState(''),[decomposition,setDecomposition]=useState(''),[fileKey,setFileKey]=useState(0);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function api(path='',body?:object){
  const token=await getIdToken();
  if(!token)throw Error('Reconnecte-toi pour continuer.');
  const response=await fetch('/api/submissions'+path,{method:body?'POST':'GET',headers:{'X-Firebase-Token':token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store'});
  if(!response.ok)throw Error((await response.json()).message??'Service indisponible.');
  if(response.status!==204)return response.json();
 }
 async function refresh(){setList(await api())}
 useEffect(()=>{void refresh().catch(e=>setError(e.message))},[getIdToken]);
 async function act(work:()=>Promise<void>){
  setBusy(true);setError('');setNotice('');
  try{await work();await refresh()}catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 function decision(item:Submission,status:'accepted'|'rejected'){
  void act(async()=>{await api('/'+item.id+'/decision',{status});setNotice(status==='accepted'?'Question ajoutée au jeu.':'Proposition refusée.')});
 }
 function reset(next:SubmissionGame){setPrompt('');setAnswer(next==='trueFalse'?'Vrai':'');setClues(emptyClues);setUnit('');setA(emptySide);setB(emptySide);setImage('');setDecomposition('');setFileKey(k=>k+1)}
 // Contrôle immédiat côté navigateur ; le serveur revérifie le format et la taille réels.
 function pick(file?:File){
  setImage('');setError('');
  if(!file)return;
  if(!(imageTypes as readonly string[]).includes(file.type))return setError('Formats acceptés : PNG, JPEG, WebP ou GIF.');
  if(file.size>MAX_IMAGE_BYTES)return setError('Image trop lourde (2 Mo maximum).');
  const reader=new FileReader();
  reader.onload=()=>setImage(String(reader.result));
  reader.onerror=()=>setError('Lecture du fichier impossible.');
  reader.readAsDataURL(file);
 }
 function input():SubmissionInput{
  switch(game){
   case 'whoAmI':return {game,category,clues,answer};
   case 'moreOrLess':return {game,prompt,unit,a:{label:a.label,value:Number(a.value)},b:{label:b.label,value:Number(b.value)}};
   case 'rebus':return {game,kind,image,answer,decomposition};
   default:return {game,prompt,answer};
  }
 }
 const ready=game==='whoAmI'?clues.every(filled)&&filled(answer)
  :game==='moreOrLess'?filled(prompt)&&filled(a.label)&&filled(b.label)&&numeric(a.value)&&numeric(b.value)&&Number(a.value)!==Number(b.value)
  :game==='rebus'?!!image&&filled(answer)
  :filled(prompt)&&filled(answer);
 const sideFields=(title:string,value:typeof a,set:typeof setA)=><fieldset><legend>{title}</legend>
  <label>Nom<input required maxLength={100} value={value.label} onChange={e=>set({...value,label:e.target.value})}/></label>
  <label>Valeur{unit.trim()&&` (${unit.trim()})`}<input required type="number" step="any" value={value.value} onChange={e=>set({...value,value:e.target.value})}/></label>
 </fieldset>;
 function fields(){
  if(game==='whoAmI')return <>
   <label>Catégorie<select value={category} onChange={e=>setCategory(e.target.value as WhoAmICategory)}>{whoAmICategories.map(c=><option key={c}>{c}</option>)}</select></label>
   <p className="hint">Cinq indices, du plus vague au plus évident : ils apparaissent dans cet ordre pendant la partie.</p>
   {clues.map((clue,i)=><label key={i}>Indice {i+1}<input required maxLength={200} value={clue} onChange={e=>setClues(clues.map((c,j)=>j===i?e.target.value:c))}/></label>)}
   <label>Réponse<input required maxLength={100} value={answer} onChange={e=>setAnswer(e.target.value)}/></label>
  </>;
  if(game==='moreOrLess')return <>
   <label>Question<input required maxLength={200} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Lequel est le plus haut ?"/></label>
   <label>Unité (facultatif)<input maxLength={20} value={unit} onChange={e=>setUnit(e.target.value)} placeholder="m, km², habitants…"/></label>
   <div className="submission-sides">{sideFields('Proposition A',a,setA)}{sideFields('Proposition B',b,setB)}</div>
   <p className="hint">La bonne réponse est toujours la valeur la plus élevée : formule la question en conséquence.</p>
  </>;
  if(game==='rebus')return <>
   <label>Ce qu’il faut deviner<select value={kind} onChange={e=>setKind(e.target.value as RebusKind)}>{rebusKinds.map(k=><option key={k}>{k}</option>)}</select></label>
   <label>Image du rébus (PNG, JPEG, WebP ou GIF · 2 Mo max)<input key={fileKey} type="file" accept={imageTypes.join(',')} onChange={e=>pick(e.target.files?.[0])}/></label>
   {image&&<img className="submission-preview" src={image} alt="Aperçu du rébus"/>}
   <label>Réponse<input required maxLength={200} value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="chapeau"/></label>
   <label>Décomposition (facultatif, affichée à la correction)<input maxLength={200} value={decomposition} onChange={e=>setDecomposition(e.target.value)} placeholder="chat + pot"/></label>
  </>;
  return <>
   <label>{game==='definition'?'Mot à définir':game==='trueFalse'?'Affirmation':'Question'}<textarea required maxLength={500} value={prompt} onChange={e=>setPrompt(e.target.value)}/></label>
   <label>{game==='definition'?'Définition attendue':'Bonne réponse'}{game==='trueFalse'?<select value={answer} onChange={e=>setAnswer(e.target.value)}><option>Vrai</option><option>Faux</option></select>:<textarea required maxLength={500} value={answer} onChange={e=>setAnswer(e.target.value)}/>}</label>
  </>;
 }
 return <section className="submission-page">
  <PageBanner kicker="ATELIER" title="PROPOSE" accent="UNE QUESTION" description="Une fois acceptée, ta question pourra être tirée dans une partie."/>
  <div className="submission-columns"><form onSubmit={event=>{event.preventDefault();void act(async()=>{
   await api('',input());reset(game);setNotice('Proposition envoyée.');
  })}}>
   <label>Jeu<select value={game} onChange={event=>{const next=event.target.value as SubmissionGame;setGame(next);reset(next)}}>{Object.entries(submissionGames).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
   {fields()}
   <button className="primary-action" disabled={busy||!ready}>{busy?'Envoi…':'Envoyer ma question'}</button>
  </form>
  <div><h2>Mes propositions</h2>{!list?<p>{error?'Historique indisponible.':'Chargement…'}</p>:list.mine.length?<ul>{list.mine.map(q=><li key={q.id}>{q.image&&<img className="submission-thumb" src={q.image} alt=""/>}<strong>{q.prompt}</strong><small>{submissionGames[q.game]} · {statuses[q.status]}</small></li>)}</ul>:<p>Tu n’as pas encore proposé de question.</p>}</div></div>
  {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error} <button type="button" disabled={busy} onClick={()=>void act(async()=>{})}>Actualiser</button></p>}
  {list?.moderator&&<section><h2>Questions à modérer</h2>{list.pending.length?<ul>{list.pending.map(q=><li key={q.id}><small>{submissionGames[q.game]}</small>{q.image&&<img className="submission-preview" src={q.image} alt={'Rébus proposé : '+q.answer}/>}<strong>{q.prompt}</strong>{q.details?.map(d=><small key={d}>{d}</small>)}<p>Réponse proposée : {q.answer}</p><button disabled={busy} onClick={()=>decision(q,'accepted')}>Accepter</button><button disabled={busy} onClick={()=>decision(q,'rejected')}>Refuser</button></li>)}</ul>:<p>Aucune question en attente.</p>}</section>}
 </section>;
}
