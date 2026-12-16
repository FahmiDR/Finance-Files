// Supervised nearest-neighbour text classifier using character n-gram features.
// Runs entirely on-device, with no dependencies, remote model or network requests.
const grams = text => {
  const padded = `^${text}$`, out = new Map()
  for (const n of [2,3]) for (let i=0;i<=padded.length-n;i++) {
    const key=padded.slice(i,i+n); out.set(key,(out.get(key)||0)+1)
  }
  return out
}
const norm = v => Math.sqrt([...v.values()].reduce((s,x)=>s+x*x,0))
const cosine = (a,b) => {
  const d=norm(a)*norm(b); if(!d)return 0
  let s=0; for(const [k,v] of a)s+=v*(b.get(k)||0)
  return s/d
}
// Damerau-Levenshtein: handle ordinary typos and adjacent transpositions.
function distance(a,b){
  const d=Array.from({length:a.length+1},(_,i)=>[i]); d[0]=Array.from({length:b.length+1},(_,i)=>i)
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]?1:0))
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)
  }
  return d[a.length][b.length]
}
const features = text => ({text, vector:grams(text)})
function score(a,b){
  if(a.text===b.text)return 1
  if(Math.min(a.text.length,b.text.length)<4)return 0
  const max=Math.max(a.text.length,b.text.length), min=Math.min(a.text.length,b.text.length)
  if(min/max<.60)return 0
  const edit=distance(a.text,b.text)
  const similarity=cosine(a.vector,b.vector)
  // A one-character typo in a long-enough word is a strong signal.
  if(edit===1&&min>=4)return Math.max(.83,similarity)
  return .60*similarity+.40*(1-edit/max)
}
export function trainLocalModel(samples, normalize){
  return samples.map(s=>({label:s.label,...features(normalize(s.text))})).filter(s=>s.text.length>=4)
}
export function predictLocalCategory(text, model, userSamples=[]){
  if(!text||text.length<4)return null
  // Full input and contiguous phrases, so typos in longer trip names can match.
  const tokens=text.split(' ').slice(0,25), phrases=new Set([text.slice(0,200)])
  for(let i=0;i<tokens.length;i++)for(let n=1;n<=4&&i+n<=tokens.length;n++){
    const phrase=tokens.slice(i,i+n).join(' '); if(phrase.length>=4)phrases.add(phrase)
  }
  const inputs=[...phrases].map(features), best=new Map()
  for(const sample of [...model,...userSamples]){
    let highest=0
    for(const input of inputs)highest=Math.max(highest,score(input,sample))
    if(highest>(best.get(sample.label)||0))best.set(sample.label,highest)
  }
  const ranked=[...best].sort((a,b)=>b[1]-a[1]), first=ranked[0], second=ranked[1]
  if(!first||first[1]<.75||(second&&first[1]-second[1]<.10))return null
  return {label:first[0],similarity:first[1]}
}
