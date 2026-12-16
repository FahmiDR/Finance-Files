import { normalize } from './smartCategory.js'
const storageKey = member => `financeweb:fis-categories:v1:${member || 'local'}`
export function loadCorrections(member) {
  try {
    const value=JSON.parse(localStorage.getItem(storageKey(member))||'{}')
    return value && typeof value==='object' && !Array.isArray(value) ? value : {}
  } catch { return {} }
}
export function rememberCorrection(member, name, category, previous = {}) {
  const updated={...previous,...loadCorrections(member),[normalize(name)]:category}
  try { localStorage.setItem(storageKey(member),JSON.stringify(updated)) } catch {}
  return updated
}

// Teach multiple examples without creating a financial transaction.
export function parseExamples(value) {
  return [...new Set(String(value??'').split(/[,;\n]+/).map(normalize).filter(x=>x.length>=2&&x.length<=200))].slice(0,100)
}
export function teachExamples(member, value, category) {
  const examples=parseExamples(value)
  const updated={...loadCorrections(member),...Object.fromEntries(examples.map(x=>[x,category]))}
  // Propagate storage errors so the training screen cannot report false success.
  localStorage.setItem(storageKey(member),JSON.stringify(updated))
  return examples.length
}
