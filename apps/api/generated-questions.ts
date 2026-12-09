import type {Playable} from '../../packages/shared/quiz';

// 100 suites reproductibles, avec plusieurs règles et niveaux.
export const logicSequences:Playable[]=Array.from({length:100},(_,i)=>{
 const kind=i%5,n=Math.floor(i/5)+2;
 let terms:number[],answer:number,explanation:string;
 if(kind===0){terms=Array.from({length:5},(_,k)=>n+k*(n%7+2));answer=n+5*(n%7+2);explanation=`On ajoute ${n%7+2} à chaque étape.`}
 else if(kind===1){terms=Array.from({length:5},(_,k)=>n*2**k);answer=n*32;explanation='Chaque nombre est doublé.'}
 else if(kind===2){terms=Array.from({length:5},(_,k)=>(n+k)**2);answer=(n+5)**2;explanation='Ce sont des carrés consécutifs.'}
 else if(kind===3){terms=Array.from({length:5},(_,k)=>n+k*(k+1)/2);answer=n+15;explanation='On ajoute 1, puis 2, puis 3, puis 4, puis 5.'}
 else {terms=Array.from({length:5},(_,k)=>n+k*(k+1));answer=n+30;explanation='Les écarts augmentent de 2 : 2, 4, 6, 8, puis 10.'}
 return {id:`logic-suite-${String(i+1).padStart(3,'0')}`,game:'logic',difficulty:kind<2?1:kind<4?2:3,question:`Quel nombre complète la suite : ${terms.join(', ')}, ?`,answer:String(answer),explanation};
});

export const mathQuestions:Playable[]=[
 ...Array.from({length:10},(_,i)=>({id:`math-root-${(i+1)**2}`,game:'math' as const,difficulty:(i<4?1:i<7?2:3) as 1|2|3,question:`√${(i+1)**2} = ?`,answer:String(i+1),explanation:`${i+1} × ${i+1} = ${(i+1)**2}.`})),
 ...Array.from({length:100},(_,i)=>({id:`math-square-${i+1}`,game:'math' as const,difficulty:(i<20?1:i<60?2:3) as 1|2|3,question:`Combien vaut ${i+1}² ?`,answer:String((i+1)**2),explanation:`${i+1} × ${i+1} = ${(i+1)**2}.`})),
 ...Array.from({length:30},(_,i)=>{const a=i+2,b=i%7+1,kind=i%3;return {id:`math-identity-${i+1}`,game:'math' as const,difficulty:3 as const,question:kind===0?`(${a} + ${b})² = ?`:kind===1?`(${a} − ${b})² = ?`:`(${a} + ${b})(${a} − ${b}) = ?`,answer:String(kind===0?(a+b)**2:kind===1?(a-b)**2:a*a-b*b),explanation:kind===0?'(a + b)² = a² + 2ab + b²':kind===1?'(a − b)² = a² − 2ab + b²':'(a + b)(a − b) = a² − b²'}}),
];
