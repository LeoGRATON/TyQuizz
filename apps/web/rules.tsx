import {useState} from 'react';
import {GameMark} from './symbols';
import {labels} from '../../packages/shared/match';

export const modes=[
 {game:'trueFalse',description:'Choisis si une affirmation est vraie ou fausse avant la fin du chrono.'},
 {game:'general',description:'Réponds librement à une question de culture générale.'},
 {game:'whoAmI',description:'Découvre la réponse grâce aux indices qui apparaissent progressivement, puis écris-la.'},
 {game:'moreOrLess',description:'Compare deux valeurs et choisis celle qui répond à la question.'},
 {game:'ranking',description:'Remets cinq éléments dans le bon ordre avec les flèches.'},
 {game:'flag',description:'Observe le drapeau et écris le nom du pays.'},
 {game:'petitBac',description:'Trouve un mot par catégorie avec la lettre imposée.'},
 {game:'map',description:'Place la préfecture ou la sous-préfecture demandée sur la carte de France.'},
 {game:'definition',description:'Écris avec tes mots le sens du terme affiché.'},
 {game:'rebus',description:'Déchiffre le rébus : assemble les sons des images pour retrouver le mot, l’expression ou la citation.'},
 {game:'logic',description:'Résous une énigme de logique, parfois accompagnée d’une image.'},
 {game:'animal',description:'Observe la photo et retrouve le bon animal.'},
 {game:'blurPhoto',description:'Devine la personnalité derrière une photo floue.'},
 {game:'logo',description:'Retrouve la marque malgré les éléments manquants de son logo.'},
 {game:'angle',description:'Crée à l’œil l’angle demandé en faisant glisser le repère sur le cercle.'},
 {game:'reflex',description:'Appuie le plus vite possible sur la touche demandée, ou sois le dernier à cliquer selon le défi.'},
 {game:'color',description:'Utilise le sélecteur pour reproduire la couleur affichée.'},
 {game:'memory',description:'Mémorise le nombre de ronds blancs pendant 3 secondes, puis donne ton estimation.'},
] as const;

export function Rules({onPlay}:{onPlay:()=>void}){
 const [selected,select]=useState(-1);
 const {game,description}=modes[Math.max(0,selected)];
 return <section className={'rules-book'+(selected<0?' rules-overview':'')}>
  <header><h1>Les règles du jeu</h1><button className="primary-action" onClick={onPlay}>Jouer →</button></header>
  <p className="rules-summary">Crée ou rejoins un salon. Quand tout le monde est prêt, l’hôte lance les <strong>20 questions</strong>. Réponds vite : le maximum est de 10 points et baisse avec le temps. À la fin, découvrez ensemble les réponses et les scores.</p>
  <div className="rules-games">
   <div className="rules-picker"><h2>Les jeux</h2>
    <select aria-label="Choisir une règle" value={selected} onChange={event=>select(Number(event.target.value))}><option value={-1}>Déroulement de la partie</option>{modes.map(({game},i)=><option key={game} value={i}>{labels[game]}</option>)}</select>
    <div className="rules-options">{modes.map(({game},i)=><button type="button" key={game} aria-pressed={i===Math.max(0,selected)} onClick={()=>select(i)}><GameMark game={game}/>{labels[game]}</button>)}</div>
   </div>
   <article aria-live="polite" className="rule-detail"><GameMark game={game}/><h2>{labels[game]}</h2><p>{description}</p>
    <p className="rule-score">{game==='reflex'?'Premier T : réponds immédiatement. Dernier clic : attends le bon moment avant la fin du chrono.':game==='map'||game==='angle'||game==='color'||game==='memory'||game==='petitBac'?'Jusqu’à 10 points selon la précision et la rapidité.':'Jusqu’à 10 points pour une bonne réponse rapide ; 0 pour une erreur.'}</p>
   </article>
  </div>
 </section>;
}
