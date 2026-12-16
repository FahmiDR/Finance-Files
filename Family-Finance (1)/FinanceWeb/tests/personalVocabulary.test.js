import assert from 'node:assert/strict'
import { classifyTrip } from '../src/utils/smartCategory.js'
const categories=['Food','Transport','Kendaraan','Anime','Groceries','Entertainment','Health','Utilities','Shopping','Other']
const examples={
  Food:['Nasgor','Nasi Goreng','Nasgor mas nopal','Gacoan','Mie ayam','Mixue','Momoyo','Es tea','es teh','MIE GACOAN','Es Teh Jumbo','Nasi Padang','Ayam Geprek','Bakso','Seblak','Pecel Lele','Kopi Kenangan','Chatime','Es Teler','Warteg','Grab Food','Go Food','GrabFood','Gojek GoFood','Grab beli mie ayam','momoyoo','nasgorr'],
  Transport:['Bensin','Pertamax','Pertalite','Bis','Gojek','Grab','Ojek','Grab Car','Gocar','kereta','Bus','Tiket kereta','KRL','MRT','LRT','Trans Semarang','TransJakarta','ojol','GoRide','GrabBike','taksi','Parkir','Ganti Oli','Pertamina','Dexlite','Bengkel motor','besnin','pertaliet'],
  Anime:['Rental baju cosplay','Rental cosplay','Sewa Prop cos','sewa prop cosplay','prop cosplay','prop cos','sewa baju cos','rental kostum cosplay','sewa wig cosplay','rental wig','cosplay photoshoot','cosplay commission','cosplay accessories','beli sepatu cosplay','tiket event anime','Comifuro','cosply'],
  Other:['Zebra','Random xyz','Studio Zafiraa','Toko XQZ','ABC 123']
}
let count=0
for(const [category,names] of Object.entries(examples))for(const name of names){assert.equal(classifyTrip(name,categories).category,category,name);count++}
const check=(actual,expected)=>{assert.equal(actual,expected);count++}
check(classifyTrip('bensin',['Kendaraan','Other']).category,'Kendaraan')
check(classifyTrip('bensin',categories).label,'Transport')
check(classifyTrip('Zebra',['Shopping','Food']).category,'')
check(classifyTrip('Studio Zafiraa',categories,{'studio zafiraa':'Anime'}).category,'Anime')
check(classifyTrip('Studio Zafira',categories,{'studio zafiraa':'Anime'}).category,'Anime')
check(classifyTrip('Bensin',categories,{bensin:'Food'}).category,'Food')
check(classifyTrip('Toko XQZ',categories,{'toko xqz':'Kendaraan'}).category,'Transport')
check(classifyTrip('Toko XQZ',['Transport','Other'],{'toko xqz':'Kendaraan'}).category,'Transport')
check(classifyTrip('Toko XQZ',['Kendaraan','Other'],{'toko xqz':'Transport'}).category,'Kendaraan')
console.log(`${count} personal vocabulary and correction tests passed`)
