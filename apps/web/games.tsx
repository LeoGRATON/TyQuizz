import {useEffect,useRef,useState,type ComponentType,type PointerEvent} from 'react';
import {labels,type Challenge} from '../../packages/shared/match';
import {Bac,MapGame,WorldCapital} from './new-games';

const flagFiles = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {eager:true,query:'?url&no-inline',import:'default'});
export function Flag({code}:{code:string}){
 return <img className="quiz-flag" alt="Drapeau à identifier" src={flagFiles['/node_modules/flag-icons/flags/4x3/'+code+'.svg']}/>;
}

type Props={q:Challenge;send:(value:string)=>void;busy:boolean;save:(value:string)=>Promise<void>;storageKey:string};

function useDraft(value:string,save:(value:string)=>Promise<void>){
 const latest=useRef(save);latest.current=save;
 const first=useRef(true);
 useEffect(()=>{if(first.current){first.current=false;return}const timer=setTimeout(()=>void latest.current(value),100);return()=>clearTimeout(timer)},[value]);
}
function Answer({q,send,save}:Props){
 const [text,setText]=useState('');
 useDraft(text,save);
 if(q.choices?.length)return <div className="choice-grid" aria-label="Propositions de réponse">{q.choices.map((value,i)=><button type="button" className="choice-button" key={value} onClick={()=>send(value)}><span className="choice-letter" aria-hidden="true">{String.fromCharCode(65+i)}</span><span>{value}</span></button>)}</div>;
 return <form className="answer-form" onSubmit={event=>{event.preventDefault();send(text.trim())}}>
  <label htmlFor="answer-input">Ta réponse</label>
  <div className="answer-row"><input id="answer-input" autoFocus autoComplete="off" maxLength={500} value={text} onChange={event=>setText(event.target.value)} placeholder="Écris ta réponse ici"/><button className="primary-action">Envoyer →</button></div>
  <p>Tu peux appuyer sur Entrée pour valider.</p>
 </form>;
}

function Ranking({q,send,save}:Props){
 const [order,setOrder]=useState(q.choices??[]);
 const [dragged,setDragged]=useState<string|null>(null);
 const hasImages=Object.keys(q.choiceImages??{}).length>0;
 useDraft(order.join(' → '),save);
 function move(i:number,j:number){if(i===j||i<0||j<0)return;const next=[...order];next.splice(j,0,next.splice(i,1)[0]);setOrder(next)}
 return <div className="ranking-game"><p>Glisse les éléments pour les mettre dans le bon ordre. Au clavier, utilise Alt + ↑ ou ↓.</p><ol>{order.map((label,i)=><li key={label} draggable onDragStart={()=>setDragged(label)} onDragEnd={()=>setDragged(null)} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();move(order.indexOf(dragged??''),i);setDragged(null)}} onPointerDown={event=>{if(event.pointerType!=='mouse'){event.currentTarget.setPointerCapture(event.pointerId);setDragged(label)}}} onPointerUp={event=>{if(event.pointerType!=='mouse'&&dragged){const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-rank]') as HTMLElement|null;if(target)move(order.indexOf(dragged),order.indexOf(target.dataset.rank??''));setDragged(null);event.currentTarget.releasePointerCapture(event.pointerId)}}} onKeyDown={event=>{if(event.altKey&&(event.key==='ArrowUp'||event.key==='ArrowDown')){event.preventDefault();move(i,i+(event.key==='ArrowUp'?-1:1))}}} tabIndex={0} data-rank={label} className={dragged===label?'is-dragging':''}><span className="rank-grip" aria-hidden="true">⠿</span><span className="rank-number">{i+1}</span>{q.choiceImages?.[label]?<img className="rank-image" src={q.choiceImages[label]} alt="" draggable={false}/>:hasImages&&<span className="rank-image is-empty" aria-hidden="true"/>}<span className="rank-label">{label}</span></li>)}</ol><button className="primary-action" onClick={()=>send(order.join(' → '))}>Valider le classement →</button></div>;
}
function Angle({q,send,save}:Props){
 const [value,setValue]=useState<number|null>(null);
 useDraft(value===null?'':String(value),save);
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
function Color({q,send,save}:Props){
 const [hsv,setHsv]=useState({h:0,s:0,v:50});
 const rgb=(()=>{const chroma=hsv.v/100*hsv.s/100,x=chroma*(1-Math.abs((hsv.h/60)%2-1)),m=hsv.v/100-chroma;const [r,g,b]=hsv.h<60?[chroma,x,0]:hsv.h<120?[x,chroma,0]:hsv.h<180?[0,chroma,x]:hsv.h<240?[0,x,chroma]:hsv.h<300?[x,0,chroma]:[chroma,0,x];return [r,g,b].map(channel=>Math.round((channel+m)*255))})();
 const value='#'+rgb.map(channel=>channel.toString(16).padStart(2,'0')).join('');
 useDraft(value,save);
 function pick(event:PointerEvent<HTMLDivElement>){const rect=event.currentTarget.getBoundingClientRect();setHsv(previous=>({...previous,s:Math.round(Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width))*100),v:Math.round((1-Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height)))*100)}))}
 return <div className="color-game"><p>Choisis la couleur avec le nuancier.</p><div className="color-swatches"><div><span>Couleur à trouver</span><div className="color-target" style={{background:q.color}} aria-label="Couleur à reproduire"/></div><div><span>Ta couleur</span><div className="color-preview" style={{background:value}}/></div></div><div className="color-picker" role="group" aria-label="Sélecteur de couleur sans pipette"><div className="color-palette" style={{backgroundColor:`hsl(${hsv.h} 100% 50%)`}} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);pick(event)}} onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))pick(event)}} onPointerUp={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId)}}><span className="color-cursor" style={{left:hsv.s+'%',top:(100-hsv.v)+'%'}}/></div><label>Teinte<input type="range" min="0" max="359" value={hsv.h} onChange={event=>setHsv({...hsv,h:Number(event.target.value)})}/></label><details className="color-fine-tune"><summary>Ajustement fin</summary><div><label>Saturation<input type="range" min="0" max="100" value={hsv.s} onChange={event=>setHsv({...hsv,s:Number(event.target.value)})}/></label><label>Luminosité<input type="range" min="0" max="100" value={hsv.v} onChange={event=>setHsv({...hsv,v:Number(event.target.value)})}/></label></div></details></div><button className="primary-action" onClick={()=>send(value)}>Valider ma couleur →</button></div>;
}
function Memory({q,send,save}:Props){
 const [value,setValue]=useState('');const visible=(q.elapsed??0)<3000;
 useDraft(value,save);
 return <div className="memory-game">{visible?<><p>Observe les ronds blancs pendant 3 secondes.</p><div className="memory-board" role="img" aria-label="Ronds blancs à mémoriser">{q.dots?.map((dot,i)=><span key={i} style={{left:dot.x+'%',top:dot.y+'%'}}/>)}</div></>:<form className="answer-form" onSubmit={event=>{event.preventDefault();if(value)send(value)}}><label htmlFor="memory-answer">Combien de ronds blancs as-tu vus ?</label><div className="answer-row"><input id="memory-answer" autoFocus type="number" min="0" max="99" required value={value} onChange={event=>setValue(event.target.value)} placeholder="Écris le nombre ici"/><button className="primary-action">Envoyer →</button></div><p>Tu peux appuyer sur Entrée pour valider.</p></form>}</div>;
}
function FirstKey({q,send}:Props){
 const [ready,setReady]=useState(false);
 useEffect(()=>{if((q.elapsed??0)>=0){setReady(true);return}const timer=setTimeout(()=>setReady(true),-(q.elapsed??0));return()=>clearTimeout(timer)},[q.elapsed]);
 useEffect(()=>{if(!ready)return;const handler=(event:KeyboardEvent)=>{if(event.key.toUpperCase()===q.key){event.preventDefault();send(q.key!)}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[q.key,send,ready]);
 return <div className="reflex-game"><p>{ready?'Appuie sur la touche indiquée, le plus vite possible.':'Prépare-toi…'}</p><button className="reflex-target choice-button" disabled={!ready} onClick={()=>send(q.key!)}><span className="choice-letter">{q.key}</span>Appuyer sur {q.key}</button><small>Sur téléphone, touche le bouton.</small></div>;
}
/** Durée max pendant laquelle le compteur reste visible après le top départ. */
const CHRONO_VISIBLE_MS=1500;
function Chrono({q,send}:Props){
 const target=(q.target??5)*1000,hideAt=Math.min(CHRONO_VISIBLE_MS,target/3);
 // Instant du top départ dans l'horloge locale (q.elapsed est négatif pendant le « Prépare-toi »).
 const [startAt]=useState(()=>performance.now()-(q.elapsed??0));
 const [now,setNow]=useState(()=>performance.now());
 useEffect(()=>{let frame=0;const loop=()=>{const t=performance.now();setNow(t);if(t-startAt<hideAt)frame=requestAnimationFrame(loop)};frame=requestAnimationFrame(loop);return()=>cancelAnimationFrame(frame)},[startAt,hideAt]);
 const elapsed=now-startAt,ready=elapsed>=0,visible=ready&&elapsed<hideAt;
 return <div className="reflex-game">
  <p>{ready?`Clique quand tu penses que ${q.target} seconde${q.target!>1?'s':''} se sont écoulées. Le plus proche gagne !`:'Prépare-toi…'}</p>
  <div className={'reflex-chrono'+(visible?'':' is-hidden')} aria-live="off">{visible?(elapsed/1000).toFixed(1):ready?'?.?':'0.0'}<small> s</small></div>
  <button className="reflex-target choice-button" disabled={!ready} onClick={()=>send('clic')}><span className="choice-letter">⏱</span>Stop à {q.target} s</button>
 </div>;
}
function Reflex(props:Props){return props.q.reflexMode==='chrono'?<Chrono {...props}/>:<FirstKey {...props}/>;
}

const registry:Record<Challenge['game'],ComponentType<Props>>={
 flag:Answer,general:Answer,definition:Answer,trueFalse:Answer,moreOrLess:Answer,whoAmI:Answer,rebus:Answer,logic:Answer,animal:Answer,blurPhoto:Answer,logo:Answer,math:Answer,angle:Angle,reflex:Reflex,color:Color,memory:Memory,
 ranking:Ranking,map:MapGame,worldCapital:props=><WorldCapital point={props.q.worldPoint!} send={props.send} save={props.save}/>,petitBac:props=><Bac letter={props.q.letter!} categories={props.q.categories} {...props}/>,
};

export function Clues({clues}:{clues:string[]}){
 return <div className="clues-panel"><span className="eyebrow">INDICES</span><ol>{clues.map((clue,i)=><li key={i}><span>{String(i+1).padStart(2,'0')}</span>{clue}</li>)}</ol></div>;
}

export function Game(props:Props){
 const {q,busy}=props;
 const Component=registry[q.game];
 return <div className="question-content"><div className="question-heading"><span className="eyebrow">{labels[q.game]}</span>{q.context&&<span className="question-context">{q.context}</span>}<h2>{q.title}</h2></div>
  {q.image&&<Flag code={q.image}/>}
  {q.sequence&&<div className="logic-sequence" aria-label={'Suite : '+q.sequence.join(', ')}>{q.sequence.map((number,i)=><span key={i}>{number}</span>)}<span className="missing">?</span></div>}
  {q.picture&&<img className={'quiz-picture'+(q.blurPx?' is-blurred':'')} style={q.blurPx?{filter:`blur(${q.blurPx}px)`}:undefined} src={q.picture} alt={q.game==='animal'?'Animal à identifier':q.game==='blurPhoto'?'Personnalité floutée':q.game==='logo'?'Logo à identifier':'Illustration de la question'}/>}
  {q.clues&&<Clues clues={q.clues}/>}
  <fieldset disabled={busy}><Component {...props}/><button type="button" className="skip-action" onClick={()=>props.send('')}>Passer sans réponse</button></fieldset>
 </div>;
}
