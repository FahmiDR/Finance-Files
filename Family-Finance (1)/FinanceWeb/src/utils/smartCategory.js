// Hybrid local classifier: deterministic phrase rules plus supervised text similarity.
import { trainLocalModel, predictLocalCategory } from './localCategoryModel.js' 
export const normalize = value => String(value ?? '').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const contains = (text, phrase) => ` ${text} `.includes(` ${normalize(phrase)} `)
const groups = [
  {label:'Anime', aliases:['Anime','Cosplay','Anime & Cosplay','Anime Cosplay','Wibu','Hobi Anime','Hobby Anime','Anime / Manga'], fallback:['Entertainment','Hiburan','Hobi','Hobby'], words:['rental baju cosplay','rental kostum cosplay','sewa baju cosplay','sewa kostum cosplay','sewa prop cos','sewa prop cosplay','prop cosplay','prop cos','cosplay prop','cosplay props','rental prop cosplay','rental prop cos','rental cos','sewa cos','sewa baju cos','rental baju cos','sewa wig cosplay','rental wig cosplay','rental wig','sewa wig','cosplay rental','cosplay commission','cosplay photoshoot','cosplay event','cosplay aksesoris','aksesoris cosplay','sepatu cosplay','jasa cosplay','tiket event anime','japan festival','rental cosplay','sewa cosplay','cosplay','cosplayer','wig cosplay','kostum cosplay','coscom','coswalk','comifuro','anime','manga','nendoroid','figma figure','anime figure','doujin','wibu','wotagei','gundam','gunpla','merch anime']},
  {label:'Transport', aliases:['Transport','Kendaraan','Transportation','Transportasi','Vehicle','Otomotif','Bensin','Fuel'], words:['bis','bus','grab','grab car','grab bike','go ride','goride','ojol','ojek online','taksi','taxi','bluebird','kereta api','tiket kereta','krl','mrt','lrt','brt','trans semarang','transjakarta','tiket bis','tiket bus','shuttle bus','angkot','travel shuttle','pertamina','shell','dexlite','bengkel motor','bengkel mobil','bensin','pertalite','pertamax','pertamax turbo','solar','bbm','spbu','isi bensin','isi angin','tambal ban','ganti oli','servis motor','service motor','servis mobil','service mobil','cuci motor','cuci mobil','parkir','tol','e toll','grabcar','go car','gocar','gojek','ojek','grab bike','grabbike','kereta','tiket bus','bengkel','oli','ban motor','pajak motor','pajak mobil']},
  {label:'Food', aliases:['Food','Makanan','Food & Drinks','Food and Drinks','Food & Beverage','Food and Beverage','Makanan & Minuman','Makanan dan Minuman','Kuliner','F&B','FNB','Eat & Drink','Dining'], words:['nasgor mas nopal','gacoan','mie gacoan','mixue','momoyo','es tea','ice tea','iced tea','estea','teh jumbo','es teh jumbo','teh poci','grab food','go food','shopee food','mie pedas','mie rebus','mie goreng','ayam penyet','ayam kremes','ayam bakar','warteg','hokben','richeese','kopi kenangan','janji jiwa','es teler','es campur','nasi kuning','nasi rames','nasi campur','nasi uduk','nasi kucing','nasi tempong','kwetiau','pecel lele','ikan bakar','tahu campur','rice bowl','chicken rice','sarapan pagi','bubur ayam','ayam gepuk','pentol','cilok','sempol','sosis bakar','lumpia','mochi','pop ice','chatime','kopi susu','es kopi','cappuccino','capcin','roti bakar','pisang goreng','mie ayam','mi ayam','mieayam','miayam','nasi goreng','nasgor','nasi padang','nasi uduk','nasi pecel','ayam geprek','ayam goreng','sate','bakso','seblak','soto','pecel','rawon','martabak','gorengan','makan','makanan','sarapan','makan siang','makan malam','jajan','snack','kopi','es teh','esteh','es jeruk','minuman','boba','matcha','cafe','kafe','restoran','restaurant','warung makan','mcd','mcdonalds','kfc','pizza','burger','ramen','udon','sushi','dimsum','takoyaki','gofood','grabfood','shopeefood','food','kuliner','mie','mi','nasi','roti','donat','teh','es krim','jus','steak','gelato','bubur','ketoprak','gado gado','pempek','cilok','batagor','siomay','kebab','sop','tahu tek','nasi rames']},
  {label:'Groceries', aliases:['Groceries','Sembako','Belanja Harian','Bahan Makanan','Kebutuhan Dapur','Supermarket','Belanja Bulanan'], fallback:['Shopping','Belanja'], words:['belanja bulanan','belanja dapur','bahan makanan','sembako','beras','minyak goreng','gula pasir','telur','sayur','buah','daging','susu','indomaret','alfamart','alfamidi','supermarket','pasar','tepung','bumbu dapur']},
  {label:'Health', aliases:['Health','Kesehatan','Medis','Medical'], words:['obat','apotek','dokter','klinik','rumah sakit','puskesmas','vitamin','periksa gigi','medical checkup','bpjs kesehatan']},
  {label:'Utilities', aliases:['Utilities','Tagihan','Utilitas','Bills','Listrik & Air','Listrik','Kebutuhan Rumah'], words:['token listrik','listrik','pln','pdam','wifi','internet','indihome','pulsa','paket data','kuota','gas elpiji','lpg','tagihan']},
  {label:'Entertainment', aliases:['Entertainment','Hiburan','Hobi','Hobby','Rekreasi'], words:['bioskop','cinema','xxi','cgv','netflix','spotify','steam','game','gaming','konser','karaoke','tiket konser','liburan','wisata','top up game','mobile legends','valorant']},
  {label:'Shopping', aliases:['Shopping','Belanja','Fashion','Pakaian'], words:['baju','kaos','celana','sepatu','sandal','jaket','tas','parfum','skincare','kosmetik','shopee','tokopedia','lazada','aksesori','aksesoris','pakaian']},
  {label:'Education', aliases:['Education','Pendidikan','Sekolah','Kuliah'], words:['spp','uang sekolah','uang kuliah','buku pelajaran','les','kursus','alat tulis']},
  {label:'Savings', aliases:['Savings','Tabungan','Investasi'], words:['tabungan','menabung','investasi','reksadana']},
]
// Additional labeled examples expand the model beyond the explicit keyword rules.
const examples = {
  Anime: ['akihabara merchandise','anime convention','sewa wig','cosplay props','cosplay commission','kostum jejepangan','cosplay event','anime merch','maid costume','cosplay photoshoot','cosplay accessories','cosplay wig'],
  Transport: ['shell','v power','vivo fuel','isi tangki','fuel station','gasoline','tambal ban tubeless','beli sparepart motor','perawatan mobil','ganti kampas rem','beli aki','cuci kendaraan','pertamina','dexlite','isi pertamina'],
  Food: ['nasi kucing','ayam penyet','ayam kremes','nasi uduk','mie gacoan','gacoan','nasi jinggo','warung tegal','warteg','nasi kuning','es campur','es teler','mie aceh','kwetiau','chicken rice','food court','breakfast','lunch','dinner','rice bowl','mixue','hokben','richeese','sego pecel','tahu campur','ayam bakar','nasi tempong','ikan bakar','kopi kenangan'],
  Groceries: ['minimarket','belanja kebutuhan harian','bahan masak','sayuran segar','buah segar','susu segar','susu formula','superindo','hypermart','belanja mingguan','grocery store'],
  Health: ['checkup','konsultasi medis','obat flu','obat batuk','cek kesehatan','biaya dokter','healthcare'],
  Utilities: ['tagihan air','bayar internet','bayar listrik','paket internet','isi pulsa','telepon rumah','electricity bill'],
  Entertainment: ['tiket film','nonton film','playstation','game voucher','taman rekreasi','tiket museum'],
  Shopping: ['pakaian baru','toko fashion','beli kemeja','beli sandal','peralatan rumah','aksesoris hp'],
  Education: ['biaya pendidikan','uang semester','seragam sekolah','buku sekolah','biaya kursus'],
  Savings: ['dana darurat','setoran tabungan','deposito bank'],
}
const baseModel = trainLocalModel(groups.flatMap(g=>[...g.words,...(examples[g.label]||[])].map(text=>({text,label:g.label}))),normalize)
const findAlias = (names, aliases) => aliases.map(alias=>names.find(name=>normalize(name)===normalize(alias))).find(Boolean)
export function classifyTrip(name, categories = [], learned = {}) {
  const text = normalize(name)
  const names = categories.filter(c=>typeof c==='string'&&c.trim())
  const defaultCategory = findAlias(names,['Other','Lainnya','Lain lain','Others','Miscellaneous','Uncategorized']) || ''
  // Carry old Transport corrections forward after the category rename.
  const resolveLearned = category => typeof category === 'string' && ['kendaraan','transport'].includes(normalize(category)) ? findAlias(names,['Transport','Kendaraan']) : category
  const remembered = Object.hasOwn(learned,text) ? resolveLearned(learned[text]) : null
  if(text && names.includes(remembered)) return {category:remembered,kind:'learned',label:remembered}
  if(!text) return {category:'',kind:'empty'}
  // Explicitly taught phrases outrank generic rules (e.g. cat food vs Food).
  const taught = Object.entries(learned).map(([phrase,category])=>({phrase:normalize(phrase),category:resolveLearned(category)}))
    .filter(x=>x.phrase.length>=4&&names.includes(x.category)&&x.category!==defaultCategory&&contains(text,x.phrase))
    .sort((a,b)=>b.phrase.length-a.phrase.length)
  if(taught.length && !taught.some(x=>x.phrase.length===taught[0].phrase.length&&x.category!==taught[0].category))
    return {category:taught[0].category,kind:'learned',label:taught[0].category}
  // Optional built-in pet vocabulary activates only when an appropriate category exists.
  const cats = findAlias(names,['Cats Expense','Cat Expense','Cats Expenses','Cat Expenses','Cats','Cat','Kucing','Pengeluaran Kucing','Biaya Kucing'])
  const pets = cats || findAlias(names,['Pets','Pet','Pet Expense','Pet Expenses','Hewan Peliharaan'])
  const catWords = ['cat food','cat foods','cat toy','cat toys','cat litter','cat treats','cat shampoo','cat bed','cat cage','cat vet','cat grooming','cat vaccination','cat vaccine','kitten food','makanan kucing','pakan kucing','mainan kucing','pasir kucing','pasir bentonit','vitamin kucing','obat kucing','vaksin kucing','kandang kucing','grooming kucing','dokter kucing','whiskas','me o','meo','royal canin','friskies','bolt cat food','wet food kucing','dry food kucing','snack kucing','steril kucing']
  if(pets && catWords.some(w=>contains(text,w)))return {category:pets,kind:'match',label:pets}
  // Exact custom category name is a strong signal; otherwise score keyword matches.
  const exact = names.find(c=>normalize(c)===text)
  if(exact) return {category:exact,kind:'match',label:exact}
  const hits = groups.map((g,index)=>{
    const matched = g.words.filter(w=>contains(text,w))
    const score = matched.reduce((max,w)=>Math.max(max,normalize(w).split(' ').length*10+Math.min(normalize(w).length,9)),0)
    return {g,index,score:score+Math.min(matched.length,4)}
  }).filter(h=>h.score>0).sort((a,b)=>b.score-a.score||a.index-b.index)
  if(hits.length){
    const g=hits[0].g
    const category=findAlias(names,g.aliases)
    if(category) return {category,kind:'match',label:g.label}
    const fallback=findAlias(names,g.fallback||[])||defaultCategory
    return {category:fallback,kind:'missing',label:g.label}
  }
  // Match custom category names as whole words, excluding generic fallback labels.
  const custom=names.filter(c=>normalize(c).length>=3&&contains(text,c)&&c!==defaultCategory).sort((a,b)=>b.length-a.length)[0]
  if(custom) return {category:custom,kind:'match',label:custom}
  // The model learns from labeled phrases and saved personal corrections. Labels
  // are mapped back to existing categories only, never inserted into Supabase.
  const resolved = new Map(groups.map(g=>[g.label,findAlias(names,g.aliases)]))
  const activeModel = baseModel.map(sample=>({...sample,label:resolved.get(sample.label)||`missing:${sample.label}`}))
  const personal = trainLocalModel(Object.entries(learned).map(([text,category])=>[text,resolveLearned(category)]).filter(([_,category])=>names.includes(category)).slice(-300).map(([text,category])=>({text,label:category})),normalize)
  const predicted=predictLocalCategory(text,activeModel,personal)
  if(predicted){
    if(names.includes(predicted.label))return {category:predicted.label,kind:'model',label:predicted.label}
    const g=groups.find(g=>`missing:${g.label}`===predicted.label)
    if(g)return {category:findAlias(names,g.fallback||[])||defaultCategory,kind:'missing',label:g.label}
  }
  return {category:defaultCategory,kind:'unknown'}
}
