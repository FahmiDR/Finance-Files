import assert from 'node:assert/strict'
import { classifyTrip } from '../src/utils/smartCategory.js'
const categories=['Food','Transport','Anime','Kendaraan','Groceries','Entertainment','Health','Utilities','Shopping','Other']
const cases={'bensin':'Transport','ISI PERTAMAX':'Transport','ganti oli':'Transport','parkir motor':'Transport','Rental Cosplay':'Anime','cosplay':'Anime','sewa kostum cosplay':'Anime','Comifuro':'Anime','mie ayam':'Food','MIE AYAM':'Food','nasgor':'Food','nasi goreng':'Food','bakso':'Food','es teh':'Food','GoFood':'Food','indomaret':'Groceries','obat':'Health','token listrik':'Utilities','bioskop':'Entertainment','baju':'Shopping','abcxyz':'Other'}
for (const [name, category] of Object.entries(cases)) assert.equal(classifyTrip(name,categories).category,category,name)
assert.equal(classifyTrip('bensin',['Transport','Other']).category,'Transport')
assert.equal(classifyTrip('nasgor',['Makanan & Minuman','Other']).category,'Makanan & Minuman')
assert.equal(classifyTrip('rental cosplay',['Entertainment','Other']).category,'Entertainment')
assert.equal(classifyTrip('rental cosplay',['Food','Other']).kind,'missing')
assert.equal(classifyTrip('unknown',['Food']).category,'')
assert.equal(classifyTrip('unknown',['Food','Other'],{unknown:'Food'}).kind,'learned')
assert.equal(classifyTrip('unknown',['Other'],{unknown:'Food'}).category,'Other')
assert.equal(classifyTrip('tehnik',['Food','Other']).category,'Other')
assert.equal(classifyTrip('',categories).category,'')
console.log(`${Object.keys(cases).length+9} category tests passed`)
