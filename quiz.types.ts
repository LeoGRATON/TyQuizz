// ============================================================
// Quiz type Kculture — modèle de données des 10 jeux
// ============================================================

export type Difficulty = 1 | 2 | 3; // 1 facile · 2 intermédiaire · 3 difficile

export type GameType =
  | 'flag'
  | 'map'          // 1. Carte de France
  | 'petitBac'     // 2. Petit bac
  | 'definition'   // 3. Trouver la définition
  | 'blurPhoto'    // 4. Photo floue (célébrité)
  | 'logic' | 'animal' | 'logo' | 'angle' | 'reflex' | 'color' | 'memory'
  | 'ranking'      // 5. Classement
  | 'general'      // 6. Culture générale
  | 'rebus'        // 7. Rébus
  | 'trueFalse'    // 8. Vrai ou faux
  | 'whoAmI'       // 9. Qui suis-je
  | 'moreOrLess' | 'math' | 'worldCapital';  // 10. Plus ou moins, calculs et capitales

/** Champs communs à toutes les questions */
interface BaseQuestion {
  id: string;            // ex: "general-042"
  game: GameType;
  theme?: string;        // ex: "sport", "histoire", "géo", "ciné"…
  difficulty: Difficulty;
}

/** Comment la réponse est corrigée */
export type Correction =
  | 'auto'        // le jeu corrige seul (clic, curseur, vrai/faux, ordre)
  | 'gameMaster'; // le maître du jeu valide à la fin de la manche

// ------------------------------------------------------------
// 1. Carte de France — base de 400 villes (geo.api.gouv.fr)
// ------------------------------------------------------------
export interface MapQuestion extends BaseQuestion {
  game: 'map';
  city: string;          // "Angers"
  inseeCode: string;     // "49007"
  department: string;    // "Maine-et-Loire"
  role?: 'préfecture' | 'sous-préfecture';
  lat: number;
  lng: number;
  population?: number;   // utile pour régler la difficulté
}

// ------------------------------------------------------------
// 2. Petit bac — pas de BDD de questions, juste la config.
//    Une "question" = une lettre tirée au sort.
// ------------------------------------------------------------
export const PETIT_BAC_CATEGORIES = [
  'Prénom',
  'Animal',
  'Métier',
  'Célébrité (nom de famille)',
  'Sport',
  'Objet',
  'Fruit / Légume',
] as const;
export const PETIT_BAC_RANDOM_CATEGORIES = ['Pays','Ville','Marque','Film ou série','Personnage fictif','Plante','Instrument de musique','Plat ou aliment','Vêtement','Lieu','Verbe','Artiste (nom de famille)'] as const;

export const PETIT_BAC_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVW'.split(''); // sans X, Y, Z
export const PETIT_BAC_PAIRS = ['LA','RE','MA','PA','CO','CH','DE','TO','BA','CA'];

export interface PetitBacQuestion extends BaseQuestion {
  game: 'petitBac';
  letter: string;        // tirée au sort à la génération de la manche
  categories?: string[];
  durationSec: number;   // ex: 90
}

// ------------------------------------------------------------
// 3. Définition — saisie libre, validée par le MJ
// ------------------------------------------------------------
export interface DefinitionQuestion extends BaseQuestion {
  game: 'definition';
  word: string;          // "Pérenne"
  definition: string;    // "Qui dure longtemps, de façon permanente."
  distractors?: [string, string, string];
  etymology?: string;    // "Du latin perennis, « qui dure toute l'année »"
}

// ------------------------------------------------------------
// 4. Photo floue — tu fournis les images
// ------------------------------------------------------------
export interface BlurPhotoQuestion extends BaseQuestion {
  game: 'blurPhoto';
  answer: string;        // "Zinédine Zidane"
  aliases?: string[];    // ["Zidane", "Zizou"]
  imageUrl: string;      // image nette, floutée en CSS (filter: blur())
  blurPx: number;        // ex: 18
  imageCredit?: string;  // licence / auteur (Wikimedia…)
}
export interface VisualQuestion extends BaseQuestion {
  game:'logic'|'animal'|'logo'; question:string; answer:string; aliases?:string[]; choices?:string[]; imageUrl?:string; explanation?:string;
}
export interface AngleQuestion extends BaseQuestion {game:'angle'; degrees:number}
export interface ReflexQuestion extends BaseQuestion {game:'reflex'; mode:'firstKey'|'chrono'; key?:string; target?:number}
export interface ColorQuestion extends BaseQuestion {game:'color'; hex:string}
export interface MemoryQuestion extends BaseQuestion {game:'memory'; count:number; dots:{x:number,y:number}[]}
export interface MathQuestion extends BaseQuestion {game:'math'; question:string; answer:string; explanation?:string}
export interface WorldCapitalQuestion extends BaseQuestion {game:'worldCapital'; answer:string; aliases?:string[]; country:string; lat:number; lng:number}

// ------------------------------------------------------------
// 5. Classement — 5 éléments à remettre dans l'ordre
// ------------------------------------------------------------
export interface RankingItem {
  label: string;         // "FC Nantes"
  value: number;         // 1943 (année, taille, chiffre…)
  displayValue?: string; // "fondé en 1943" — affiché à la correction
  imageUrl?: string;     // logo / affiche / jaquette (fournis par toi)
}

export interface RankingQuestion extends BaseQuestion {
  game: 'ranking';
  title: string;         // "Du club le plus ancien au plus récent"
  order: 'asc' | 'desc'; // tri attendu sur `value`
  items: RankingItem[];  // 5 éléments, stockés dans le bon ordre, mélangés à l'affichage
}

// ------------------------------------------------------------
// 6. Culture générale
// ------------------------------------------------------------
export interface GeneralQuestion extends BaseQuestion {
  game: 'general';
  question: string;
  answer: string;
  aliases?: string[];
  choices?: string[];    // optionnel : si présent → QCM corrigé auto
  explanation?: string;
}

// ------------------------------------------------------------
// 7. Rébus — images issues d'une BDD existante
// ------------------------------------------------------------
export interface RebusQuestion extends BaseQuestion {
  game: 'rebus';
  kind: 'mot' | 'expression' | 'citation';
  imageUrl: string;
  answer: string;
  decomposition?: string; // "chat + peau = chapeau" — affiché à la correction
}

// ------------------------------------------------------------
// 8. Vrai ou faux
// ------------------------------------------------------------
export interface TrueFalseQuestion extends BaseQuestion {
  game: 'trueFalse';
  statement: string;
  answer: boolean;
  explanation: string;
}

// ------------------------------------------------------------
// 9. Qui suis-je — 5 indices du plus dur au plus facile
// ------------------------------------------------------------
export interface WhoAmIQuestion extends BaseQuestion {
  game: 'whoAmI';
  category: 'personnalité' | 'pays' | 'ville' | 'objet' | 'animal' | 'monument' | 'œuvre' | 'autre';
  clues: [string, string, string, string, string];
  answer: string;
  aliases?: string[];
  choices?: string[];
}

// ------------------------------------------------------------
// 10. Plus ou moins
// ------------------------------------------------------------
export interface MoreOrLessQuestion extends BaseQuestion {
  game: 'moreOrLess';
  question: string;      // "Lequel est le plus haut ?" — la bonne réponse est toujours la valeur la plus élevée
  a: { label: string; value: number; displayValue: string };
  b: { label: string; value: number; displayValue: string };
  unit: string;          // "m", "km²", "année"…
  answer: 'a' | 'b';     // pré-calculé
}

export type Question =
  | MapQuestion
  | (BaseQuestion & {game:'flag',code:string,answer:string,aliases:string[]})
  | PetitBacQuestion
  | DefinitionQuestion
  | BlurPhotoQuestion
  | VisualQuestion | AngleQuestion | ReflexQuestion | ColorQuestion | MemoryQuestion
  | MathQuestion
  | WorldCapitalQuestion
  | RankingQuestion
  | GeneralQuestion
  | RebusQuestion
  | TrueFalseQuestion
  | WhoAmIQuestion
  | MoreOrLessQuestion;

export const CORRECTION_BY_GAME: Record<GameType, Correction> = {
  flag:'gameMaster',
  map: 'auto',
  petitBac: 'gameMaster',
  definition: 'gameMaster',
  blurPhoto: 'gameMaster',
  logic:'gameMaster',animal:'gameMaster',logo:'gameMaster',angle:'auto',reflex:'auto',color:'auto',memory:'auto',
  math:'auto',
  worldCapital:'auto',
  ranking: 'auto',
  general: 'gameMaster', // 'auto' si la question a des `choices`
  rebus: 'gameMaster',
  trueFalse: 'auto',
  whoAmI: 'auto',
  moreOrLess: 'auto',
};

// ============================================================
// Génération d'une manche mélangée
// ============================================================

const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

interface RoundOptions {
  size?: number;              // 20 par défaut
  maxPerGame?: number;        // évite 8 vrai/faux d'affilée — ex: 4
  maxPetitBac?: number;       // le petit bac est long → 1 par manche
  excludeIds?: Set<string>;   // questions déjà jouées
}

/**
 * Tire `size` questions au hasard dans le pool, en limitant
 * le nombre par jeu pour garder une manche variée.
 * Les questions Petit bac sont générées à la volée (lettre aléatoire).
 */
export function buildRound(pool: Question[], opts: RoundOptions = {}): Question[] {
  const { size = 20, maxPerGame = 4, maxPetitBac = 1, excludeIds = new Set() } = opts;

  const candidates = shuffle(pool.filter((q) => !excludeIds.has(q.id)));

  // Ajoute les petits bacs générés
  for (let i = 0; i < maxPetitBac; i++) {
    candidates.push({
      id: `petitBac-${Date.now()}-${i}`,
      game: 'petitBac',
      difficulty: 2,
      letter: PETIT_BAC_LETTERS[Math.floor(Math.random() * PETIT_BAC_LETTERS.length)],
      durationSec: 90,
    });
  }

  const countByGame: Partial<Record<GameType, number>> = {};
  const round: Question[] = [];

  for (const q of shuffle(candidates)) {
    const limit = q.game === 'petitBac' ? maxPetitBac : maxPerGame;
    const count = countByGame[q.game] ?? 0;
    if (count >= limit) continue;
    round.push(q);
    countByGame[q.game] = count + 1;
    if (round.length === size) break;
  }

  // Évite deux questions du même jeu à la suite
  for (let i = 1; i < round.length; i++) {
    if (round[i].game === round[i - 1].game) {
      const swapIdx = round.findIndex((q, k) => k > i && q.game !== round[i - 1].game);
      if (swapIdx !== -1) [round[i], round[swapIdx]] = [round[swapIdx], round[i]];
    }
  }

  return round;
}

// ============================================================
// Distance Carte de France (barème : packages/shared/scoring.ts)
// ============================================================

/** Distance en km entre deux points GPS (formule de haversine) */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

