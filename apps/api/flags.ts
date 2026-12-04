import countries from 'flag-icons/country.json';
import type {Playable} from '../../packages/shared/quiz';

const names=new Intl.DisplayNames('fr',{type:'region'});
const aliases:Record<string,string[]>={
 us:['USA','États-Unis d’Amérique'],gb:['UK','Grande-Bretagne'],ae:['EAU'],
 kr:['Corée du Sud'],kp:['Corée du Nord'],cd:['RDC','République démocratique du Congo'],
 cg:['Congo-Brazzaville','République du Congo'],cz:['République tchèque'],mm:['Birmanie'],
 sz:['Swaziland'],va:['Vatican'],ci:["Côte d’Ivoire"],tw:['Taïwan']
};
export const flagQuestions:Playable[]=countries.filter(c=>c.iso||c.code==='xk').map(c=>({
 id:'flag-'+c.code,game:'flag',difficulty:2,code:c.code,
 answer:names.of(c.code.toUpperCase())!,aliases:[c.name,...(aliases[c.code]??[])]
}));
