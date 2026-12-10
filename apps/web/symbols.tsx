import type {ReactNode} from 'react';
import type {Playable} from '../../packages/shared/quiz';

type IconProps={className?:string};
const ink={stroke:'currentColor',strokeWidth:3,strokeLinejoin:'round' as const,strokeLinecap:'round' as const};
const line={...ink,fill:'none'};
const c={lime:'#d9f24a',orange:'#f0563a',purple:'#8f3fe0',blue:'#4a7fe0',gold:'#f3c766',forest:'#1f5e43',mint:'#cfe6d6',paper:'#fffaf0',sand:'#e9dec8'};

// Icônes des jeux : aplats de la palette, contour encre (currentColor), même trait que l'étoile et la couronne.
const art:Record<Playable['game'],ReactNode>={
 flag:<>
  <rect x="11" y="10" width="5" height="47" rx="2.5" fill={c.paper} {...ink}/>
  <path d="M16 13q10-5 20 0t20 0v23q-10 5-20 0t-20 0Z" fill={c.orange} {...ink}/>
  <circle cx="36" cy="25" r="5.5" fill={c.lime} {...ink} strokeWidth={2.5}/>
  <circle cx="13.5" cy="8" r="4" fill={c.gold} {...ink}/>
 </>,
 map:<>
  <path d="M7 20l14-5 20 6 15-5v35l-15 5-20-6-14 5Z" fill={c.mint} {...ink}/>
  <path d="M21 15v35M41 21v35" {...line} strokeWidth={2.5}/>
  <path d="M40 6c-7 0-12 5-12 11 0 8 12 19 12 19s12-11 12-19c0-6-5-11-12-11Z" fill={c.orange} {...ink}/>
  <circle cx="40" cy="17" r="4" fill={c.paper} {...ink} strokeWidth={2.5}/>
 </>,
 worldCapital:<>
  <circle cx="29" cy="36" r="21" fill={c.blue} {...ink}/>
  <path d="M15 28q6-7 13-3 2 7-5 9-6 1-8-6Z M33 42q8-4 12 2-2 8-10 7-4-4-2-9Z M30 18q5-2 8 1-1 4-5 4-3-1-3-5Z" fill={c.lime} {...ink} strokeWidth={2.5}/>
  <path d="M45 6v18" {...line}/>
  <path d="M45 7h12l-3 4.5 3 4.5H45Z" fill={c.orange} {...ink} strokeWidth={2.5}/>
 </>,
 definition:<>
  <path d="M32 17q-10-6-24-4v38q14-2 24 4Z" fill={c.paper} {...ink}/>
  <path d="M32 17q10-6 24-4v38q-14-2-24 4Z" fill={c.paper} {...ink}/>
  <path d="M13 41l6-17 6 17M15.5 35h7" {...line}/>
  <path d="M38 27h12M38 34h12M38 41h8" {...line} strokeWidth={2.5}/>
  <path d="M46 9v13l3-3 3 3V9Z" fill={c.orange} {...ink} strokeWidth={2.5}/>
 </>,
 petitBac:<>
  <rect x="6" y="9" width="40" height="47" rx="5" fill={c.paper} {...ink}/>
  <path d="M6 14a5 5 0 0 1 5-5h30a5 5 0 0 1 5 5v6H6Z" fill={c.lime} {...ink}/>
  <path d="M6 32h40M6 44h40M22 20v36" {...line} strokeWidth={2.5}/>
  <path d="M39 49 55 21l6 3.5-16 28Z" fill={c.gold} {...ink}/>
  <path d="M39 49l-.5 9 6.5-5.5Z" fill={c.sand} {...ink} strokeWidth={2.5}/>
 </>,
 trueFalse:<>
  <circle cx="42" cy="38" r="15" fill={c.orange} {...ink}/>
  <path d="M36.5 32.5l11 11M47.5 32.5l-11 11" {...line} strokeWidth={3.5}/>
  <circle cx="22" cy="26" r="15" fill={c.lime} {...ink}/>
  <path d="M15 26l5 5 9-10" {...line} strokeWidth={3.5}/>
 </>,
 ranking:<>
  <rect x="5" y="31" width="18" height="25" rx="2" fill={c.orange} {...ink}/>
  <rect x="41" y="39" width="18" height="17" rx="2" fill={c.blue} {...ink}/>
  <rect x="23" y="21" width="18" height="35" rx="2" fill={c.gold} {...ink}/>
  <path d="M29 30l4-3v14" {...line}/>
  <circle cx="32" cy="11" r="5" fill={c.lime} {...ink}/>
 </>,
 general:<>
  <path d="M7 22h5M52 22h5M13 7l3.5 3.5M51 7l-3.5 3.5" {...line}/>
  <path d="M32 8a16 16 0 0 0-9 29v6h18v-6a16 16 0 0 0-9-29Z" fill={c.gold} {...ink}/>
  <path d="M28 30l4 5 4-5" {...line} strokeWidth={2.5}/>
  <path d="M25 21q2-5 7-6" fill="none" stroke={c.paper} strokeWidth="2.5" strokeLinecap="round"/>
  <rect x="23" y="43" width="18" height="7" rx="2" fill={c.sand} {...ink}/>
  <path d="M26 50h12v2a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4Z" fill={c.purple} {...ink}/>
 </>,
 moreOrLess:<>
  <rect x="5" y="10" width="26" height="26" rx="7" fill={c.lime} {...ink}/>
  <path d="M18 16v14M11 23h14" {...line} strokeWidth={4}/>
  <rect x="33" y="28" width="26" height="26" rx="7" fill={c.orange} {...ink}/>
  <path d="M39 41h14" {...line} strokeWidth={4}/>
 </>,
 whoAmI:<>
  <path d="M6 57q1-18 20-18t20 18Z" fill={c.purple} {...ink}/>
  <circle cx="26" cy="26" r="11" fill={c.purple} {...ink}/>
  <circle cx="48" cy="16" r="11" fill={c.lime} {...ink}/>
  <path d="M44 13q0-5 4.5-5t4.5 4.5q0 3-4.5 4.5v2" {...line} strokeWidth={2.8}/>
  <circle cx="48.5" cy="23.5" r="1.8" fill="currentColor"/>
 </>,
 rebus:<>
  <rect x="4" y="12" width="22" height="22" rx="5" fill={c.blue} {...ink}/>
  <circle cx="15" cy="23" r="5.5" fill={c.gold} {...ink} strokeWidth={2.5}/>
  <rect x="38" y="12" width="22" height="22" rx="5" fill={c.orange} {...ink}/>
  <path d="M42 29l7-12 7 12Z" fill={c.paper} {...ink} strokeWidth={2.5}/>
  <path d="M32 18v10M27 23h10" {...line} strokeWidth={3.5}/>
  <rect x="10" y="44" width="44" height="10" rx="5" fill={c.lime} {...ink}/>
 </>,
 logic:<>
  <path d="M10 18h12a5 5 0 0 1 10 0h12v12a5 5 0 0 1 0 10v12H10V40a5 5 0 0 0 0-10Z" fill={c.purple} {...ink}/>
  <path d="M16 24q3-2 6-1" fill="none" stroke={c.paper} strokeWidth="2.5" strokeLinecap="round"/>
  <circle cx="51" cy="12" r="7" fill={c.lime} {...ink}/>
 </>,
 animal:<>
  <path d="M32 33c-8 0-15 7-15 13 0 6 6 9 15 9s15-3 15-9c0-6-7-13-15-13Z" fill={c.orange} {...ink}/>
  <ellipse cx="14" cy="28" rx="5" ry="6.5" fill={c.orange} {...ink} transform="rotate(-20 14 28)"/>
  <ellipse cx="25" cy="17" rx="5" ry="7" fill={c.orange} {...ink} transform="rotate(-8 25 17)"/>
  <ellipse cx="39" cy="17" rx="5" ry="7" fill={c.orange} {...ink} transform="rotate(8 39 17)"/>
  <ellipse cx="50" cy="28" rx="5" ry="6.5" fill={c.orange} {...ink} transform="rotate(20 50 28)"/>
 </>,
 blurPhoto:<>
  <rect x="6" y="12" width="52" height="40" rx="7" fill={c.blue} {...ink}/>
  <path d="M9 49l13-16 9 9 8-8 16 15Z" fill={c.lime} {...ink} strokeWidth={2.5}/>
  <circle cx="45" cy="23" r="5" fill={c.gold} {...ink} strokeWidth={2.5}/>
  <circle cx="20" cy="23" r="8" fill={c.paper} opacity=".55"/>
  <circle cx="33" cy="30" r="6" fill={c.paper} opacity=".4"/>
 </>,
 logo:<>
  <rect x="8" y="8" width="48" height="48" rx="13" fill={c.orange} {...ink}/>
  <circle cx="32" cy="32" r="13" fill={c.paper} {...ink}/>
  <path d="M26 38l6-13 6 13M28.5 33h7" {...line} strokeWidth={2.8}/>
  <path d="M15 17q2-3 6-4" fill="none" stroke={c.paper} strokeWidth="2.5" strokeLinecap="round"/>
 </>,
 angle:<>
  <path d="M8 48a24 24 0 0 1 48 0Z" fill={c.gold} {...ink}/>
  <path d="M15 48a17 17 0 0 1 34 0" {...line} strokeWidth={2}/>
  <path d="M32 48 50 23" {...line} strokeWidth={3.5}/>
  <path d="M41 48a9 9 0 0 0-3.5-7" fill="none" stroke={c.orange} strokeWidth="3.5" strokeLinecap="round"/>
  <circle cx="32" cy="48" r="3.5" fill={c.orange} {...ink} strokeWidth={2.5}/>
 </>,
 reflex:<>
  <path d="M36 5 13 36h15l-5 23 26-33H34l7-21Z" fill={c.lime} {...ink}/>
  <path d="M33 11 24 25" fill="none" stroke={c.paper} strokeWidth="2.5" strokeLinecap="round"/>
 </>,
 color:<>
  <path d="M32 8C14 8 6 20 6 32c0 14 12 24 24 24 6 0 6-6 4-10-2-5 1-8 6-8h8c6 0 10-4 10-10C58 16 46 8 32 8Z" fill={c.paper} {...ink}/>
  <circle cx="18" cy="29" r="4.5" fill={c.orange} {...ink} strokeWidth={2.5}/>
  <circle cx="27" cy="18" r="4.5" fill={c.gold} {...ink} strokeWidth={2.5}/>
  <circle cx="40" cy="17" r="4.5" fill={c.blue} {...ink} strokeWidth={2.5}/>
  <circle cx="49" cy="26" r="4.5" fill={c.lime} {...ink} strokeWidth={2.5}/>
  <circle cx="19" cy="42" r="4.5" fill={c.purple} {...ink} strokeWidth={2.5}/>
 </>,
 memory:<>
  <rect x="7" y="14" width="24" height="32" rx="5" fill={c.purple} {...ink} transform="rotate(-9 19 30)"/>
  <circle cx="19" cy="30" r="5" fill="none" stroke={c.paper} strokeWidth="2.5" transform="rotate(-9 19 30)"/>
  <rect x="33" y="18" width="24" height="32" rx="5" fill={c.paper} {...ink} transform="rotate(8 45 34)"/>
  <circle cx="45" cy="34" r="6.5" fill={c.lime} {...ink} strokeWidth={2.5}/>
 </>,
 math:<>
  <rect x="6" y="6" width="52" height="52" rx="12" fill={c.blue} {...ink}/>
  <path d="M20 14v12M14 20h12M38 20h12M15 39l10 10M25 39l-10 10M38 44h12" fill="none" stroke={c.paper} strokeWidth="3.5" strokeLinecap="round"/>
  <circle cx="44" cy="38.5" r="2" fill={c.paper}/><circle cx="44" cy="49.5" r="2" fill={c.paper}/>
 </>,
};
export function GameMark({game}:{game:Playable['game']}) {
 return <svg viewBox="0 0 64 64" aria-hidden="true">{art[game]}</svg>;
}

export function StarIcon({className}:IconProps){
 return <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
  <path d="M32 8 39.1 24.3 56.7 26 43.4 37.7 47.3 55 32 46 16.7 55 20.6 37.7 7.3 26 24.9 24.3Z" fill="#f3c766" {...ink} strokeWidth={3.5}/>
  <ellipse cx="22" cy="29" rx="3.2" ry="1.6" fill="#fffaf0" transform="rotate(-10 22 29)"/>
  <circle cx="23" cy="40" r="2.2" fill="#f7a48f"/><circle cx="41" cy="40" r="2.2" fill="#f7a48f"/>
  <ellipse cx="27" cy="35" rx="2" ry="3" fill="currentColor"/><ellipse cx="37" cy="35" rx="2" ry="3" fill="currentColor"/>
  <path d="M28.5 40.5q3.5 3 7 0" fill="none" {...ink} strokeWidth={2.5}/>
 </svg>;
}

export function CrownIcon({className}:IconProps){
 return <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
  <path d="M10 22 21 35 32 15 43 35 54 22 51 45H13Z" fill="#f3c766" {...ink}/>
  <path d="M17 31l3 8" fill="none" stroke="#fff6df" strokeWidth="2.5" strokeLinecap="round"/>
  <rect x="11" y="43" width="42" height="11" rx="3.5" fill="#e9a93b" {...ink}/>
  <circle cx="22" cy="48.5" r="2.6" fill="#4a7fe0" {...ink} strokeWidth={2}/>
  <circle cx="32" cy="48.5" r="2.6" fill="#f0563a" {...ink} strokeWidth={2}/>
  <circle cx="42" cy="48.5" r="2.6" fill="#4a7fe0" {...ink} strokeWidth={2}/>
  <circle cx="10" cy="20" r="4" fill="#fffaf0" {...ink}/>
  <circle cx="32" cy="13" r="4.5" fill="#fffaf0" {...ink}/>
  <circle cx="54" cy="20" r="4" fill="#fffaf0" {...ink}/>
 </svg>;
}

export function PoopIcon({className}:IconProps){
 return <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
  <path d="M28 18q2-9 9-11-1 6 3 11z" fill="#a8663f" {...ink}/>
  <rect x="20" y="17" width="24" height="13" rx="6.5" fill="#a8663f" {...ink}/>
  <rect x="13" y="28" width="38" height="14" rx="7" fill="#a8663f" {...ink}/>
  <rect x="7" y="40" width="50" height="16" rx="8" fill="#a8663f" {...ink}/>
  <path d="M24 21h6M18 32h9" fill="none" stroke="#d39a6c" strokeWidth="2.5" strokeLinecap="round"/>
  <circle cx="24" cy="47" r="4.5" fill="#fff" {...ink} strokeWidth={2.5}/><circle cx="40" cy="47" r="4.5" fill="#fff" {...ink} strokeWidth={2.5}/>
  <circle cx="25" cy="48" r="2" fill="currentColor"/><circle cx="41" cy="48" r="2" fill="currentColor"/>
  <path d="M28 52.5q4 2.5 8 0" fill="none" {...ink} strokeWidth={2.5}/>
 </svg>;
}

export function PlayerBadge({badge}:{badge:'👑'|'💩'}){
 const label=badge==='👑'?'En tête':'Dernier';
 return <span className="player-badge" role="img" aria-label={label} title={label}>{badge==='👑'?<CrownIcon/>:<PoopIcon/>}</span>;
}
