import assert from 'node:assert/strict'
import { classifyTrip } from '../src/utils/smartCategory.js'
const cats=['Food','Transport','Anime','Groceries','Other','Kendaraan','Shopping','Entertainment','Utilities','My Hobby']
const cases=[['besnin','Transport'],['pertaliet','Transport'],['bengkl','Transport'],['cosply','Anime'],['rental cosply','Anime'],['nasgorr','Food'],['gacoan','Food'],['mixue','Food'],['shell','Transport'],['pertamina','Transport'],['tehnik','Other'],['random xyz','Other'],['zebra','Other']]
for(const [trip,category] of cases)assert.equal(classifyTrip(trip,cats).category,category,trip)
assert.equal(classifyTrip('warung zafira',cats,{'warung zafiraa':'Food'}).category,'Food')
assert.equal(classifyTrip('studio zafira',cats,{'studio zafiraa':'My Hobby'}).category,'My Hobby')
assert.equal(classifyTrip('terminal zafira',cats,{'terminal zafiraa':'Transport'}).category,'Transport')
assert.equal(classifyTrip('cosply',['Food','Other']).kind,'missing')
assert.equal(classifyTrip('cosply',['Entertainment','Other']).category,'Entertainment')
assert.equal(classifyTrip('warung zafira',cats,{'warung zafiraa':'Removed Category'}).category,'Other')
assert.equal(classifyTrip('besnin',cats).kind,'model')
assert.equal(classifyTrip('bensin',cats).kind,'match')
console.log(`${cases.length+8} local ML tests passed`)
