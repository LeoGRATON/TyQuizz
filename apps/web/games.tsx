import {useState,type ComponentType} from 'react';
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
 function move(i:number,j:number){const next=[...order];[next[i],next[j]]=[next[j],next[i]];setOrder(next)}
 return <div className="ranking-game"><p>Place les éléments dans le bon ordre avec les flèches.</p><ol>{order.map((label,i)=><li key={label}><span className="rank-number">{i+1}</span><img className="rank-image" src={q.choiceImages?.[label]||'/games/ranking-placeholder.svg'} alt="" /><span className="rank-label">{label}</span><div className="rank-controls"><button type="button" aria-label={'Monter '+label} disabled={!i} onClick={()=>move(i,i-1)}>↑</button><button type="button" aria-label={'Descendre '+label} disabled={i===order.length-1} onClick={()=>move(i,i+1)}>↓</button></div></li>)}</ol><button className="primary-action" onClick={()=>send(order.join(' → '))}>Valider le classement →</button></div>;
}

const registry:Record<Challenge['game'],ComponentType<Props>>={
 flag:Answer,general:Answer,definition:Answer,trueFalse:Answer,moreOrLess:Answer,whoAmI:Answer,rebus:Answer,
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
  {q.picture&&<img className="quiz-picture" src={q.picture} alt="Rébus à déchiffrer"/>}
  {q.clues&&<Clues clues={q.clues}/>}
  <fieldset disabled={busy}><Component {...props}/><button type="button" className="skip-action" onClick={()=>props.send('')}>Passer sans réponse</button></fieldset>
 </div>;
}
