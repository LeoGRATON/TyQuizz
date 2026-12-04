function key(value:string){
 return value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu,'')
  .replace(/œ/g,'oe').replace(/^(?:le |la |les |l['’])/,'').replace(/[\s'’.-]+/g,'');
}

// Distance d’édition avec transposition de deux lettres voisines.
export function matchesText(input:string,answer:string){
 if (/\d/.test(input+answer))return input.trim().toLowerCase()===answer.trim().toLowerCase();
 const a=key(input.trim()),b=key(answer.trim());
 if(a===b)return true;
 const limit=b.length>=9?2:b.length>=5?1:0;
 if(!limit||Math.abs(a.length-b.length)>limit||/\d/.test(a+b))return false;
 let previous=Array.from({length:b.length+1},(_,i)=>i),older=previous;
 for(let i=1;i<=a.length;i++){
  const row=[i];
  for(let j=1;j<=b.length;j++){
   row[j]=Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+Number(a[i-1]!==b[j-1]));
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],older[j-2]+1);
  }
  older=previous;previous=row;
 }
 return previous[b.length]<=limit;
}
