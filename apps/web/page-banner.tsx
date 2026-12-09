import type {ReactNode} from 'react';

export function PageBanner({kicker,title,accent,description,action}:{kicker:string,title:string,accent:string,description:string,action?:ReactNode}){
 return <header className="site-banner">
  <div className="site-banner-copy"><span className="player-home-kicker">TYQUIZZ <span>✦</span> {kicker}</span><h1>{title}<br/><em>{accent}</em></h1><p>{description}</p>{action}</div>
  <span className="site-banner-mark" aria-hidden="true">✦</span>
 </header>;
}
