import assert from 'node:assert/strict'
import { classifyTrip } from '../src/utils/smartCategory.js'
import { teachExamples, loadCorrections, rememberCorrection, parseExamples } from '../src/utils/categoryLearning.js'
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
const cats=['Food','Transport','Anime','Other','Health','Shopping','Cats Expense','Camera Gear']
let checks=0
const eq=(actual,expected)=>{assert.deepEqual(actual,expected);checks++}
for(const name of ['Cat food','Cat toys','Makanan kucing','Whiskas','Royal Canin','Cat litter','Pasir kucing','Obat kucing','Vaksin kucing','Grooming kucing','Beli cat food 2kg','Kandang kucing','Cat treats','Me-O'])eq(classifyTrip(name,cats).category,'Cats Expense')
eq(classifyTrip('mie ayam',cats).category,'Food')
eq(classifyTrip('cat food',['Food','Other']).category,'Food')
eq(classifyTrip('cat toys',['Food','Other']).category,'Other')
eq(classifyTrip('Whiskas',['Other','Pets']).category,'Pets')
eq(parseExamples(' Cat food, cat toys\n CAT FOOD; Whiskas '),['cat food','cat toys','whiskas'])
eq(teachExamples('A','Lensa Sony, Filter ND, Baju kamera','Camera Gear'),3)
eq(classifyTrip('Lensa Sony',cats,loadCorrections('A')).category,'Camera Gear')
eq(classifyTrip('Beli Lensa Sony 50mm',cats,loadCorrections('A')).category,'Camera Gear')
eq(classifyTrip('Filter NDD',cats,loadCorrections('A')).category,'Camera Gear')
eq(classifyTrip('Beli baju kamera',cats,loadCorrections('A')).category,'Camera Gear')
eq(classifyTrip('Lensa Sony',cats,loadCorrections('B')).category,'Other')
eq(classifyTrip('Lensa Sony',['Food','Other'],loadCorrections('A')).category,'Other')
rememberCorrection('A','Whiskas','Shopping')
eq(classifyTrip('Whiskas',cats,loadCorrections('A')).category,'Shopping')
rememberCorrection('A','Whiskas','Cats Expense')
eq(classifyTrip('Whiskas',cats,loadCorrections('A')).category,'Cats Expense')
eq(teachExamples('A','Klinik Oren','Cats Expense'),1)
eq(classifyTrip('Klinik Oren',cats,loadCorrections('A')).category,'Cats Expense')
eq(classifyTrip('Klinik Oren',cats,loadCorrections('B')).category,'Health')
console.log(`${checks} custom category and training checks passed`)
