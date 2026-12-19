/* A fruit added in the POS later gets the right picture: node tests/guess.js */
const fs=require('fs'),assert=require('assert');eval(fs.readFileSync(__dirname+'/../src/names.js','utf8'));
const want={'PAPAYA':'papaya','TOTAPURI':'totapuri','KESAR KERI':'kesar','MANGOSTEEN':'mangosteen','PINEAPPLE':'pineapple','GREEN APPLE':'applegreen','CUSTARD APPLE':'sitafal','SWEET LIME':'mosambi',
 'LEMON':'lemon','NIMBU':'lemon','KIWI GOLD':'kiwigold','KIWI':'kiwigreen','GRAPEFRUIT':'grapefruit','GRAPES BLACK':'grapegreen','WATERMELON':'watermelon','MUSKMELON':'teti','BLACKBERRY':'blackberry',
 'BLUEBERRY':'blueberry','STRAWBERRY':'strawberry','RASPBERRY':'raspberry','JAMUN':'jamun','AMLA':'amla','BER':'ber','TENDER COCONUT':'coconut','JACKFRUIT':'jackfruit','STAR FRUIT':'starfruit',
 'PASSION FRUIT':'passion','NECTARINE':'nectarine','MEDJOOL':'datemedjool','KHAJUR':'datekalmi','POMELO':'pomelo','DRAGON YELLOW':'dragonred','SAPOTA':'chiku','PLUM':'plum',
 'RAYAN':'rayan','KHIRNI':'rayan','PHALSA':'phalsa','KARAMDA':'karamda','KOTHU':'kothu','WOOD APPLE':'kothu','BAEL':'bili','BILI':'bili','SOURSOP':'soursop','LAXMAN PHAL':'soursop',
 'TADGOLA':'tadgola','ICE APPLE':'tadgola','SHERDI':'sherdi','SUGARCANE':'sherdi','SINGODA':'singoda','WATER CHESTNUT':'singoda','RAYAN-BOX':'rayan','SHERDI (PCS)':'sherdi'};
const imgs=new Set(fs.readdirSync(__dirname+'/../assets/img').map(f=>f.replace('.webp','')));
for(const [c,k] of Object.entries(want)){const g=guessFruit(c);assert(g&&g.k===k,c+' -> '+(g&&g.k)+', want '+k)}
GUESS.forEach(g=>assert(imgs.has(g[4]),'no picture '+g[4]));Object.values(FRUITS).forEach(f=>{assert(imgs.has(f.k),f.k);Object.values(f.s).forEach(x=>!x[1]||assert(imgs.has(x[1]),x[1]))});
assert(guessFruit('XYZ')===null);console.log('GUESS OK',Object.keys(want).length,'names,',imgs.size,'pictures')
