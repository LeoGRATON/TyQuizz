import {readFileSync,writeFileSync} from 'node:fs';

// Les formes viennent des SVG de Simple Icons, conservés dans assets/logo-sources.
// Chaque énigme masque une portion du tracé d'origine sans redessiner le logo.
const puzzles=[
 {slug:'nike',ink:'#111b32',gap:{x:9,y:7,width:5,height:10}},
 {slug:'mcdonalds',ink:'#f5c52a',gap:{x:13,y:0,width:8,height:9}},
 {slug:'cocacola',ink:'#e32026',gap:{x:8,y:7,width:5,height:11}},
];

for(const {slug,ink,gap} of puzzles){
 const original=readFileSync(`assets/logo-sources/${slug}.svg`,'utf8');
 const path=original.match(/<path d="([^"]+)"/)?.[1];
 if(!path)throw Error(`Tracé SVG absent : ${slug}`);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img" aria-label="Logo incomplet">
  <clipPath id="visible"><rect x="0" y="0" width="24" height="${gap.y}"/><rect x="0" y="${gap.y+gap.height}" width="24" height="${24-gap.y-gap.height}"/><rect x="0" y="${gap.y}" width="${gap.x}" height="${gap.height}"/><rect x="${gap.x+gap.width}" y="${gap.y}" width="${24-gap.x-gap.width}" height="${gap.height}"/></clipPath>
  <path d="${path}" fill="${ink}" clip-path="url(#visible)"/>
</svg>\n`;
 writeFileSync(`public/games/logo-${slug}.svg`,svg);
}
