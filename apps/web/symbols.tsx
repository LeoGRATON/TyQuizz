import type {Playable} from '../../packages/shared/quiz';

const spark = 'M0 -12 Q2 -2 12 0 Q2 2 0 12 Q-2 2 -12 0 Q-2 -2 0 -12Z';

export function Trophy() {
  return <svg className="trophy" viewBox="0 0 300 240" aria-hidden="true">
    <g transform="rotate(8 150 120)" stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
      <path d="M92 57H62v16q0 40 48 44m98-60h30v16q0 40-48 44" fill="none"/>
      <path d="M90 45h120q-4 86-52 96v28q0 12 20 16l9 12h-74l9-12q20-4 20-16v-28Q94 131 90 45Z" fill="currentColor"/>
      <path d="M110 202h81l6 13h-93Z" fill="var(--pink)"/>
      <path d={spark} transform="translate(150 90) scale(2)" fill="var(--cream)" stroke="none"/>
    </g>
    <g fill="var(--pink)" stroke="currentColor" strokeWidth="1.5"><path d={spark} transform="translate(52 146) scale(1.45)"/><path d={spark} transform="translate(232 26) scale(.9)"/><path d={spark} transform="translate(246 154)"/></g>
  </svg>
}

const marks: Record<Playable['game'],string> = {
 flag:'M14 55V10q9-6 18 0t20 0v23q-10 6-20 0t-18 0',
 map:'M32 54S15 35 15 23a17 17 0 1 1 34 0c0 12-17 31-17 31z M26 23a6 6 0 1 0 12 0 6 6 0 1 0-12 0',
 worldCapital:'M32 7a25 25 0 1 0 0 50 25 25 0 1 0 0-50 M7 32h50 M32 7q-17 25 0 50M32 7q17 25 0 50M44 21a4 4 0 1 0 0 8 4 4 0 1 0 0-8',
 petitBac:'M12 12h40v40H12z M12 24h40 M12 38h40 M29 12v40',
 definition:'M12 51 27 13l15 38 M18 36h18 M44 20h12m-12 9h12',
 trueFalse:'M8 30l8 9 16-21 M39 24l16 16m0-16L39 40',
 moreOrLess:'M10 26h20m-10-10v20m17 5h17',
 general:'M8 14q13-4 24 4 11-8 24-4v34q-13-4-24 3-11-7-24-3z M32 18v32',
 ranking:'M6 48V32h17v16m0 0V16h18v32m0 0V38h16v10H6',
 whoAmI:'M20 21a12 12 0 1 1 24 0 12 12 0 1 1-24 0 M10 53q1-16 22-16t22 16z',
 rebus:'M6 20h20v20H6z M38 20h20v20H38z M32 26v8m-4-4h8 M10 50h44',
 logic:'M10 15h15v15H10z M39 15l12 15H27z M18 46h28',
 animal:'M18 45q-9-6-4-14 3-5 8-1 6-7 12 0 5-4 8 1 5 8-4 14z M15 18h1m11-6h1m13 1h1m10 7h1',
 blurPhoto:'M9 12h46v39H9z M14 41l12-12 8 8 8-14 9 18',
 logo:'M12 14h40v36H12z M23 29h18m-9-9v18',
 angle:'M12 51h40 M12 51V11 M12 51l33-30 M19 43q12-1 17-11',
 reflex:'M32 6v26l13-10 M32 32l-9 24',
 color:'M32 8a24 24 0 1 0 24 24q0-5-8-5h-8q-8 0-5-8 3-11-3-11z',
 memory:'M12 14h40v36H12z M20 23h2m12 0h2m8 7h2M20 39h2m12 0h2',
 math:'M10 19h20m-10-10v20 M37 14h18m-18 17h18 M37 43h18m-18 10h18'
};
export function GameMark({game}:{game:Playable['game']}) {
 return <svg viewBox="0 0 64 64" aria-hidden="true"><path d={marks[game]} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/></svg>
}
