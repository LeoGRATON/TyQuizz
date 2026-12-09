import type {CSSProperties} from 'react';

const colors=['#d86191','#f4a8c6','#f3c766','#7fc6ca','#fff6df'];

export function Confetti(){
 return <div className="confetti" aria-hidden="true">{Array.from({length:26},(_,i)=><i key={i} style={{'--x':`${(i*37)%97+1}%`,'--delay':`${(i%7)*65}ms`,'--drift':`${(i%2?1:-1)*(20+i%5*11)}px`,'--spin':`${(i%2?1:-1)*(310+i*29)}deg`,'--shade':colors[i%colors.length]} as CSSProperties}/>)}</div>;
}
