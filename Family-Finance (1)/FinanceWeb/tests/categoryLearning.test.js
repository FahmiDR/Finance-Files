import assert from 'node:assert/strict'
import {loadCorrections,rememberCorrection} from '../src/utils/categoryLearning.js'
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
assert.deepEqual(loadCorrections('A'),{})
assert.equal(rememberCorrection('A',' Toko XQZ ','Anime')['toko xqz'],'Anime')
assert.equal(loadCorrections('A')['toko xqz'],'Anime')
assert.deepEqual(loadCorrections('B'),{})
rememberCorrection('A','Toko XQZ','Food')
assert.equal(loadCorrections('A')['toko xqz'],'Food')
console.log('5 correction storage checks passed')
