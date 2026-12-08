// Outils partagés par les scripts qui récupèrent des images sur Wikipédia / Wikimedia Commons.
const AGENT={'User-Agent':'quiz-image-fetcher/1.0 (usage personnel)'};
export const slug=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
/** Pause entre deux appels : Wikipédia limite le débit des requêtes. */
export const WIKI_PAUSE=1500;

export async function download(url){
 for(let attempt=0;;attempt++){
  const response=await fetch(url,{headers:AGENT});
  if(response.ok)return Buffer.from(await response.arrayBuffer());
  if(attempt<5&&(response.status===429||response.status>=500)){await sleep(1000*Number(response.headers.get('retry-after')||5*(attempt+1)));continue}
  throw Error(`${response.status} sur ${url}`);
 }
}
/** Image principale d'un article (`en:Titre` ou `fr:Titre`), y compris non libre : usage privé entre amis. */
export async function wikiImage(ref){
 const [lang,...rest]=ref.split(':'),title=rest.join(':');
 const api=`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=800&pilicense=any&titles=${encodeURIComponent(title)}`;
 const data=JSON.parse((await download(api)).toString());
 const page=Object.values(data.query?.pages??{})[0];
 if(!page?.thumbnail?.source)throw Error(`pas d'image principale pour ${ref}`);
 return download(page.thumbnail.source);
}
