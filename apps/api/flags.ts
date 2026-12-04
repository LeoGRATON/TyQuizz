import countries from 'flag-icons/country.json';
import type {Playable} from '../../packages/shared/quiz';

const names=new Intl.DisplayNames('fr',{type:'region'});
const aliases:Record<string,string[]>={
 us:['USA','États-Unis d’Amérique'],gb:['UK','Grande-Bretagne'],ae:['EAU'],
 kr:['Corée du Sud'],kp:['Corée du Nord'],cd:['RDC','République démocratique du Congo'],
 cg:['Congo-Brazzaville','République du Congo'],cz:['République tchèque'],mm:['Birmanie'],
 sz:['Swaziland'],va:['Vatican'],ci:["Côte d’Ivoire"]
};
// flag-icons mélange États et territoires (Guadeloupe, Groenland, Hong Kong…) : on ne garde que les pays.
// 193 États membres de l'ONU, par continent.
const unMembers=[
 'dz','ao','bj','bw','bf','bi','cv','cm','cf','td','km','cg','cd','ci','dj','eg','gq','er','sz','et','ga','gm','gh','gn','gw','ke','ls','lr','ly','mg','mw','ml','mr','mu','ma','mz','na','ne','ng','rw','st','sn','sc','sl','so','za','ss','sd','tz','tg','tn','ug','zm','zw',
 'ag','ar','bs','bb','bz','bo','br','ca','cl','co','cr','cu','dm','do','ec','sv','gd','gt','gy','ht','hn','jm','mx','ni','pa','py','pe','kn','lc','vc','sr','tt','us','uy','ve',
 'af','am','az','bh','bd','bt','bn','kh','cn','cy','ge','in','id','ir','iq','il','jp','jo','kz','kw','kg','la','lb','my','mv','mn','mm','np','kp','om','pk','ph','qa','kr','sa','sg','lk','sy','tj','th','tl','tr','tm','ae','uz','vn','ye',
 'al','ad','at','by','be','ba','bg','hr','cz','dk','ee','fi','fr','de','gr','hu','is','ie','it','lv','li','lt','lu','mt','md','mc','me','nl','mk','no','pl','pt','ro','ru','sm','rs','sk','si','es','se','ch','ua','gb',
 'au','fj','ki','mh','fm','nr','nz','pw','pg','ws','sb','to','tv','vu'
];
// États observateurs de l'ONU : 193 + 2 = les 195 pays habituellement comptés.
const observers=['va','ps'];
const sovereign=new Set([...unMembers,...observers]);
export const flagQuestions:Playable[]=countries.filter(c=>sovereign.has(c.code)).map(c=>({
 id:'flag-'+c.code,game:'flag',difficulty:2,code:c.code,
 answer:names.of(c.code.toUpperCase())!,aliases:[c.name,...(aliases[c.code]??[])]
}));
