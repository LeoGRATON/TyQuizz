import {useEffect,useState,type ComponentType,type PointerEvent} from 'react';
import {labels,type Challenge} from '../../packages/shared/match';
import {Bac,MapGame} from './new-games';

const flagFiles = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {eager:true,query:'?url&no-inline',import:'default'});
export function Flag({code}:{code:string}){
 return <img className="quiz-flag" alt="Drapeau à identifier" src={flagFiles['/node_modules/flag-icons/flags/4x3/'+code+'.svg']}/>;
}

type Props={q:Challenge;send:(value:string)=>void;busy:boolean;save:(value:string)=>Promise<void>;storageKey:string};

function Answer({q,send}:Props){
 const [text,setText]=useState('');
 if(q.choices?.length)return <div className="choice-grid" aria-label="Propositions de réponse">{q.choices.map((value,i)=><button type="button" className="choice-button" key={value} onClick={()=>send(value)}><span className="choice-letter" aria-hidden="true">{String.fromCharCode(65+i)}</span><span>{value}</span><span className="choice-arrow" aria-hidden="true">↗</span></button>)}</div>;
 return <form className="answer-form" onSubmit={event=>{event.preventDefault();send(text.trim())}}>
  <label htmlFor="answer-input">Ta réponse</label>
  <div className="answer-row"><input id="answer-input" autoComplete="off" maxLength={500} value={text} onChange={event=>setText(event.target.value)} placeholder="Écris ta réponse ici"/><button className="primary-action">Envoyer →</button></div>
  <p>Tu peux appuyer sur Entrée pour valider.</p>
 </form>;
}

function Ranking({q,send}:Props){
 const [order,setOrder]=useState(q.choices??[]);
 const hasImages=Object.keys(q.choiceImages??{}).length>0;
 function move(i:number,j:number){const next=[...order];[next[i],next[j]]=[next[j],next[i]];setOrder(next)}
 return <div className="ranking-game"><p>Place les éléments dans le bon ordre avec les flèches.</p><ol>{order.map((label,i)=><li key={label}><span className="rank-number">{i+1}</span>{q.choiceImages?.[label]?<img className="rank-image" src={q.choiceImages[label]} alt="" />:hasImages&&<span className="rank-image is-empty" aria-hidden="true"/>}<span className="rank-label">{label}</span><div className="rank-controls"><button type="button" aria-label={'Monter '+label} disabled={!i} onClick={()=>move(i,i-1)}>↑</button><button type="button" aria-label={'Descendre '+label} disabled={i===order.length-1} onClick={()=>move(i,i+1)}>↓</button></div></li>)}</ol><button className="primary-action" onClick={()=>send(order.join(' → '))}>Valider le classement →</button></div>;
}
function Angle({q,send}:Props){
 const [value,setValue]=useState<number|null>(null);
 const degrees=value??0,rad=degrees*Math.PI/180;
 const x=100+76*Math.sin(rad),y=100-76*Math.cos(rad);
 const path=degrees>=360?'M 100 100 L 100 24 A 76 76 0 1 1 99.9 24 Z':`M 100 100 L 100 24 A 76 76 0 ${degrees>180?1:0} 1 ${x} ${y} Z`;
 function point(event:PointerEvent<SVGSVGElement>){
  const rect=event.currentTarget.getBoundingClientRect();
  const px=(event.clientX-rect.left)*200/rect.width-100,py=(event.clientY-rect.top)*200/rect.height-100;
  setValue(Math.round((Math.atan2(px,-py)*180/Math.PI+360)%360));
 }
 return <form className="angle-game" onSubmit={event=>{event.preventDefault();if(value!==null)send(String(value))}}><p>Fais glisser le repère autour du cercle pour créer l’angle demandé.</p><svg viewBox="0 0 200 200" role="slider" tabIndex={0} aria-label="Angle dessiné" aria-valuemin={0} aria-valuemax={360} aria-valuenow={value??0} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);point(event)}} onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))point(event)}} onPointerUp={event=>{point(event);event.currentTarget.releasePointerCapture(event.pointerId)}} onKeyDown={event=>{if(event.key==='ArrowRight'||event.key==='ArrowUp'||event.key==='ArrowLeft'||event.key==='ArrowDown'){event.preventDefault();const step=event.shiftKey?1:5;setValue(Math.max(0,Math.min(360,(value??0)+(event.key==='ArrowRight'||event.key==='ArrowUp'?step:-step))))}}}>
  <circle className="angle-face" cx="100" cy="100" r="76"/>{value!==null&&<path className="angle-fill" d={path}/>}<circle className="angle-ring" cx="100" cy="100" r="76"/><line className="angle-ray-fixed" x1="100" y1="100" x2="100" y2="24"/>{value!==null&&<><line className="angle-ray" x1="100" y1="100" x2={x} y2={y}/><circle className="angle-handle" cx={x} cy={y} r="8"/></>}<circle className="angle-center" cx="100" cy="100" r="5"/>
 </svg><button className="primary-action" disabled={value===null}>Valider mon angle →</button><small>Au clavier : utilise les flèches pour régler le repère.</small></form>;
}
function Color({q,send}:Props){
 const [value,setValue]=useState('#808080');
 return <div className="color-game"><p>Reproduis la couleur affichée avec le sélecteur.</p><div className="color-swatches"><div><span>Couleur à trouver</span><div className="color-target" style={{background:q.color}} aria-label="Couleur à reproduire"/></div><div><span>Ta couleur</span><div className="color-preview" style={{background:value}}/></div></div><div className="color-controls"><label>Choisis ta couleur <input type="color" value={value} onChange={event=>setValue(event.target.value)}/></label><button className="primary-action" onClick={()=>send(value)}>Valider ma couleur →</button></div></div>;
}
function Memory({q,send}:Props){
 const [value,setValue]=useState('');const visible=(q.elapsed??0)<3000;
 return <div className="memory-game">{visible?<><p>Observe les ronds blancs pendant 3 secondes.</p><div className="memory-board" role="img" aria-label="Ronds blancs à mémoriser">{q.dots?.map((dot,i)=><span key={i} style={{left:dot.x+'%',top:dot.y+'%'}}/>)}</div></>:<form className="answer-form" onSubmit={event=>{event.preventDefault();if(value)send(value)}}><label htmlFor="memory-answer">Combien de ronds blancs as-tu vus ?</label><div className="answer-row"><input id="memory-answer" type="number" min="0" max="99" required value={value} onChange={event=>setValue(event.target.value)} placeholder="Écris le nombre ici"/><button className="primary-action">Envoyer →</button></div><p>Tu peux appuyer sur Entrée pour valider.</p></form>}</div>;
}
function Reflex({q,send}:Props){
 const [ready,setReady]=useState(false);
 useEffect(()=>{if((q.elapsed??0)>=0){setReady(true);return}const timer=setTimeout(()=>setReady(true),-(q.elapsed??0));return()=>clearTimeout(timer)},[q.elapsed]);
 useEffect(()=>{if(q.reflexMode!=='firstKey'||!ready)return;const handler=(event:KeyboardEvent)=>{if(event.key.toUpperCase()===q.key){event.preventDefault();send(q.key!)}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[q.reflexMode,q.key,send,ready]);
 return <div className="reflex-game">{q.reflexMode==='firstKey'?<><p>{ready?'Appuie sur la touche indiquée, le plus vite possible.':'Prépare-toi…'}</p><button className="reflex-target choice-button" disabled={!ready} onClick={()=>send(q.key!)}><span className="choice-letter">{q.key}</span>Appuyer sur {q.key}<span className="choice-arrow" aria-hidden="true">↗</span></button><small>Sur téléphone, touche le bouton.</small></>:<><p>{ready?'Le dernier joueur à cliquer gagne. Surveille le chrono !':'Prépare-toi…'}</p><button className="reflex-target choice-button" disabled={!ready} onClick={()=>send('clic')}><span className="choice-letter">●</span>Cliquer maintenant<span className="choice-arrow" aria-hidden="true">↗</span></button></>}</div>;
}

const registry:Record<Challenge['game'],ComponentType<Props>>={
 flag:Answer,general:Answer,definition:Answer,trueFalse:Answer,moreOrLess:Answer,whoAmI:Answer,rebus:Answer,logic:Answer,animal:Answer,blurPhoto:Answer,logo:Answer,angle:Angle,reflex:Reflex,color:Color,memory:Memory,
 ranking:Ranking,map:MapGame,petitBac:props=><Bac letter={props.q.letter!} {...props}/>,
};

export function Clues({clues}:{clues:string[]}){
 return <div className="clues-panel"><span className="eyebrow">INDICES</span><ol>{clues.map((clue,i)=><li key={i}><span>{String(i+1).padStart(2,'0')}</span>{clue}</li>)}</ol></div>;
}

export function Game(props:Props){
 const {q,busy}=props;
 const Component=registry[q.game];
 return <div className="question-content"><div className="question-heading"><span className="eyebrow">{labels[q.game]}</span>{q.context&&<span className="question-context">{q.context}</span>}<h2>{q.title}</h2></div>
  {q.image&&<Flag code={q.image}/>}
  {q.picture&&<img className={'quiz-picture'+(q.blurPx?' is-blurred':'')} style={q.blurPx?{filter:`blur(${q.blurPx}px)`}:undefined} src={q.picture} alt={q.game==='animal'?'Animal à identifier':q.game==='blurPhoto'?'Personnalité floutée':q.game==='logo'?'Logo incomplet':'Illustration de la question'}/>}
  {q.clues&&<Clues clues={q.clues}/>}
  <fieldset disabled={busy}><Component {...props}/><button type="button" className="skip-action" onClick={()=>props.send('')}>Passer sans réponse</button></fieldset>
 </div>;
}
