import type {ReactNode} from 'react';

export function PageBanner({title,accent,description,action}:{title:string,accent:string,description:string,action?:ReactNode}){
 return <header className="site-banner">
  <div className="site-banner-copy"><h1>{title}<br/><em>{accent}</em></h1><p>{description}</p>{action}</div>
 </header>;
}
