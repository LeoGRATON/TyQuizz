import {useState} from 'react';
import {GameMark} from './symbols';
import {labels} from '../../packages/shared/match';
import {familyOf} from '../../packages/shared/scoring';
import {PageBanner} from './page-banner';

/** Résumé du barème de docs/points.md pour chaque jeu. */
function scoreRule(game:(typeof modes)[number]['game']){
 if(game==='reflex')return 'Premier T : le plus rapide est classé premier. Dernier clic : le dernier à cliquer avant la fin est classé premier. Jusqu’à 10 points.';
 if(game==='petitBac')return '1 point par case validée. Si toute la grille est juste, le coefficient de difficulté s’ajoute au total.';
 if(game==='math')return 'Une bonne réponse rapporte des points selon la vitesse. Jusqu’à 10 points.';
 if(game==='color')return 'De 0 à 10 points selon la proximité avec la couleur cible. Une couleur trop éloignée vaut 0 ; la vitesse ne compte pas.';
 switch(familyOf(game,false)){
  case 'speed':return 'Jeu de rapidité : les bonnes réponses sont classées de la plus rapide à la plus lente, avec un bonus ×1,2 augmenté par la difficulté (jusqu’à 15 points).'+(game==='trueFalse'?' Une erreur ou une absence de réponse coûte 1 point.':' 0 pour une erreur.');
  case 'precision':return 'Jeu de précision : le plus précis est classé premier, le plus rapide départage les égalités. Jusqu’à 10 points.';
  default:return 'Le maître du jeu valide les réponses à la fin, puis les bonnes réponses sont classées de la plus rapide à la plus lente. Jusqu’à 10 points ; 0 pour une erreur.';
 }
}

export const modes=[
 {game:'trueFalse',description:'Choisis si une affirmation est vraie ou fausse avant la fin du chrono.'},
 {game:'general',description:'Réponds librement à une question de culture générale.'},
 {game:'whoAmI',description:'Découvre la réponse grâce aux indices qui apparaissent progressivement, puis écris-la.'},
 {game:'moreOrLess',description:'Compare deux valeurs et choisis celle qui répond à la question.'},
 {game:'ranking',description:'Remets cinq éléments dans le bon ordre en les faisant glisser.'},
 {game:'flag',description:'Observe le drapeau et écris le nom du pays.'},
 {game:'petitBac',description:'Trouve un mot par catégorie avec la lettre ou les deux lettres imposées. Des catégories changent à chaque grille.'},
 {game:'map',description:'Place la préfecture ou la sous-préfecture demandée sur la carte de France.'},
 {game:'worldCapital',description:'Observe le point sur la carte du monde, zoome si besoin et écris le nom de la capitale.'},
 {game:'definition',description:'Écris avec tes mots le sens du terme affiché.'},
 {game:'rebus',description:'Déchiffre le rébus : assemble les sons des images pour retrouver le mot, l’expression ou la citation.'},
 {game:'logic',description:'Résous une énigme de logique, parfois accompagnée d’une image.'},
 {game:'animal',description:'Observe la photo et retrouve le bon animal.'},
 {game:'blurPhoto',description:'Devine la personnalité derrière une photo floue.'},
 {game:'logo',description:'Identifie la marque à partir de son symbole complet, puis écris son nom.'},
 {game:'math',description:'Calcule les carrés de 1 à 100, les racines carrées exactes jusqu’à 100 et les identités remarquables.'},
 {game:'angle',description:'Crée à l’œil l’angle demandé en faisant glisser le repère sur le cercle.'},
 {game:'reflex',description:'Appuie le plus vite possible sur la touche demandée, ou sois le dernier à cliquer selon le défi.'},
 {game:'color',description:'Utilise le nuancier et la teinte pour reproduire la couleur affichée.'},
 {game:'memory',description:'Mémorise le nombre de ronds blancs pendant 3 secondes, puis donne ton estimation.'},
] as const;

export function Rules({onPlay}:{onPlay:()=>void}){
 const [selected,select]=useState(-1);
 const {game,description}=modes[Math.max(0,selected)];
 return <section className={'rules-book'+(selected<0?' rules-overview':'')}>
  <PageBanner kicker="MODE D'EMPLOI" title="LES RÈGLES" accent="DU JEU" description="20 questions, plusieurs jeux, un classement à la fin." action={<button className="player-home-play" onClick={onPlay}>Jouer <span aria-hidden="true">↗</span></button>}/>
  <p className="rules-summary">Crée ou rejoins un salon. Quand tout le monde est prêt, l’hôte lance les <strong>20 questions</strong>. À chaque question, les bonnes réponses sont classées : le premier marque 10 points (jusqu’à 15 dans les jeux de rapidité), puis les points baissent selon la place. À la fin, découvrez ensemble les réponses et les scores.</p>
  <div className="rules-games">
   <div className="rules-picker"><h2>Les jeux</h2>
    <select aria-label="Choisir une règle" value={selected} onChange={event=>select(Number(event.target.value))}><option value={-1}>Déroulement de la partie</option>{modes.map(({game},i)=><option key={game} value={i}>{labels[game]}</option>)}</select>
    <div className="rules-options">{modes.map(({game},i)=><button type="button" key={game} aria-pressed={i===Math.max(0,selected)} onClick={()=>select(i)}><GameMark game={game}/>{labels[game]}</button>)}</div>
   </div>
   <article aria-live="polite" className="rule-detail"><GameMark game={game}/><h2>{labels[game]}</h2><p>{description}</p>
    <p className="rule-score">{scoreRule(game)}</p>
   </article>
  </div>
 </section>;
}
