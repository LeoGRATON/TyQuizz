import {useEffect,useRef,useState} from 'react';
import {PETIT_BAC_CATEGORIES} from '../../packages/shared/quiz';
import {project,unproject} from '../../packages/shared/map';
import {WORLD_WIDTH,WORLD_HEIGHT} from '../../packages/shared/world';

export function Bac({letter,categories=PETIT_BAC_CATEGORIES as unknown as string[],send,save,storageKey}:{letter:string,categories?:string[],send:(s:string)=>void,save:(s:string)=>Promise<void>,storageKey:string}){
 const [words,setWords]=useState<string[]>(()=>{try{const stored=JSON.parse(sessionStorage.getItem(storageKey)??'null');return Array.isArray(stored)&&stored.length===categories.length?stored:categories.map(()=>'')}catch{return categories.map(()=>'')}});
 const latest=useRef(save);latest.current=save;
 const queue=useRef(Promise.resolve());
 useEffect(()=>{
  sessionStorage.setItem(storageKey,JSON.stringify(words));
  if(!words.some(Boolean)&&!sessionStorage.getItem(storageKey+'-edited'))return;
  sessionStorage.setItem(storageKey+'-edited','1');
  const timer=setTimeout(()=>{queue.current=queue.current.then(()=>latest.current(JSON.stringify(words))).catch(()=>{})},120);
  return ()=>clearTimeout(timer);
 },[words,storageKey]);
 return <form className="bac-game" onSubmit={event=>{event.preventDefault();send(JSON.stringify(words))}}>
  <p>Un mot commençant par <strong>{letter}</strong> dans chaque catégorie. Celui qui a le plus de cases validées est classé premier ; à égalité, le plus rapide passe devant. Ta grille est sauvegardée pendant la saisie.</p>
  <div className="bac-grid">{categories.map((label,i)=><label key={label}>{label}<input autoFocus={i===0} maxLength={80} value={words[i]} onChange={event=>setWords(words.map((word,j)=>j===i?event.target.value:word))} placeholder={`${label} en ${letter}`}/></label>)}</div>
  <button className="primary-action" disabled={!words.some(word=>word.trim())}>Remettre ma grille →</button>
 </form>;
}

export function MapGame({send,save}:{send:(value:string)=>void,save:(value:string)=>Promise<void>}){
 const [pin,setPin]=useState<{x:number,y:number}|null>(null);
 const latest=useRef(save);latest.current=save;
 useEffect(()=>{if(!pin)return;const {lat,lng}=unproject(pin.x,pin.y);const timer=setTimeout(()=>void latest.current(lat.toFixed(3)+','+lng.toFixed(3)),100);return()=>clearTimeout(timer)},[pin]);
 const [view,setView]=useState({x:0,y:0,w:320,h:300});
 function zoom(factor:number,center=pin??{x:view.x+view.w/2,y:view.y+view.h/2}){
  setView(previous=>{
   const w=Math.min(320,Math.max(64,previous.w*factor)),h=w*300/320;
   return {x:Math.min(320-w,Math.max(0,center.x-(center.x-previous.x)*w/previous.w)),y:Math.min(300-h,Math.max(0,center.y-(center.y-previous.y)*h/previous.h)),w,h};
  });
 }
 function submit(){if(pin){const {lat,lng}=unproject(pin.x,pin.y);send(lat.toFixed(3)+','+lng.toFixed(3))}}
 return <div className="map-game"><p className="map-instruction">Place ton repère sur la carte. Zoome avec les boutons ou la molette, puis ajuste-le avec les flèches du clavier.</p>
  <div className="map-frame"><div className="map-zoom" aria-label="Zoom de la carte"><button type="button" aria-label="Zoomer sur la carte" disabled={view.w<=64} onClick={()=>zoom(.75)}>+</button><button type="button" aria-label="Dézoomer la carte" disabled={view.w>=320} onClick={()=>zoom(1/.75)}>−</button><button type="button" aria-label="Réinitialiser le zoom" disabled={view.w>=320} onClick={()=>setView({x:0,y:0,w:320,h:300})}>↺</button></div><svg role="group" aria-label="Carte de France métropolitaine, position du repère" tabIndex={0} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} onWheel={event=>{
   event.preventDefault();const matrix=event.currentTarget.getScreenCTM();if(!matrix)return;
   const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());zoom(event.deltaY<0?.85:1/.85,{x:point.x,y:point.y});
  }} onClick={event=>{
   const matrix=event.currentTarget.getScreenCTM();if(!matrix)return;
   const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
   setPin({x:Math.min(320,Math.max(0,point.x)),y:Math.min(300,Math.max(0,point.y))});
  }} onKeyDown={event=>{const step=event.shiftKey?1:4,offset:Record<string,[number,number]>={ArrowUp:[0,-step],ArrowDown:[0,step],ArrowLeft:[-step,0],ArrowRight:[step,0]};if(offset[event.key]){event.preventDefault();const p=pin??project(46.6,2.4);setPin({x:Math.min(320,Math.max(0,p.x+offset[event.key][0])),y:Math.min(300,Math.max(0,p.y+offset[event.key][1]))})}}}>
   <image href="/games/france.svg" width="320" height="300"/>{pin&&<><circle cx={pin.x} cy={pin.y} r="11" fill="rgb(255 255 255 / .35)"/><circle cx={pin.x} cy={pin.y} r="6" fill="#ff668e" stroke="#fff" strokeWidth="2"/></>}
  </svg></div>
  <div className="map-footer"><span className="pin-status">{pin?'Repère placé':'Clique sur la carte pour choisir un point'}</span><button className="primary-action" disabled={!pin} onClick={submit}>Valider ma position →</button></div>
  <p className="map-scale">Le plus proche est classé premier, le plus rapide départage les égalités. Au-delà de 150 km : 0 point.</p>
 </div>;
}

export function WorldCapital({point,send,save}:{point:{x:number,y:number},send:(value:string)=>void,save:(value:string)=>Promise<void>}){
 const [answer,setAnswer]=useState(''),[zoom,setZoom]=useState(1);
 const input=useRef<HTMLInputElement>(null),latest=useRef(save);latest.current=save;
 useEffect(()=>{input.current?.focus({preventScroll:true})},[]);
 useEffect(()=>{if(!answer)return;const timer=setTimeout(()=>void latest.current(answer.trim()),100);return()=>clearTimeout(timer)},[answer]);
 const width=WORLD_WIDTH/zoom,height=WORLD_HEIGHT/zoom;
 const x=Math.max(0,Math.min(WORLD_WIDTH-width,point.x-width/2));
 const y=Math.max(0,Math.min(WORLD_HEIGHT-height,point.y-height/2));
 return <form className="world-capital-game" onSubmit={event=>{event.preventDefault();send(answer.trim())}}>
  <p>Le point indique une capitale. Zoome pour regarder la région, puis écris son nom.</p>
  <div className="world-map-frame"><div className="world-map-zoom" aria-label="Zoom de la carte"><button type="button" disabled={zoom>=8} onClick={()=>setZoom(Math.min(8,zoom*2))} aria-label="Zoomer sur le point">+</button><button type="button" disabled={zoom<=1} onClick={()=>setZoom(Math.max(1,zoom/2))} aria-label="Dézoomer">−</button></div>
   <svg role="img" aria-label="Carte du monde avec la capitale à identifier marquée d’un point rose" viewBox={`${x} ${y} ${width} ${height}`}><image href="/games/world.svg" width={WORLD_WIDTH} height={WORLD_HEIGHT}/><circle cx={point.x} cy={point.y} r={11/zoom} fill="rgb(255 255 255 / .42)"/><circle cx={point.x} cy={point.y} r={5/zoom} fill="#ec4c83" stroke="#fff" strokeWidth={2/zoom}/></svg>
  </div>
  <div className="world-answer"><label htmlFor="world-capital-answer">Nom de la capitale</label><div className="answer-row"><input ref={input} id="world-capital-answer" autoComplete="off" maxLength={100} value={answer} onChange={event=>setAnswer(event.target.value)} placeholder="Écris la capitale ici"/><button className="primary-action">Envoyer →</button></div></div>
 </form>;
}
