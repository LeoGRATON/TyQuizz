import {useEffect,useState} from 'react';
import {useAuth} from './auth';
import {PageBanner} from './page-banner';
import {GameMark} from './symbols';
import {MAX_IMAGE_BYTES,RANKING_SIZE,blurLevels,imageTypes,rebusKinds,submissionGames,whoAmICategories,type BlurLevel,type RebusKind,type Submission,type SubmissionGame,type SubmissionInput,type SubmissionList,type WhoAmICategory} from '../../packages/shared/submissions';

const statuses={pending:'En attente',accepted:'Acceptée',rejected:'Refusée'};
const emptyClues=['','','','',''];
const emptySide={label:'',value:''};
const emptyItems=()=>Array.from({length:RANKING_SIZE},()=>({label:'',value:'',display:''}));
const filled=(s:string)=>s.trim()!=='';
const numeric=(s:string)=>filled(s)&&Number.isFinite(Number(s));
// « Zizou, ZZ » -> ['Zizou','ZZ']
const splitAliases=(s:string)=>s.split(',').map(v=>v.trim()).filter(Boolean);
const imageGames:SubmissionGame[]=['rebus','animal','logo','blurPhoto'];
const imageLabels:Partial<Record<SubmissionGame,string>>={rebus:'Image du rébus',animal:'Photo de l’animal',logo:'Logo',blurPhoto:'Photo de la personnalité'};
const answerLabels:Partial<Record<SubmissionGame,[string,string]>>={animal:['Nom de l’animal','Renard'],logo:['Marque','Michelin'],blurPhoto:['Personnalité','Zinédine Zidane']};

export function Submissions(){
 const {getIdToken}=useAuth();
 const [list,setList]=useState<SubmissionList>(),[game,setGame]=useState<SubmissionGame>('general');
 const [prompt,setPrompt]=useState(''),[answer,setAnswer]=useState('');
 const [clues,setClues]=useState(emptyClues),[category,setCategory]=useState<WhoAmICategory>('personnalité');
 const [unit,setUnit]=useState(''),[a,setA]=useState(emptySide),[b,setB]=useState(emptySide);
 const [kind,setKind]=useState<RebusKind>('mot'),[image,setImage]=useState(''),[decomposition,setDecomposition]=useState(''),[fileKey,setFileKey]=useState(0);
 const [order,setOrder]=useState<'asc'|'desc'>('asc'),[items,setItems]=useState(emptyItems);
 const [aliases,setAliases]=useState(''),[explanation,setExplanation]=useState(''),[blur,setBlur]=useState<BlurLevel>('medium');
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
 function reset(next:SubmissionGame){
  setPrompt('');setAnswer(next==='trueFalse'?'Vrai':'');setClues(emptyClues);setUnit('');setA(emptySide);setB(emptySide);
  setImage('');setDecomposition('');setFileKey(k=>k+1);setItems(emptyItems());setAliases('');setExplanation('');
 }
 function choose(next:SubmissionGame){if(next===game)return;setGame(next);reset(next);setError('');setNotice('')}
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
   case 'ranking':return {game,title:prompt,order,items:items.map(item=>({label:item.label,value:Number(item.value),displayValue:item.display}))};
   case 'logic':return {game,prompt,answer,aliases:splitAliases(aliases),explanation};
   case 'rebus':return {game,kind,image,answer,decomposition};
   case 'animal':case 'logo':return {game,image,answer,aliases:splitAliases(aliases)};
   case 'blurPhoto':return {game,image,answer,aliases:splitAliases(aliases),blur};
   default:return {game,prompt,answer};
  }
 }
 const rankingValues=items.map(item=>Number(item.value));
 const ready=game==='whoAmI'?clues.every(filled)&&filled(answer)
  :game==='moreOrLess'?filled(prompt)&&filled(a.label)&&filled(b.label)&&numeric(a.value)&&numeric(b.value)&&Number(a.value)!==Number(b.value)
  :game==='ranking'?filled(prompt)&&items.every(item=>filled(item.label)&&numeric(item.value))&&new Set(rankingValues).size===RANKING_SIZE
  :imageGames.includes(game)?!!image&&filled(answer)
  :filled(prompt)&&filled(answer);
 const sideFields=(title:string,value:typeof a,set:typeof setA)=><fieldset><legend>{title}</legend>
  <label>Nom<input required maxLength={100} value={value.label} onChange={e=>set({...value,label:e.target.value})}/></label>
  <label>Valeur{unit.trim()&&` (${unit.trim()})`}<input required type="number" step="any" value={value.value} onChange={e=>set({...value,value:e.target.value})}/></label>
 </fieldset>;
 const imageField=<>
  <label>{imageLabels[game]} <small>PNG, JPEG, WebP ou GIF · 2 Mo max</small><input key={fileKey} type="file" accept={imageTypes.join(',')} onChange={e=>pick(e.target.files?.[0])}/></label>
  {image&&<img className="submission-preview" src={image} alt="Aperçu" style={game==='blurPhoto'?{filter:`blur(${blurLevels[blur].px}px)`}:undefined}/>}
 </>;
 const aliasField=<label>Autres réponses acceptées <small>facultatif, séparées par des virgules</small><input maxLength={600} value={aliases} onChange={e=>setAliases(e.target.value)} placeholder={game==='blurPhoto'?'Zidane, Zizou':game==='logo'?'Bibendum':''}/></label>;
 function fields(){
  switch(game){
   case 'whoAmI':return <>
    <label>Catégorie<select value={category} onChange={e=>setCategory(e.target.value as WhoAmICategory)}>{whoAmICategories.map(c=><option key={c}>{c}</option>)}</select></label>
    <p className="hint">Cinq indices, du plus vague au plus évident : ils apparaissent dans cet ordre pendant la partie.</p>
    {clues.map((clue,i)=><label key={i}>Indice {i+1}<input required maxLength={200} value={clue} onChange={e=>setClues(clues.map((c,j)=>j===i?e.target.value:c))}/></label>)}
    <label>Réponse<input required maxLength={100} value={answer} onChange={e=>setAnswer(e.target.value)}/></label>
   </>;
   case 'moreOrLess':return <>
    <label>Question<input required maxLength={200} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Lequel est le plus haut ?"/></label>
    <label>Unité <small>facultatif</small><input maxLength={20} value={unit} onChange={e=>setUnit(e.target.value)} placeholder="m, km², habitants…"/></label>
    <div className="submission-sides">{sideFields('Proposition A',a,setA)}{sideFields('Proposition B',b,setB)}</div>
    <p className="hint">La bonne réponse est toujours la valeur la plus élevée : formule la question en conséquence.</p>
   </>;
   case 'ranking':return <>
    <label>Titre du classement<input required maxLength={200} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Du club le plus ancien au plus récent"/></label>
    <label>Ordre attendu<select value={order} onChange={e=>setOrder(e.target.value as 'asc'|'desc')}><option value="asc">De la plus petite valeur à la plus grande</option><option value="desc">De la plus grande valeur à la plus petite</option></select></label>
    <p className="hint">Entre les {RANKING_SIZE} éléments dans n’importe quel ordre : ils seront triés selon leur valeur, qui doit être différente pour chacun.</p>
    <ol className="submit-rank-list">{items.map((item,i)=>{const set=(patch:Partial<typeof item>)=>setItems(items.map((it,j)=>j===i?{...it,...patch}:it));return <li key={i} className="submit-rank-row">
     <span className="submit-rank-num" aria-hidden="true">{i+1}</span>
     <input aria-label={`Nom de l’élément ${i+1}`} required maxLength={100} value={item.label} onChange={e=>set({label:e.target.value})} placeholder="Nom"/>
     <input aria-label={`Valeur de l’élément ${i+1}`} required type="number" step="any" value={item.value} onChange={e=>set({value:e.target.value})} placeholder="Valeur"/>
     <input aria-label={`Texte affiché à la correction pour l’élément ${i+1} (facultatif)`} maxLength={60} value={item.display} onChange={e=>set({display:e.target.value})} placeholder="Affiché (facultatif)"/>
    </li>})}</ol>
   </>;
   case 'logic':return <>
    <label>Énoncé<textarea required maxLength={500} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Quelle est la suite de 2, 4, 8, 16 ?"/></label>
    <label>Réponse<input required maxLength={200} value={answer} onChange={e=>setAnswer(e.target.value)}/></label>
    {aliasField}
    <label>Explication <small>facultatif, affichée à la correction</small><textarea maxLength={500} value={explanation} onChange={e=>setExplanation(e.target.value)}/></label>
   </>;
   case 'rebus':return <>
    <label>Ce qu’il faut deviner<select value={kind} onChange={e=>setKind(e.target.value as RebusKind)}>{rebusKinds.map(k=><option key={k}>{k}</option>)}</select></label>
    {imageField}
    <label>Réponse<input required maxLength={200} value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="chapeau"/></label>
    <label>Décomposition <small>facultatif, affichée à la correction</small><input maxLength={200} value={decomposition} onChange={e=>setDecomposition(e.target.value)} placeholder="chat + pot"/></label>
   </>;
   case 'animal':case 'logo':case 'blurPhoto':{
    const [label,placeholder]=answerLabels[game]!;
    return <>
     {imageField}
     {game==='blurPhoto'&&<label>Niveau de flou<select value={blur} onChange={e=>setBlur(e.target.value as BlurLevel)}>{Object.entries(blurLevels).map(([key,level])=><option key={key} value={key}>{level.label}</option>)}</select></label>}
     <label>{label}<input required maxLength={100} value={answer} onChange={e=>setAnswer(e.target.value)} placeholder={placeholder}/></label>
     {aliasField}
    </>;
   }
   default:return <>
    <label>{game==='definition'?'Mot à définir':game==='trueFalse'?'Affirmation':'Question'}<textarea required maxLength={500} value={prompt} onChange={e=>setPrompt(e.target.value)}/></label>
    <label>{game==='definition'?'Définition attendue':'Bonne réponse'}{game==='trueFalse'?<select value={answer} onChange={e=>setAnswer(e.target.value)}><option>Vrai</option><option>Faux</option></select>:<textarea required maxLength={500} value={answer} onChange={e=>setAnswer(e.target.value)}/>}</label>
   </>;
  }
 }
 const thumb=(q:Submission)=>q.image&&<img className="submission-thumb" src={q.image} alt="" style={q.blurPx?{filter:`blur(${Math.max(1,q.blurPx/2)}px)`}:undefined}/>;
 return <section className="submission-page">
  <PageBanner title="PROPOSE" accent="UNE QUESTION" description="Une fois acceptée, ta question pourra être tirée dans une partie."/>
  {notice&&<p className="submit-feedback submit-feedback--ok" role="status">{notice}</p>}
  {error&&<p className="submit-feedback submit-feedback--error" role="alert">{error} <button type="button" disabled={busy} onClick={()=>void act(async()=>{})}>Actualiser</button></p>}
  <div className="submission-columns">
   <form className="submit-card" onSubmit={event=>{event.preventDefault();void act(async()=>{
    await api('',input());reset(game);setNotice('Proposition envoyée.');
   })}}>
    <fieldset className="submit-games"><legend>Choisis un jeu</legend>
     <div className="submit-game-grid">{(Object.entries(submissionGames) as [SubmissionGame,string][]).map(([key,name])=><button type="button" key={key} aria-pressed={key===game} onClick={()=>choose(key)}><GameMark game={key}/><span>{name}</span></button>)}</div>
    </fieldset>
    <h2>{submissionGames[game]}</h2>
    {fields()}
    <button className="primary-action" disabled={busy||!ready}>{busy?'Envoi…':'Envoyer ma question'}</button>
   </form>
   <div className="submit-history"><h2>Mes propositions</h2>
    {!list?<p className="submit-empty">{error?'Historique indisponible.':'Chargement…'}</p>:list.mine.length?<ul>{list.mine.map(q=><li key={q.id} className="submit-item">
     <span className="submit-item-icon"><GameMark game={q.game}/></span>
     <div className="submit-item-text"><strong>{q.prompt}</strong><small>{submissionGames[q.game]}</small></div>
     {thumb(q)}
     <span className={'submit-status submit-status--'+q.status}>{statuses[q.status]}</span>
    </li>)}</ul>:<p className="submit-empty">Tu n’as pas encore proposé de question.</p>}
   </div>
  </div>
  {list?.moderator&&<section className="submit-moderation"><h2>Questions à modérer</h2>{list.pending.length?<ul>{list.pending.map(q=><li key={q.id} className="mod-card">
   <div className="mod-card-head"><GameMark game={q.game}/><span>{submissionGames[q.game]}</span></div>
   {q.image&&<img className="submission-preview" src={q.image} alt={'Image proposée : '+q.answer} style={q.blurPx?{filter:`blur(${q.blurPx}px)`}:undefined}/>}
   <strong>{q.prompt}</strong>
   {q.details&&<ul className="mod-details">{q.details.map(d=><li key={d}>{d}</li>)}</ul>}
   <p className="mod-answer">Réponse : {q.answer}</p>
   <div className="mod-actions"><button className="primary-action" disabled={busy} onClick={()=>decision(q,'accepted')}>Accepter</button><button className="secondary-action" disabled={busy} onClick={()=>decision(q,'rejected')}>Refuser</button></div>
  </li>)}</ul>:<p className="submit-empty">Aucune question en attente.</p>}</section>}
 </section>;
}
