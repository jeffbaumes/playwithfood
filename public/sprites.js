/* Play With Food: pixel art, the food catalog, and meal drawing. Shared by the app. */
const PAL = {k:'#4a3428',r:'#ec5a5a',R:'#b83c46',o:'#f59a3c',O:'#d1702a',y:'#f8d65a',Y:'#d6a53a',g:'#78c850',G:'#3f8f45',l:'#b8e07c',b:'#a66a3f',B:'#6e4228',w:'#fffaf0',W:'#e3dbcc',p:'#f6a7bb',P:'#de7d98',t:'#ecc58e',T:'#c9935a',u:'#86c3ea',U:'#5a97c6',m:'#8b62c9',s:'#f4876a',c:'#fff0c4'};
const SPR = {
apple:`
.....G......
....kGk.....
..kkkbkkk...
.krrrrrrrRk.
krrwrrrrrrRk
krwrrrrrrrRk
krrrrrrrrrRk
krrrrrrrrrRk
krrrrrrrrRRk
.krrrrrrRRk.
..kRRkkRRk..
...kk..kk...`,
banana:`
..........kk
.........kbk
........kyk.
.......kyyk.
......kyyyk.
.....kyyyYk.
...kkyyyyYk.
.kkyyyyyYk..
kyyyyyyYYk..
kYyyyyYYk...
.kkYYYkk....
...kkk......`,
banana_coins:`
.kkk...kkk..
kcycy.kcyck.
kyYyk.kyYyk.
kcyck.kcyck.
.kkkkkk.kk..
...kcyck....
...kyYyk....
...kcyck....
....kkk.....`,
strawberry:`
...kGgGk....
..kGgGgGk...
.krrGgrrrk..
krrrrrrcrrk.
krcrrrrrrrk.
krrrrcrrrrk.
.krrrrrrck..
.krcrrrrrk..
..krrrcrk...
...krrrk....
....kkk.....`,
blueberries:`
....kkk.....
...kmmmk....
..kmmwmmk...
.kkkmmkkkk..
kmmmkkmmmmk.
kmwmmkmwmmk.
kmmmmkmmmmk.
.kkkk.kkkk..`,
orange:`
....kGk.....
..kkkGkkk...
.koooooooOk.
kowooooooOk.
kowoooooooOk
koooooooooOk
kooooooooOOk
.koooooooOk.
..kkkkkkkk..`,
avocado:`
....kkkk....
...kGllGk...
...kGllGk...
..kGllllGk..
..kGllllGk..
.kGllbbllGk.
.kGlbbBblGk.
kGllbBBbllGk
kGllbBBbllGk
kGlllbblllGk
.kGGllllGGk.
..kkkkkkkk..`,
carrot:`
.......kk.kk
......kgGkgk
.......kgGgk
......kkkkGk
.....koooOk.
....koOooOk.
...kooooOk..
...koOoOk...
..koooOk....
..kOoOk.....
.kooOk......
.kkk........`,
broccoli:`
...kkkkk....
..kGgggGkk..
.kgggGggggk.
kgGgggggGggk
kggggGgggggk
.kGggggggGk.
..kkklllkk..
....klllk...
....klllk...
....kllk....
.....kk.....`,
tomato:`
....kGk.....
..kkGGGkk...
.krGrrrGrk..
krrwrrrrrRk.
krwrrrrrrRk.
krrrrrrrrRk.
krrrrrrrRRk.
.krrrrrRRk..
..kkkkkkk...`,
tomato_slice:`
..kkkkkk..
.krrrrrrk.
krRcrrcRrk
krrrRRrrrk
krRcrrcRrk
.krrrrrrk.
..kkkkkk..`,
lettuce:`
.kk.kkk.kk..
kgGkgggkgGk.
kgglggglggGk
kGgggGgggggk
.kgglggGggk.
..kkGkkkGk..
...k...k....`,
potato:`
...kkkkk....
.kk21112kk..
k211113112k.
k113111112k.
k111111312k.
k211131112k.
.k2111122k..
..kkkkkkk...`,
potato_mash:`
....kkkk....
..kkyyyykk..
.kccyyyyYcck
kcwcccccccck
kcccccccccTk
.kcccccTTTk.
..kkkkkkkk..`,
fries:`
..k.k..k....
.kyky.kyk...
.kykykkyk.k.
.kykykyykkyk
kkyyyyyyyyk.
krrrrrrrrrk.
krrwrrrrrrk.
krrrrrrrrrk.
.kkkkkkkkk..`,
bread:`
..kkkkkkkk..
.k22222222k.
k2111111112k
k2111111112k
.k21111112k.
.k21111112k.
.k21111112k.
.k21111112k.
.k22222222k.
..kkkkkkkk..`,
bun_top:`
...kkkkkk...
.kkTTTTTTkk.
kTTcTTTTcTTk
kTcTTTTcTTTk
kTTTTcTTTTTk
kTTTTTTTTTTk
.kkkkkkkkkk.`,
pizza:`
kkkkkkkkkk..
kTTTTTTTTk..
.kyryyyrk...
.kyyyryyk...
..kyryyk....
..kyyyk.....
...kyrk.....
...kyk......
....k.......`,
egg_whole:`
....kkkk....
...kwwwwk...
..kwwwwwWk..
.kwwwwwwwWk.
.kwwwwwwwWk.
.kwwwwwwWWk.
.kwwwwwwWWk.
..kwwwwWWk..
...kkkkkk...`,
egg_fried:`
...kkkk.....
..kwwwwkk...
.kwwwwwwwk..
kwwwkkkwwwk.
kwwkyyyykwk.
kwwkyycykwwk
kwwkyyyykwwk
.kwwkkkkwwk.
.kwwwwwwwwk.
..kkwwwwkk..
....kkkk....`,
egg_boiled:`
.kkk...kkk.
kwwwk.kwwwk
kwyyk.kyywk
kwyyk.kyywk
kwwwk.kwwwk
.kkk...kkk.`,
egg_scrambled:`
..kk.kkk....
.kyykyyykk..
kyyyycyyyyk.
kycyyyyyycyk
.kyyyyccyyk.
kyyyyyyyyyk.
.kkyyykkyk..
...kkk..k...`,
ham:`
..kkkkkkk..
.kpppppppk.
kpwpppPpppk
kppppppppPk
kpPpppppPpk
.kpppppPpk.
..kkkkkkk..`,
patty:`
..kkkkkkkk..
.kBBbBBBbBk.
kBbBBBbBBBBk
kBBBbBBBbBBk
.kBBBBbBBBk.
..kkkkkkkk..`,
cheese_slice:`
kkkkkkkkkk
kyyyyyyyYk
kyYyyyyyyk
kyyyyyYyyk
kyyyyyyyyk
kyyYyyyyYk
kkkkkkkkkk`,
chicken:`
.....kkkk...
....kTTTTk..
...kTttttTk.
..kTtttttTk.
..kTttttTTk.
..kTtttTTk..
...kTTTTk...
..kwkkkk....
.kwwk.......
kwwWk.......
.kwk........
..k.........`,
steak:`
..kkkkkkk...
.krrrrrrRkk.
krrrwwrrrrRk
krrrrwwrrrRk
krrrrrrrrRRk
.krrrrrrrRk.
..kkRRRRRk..
....kkkkk...`,
salmon:`
...kkkkkkk..
..ksssssssk.
.kswsswsswsk
kssswsswssk.
ksswsswsssk.
.kssswsswsk.
..ksssssssk.
...kkkkkkk..`,
tofu:`
...kkkkkkk..
..kwwwwwwWk.
.kwwwwwwWWk.
kkkkkkkkWWk.
kwwwwwwkWWk.
kwwwwwwkWk..
kwwwwwwkk...
kkkkkkkk....`,
almonds:`
.kk...kk....
kTTk.kTTk...
kTtTkkTtTk..
kTtTkTttTk..
.kTkkkTtTk..
..kTTk.kk...
.kTttTk.....
.kTttTk.....
..kkkk......`,
granola:`
..kk.kk.....
.kTtkbTk.k..
kTtbTtTkkTk.
kbTtTbtTtTk.
.kTkbTtTbk..
..kk.kkkk...`,
coffee:`
..k..k......
...k..k.....
..k..k......
kkkkkkkkk...
kBbbbbbBkkk.
kwwwwwwwk.k.
kwwwwwwwk.k.
kwwwwwwWkkk.
kwwwwwWWk...
kwwwwWWWk...
.kkkkkkk....`,
tortilla:`
...kkkkk...
.kkcccTckk.
kcTccccccck
kcccccTccck
kccTcccccTk
.kkcccccckk
...kkkkk...`,
cookie:`
...kkkkk....
.kkTttTtkk..
kTtBttttBtk.
kttttBtttTk.
kTBtttttBtk.
kttttBttttk.
.kTtttttTk..
..kkkkkkk...`,
mystery:`
.....kk.....
....kWWk....
..kkkkkkkk..
.kwwwwwwWWk.
kwwwwwwwwWWk
kwcwwwwwwWWk
kwcwwwwwwWWk
kkkkkkkkkkkk
kWWWWWWWWWWk
.kkkkkkkkkk.`,
star:`
.....kk.....
....kwyk....
....kyyk....
...kyyyyk...
kkkkyyyykkkk
kywyyyyyyyYk
.kyyyyyyyYk.
..kyyyyyYk..
..kyyyyyYk..
.kyyYkkyYYk.
.kyYk..kYYk.
.kkk....kkk.`,
moon:`
...kkkk.....
..kyyyyk....
.kywyyyk....
kywyyykk....
kywyyk......
kyyyyk......
kyyyyk......
kyyyyYk...k.
.kyyyYYkkkk.
.kyyyYYYYYk.
..kyyYYYYk..
...kkkkkk...`,
shoe:`
.kkkk.......
kRrrrk......
kRrrrk......
kRrrrkkk....
kRrrrwrrkk..
kRrrrrwrrrkk
kRrrrrrrrrrk
kkkkkkkkkkkk
kwwwwwwwwwwk
kWWWWWWWWWWk
.kkkkkkkkkk.`,
/* interface icons, drawn on the same 12x12 grid as the food */
plus:`
..k..
..k..
kkkkk
..k..
..k..`,
minus:`
kkkkk`,
search:`
..kkkk......
.kuuuuk.....
kuwwuuUk....
kuwuuuUk....
kuuuuuUk....
kuuuUUUk....
.kUUUUkk....
..kkkkbBk...
......kbBk..
.......kbBk.
........kbBk
.........kk.`,
check:`
....k
...k.
k.k..
.k...`,
back:`
..k..
.k...
kkkkk
.k...
..k..`,
/* generic dish icons for foods people make themselves */
sandwich:`
..kkkkkkkk..
.kTttttttTk.
kkkkkkkkkkkk
kgGgGgGgGgGk
kppppppppppk
kyyyyyyyyyyk
kkkkkkkkkkkk
.kTttttttTk.
..kkkkkkkk..`,
burger:`
...kkkkkk...
.kkTTcTTTkk.
kTTcTTTTcTTk
kkkkkkkkkkkk
kgGgGgGgGgGk
kyyyyyyyyyyk
kBBBBBBBBBBk
kkkkkkkkkkkk
kttttttttttk
.kkkkkkkkkk.`,
soup:`
..k..k..k...
...k..k..k..
..k..k..k...
kkkkkkkkkkkk
k1111111111k
k2111111112k
.k22222222k.
..k222222k..
...kkkkkk...`,
burrito:`
.......kkk..
.....kk1g1k.
....k1rgy1k.
...k111111k.
..k111111k..
.k111111k...
k111111k....
k11111k.....
.kkkkk......`,
taco:`
...kkkkkk...
.kkgrgyrgkk.
k1gryrgyrg1k
k1111111111k
.k11111111k.
..kkkkkkkk..`,
sushi:`
..kkkkkkk...
.kBBBBBBBk..
kBwwwwwwwBk.
kBwwsrswwBk.
kBwwwwwwwBk.
.kBBBBBBBk..
..kkkkkkk...`,
dumplings:`
....kkk.....
..kkwWwkk...
.kwwWwWwwk..
kwwwwwwwwWk.
kWwwwwwwWWk.
.kkkkkkkkk..`,
takeout:`
...k....k...
....k..k....
.kkkkkkkkkk.
.kwwwwwwwWk.
..kwwrrwWk..
..kwwrrwWk..
..kwwwwwWk..
...kkkkkk...`,
dish:`
...kkkkkk...
.kkwwwwwwkk.
kwwkkkkkkwwk
kwk111112kwk
kwk131212kwk
kwk112112kwk
kwk122222kwk
kwwkkkkkkwwk
.kkwwwwwwkk.
...kkkkkk...`,
hotdog:`
..kkkkkkkk..
.ktttttttTk.
kRrrrrrrrrRk
kRryrryrryRk
kRrrrrrrrrRk
.kttttttttk.
..kkkkkkkk..`,
skewer:`
...........k
..........k.
.......kkk..
......k11k..
....kkk1k...
...k22kk....
..k22k......
.kkk........
k...........`,
jar:`
..kkkkkk..
..k2222k..
.kkkkkkkk.
.k111111k.
.kw11111k.
.kw11112k.
.k111122k.
.kkkkkkkk.`,
/* generic templates: 1 = food's main color, 2 = its shade, 3 = accent */
fruit:`
.....G......
....kGk.....
..kkkbkkk...
.k11111112k.
k1w11111112k
k1w11111112k
k1111111112k
k1111111122k
k1111111122k
.k11111122k.
..k112222k..
...kkkkkk...`,
pear:`
.....bG.....
....kbk.....
....k11k....
...k1112k...
...k1112k...
..k1w1112k..
.k1w111122k.
k1111111122k
k1111111122k
.k11111222k.
..kk2222kk..
....kkkk....`,
cluster:`
....kbG.....
...kk1kk....
..k1w1k12k..
..k1111122k.
.k1w1kk1w1k.
.k11122111k.
..kk1w1kkk..
...k1112k...
...kk12kk...
....k12k....
.....kk.....`,
cherries:`
......G.....
.....kGG....
....k..k....
...k....k...
..k......k..
.kkk....kkk.
k1w1k..k1w1k
k111k..k111k
k112k..k112k
.kkk....kkk.`,
wedge:`
kkkkkkkkkkkk
k2222222222k
k1131111311k
.k11111111k.
.k11131111k.
..k111111k..
..k113111k..
...k1111k...
...k1311k...
....k11k....
.....kk.....`,
pineapple:`
...G.G.G....
....GGG.....
.....G......
...kkkkk....
..k12121k...
.k1212121k..
.k2121212k..
.k1212121k..
.k2121212k..
..k12121k...
...kkkkk....`,
pepper:`
.....G......
....kGk.....
..kkkGkkk...
.k11w11112k.
k1w11111112k
k1111111112k
k1111111122k
k1111111122k
.k11111122k.
.k1k1112k2k.
..k.kkkk.k..`,
onion:`
.....kk.....
....k1k.....
...k111k....
..k11211k...
.k1121211k..
.k1211121k..
.k1211121k..
.k1121211k..
..k11211k...
...kk1kk....
....k.k.....`,
mushroom:`
...kkkkkk...
.kk1w11111k.
k11w1131111k
k1111111131k
k1311111111k`,
corn:`
.......kk...
......k11k..
.....k1211k.
....k1212k..
...k1212k.G.
..k1212kGG..
.k1212kGG...
k1212kGG....
k212kGG.....
.kkkGG......
...GG.......`,
coin:`
...kkkkkk...
.kk222222kk.
.k21111112k.
k2113113112k
k2111331112k
k2131111312k
k2111331112k
k2113113112k
.k21111112k.
.kk222222kk.
...kkkkkk...`,
stalk:`
..k...k...k.
.kGk.kGk.kGk
.kGk.kGk.kGk
.k1k.k2k.k1k
.k2k.k1k.k2k
.k1k.k1k.k1k
kTTTTTTTTTTk
.k1k.k1k.k1k
.k1k.k1k.k1k
.k1k.k1k.k1k
.kkk.kkk.kkk`,
beans:`
..kkkkkkkk..
.k1l11l11lk.
kG22222222k.
.kkkkkkkkk..
...kkkkkkkk.
..k1l11l11lk
.kG22222222k
..kkkkkkkkk.
.kkkkkkkk...
k1l11l11lk..
G22222222k..
kkkkkkkkk...`,
celery:`
..G.GG.G.G..
.GGGGGGGGGG.
..GGGkkGGG..
...kk11kk...
...k1212k...
...k1212k...
...k1212k...
...k1212k...
...k1212k...
...k2222k...
....kkkk....`,
leaf:`
.kk.kkk.kk..
k12k111k12k.
k1131113112k
k2111211111k
.k1131121k..
..kk2kkk2k..
...k...k....`,
croissant:`
....kkkk....
..kk1221kk..
.k11211211k.
k1121111211k
k1211..1121k
.kk1k..k1kk.
...k....k...`,
muffin:`
...kkkkkk...
.kk131113kk.
k1131111131k
k1111311111k`,
cracker:`
kkkkkkkkkk
k12111121k
k11111111k
k11211211k
k11111111k
k12111121k
k11111111k
kkkkkkkkkk`,
pretzel:`
..kkk..kkk..
.k111kk111k.
k1kk1111kk1k
k1k.k11k.k1k
k1k..kk..k1k
.k1k.kk.k1k.
..k11kk11k..
...kk..kk...`,
bacon:`
..........kk
........kk1k
......kk121k
....kk1212k.
..kk1212kk..
kk1212kk....
k121kk......
k1kk........
kk..........`,
sausage:`
.kkkkkkkkk..
k1ww1111112k
k1111111122k
k1111111222k
.kkkkkkkkkk.`,
fillet:`
...kkkkkk...
.kk1w11112k.
k1w11111112k
k1111111122k
k1111111122k
.k11111122k.
..kk11222k..
....kkkkk...`,
shrimp:`
...kkkkk....
..k12121k...
.k12kkk21k..
.k1k...k2k..
.k1k....kk..
.k21k.......
..k12kkkk...
...k212121k.
....kkkkkk..`,
dollop:`
.....kk.....
....k11k....
...k1w11k...
..kk1111kk..
.k11w11111k.
k1111111112k
k1111111222k
.kk2222222k.
...kkkkkk...`,
bottle:`
.....kk.....
.....k3k....
....kk3kk...
....k111k...
...k11111k..
...k1w111k..
...k12221k..
...k12221k..
...k1w111k..
...k11112k..
...kkkkkkk..`,
seeds:`
.1....2.....
...2....1...
1.....1...2.
..1..2......
.....1..1...
2..1.....2..
......2...1.
.1..2.......`,
pat:`
..kkkkkkkk..
.k11111111k.
.k1ww11112k.
.k11111122k.
.kkkkkkkkkk.`,
mug:`
..k..k......
...k..k.....
..k..k......
kkkkkkkkk...
k2111112kkk.
kwwwwwwwk.k.
kwwwwwwwk.k.
kwwwwwwWkkk.
kwwwwwWWk...
kwwwwWWWk...
.kkkkkkk....`,
can:`
..kkkkkkk...
..k22222k...
.kkkkkkkkk..
.k1w11112k..
.k1w33312k..
.k1w33312k..
.k1w11112k..
.k1w11112k..
.kkkkkkkkk..
..k22222k...
..kkkkkkk...`,
wineglass:`
..kkkkkkk...
..k.....k...
..kw1111k...
..k11112k...
...k112k....
....kk......
....kk......
....kk......
..kkkkkk....`,
bar:`
kkkkkkkkkkkk
k112k112k11k
k122k122k12k
kkkkkkkkkkkk
k112k112k11k
k122k122k12k
kkkkkkkkkkkk`,
cake:`
......kkkk..
....kk3333k.
..kk333333k.
kk11111111k.
k111111111k.
k222222222k.
k111111111k.
kkkkkkkkkkk.`,
donut:`
...kkkkkk...
.kk3w33w3kk.
k33w3333333k
k3333kk3w33k
k333k..k333k
k3w3k..k333k
k3333kk3333k
k1333w33331k
.kk111111kk.
...kkkkkk...`,
chips:`
..kkkkkkkk..
..k222222k..
.k11111111k.
.k1w333311k.
.k1w333311k.
.k11333311k.
.k11111111k.
.k11111112k.
..k222222k..
..kkkkkkkk..`,
cone:`
....kkkk....
..kk1w11kk..
.k1w111112k.
.k11111122k.
.kkkkkkkkkk.
..k323232k..
..k232323k..
...k3232k...
...k2323k...
....k32k....
....kkk.....`,
dice:`
.kkk...kkk.
k112k.k112k
k122k.k122k
.kkkkkk.kk.
...k112k...
.kkk122kkk.
k112kkk112k
k122k.k122k
.kkk...kkk.`,
lumpy:`
...kk.kkk...
..k1wk1w1k..
.kk12k212kk.
k1w1kk1k1w1k
k1221w12k12k
k2k1122k1w2k
.k12k2k2122k
..kkkkkkkkk.`,
mound:`
....kkkk....
..kk1111kk..
.k11w11111k.
k1111111112k
k1111111222k
.kk222222kk.
...kkkkkk...`,
spread:`
..kkkkk....
.k11111kk..
k11w11111k.
k111111112k
.k1111122k.
..kk122kk..
....kk.....`,
glass:`
k........k
kw.......k
kkkkkkkkkk
k1w111112k
k1w111112k
k11111112k
k11111122k
k11111122k
.k111122k.
.k111122k.
.kkkkkkkk.`,
wing:`
..kkk.......
.k1w1k......
k1112k......
k1122k......
.kk2k...kkk.
.kwk...k1w1k
kwwk..k1112k
.kk...k1122k
.......kk2k.
.......kwk..
......kwwk..
.......kk...`,
nuggets:`
.kkkk.......
k1w11k.kkk..
k1112kk1w1k.
.kk22k11112k
..kkkk1122k.
.k1w1kkkkk..
k11112k.....
k11122k.....
.kkkkk......`,
tenders:`
.......kkk..
......k1w1k.
.....k1112k.
..kkk1112k..
.k1w1k12k...
k1112kkk....
k1112k......
k112k.......
.kkk........`,
roast:`
.kw......wk.
.kwk....kwk.
..k1kkkk1k..
.k1w111112k.
k1w11111112k
k1111111112k
k1111111122k
.k11111222k.
..kkkkkkkk..`,
shreds:`
.......kk...
..kk..k1k.k.
.k11kk12kk1k
..kk21kk112k
.kk1k122kkk.
k112kk1k21k.
.kk.k21kk12k
..kk12k.kkk.
.k1122kk....
..kkkk......`
};
const TF = {
  chopped:{l:'Chopped'}, sliced:{l:'Sliced'}, grated:{l:'Grated'}, mashed:{l:'Mashed'},
  grilled:{l:'Grilled',grill:1,tint:['#6e4228',.12]},
  fried:{l:'Fried',tint:['#e09a3a',.38],add:{kcal:45,f:5}},
  roasted:{l:'Roasted',tint:['#a8662e',.28],add:{kcal:40,f:4.5}},
  steamed:{l:'Steamed',tint:['#ffffff',.18]}, boiled:{l:'Boiled',tint:['#ffffff',.14]},
  toasted:{l:'Toasted',tint:['#a0602e',.3]},
  scrambled:{l:'Scrambled',add:{kcal:20,f:2}}
};
function hexMix(a, b, t){ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); const A=p(a),B=p(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); }

/* ---------- Food catalog (per serving; rough USDA FoodData Central values) ----------
   spr: a sprite id, or "template:palette" where palette letters fill the template's 1/2/3.
   holds: the shape a food takes when other foods sit on it (one level deep).
   hf/hb: fill and band colors for that shape. form: 'drink' foods sit in the drink column. */
const FD = (id,name,g,serv,n,gs,o={}) => ({id,name,g,serv,kcal:n[0],p:n[1],f:n[2],c:n[3],gs,tf:[],form:'piece',col:'tT',...o});

const FOODS = [
 /* Fruit */
 FD('apple','Apple','fruit','1 medium',[95,.5,.3,25],{fruit:1},{col:'rR',tf:['sliced','chopped']}),
 FD('green_apple','Green apple','fruit','1 medium',[95,.5,.3,25],{fruit:1},{spr:'fruit:gG',col:'gG',tf:['sliced','chopped']}),
 FD('banana','Banana','fruit','1 medium',[105,1.3,.4,27],{fruit:1},{col:'yY',tf:['sliced','mashed'],v:{sliced:'banana_coins'}}),
 FD('orange','Orange','fruit','1 medium',[62,1.2,.2,15],{fruit:1},{col:'oO',tf:['sliced']}),
 FD('clementine','Clementine','fruit','1 fruit',[35,.6,.1,9],{fruit:.5},{spr:'fruit:oO',col:'oO'}),
 FD('peach','Peach','fruit','1 medium',[60,1.4,.4,15],{fruit:1},{spr:'fruit:sO',col:'sO',tf:['sliced']}),
 FD('plum','Plum','fruit','1 fruit',[30,.5,.2,8],{fruit:.5},{spr:'fruit:mB',col:'mB'}),
 FD('pear','Pear','fruit','1 medium',[100,.6,.2,27],{fruit:1},{spr:'pear:lG',col:'lG',tf:['sliced']}),
 FD('mango','Mango','fruit','1 cup',[99,1.4,.6,25],{fruit:1},{spr:'pear:yo',col:'yo',tf:['chopped']}),
 FD('grapes','Grapes','fruit','1 cup',[104,1.1,.2,27],{fruit:1},{spr:'cluster:mB',col:'mB'}),
 FD('green_grapes','Green grapes','fruit','1 cup',[104,1.1,.2,27],{fruit:1},{spr:'cluster:lG',col:'lG'}),
 FD('strawberry','Strawberries','fruit','1 cup',[50,1,.5,12],{fruit:1},{col:'rR',tf:['sliced']}),
 FD('blueberries','Blueberries','fruit','1 cup',[85,1.1,.5,21],{fruit:1},{col:'mm'}),
 FD('raspberries','Raspberries','fruit','1 cup',[64,1.5,.8,15],{fruit:1},{spr:'cluster:rR',col:'rR'}),
 FD('blackberries','Blackberries','fruit','1 cup',[62,2,.7,14],{fruit:1},{spr:'cluster:Bm',col:'Bm'}),
 FD('cherries','Cherries','fruit','1 cup',[87,1.5,.3,22],{fruit:1},{spr:'cherries:rR',col:'rR'}),
 FD('watermelon','Watermelon','fruit','1 wedge',[86,1.7,.4,22],{fruit:1},{spr:'wedge:rgB',col:'rg',tf:['chopped']}),
 FD('cantaloupe','Cantaloupe','fruit','1 cup',[54,1.3,.3,13],{fruit:1},{spr:'wedge:ogc',col:'oO',tf:['chopped']}),
 FD('honeydew','Honeydew','fruit','1 cup',[64,1,.2,16],{fruit:1},{spr:'wedge:lgc',col:'lG',tf:['chopped']}),
 FD('pineapple','Pineapple','fruit','1 cup',[82,.9,.2,22],{fruit:1},{spr:'pineapple:yYo',col:'yY',tf:['chopped']}),
 FD('kiwi','Kiwi','fruit','1 fruit',[42,.8,.4,10],{fruit:.5},{spr:'coin:gbk',col:'gb'}),
 FD('lemon','Lemon','fruit','1 wedge',[5,.1,0,1.5],{},{spr:'fruit:yY',col:'yY'}),
 FD('lime','Lime','fruit','1 wedge',[5,.1,0,1.5],{},{spr:'fruit:lG',col:'lG'}),
 FD('raisins','Raisins','fruit','¼ cup',[120,1.2,.2,32],{fruit:1},{spr:'seeds:Bb',col:'Bb'}),
 FD('dried_cranberries','Dried cranberries','fruit','¼ cup',[120,0,.5,33],{fruit:1},{spr:'seeds:Rr',col:'Rr'}),
 FD('grapefruit','Grapefruit','fruit','½ fruit',[52,1,.2,13],{fruit:1},{spr:'coin:syw',col:'sy',tf:['sliced']}),
 FD('pomegranate','Pomegranate seeds','fruit','½ cup',[72,1.5,1,16],{fruit:.5},{spr:'cluster:Rr',col:'Rr'}),
 FD('applesauce','Applesauce','fruit','½ cup',[50,.2,.1,14],{fruit:1},{form:'bowl',holds:'bowl',fill:['c','y','t'],col:'cy'}),
 /* Vegetables */
 FD('avocado','Avocado','veg','½ fruit',[120,1.5,11,6],{veg:1},{col:'lG',tf:['sliced','mashed']}),
 FD('carrot','Carrot','veg','1 medium',[25,.6,.1,6],{veg:.5},{col:'oO',tf:['chopped','roasted','steamed']}),
 FD('broccoli','Broccoli','veg','1 cup',[55,3.7,.6,11],{veg:1},{col:'gG',tf:['steamed','roasted','chopped']}),
 FD('cauliflower','Cauliflower','veg','1 cup',[27,2,.3,5],{veg:1},{spr:'cluster:cW',col:'cW',tf:['steamed','roasted']}),
 FD('tomato','Tomato','veg','1 medium',[22,1,.2,5],{veg:.5},{col:'rR',tf:['sliced','chopped','roasted'],v:{sliced:'tomato_slice'}}),
 FD('cherry_tomatoes','Cherry tomatoes','veg','1 cup',[27,1.3,.3,6],{veg:1},{spr:'cluster:rR',col:'rR'}),
 FD('lettuce','Lettuce','veg','2 leaves',[5,.5,.1,1],{veg:.25},{spr:'leaf:glG',col:'gl'}),
 FD('spinach','Spinach','veg','1 cup',[7,.9,.1,1],{veg:.5},{spr:'leaf:GgG',col:'Gg',tf:['steamed']}),
 FD('kale','Kale','veg','1 cup',[33,2.9,.6,6],{veg:1},{spr:'leaf:GlB',col:'Gl',tf:['roasted']}),
 FD('cucumber','Cucumber','veg','½ cup',[8,.3,.1,2],{veg:.5},{spr:'coin:lGc',col:'lG'}),
 FD('zucchini','Zucchini','veg','1 cup',[20,1.5,.4,4],{veg:1},{spr:'coin:cGl',col:'cG',tf:['grilled','roasted']}),
 FD('red_pepper','Red pepper','veg','1 medium',[37,1.2,.4,7],{veg:1},{spr:'pepper:rR',col:'rR',tf:['chopped','roasted','grilled']}),
 FD('yellow_pepper','Yellow pepper','veg','1 medium',[50,1.9,.4,12],{veg:1},{spr:'pepper:yY',col:'yY',tf:['chopped','roasted','grilled']}),
 FD('green_pepper','Green pepper','veg','1 medium',[24,1,.2,6],{veg:1},{spr:'pepper:gG',col:'gG',tf:['chopped','roasted','grilled']}),
 FD('onion','Onion','veg','½ cup',[32,.9,.1,7.5],{veg:.5},{spr:'onion:cT',col:'cT',tf:['chopped','fried','roasted']}),
 FD('red_onion','Red onion','veg','½ cup',[32,.9,.1,7.5],{veg:.5},{spr:'onion:mp',col:'mp',tf:['chopped','sliced']}),
 FD('garlic','Garlic','veg','1 clove',[4,.2,0,1],{},{spr:'onion:wW',col:'wW',tf:['chopped','roasted']}),
 FD('mushroom','Mushrooms','veg','1 cup',[15,2.2,.2,2.3],{veg:1},{spr:'mushroom:bcT',col:'bT',tf:['sliced','grilled','roasted']}),
 FD('corn','Corn','veg','1 ear',[90,3.3,1.4,19],{veg:1},{spr:'corn:yY',col:'yY',tf:['grilled','boiled']}),
 FD('peas','Peas','veg','½ cup',[62,4,.2,11],{veg:1},{spr:'cluster:gG',col:'gG'}),
 FD('green_beans','Green beans','veg','1 cup',[31,1.8,.2,7],{veg:1},{spr:'beans:gG',col:'gG',tf:['steamed','roasted']}),
 FD('asparagus','Asparagus','veg','6 spears',[20,2.2,.1,4],{veg:.5},{spr:'stalk:lG',col:'lG',tf:['grilled','roasted','steamed']}),
 FD('celery','Celery','veg','2 stalks',[12,.6,.1,2.4],{veg:.5},{spr:'celery:lg',col:'lg',tf:['chopped']}),
 FD('eggplant','Eggplant','veg','1 cup',[20,.8,.2,5],{veg:1},{spr:'pear:mB',col:'mB',tf:['grilled','roasted']}),
 FD('beets','Beets','veg','½ cup',[37,1.4,.1,8],{veg:.5},{spr:'onion:mR',col:'mR',tf:['roasted','sliced']}),
 FD('edamame','Edamame','veg','½ cup',[95,9,4,7],{veg:.5,protein:1},{spr:'cluster:gl',col:'gl'}),
 FD('potato','Potato','veg','1 medium',[160,4.3,.2,37],{veg:1},{spr:'potato:tTb',col:'tT',tf:['mashed','fried','roasted','boiled'],v:{mashed:'potato_mash',fried:'fries'}}),
 FD('sweet_potato','Sweet potato','veg','1 medium',[112,2,.1,26],{veg:1},{spr:'potato:oOs',col:'oO',tf:['mashed','roasted','fried']}),
 FD('french_fries','French fries','veg','1 medium',[365,4,17,48],{veg:1},{spr:'fries',col:'yY'}),
 FD('hash_browns','Hash browns','veg','1 patty',[150,1.5,9,15],{veg:.5},{spr:'pat:yO',col:'yO'}),
 FD('brussels_sprouts','Brussels sprouts','veg','1 cup',[56,4,.8,11],{veg:1},{spr:'onion:gG',col:'gG',tf:['roasted','steamed','sliced']}),
 FD('butternut_squash','Butternut squash','veg','1 cup',[82,1.8,.2,22],{veg:1},{spr:'pear:oO',col:'oO',tf:['roasted','mashed','chopped']}),
 FD('salad','Green salad','veg','2 cups',[25,1.5,.3,5],{veg:1},{form:'bowl',holds:'bowl',fill:['g','G','l'],col:'gG'}),
 FD('coleslaw','Coleslaw','veg','½ cup',[150,1,11,13],{veg:.5},{form:'bowl',holds:'bowl',fill:['c','g','p'],col:'cg'}),
 FD('veg_soup','Vegetable soup','veg','1 bowl',[100,3,2,18],{veg:1},{form:'bowl',holds:'bowl',fill:['o','g','O'],col:'oO'}),
 FD('stir_fry','Stir-fry veggies','veg','1 cup',[80,3,3,10],{veg:1.5},{form:'bowl',holds:'bowl',fill:['g','o','r'],col:'go'}),
 /* Grains and bread */
 FD('bread','White bread','grain','1 slice',[80,3,1,14],{grain:1},{spr:'bread:cT',holds:'slice',hb:'T',hf:['c','w','c'],tf:['toasted'],col:'cT'}),
 FD('wheat_bread','Wheat bread','grain','1 slice',[80,4,1.1,14],{grain:1},{spr:'bread:tB',holds:'slice',hb:'B',hf:['t','T','b'],tf:['toasted'],col:'tB'}),
 FD('sourdough','Sourdough','grain','1 slice',[90,3.5,.6,18],{grain:1},{spr:'bread:cb',holds:'slice',hb:'b',hf:['c','c','t'],tf:['toasted'],col:'cb'}),
 FD('bun','Bun','grain','1 bun',[140,5,2,26],{grain:2},{spr:'bun_top',holds:'bun',col:'TT'}),
 FD('bagel','Bagel','grain','1 bagel',[270,10,1.5,53],{grain:3},{holds:'bagel',col:'Tt',tf:['toasted']}),
 FD('english_muffin','English muffin','grain','1 muffin',[130,5,1,26],{grain:2},{holds:'bun',hf:['c','t','c'],col:'ct',tf:['toasted']}),
 FD('tortilla','Tortilla','grain','1 large',[210,5.5,5,36],{grain:2},{holds:'tortilla',col:'ct'}),
 FD('taco_shell','Taco shells','grain','2 shells',[120,2,6,16],{grain:1},{holds:'tortilla',hf:['y','Y','c'],hb:'Y',col:'yY'}),
 FD('pita','Pita','grain','1 pita',[165,5.5,.7,33],{grain:2},{holds:'tortilla',hf:['c','t','c'],col:'ct'}),
 FD('naan','Naan','grain','1 piece',[260,9,5,45],{grain:2},{holds:'tortilla',hf:['c','T','c'],col:'cT'}),
 FD('pancake','Pancakes','grain','2 small',[180,5,6,26],{grain:1},{holds:'pancake',col:'tT'}),
 FD('waffle','Waffle','grain','1 waffle',[220,6,11,25],{grain:1},{holds:'waffle',col:'tT'}),
 FD('french_toast','French toast','grain','1 slice',[150,5,7,16],{grain:1},{holds:'slice',hb:'O',hf:['y','t','o'],col:'yo'}),
 FD('rice_cake','Rice cake','grain','1 cake',[35,.7,.3,7],{grain:.5},{holds:'bun',hf:['c','w','t'],hb:'W',col:'cw'}),
 FD('biscuit','Biscuit','grain','1 biscuit',[190,4,9,24],{grain:1},{spr:'bun_top',holds:'bun',col:'cT'}),
 FD('cornbread','Cornbread','grain','1 piece',[200,4,6,32],{grain:1},{spr:'pat:yY',col:'yY'}),
 FD('rice','White rice','grain','1 cup',[205,4.3,.4,45],{grain:2},{form:'bowl',holds:'bowl',fill:['w','W','c'],col:'wW'}),
 FD('brown_rice','Brown rice','grain','1 cup',[215,5,1.8,45],{grain:2},{form:'bowl',holds:'bowl',fill:['t','T','c'],col:'tT'}),
 FD('fried_rice','Fried rice','grain','1 cup',[240,6,8,36],{grain:2,veg:.5},{form:'bowl',holds:'bowl',fill:['c','y','g'],col:'cy'}),
 FD('mac_cheese','Mac and cheese','grain','1 cup',[310,12,13,36],{grain:1.5,dairy:1},{form:'bowl',holds:'bowl',fill:['y','o','Y'],col:'yo'}),
 FD('quinoa','Quinoa','grain','1 cup',[222,8,3.6,39],{grain:2},{form:'bowl',holds:'bowl',fill:['c','t','r'],col:'ct'}),
 FD('couscous','Couscous','grain','1 cup',[176,6,.3,36],{grain:2},{form:'bowl',holds:'bowl',fill:['y','c','t'],col:'yc'}),
 FD('pasta','Pasta','grain','1 cup',[220,8,1.3,43],{grain:2},{form:'bowl',holds:'bowl',fill:['y','Y','c'],col:'yY'}),
 FD('noodles','Noodles','grain','1 cup',[220,7,3,40],{grain:2},{form:'bowl',holds:'bowl',fill:['y','c','Y'],col:'yc'}),
 FD('ramen','Ramen','grain','1 bowl',[380,10,14,52],{grain:2},{form:'bowl',holds:'bowl',fill:['o','y','g'],col:'oy'}),
 FD('oatmeal','Oatmeal','grain','1 bowl',[160,6,3,27],{grain:1},{form:'bowl',holds:'bowl',fill:['t','T','c'],col:'tT'}),
 FD('cereal','Cereal','grain','1 cup',[150,3,2,33],{grain:1},{form:'bowl',holds:'bowl',fill:['w','o','t'],col:'ot'}),
 FD('granola','Granola','grain','¼ cup',[120,3,4,20],{grain:1},{col:'Tt'}),
 FD('croissant','Croissant','grain','1 croissant',[230,5,12,26],{grain:1},{spr:'croissant:tT',col:'tT'}),
 FD('crackers','Crackers','grain','6 crackers',[130,2,5,20],{grain:1},{spr:'cracker:tT',col:'tT'}),
 FD('pretzels','Pretzels','grain','1 oz',[110,3,1,23],{grain:1},{spr:'pretzel:bB',col:'bB'}),
 FD('popcorn','Popcorn','grain','3 cups',[93,3,1,19],{grain:1},{spr:'cluster:cy',col:'cy'}),
 FD('croutons','Croutons','grain','¼ cup',[30,1,1,5],{grain:.25},{spr:'dice:tT',col:'tT'}),
 FD('pizza','Pizza','grain','1 slice',[285,12,10,36],{grain:1,dairy:.5},{holds:'pizza',col:'yr'}),
 FD('hot_dog','Hot dog','grain','1 in a bun',[290,11,17,23],{grain:1,protein:1},{spr:'hotdog',col:'tr'}),
 FD('burrito','Burrito','grain','1 burrito',[600,25,22,75],{grain:2,protein:2,veg:.5},{spr:'burrito:c',col:'cT'}),
 FD('sushi','Sushi roll','grain','6 pieces',[250,9,7,38],{grain:1,protein:1},{spr:'sushi',col:'wB'}),
 FD('dumplings','Dumplings','grain','6 dumplings',[260,11,9,33],{grain:1,protein:1},{spr:'dumplings',col:'wW',tf:['steamed','fried']}),
 /* Protein */
 FD('egg','Egg','protein','1 large',[72,6,5,.4],{protein:1},{spr:'egg_whole',col:'yw',tf:['fried','boiled','scrambled'],v:{fried:'egg_fried',boiled:'egg_boiled',scrambled:'egg_scrambled'}}),
 FD('chicken_breast','Chicken breast','protein','4 oz',[165,31,3.6,0],{protein:4},{spr:'fillet:tT',col:'tT',tf:['grilled','roasted','fried','chopped']}),
 FD('chicken','Chicken drumstick','protein','1 drumstick',[190,24,10,0],{protein:2},{col:'tT',tf:['grilled','fried','roasted']}),
 FD('chicken_thigh','Chicken thigh','protein','1 thigh',[210,26,11,0],{protein:3},{spr:'fillet:oT',col:'oT',tf:['grilled','roasted','fried','chopped']}),
 FD('chicken_wings','Chicken wings','protein','4 wings',[320,27,22,0],{protein:3},{spr:'wing:tT',col:'tT',tf:['grilled','fried','roasted']}),
 FD('buffalo_wings','Buffalo wings','protein','4 wings',[380,28,28,1],{protein:3},{spr:'wing:oR',col:'oR'}),
 FD('chicken_nuggets','Chicken nuggets','protein','6 nuggets',[270,14,17,16],{protein:2,grain:.5},{spr:'nuggets:yO',col:'yO'}),
 FD('chicken_tenders','Chicken tenders','protein','3 tenders',[330,24,17,19],{protein:3,grain:.5},{spr:'tenders:yO',col:'yO'}),
 FD('rotisserie_chicken','Rotisserie chicken','protein','4 oz',[250,28,15,0],{protein:3},{spr:'roast:oO',col:'oO',tf:['chopped']}),
 FD('chicken_salad','Chicken salad','protein','½ cup',[200,14,15,3],{protein:2},{form:'bowl',holds:'bowl',fill:['c','t','g'],col:'ct'}),
 FD('chicken_soup','Chicken noodle soup','protein','1 bowl',[160,9,5,19],{protein:1,grain:.5,veg:.5},{form:'bowl',holds:'bowl',fill:['y','c','o'],col:'yc'}),
 FD('ground_beef','Ground beef','protein','4 oz',[290,26,20,0],{protein:3},{spr:'lumpy:bB',col:'bB'}),
 FD('ground_turkey','Ground turkey','protein','4 oz',[230,27,13,0],{protein:3},{spr:'lumpy:tT',col:'tT'}),
 FD('pulled_pork','Pulled pork','protein','4 oz',[230,23,13,6],{protein:3},{spr:'shreds:bB',col:'bB'}),
 FD('protein_bar','Protein bar','protein','1 bar',[200,20,7,22],{protein:1},{spr:'bar:tT',col:'tT'}),
 FD('turkey','Turkey slices','protein','2 slices',[60,10,1,2],{protein:1},{spr:'fillet:ct',col:'ct',tf:['chopped']}),
 FD('ham','Ham','protein','2 slices',[60,9,2,1],{protein:1},{col:'pP',tf:['chopped']}),
 FD('bacon','Bacon','protein','2 slices',[86,6,6.6,0],{protein:1},{spr:'bacon:rc',col:'rc',tf:['chopped']}),
 FD('sausage','Sausage','protein','1 link',[180,8,16,1],{protein:1},{spr:'sausage:bB',col:'bB',tf:['sliced','grilled']}),
 FD('patty','Burger patty','protein','4 oz',[240,20,17,0],{protein:3},{col:'Bb',tf:['grilled']}),
 FD('meatballs','Meatballs','protein','3 meatballs',[240,15,17,6],{protein:3},{spr:'cluster:bB',col:'bB'}),
 FD('steak','Steak','protein','4 oz',[270,26,18,0],{protein:3},{col:'bB',tf:['grilled','fried','sliced']}),
 FD('pork_chop','Pork chop','protein','4 oz',[200,28,9,0],{protein:4},{spr:'fillet:sT',col:'sT',tf:['grilled','fried','roasted']}),
 FD('salmon','Salmon','protein','4 oz',[230,25,14,0],{protein:3},{col:'sw',tf:['grilled','roasted','fried']}),
 FD('tuna','Tuna','protein','3 oz',[100,22,1,0],{protein:3},{spr:'fillet:pP',col:'pP',tf:['grilled']}),
 FD('white_fish','White fish','protein','4 oz',[120,26,1,0],{protein:3},{spr:'fillet:wW',col:'wW',tf:['grilled','fried','roasted']}),
 FD('shrimp','Shrimp','protein','4 oz',[85,20,.5,0],{protein:3},{spr:'shrimp:so',col:'so',tf:['grilled','fried']}),
 FD('tofu','Tofu','protein','½ cup',[95,10,5,2],{protein:1.5},{col:'wW',tf:['fried','grilled','chopped']}),
 FD('tempeh','Tempeh','protein','3 oz',[160,17,9,7],{protein:2},{spr:'pat:tT',col:'tT',tf:['grilled','sliced']}),
 FD('beans','Black beans','protein','½ cup',[115,7.6,.5,20],{protein:1},{form:'bowl',holds:'bowl',fill:['B','b','R'],col:'Bb'}),
 FD('lentils','Lentils','protein','½ cup',[115,9,.4,20],{protein:1},{form:'bowl',holds:'bowl',fill:['O','o','b'],col:'Oo'}),
 FD('chickpeas','Chickpeas','protein','½ cup',[135,7,2,22],{protein:1},{form:'bowl',holds:'bowl',fill:['t','T','c'],col:'tT'}),
 FD('chili','Chili','protein','1 bowl',[260,18,9,28],{protein:2,veg:.5},{form:'bowl',holds:'bowl',fill:['R','B','r'],col:'RB'}),
 FD('almonds','Almonds','protein','1 oz',[165,6,14,6],{protein:1},{col:'Tt'}),
 FD('walnuts','Walnuts','protein','1 oz',[185,4.3,18,4],{protein:1},{spr:'cluster:tB',col:'tB'}),
 FD('peanuts','Peanuts','protein','1 oz',[160,7,14,5],{protein:1},{spr:'seeds:tT',col:'tT'}),
 FD('cashews','Cashews','protein','1 oz',[155,5,12,9],{protein:1},{spr:'cluster:cT',col:'cT'}),
 FD('peanut','Peanut butter','protein','2 tbsp',[190,7,16,7],{protein:1},{spr:'spread:bB',col:'bB'}),
 FD('almond_butter','Almond butter','protein','2 tbsp',[195,7,18,6],{protein:1},{spr:'spread:tT',col:'tT'}),
 /* Dairy */
 FD('cheese','Cheese slice','dairy','1 slice',[115,7,9,.4],{dairy:.5},{spr:'cheese_slice',col:'yY',tf:['grated']}),
 FD('mozzarella','Mozzarella','dairy','1 oz',[85,6,6,1],{dairy:.5},{spr:'pat:wW',col:'wW',tf:['sliced','grated']}),
 FD('parmesan','Parmesan','dairy','2 tbsp',[42,4,3,0],{dairy:.25},{spr:'seeds:cy',col:'cy'}),
 FD('feta','Feta','dairy','¼ cup',[100,5,8,1.5],{dairy:.5},{spr:'dice:wW',col:'wW'}),
 FD('yogurt','Yogurt','dairy','1 cup',[150,8,4,17],{dairy:1},{form:'bowl',holds:'bowl',fill:['w','c','p'],col:'wc'}),
 FD('greek_yogurt','Greek yogurt','dairy','1 cup',[130,17,4,8],{dairy:1},{form:'bowl',holds:'bowl',fill:['w','w','c'],col:'wW'}),
 FD('greek_yogurt_ff','Fat-free Greek yogurt','dairy','1 cup',[145,25,.9,9],{dairy:1},{form:'bowl',holds:'bowl',fill:['w','w','W'],col:'wW'}),
 FD('cottage_cheese','Cottage cheese','dairy','½ cup',[110,12,5,4],{dairy:.5},{form:'bowl',holds:'bowl',fill:['w','c','W'],col:'wc'}),
 FD('kefir','Kefir','dairy','1 cup',[110,10,2.5,12],{dairy:1},{form:'drink',spr:'glass:Wc',col:'Wc'}),
 /* Toppings, spreads and sauces */
 FD('mayo','Mayo','topping','1 tbsp',[90,0,10,0],{},{spr:'dollop:cW',col:'cW'}),
 FD('ketchup','Ketchup','topping','1 tbsp',[20,.2,0,5],{},{spr:'bottle:rcR',col:'rR'}),
 FD('mustard','Mustard','topping','1 tsp',[5,.3,.3,.3],{},{spr:'bottle:ycY',col:'yY'}),
 FD('bbq_sauce','BBQ sauce','topping','2 tbsp',[60,0,0,14],{},{spr:'bottle:Bcb',col:'Bb'}),
 FD('hot_sauce','Hot sauce','topping','1 tsp',[1,0,0,0],{},{spr:'bottle:Rcy',col:'Rr'}),
 FD('soy_sauce','Soy sauce','topping','1 tbsp',[9,1.3,0,.8],{},{spr:'bottle:Bcr',col:'BB'}),
 FD('ranch','Ranch','topping','2 tbsp',[130,.4,13,2],{},{spr:'bottle:wgG',col:'wW'}),
 FD('vinaigrette','Vinaigrette','topping','2 tbsp',[140,0,15,1],{},{spr:'bottle:yGg',col:'yY'}),
 FD('olive_oil','Olive oil','topping','1 tbsp',[120,0,14,0],{},{spr:'bottle:lyG',col:'lG'}),
 FD('salsa','Salsa','topping','2 tbsp',[10,.5,0,2],{veg:.25},{spr:'dollop:rg',col:'rg'}),
 FD('guacamole','Guacamole','topping','2 tbsp',[50,.6,4.5,3],{veg:.25},{spr:'dollop:lG',col:'lG'}),
 FD('hummus','Hummus','topping','2 tbsp',[70,2,5,4],{protein:.5},{spr:'dollop:tT',col:'tT'}),
 FD('pesto','Pesto','topping','1 tbsp',[80,1.5,8,1],{},{spr:'dollop:gG',col:'gG'}),
 FD('gravy','Gravy','topping','¼ cup',[30,1,1.5,3],{},{spr:'dollop:bB',col:'bB'}),
 FD('butter','Butter','topping','1 tbsp',[100,0,11,0],{},{spr:'pat:cy',col:'cy'}),
 FD('cream_cheese','Cream cheese','topping','1 tbsp',[50,1,5,1],{dairy:.1},{spr:'dollop:wW',col:'wW'}),
 FD('sour_cream','Sour cream','topping','2 tbsp',[60,.7,6,1],{dairy:.1},{spr:'dollop:wc',col:'wc'}),
 FD('whipped_cream','Whipped cream','topping','2 tbsp',[20,.2,1.7,1],{},{spr:'dollop:wu',col:'wW'}),
 FD('honey','Honey','topping','1 tbsp',[64,0,0,17],{},{spr:'dollop:yo',col:'yo'}),
 FD('maple_syrup','Maple syrup','topping','1 tbsp',[52,0,0,13],{},{spr:'dollop:oO',col:'oO'}),
 FD('jam','Jam','topping','1 tbsp',[50,0,0,13],{},{spr:'dollop:rR',col:'rR'}),
 FD('jelly','Grape jelly','topping','1 tbsp',[56,0,0,15],{},{spr:'dollop:mB',col:'mB'}),
 FD('choc_spread','Chocolate spread','topping','1 tbsp',[100,1,6,11],{},{spr:'spread:Bb',col:'Bb'}),
 FD('pickles','Pickles','topping','4 slices',[4,.1,.1,.8],{veg:.1},{spr:'coin:gGl',col:'gG'}),
 FD('olives','Olives','topping','5 olives',[25,.2,2.5,1],{},{spr:'cluster:GB',col:'GB',tf:['sliced']}),
 FD('jalapeno','Jalapeños','topping','5 slices',[4,.1,.1,.9],{},{spr:'coin:gGc',col:'gG'}),
 FD('sesame','Sesame seeds','topping','1 tbsp',[50,1.6,4.5,2],{},{spr:'seeds:cT',col:'cT'}),
 FD('chia','Chia seeds','topping','1 tbsp',[60,2,4,5],{},{spr:'seeds:Bw',col:'Bw'}),
 FD('cinnamon','Cinnamon','topping','1 tsp',[6,.1,0,2],{},{spr:'seeds:bB',col:'bB'}),
 /* Drinks */
 FD('water','Water','drink','1 glass',[0,0,0,0],{},{form:'drink',spr:'glass:uU'}),
 FD('sparkling','Sparkling water','drink','1 can',[0,0,0,0],{},{form:'drink',spr:'can:uWw'}),
 FD('coffee','Coffee','drink','1 cup',[5,.3,0,0],{},{form:'drink',spr:'mug:bB'}),
 FD('latte','Latte','drink','12 oz',[130,7,5,13],{dairy:.5},{form:'drink',spr:'mug:tT'}),
 FD('tea','Tea','drink','1 cup',[2,0,0,0],{},{form:'drink',spr:'mug:oO'}),
 FD('hot_cocoa','Hot cocoa','drink','1 cup',[190,7,6,27],{dairy:.5},{form:'drink',spr:'mug:BB'}),
 FD('milk','Milk','drink','1 cup',[120,8,5,12],{dairy:1},{form:'drink',spr:'glass:wW'}),
 FD('choc_milk','Chocolate milk','drink','1 cup',[200,8,5,30],{dairy:1},{form:'drink',spr:'glass:bB'}),
 FD('oat_milk','Oat milk','drink','1 cup',[120,3,5,16],{},{form:'drink',spr:'glass:ct'}),
 FD('juice','Orange juice','drink','1 cup',[110,1.7,.5,26],{fruit:1},{form:'drink',spr:'glass:oO'}),
 FD('apple_juice','Apple juice','drink','1 cup',[115,.2,.3,28],{fruit:1},{form:'drink',spr:'glass:yY'}),
 FD('smoothie','Smoothie','drink','12 oz',[180,4,2,38],{fruit:1},{form:'drink',spr:'glass:pP'}),
 FD('protein_shake','Protein shake','drink','12 oz',[160,25,3,8],{protein:3},{form:'drink',spr:'glass:tT'}),
 FD('lemonade','Lemonade','drink','1 cup',[100,0,0,26],{},{form:'drink',spr:'glass:cy'}),
 FD('iced_tea','Iced tea','drink','1 cup',[90,0,0,22],{},{form:'drink',spr:'glass:OB'}),
 FD('kombucha','Kombucha','drink','1 bottle',[30,0,0,7],{},{form:'drink',spr:'glass:sO'}),
 FD('soda','Soda','drink','1 can',[150,0,0,39],{},{form:'drink',spr:'can:rWw'}),
 FD('diet_soda','Diet soda','drink','1 can',[0,0,0,0],{},{form:'drink',spr:'can:WRr'}),
 FD('beer','Beer','drink','12 oz',[150,1.6,0,13],{},{form:'drink',spr:'can:ycB'}),
 FD('red_wine','Red wine','drink','5 oz',[125,0,0,4],{},{form:'drink',spr:'wineglass:R'}),
 FD('white_wine','White wine','drink','5 oz',[120,0,0,4],{},{form:'drink',spr:'wineglass:y'}),
 FD('milkshake','Milkshake','drink','16 oz',[500,11,18,70],{dairy:1},{form:'drink',spr:'glass:cw',col:'cw'}),
 FD('sports_drink','Sports drink','drink','20 oz',[140,0,0,36],{},{form:'drink',spr:'glass:lg',col:'lg'}),
 /* Treats */
 FD('cookie','Cookie','treat','1 cookie',[160,2,8,21],{}),
 FD('chocolate','Chocolate','treat','1 oz',[155,2,9,17],{},{spr:'bar:bB',col:'bB'}),
 FD('dark_chocolate','Dark chocolate','treat','1 oz',[170,2.2,12,13],{},{spr:'bar:BB',col:'BB'}),
 FD('brownie','Brownie','treat','1 piece',[230,3,11,30],{},{spr:'pat:bB',col:'bB'}),
 FD('cake','Cake','treat','1 slice',[350,4,15,50],{},{spr:'cake:tpw',col:'tp'}),
 FD('pie','Pie','treat','1 slice',[300,3,14,42],{},{spr:'wedge:yTb',col:'yT'}),
 FD('cheesecake','Cheesecake','treat','1 slice',[400,7,28,32],{dairy:.5},{spr:'wedge:cTy',col:'cT'}),
 FD('donut','Donut','treat','1 donut',[250,3,14,30],{},{spr:'donut:tTp',col:'tp'}),
 FD('muffin','Muffin','treat','1 muffin',[380,6,15,55],{grain:1},{spr:'muffin:tum',col:'tT'}),
 FD('cupcake','Cupcake','treat','1 cupcake',[240,2,10,35],{},{spr:'muffin:pum',col:'pP'}),
 FD('ice_cream','Vanilla ice cream','treat','1 scoop',[140,2.5,7,16],{dairy:.5},{spr:'cone:cWt',col:'cW'}),
 FD('choc_ice_cream','Chocolate ice cream','treat','1 scoop',[145,2.5,7,17],{dairy:.5},{spr:'cone:bBt',col:'bB'}),
 FD('strawberry_ice_cream','Strawberry ice cream','treat','1 scoop',[130,2,6,17],{dairy:.5},{spr:'cone:pPt',col:'pP'}),
 FD('chips','Potato chips','treat','1 oz',[150,2,10,15],{},{spr:'chips:yrY',col:'yY'}),
 FD('tortilla_chips','Tortilla chips','treat','1 oz',[140,2,7,18],{grain:1},{spr:'chips:oyO',col:'oO'}),
 FD('gummies','Gummy candy','treat','1 handful',[100,2,0,23],{},{spr:'cluster:rp',col:'rp'}),
 FD('sprinkles','Sprinkles','treat','1 tsp',[20,0,1,4],{},{spr:'seeds:rm',col:'rm'}),
 FD('mystery','Mystery food','treat','1 serving',[150,5,5,20],{})
];
const F = {}; FOODS.forEach(f=>F[f.id]=f);
const GROUPS = [
 {k:'fruit',l:'Fruit',icon:'apple',t:2},{k:'veg',l:'Veg',icon:'broccoli',t:3},{k:'grain',l:'Grain',icon:'bread:cT',t:6},
 {k:'protein',l:'Protein',icon:'chicken',t:5},{k:'dairy',l:'Dairy',icon:'cheese_slice',t:3}
];
const CATS = [['recent','Recent'],['fruit','Fruit'],['veg','Veg'],['grain','Grains'],['protein','Protein'],['dairy','Dairy'],['topping','Toppings'],['drink','Drinks'],['treat','Treats'],['saved','Saved']];
const STARTER_RECENT = ['coffee','oatmeal','blueberries','egg','wheat_bread','banana','chicken_breast','brown_rice','salad','greek_yogurt','avocado','apple'];
const SLOTS = [['breakfast','Breakfast'],['lunch','Lunch'],['dinner','Dinner'],['snacks','Snacks']];
const SL = Object.fromEntries(SLOTS);

/* ---------- Sprite resolution ---------- */
const CUTS = ['chopped','grated','sliced'];
const SMOOTH = ['applesauce','yogurt','greek_yogurt','greek_yogurt_ff','veg_soup','chicken_soup','ramen'];
function resolve(it){
  const f=F[it.id]; let sid=f.spr||f.id, tf=it.tf;
  /* Loose foods (beans, rice…) sitting in or on something are a lumpy pile; smooth ones stay a mound. */
  if (f.form==='bowl' || !SPR[sid.split(':')[0]]) return {sid:(SMOOTH.includes(f.id)?'mound:':'lumpy:')+f.col, tf:null};
  if (it.tf){
    if (f.v && f.v[it.tf]) { sid=f.v[it.tf]; tf=null; }
    else if (it.tf==='grated') { sid='shreds:'+f.col; tf=null; }
    else if (CUTS.includes(it.tf)) { sid='dice:'+f.col; tf=null; }
    else if (it.tf==='mashed') { sid='mound:'+f.col; tf=null; }
  }
  return {sid, tf};
}
const GC = {};
function grid(sid, tf){
  const key=sid+'|'+(tf||''); if (GC[key]) return GC[key];
  let name=sid, sw=null; if (sid.includes(':')) { [name, sw]=sid.split(':'); }
  const rows=SPR[name].trim().split('\n').map(r=>r.trim());
  const w=Math.max(...rows.map(r=>r.length));
  let g=rows.map(r=>r.padEnd(w,'.').split('').map(c=> sw && c==='1'?sw[0] : sw && c==='2'?(sw[1]||sw[0]) : sw && c==='3'?(sw[2]||sw[1]||sw[0]) : c));
  if (tf && TF[tf].grill) g=g.map((r,y)=>r.map((c,x)=>(c!=='.'&&c!=='k'&&(x+y)%4===0)?'B':c));
  return GC[key]=to12(g);
}
/* Every sprite is a 12x12 square: trim empty edges, then center. */
function to12(g){
  const rows=g.map((r,y)=>r.some(c=>c!=='.')?y:-1).filter(y=>y>=0), cols=[...Array(g[0].length).keys()].filter(x=>g.some(r=>r[x]!=='.'));
  if (!rows.length) return Array.from({length:12},()=>Array(12).fill('.'));
  const t=g.slice(rows[0],rows[rows.length-1]+1).map(r=>r.slice(cols[0],cols[cols.length-1]+1));
  const h=t.length, w=t[0].length, S=Math.max(12,w,h), top=Math.floor((S-h)/2), left=Math.floor((S-w)/2);
  return Array.from({length:S},(_,y)=>Array.from({length:S},(_,x)=>{ const r=t[y-top]; return r&&r[x-left]!==undefined?r[x-left]:'.'; }));
}
function colorOf(c, tf){ let col=PAL[c]; const t=tf&&TF[tf].tint; if (t && c!=='k') col=hexMix(col,t[0],t[1]); return col; }
function drawGrid(ctx, g, tf, ox, oy){ g.forEach((r,y)=>r.forEach((c,x)=>{ if(c==='.') return; ctx.fillStyle=colorOf(c,tf); ctx.fillRect(ox+x,oy+y,1,1); })); }
const hash=(x,y)=>(((x*73856093)^(y*19349663))>>>0);
function drawBowl(ctx, cx, cy, fill){
  for (let oy=-10;oy<=10;oy++) for (let ox=-10;ox<=10;ox++){
    const d=Math.hypot(ox,oy); let c=null;
    if (d<=9.6){ if (d>8.6) c='#4a3428'; else if (d>7.1) c=(oy<-3&&ox<-2)?'#e6f4fd':PAL.u; else if (d>6.3) c=PAL.U;
      else { const h=hash(ox+20,oy+20)%9; c=PAL[h===0?fill[1]:h===1?fill[2]:fill[0]]; } }
    else if (d<=10.4 && oy>2) c='rgba(74,52,40,0.2)';
    if (c){ ctx.fillStyle=c; ctx.fillRect(cx+ox,cy+oy,1,1); }
  }
}
const SC = {};
function iconURL(id, tf){
  const f=F[id], key=id+'|'+(tf||''); if (SC[key]) return SC[key];
  const c=document.createElement('canvas'), x=c.getContext('2d');
  if (f.form==='bowl'){ c.width=c.height=12; drawShape(x,6,5,5,{id,tf}); }
  else if (f.holds && !SPR[(f.spr||f.id).split(':')[0]]){ c.width=c.height=12; drawShape(x,6,5,5,{id,tf}); }
  else { const r=resolve({id,tf}), g=grid(r.sid,r.tf); c.width=g[0].length; c.height=g.length; drawGrid(x,g,r.tf,0,0); }
  return SC[key]=c.toDataURL();
}
function sprURL(sid){ const key='s|'+sid; if (SC[key]) return SC[key]; const g=grid(sid), c=document.createElement('canvas'); c.width=g[0].length; c.height=g.length; drawGrid(c.getContext('2d'),g,null,0,0); return SC[key]=c.toDataURL(); }
const spr = (sid, cls='') => `<img class="px ${cls}" src="${sprURL(sid)}" alt="">`;
/* Small interface marks (plus, minus, check, back) are drawn at their own size instead of padded to 12x12,
   so an odd-sized mark can be centered exactly. CSS scales them by whole pixels using --w and --h. */
const MK = {};
function mark(sid){
  const m = MK[sid] || (MK[sid] = (()=>{ const rows=SPR[sid].trim().split('\n').map(r=>r.trim()), w=Math.max(...rows.map(r=>r.length)), c=document.createElement('canvas');
    c.width=w; c.height=rows.length; drawGrid(c.getContext('2d'), rows.map(r=>r.padEnd(w,'.').split('')), null, 0, 0); return {url:c.toDataURL(), w, h:rows.length}; })());
  return `<img class="px mark" src="${m.url}" style="--w:${m.w};--h:${m.h}" alt="">`;
}
const ico = (id, tf, cls='') => `<img class="px ${cls}" src="${iconURL(id,tf)}" alt="">`;

/* ---------- Meal layout: no plate. Containers hold foods (one level deep), everything packs tightly,
   drinks line up in a column, and the whole picture scales up to fill its frame. ---------- */
const isDrink = it => F[it.id].form==='drink';
const HOLD_BY_TF = { egg:{fried:'fried',scrambled:'blob'}, potato:{'':'spud',roasted:'spud',boiled:'spud',mashed:'mash'}, sweet_potato:{'':'spud',roasted:'spud',mashed:'mash'} };
/* The shape a food uses when it holds other foods, or null if it can't hold anything here. */
function canHold(it){ if (it.in!=null || isDrink(it)) return null; const f=F[it.id];
  if (HOLD_BY_TF[f.id]) return HOLD_BY_TF[f.id][it.tf||'']||null; return f.holds||null; }
const nextK = m => Math.max(0, ...m.items.map(i=>i.k||0)) + 1;
const kidsOf = (m, it) => it.k==null ? [] : m.items.map((x,i)=>({it:x,i})).filter(o=>o.it.in===it.k);
const hostOf = (m, it) => it.in==null ? null : m.items.find(x=>x.k===it.in) || null;
function addFood(m, id, q=1, tf=null, label, into=null){
  if (F[id].form==='drink') into=null;
  const i=m.items.findIndex(it=>it.id===id && it.tf===tf && !it.label && !label && (it.in??null)===into);
  if (i>=0){ m.items[i].q+=q; return i; }
  const it={k:nextK(m),id,q,tf}; if (label) it.label=label; if (into!=null) it.in=into;
  m.items.push(it); return m.items.length-1;
}
/* Seed lists: an id starting with ">" goes into the most recent food that can hold things. */
const buildMeal = (list, eaten=false) => { const m={items:[],eaten}; let host=null;
  list.forEach(([id,q=1,tf=null])=>{ const into=id[0]==='>'; id=id.replace('>','');
    const i=addFood(m,id,q,tf,undefined,into?host:null); if (!into && canHold(m.items[i])) host=m.items[i].k; });
  return m; };
function release(m, it){ m.items.forEach(x=>{ if (x.in===it.k) delete x.in; }); }
function describe(m){
  return m.items.filter(it=>!hostOf(m,it)).map(it=>{ const ks=kidsOf(m,it).map(o=>itemName(o.it).toLowerCase());
    return (it.q!==1?qLabel(it.q)+' ':'')+itemName(it).toLowerCase()+(ks.length?' with '+ks.join(' & '):''); });
}

/* Containers are drawn in code so they can grow to fit what they hold. */
const SHAPES = {
  bowl:     f=>({bands:['k','u','U'], fill:f.fill, hl:'#e6f4fd'}),
  slice:    f=>({square:1, bands:['k',f.hb||'T',f.hb||'T'], fill:f.hf||['t','t','c']}),
  bun:      f=>({bands:['k',f.hb||'T'], fill:f.hf||['t','T','c']}),
  tortilla: f=>({wob:.04, bands:['k',f.hb||'t'], fill:f.hf||['c','T','c']}),
  pizza:    f=>({bands:['k','T','T'], fill:['y','r','y']}),
  pancake:  f=>({wob:.03, bands:['k','O','T'], fill:['t','c','t']}),
  waffle:   f=>({square:1, bands:['k','T'], fill:['t','t','t'], grid:1}),
  bagel:    f=>({bands:['k','T'], fill:['T','t','c'], hole:.22}),
  spud:     f=>({ell:.78, wob:.04, bands:['k',f.id==='sweet_potato'?'O':'T'], fill:f.id==='sweet_potato'?['o','O','s']:['t','T','c']}),
  mash:     f=>({wob:.1, bands:['k','W'], fill:['c','w','c']}),
  blob:     f=>({wob:.1, bands:['k','Y'], fill:['y','c','y']}),
  fried:    f=>({wob:.1, bands:['k','W'], fill:['w','w','W'], yolk:1})
};
function drawShape(ctx, cx, cy, R, it){
  const f=F[it.id], sh=SHAPES[canHold(it)](f), tf=(f.id==='egg'||f.id==='potato')?null:it.tf;
  if (R<=7 && sh.bands.length>2) sh.bands=sh.bands.slice(0,2); /* small icons: a thin rim so the food shows */
  const inside=(ox,oy)=>{
    if (sh.square){ const a=Math.abs(ox), b=Math.abs(oy); return a<=R && b<=R*.9 && a+b<=R*1.7; }
    const th=Math.atan2(oy,ox), rr=R*(1+(sh.wob||0)*(Math.sin(5*th)+.6*Math.cos(3*th))), d=Math.hypot(ox, oy/(sh.ell||1));
    return d<=rr+.3 && !(sh.hole && Math.hypot(ox,oy)<R*sh.hole); };
  const yr=Math.max(2,R*.35), yx=-R*.25, yy=-R*.2;
  for (let oy=-R-2;oy<=R+3;oy++) for (let ox=-R-2;ox<=R+2;ox++){
    let col=null;
    if (!inside(ox,oy)){ if (oy>0 && inside(ox,oy-2) && !(sh.hole && Math.hypot(ox,oy)<R*sh.hole+1)) col='rgba(74,52,40,0.18)'; }
    else {
      let e=0; while (e<sh.bands.length && [[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>inside(ox+a*(e+1),oy+b*(e+1)))) e++;
      let c; if (e<sh.bands.length) c=sh.bands[e];
      else if (sh.grid) c=((ox+40)%3===0||(oy+40)%3===0)?'T':'t';
      else { const h=hash(ox+40,oy+40)%7; c=h===0?sh.fill[1]:h===1?sh.fill[2]:sh.fill[0]; }
      col=colorOf(c,tf);
      if (sh.hl && e>=1 && e<sh.bands.length-1 && oy<-R*.3 && ox<-R*.2) col=sh.hl;
      if (sh.yolk){ const d=Math.hypot(ox-yx,oy-yy); if (d<=yr) col = d>yr-1?PAL.k: (ox-yx<-yr*.3&&oy-yy<-yr*.3)?PAL.c:PAL.y; }
    }
    if (col){ ctx.fillStyle=col; ctx.fillRect(cx+ox,cy+oy,1,1); }
  }
  return sh.bands.length;
}
/* Every leaf food gets the same 12x12 square (on a 13px grid), so all of them are the same size and equally easy to tap.
   A container's size and arrangement depend only on how many foods it holds. */
const CELL=13, MAX_KIDS=7, MAX_LEAVES=12, MAX_DRINKS=6;
const HOST_SIZE=[13,22,32,34,36,40,42,46];
const HOST_SLOTS=[[],[[0,0]],[[-7,0],[7,0]],[[0,-6],[-7,5],[7,5]],[[-7,-7],[7,-7],[-7,7],[7,7]],
  [[0,0],[-9,-8],[9,-8],[-9,8],[9,8]],[[-12,-6],[0,-6],[12,-6],[-12,6],[0,6],[12,6]],
  [[0,0],[12,0],[6,10],[-6,10],[-12,0],[-6,-10],[6,-10]]];
function drawLeaf(ctx, o, x, y, boxes){
  const f=F[o.it.id];
  if (canHold(o.it) && (f.form==='bowl' || !SPR[(f.spr||f.id).split(':')[0]])){ drawShape(ctx, x+6, y+6, 6, o.it); boxes.push({i:o.i,x,y,w:CELL,h:CELL}); return; }
  const r=resolve(o.it), g=grid(r.sid,r.tf), w=g[0].length, h=g.length, two=o.it.q>1;
  const bx=x+Math.floor((CELL-w)/2), by=y+Math.floor((CELL-h)/2);
  if (two) drawGrid(ctx,g,r.tf,bx-1,by-2);
  drawGrid(ctx,g,r.tf,bx+(two?1:0),by+(two?1:0));
  boxes.push({i:o.i,x,y,w:CELL,h:CELL});
}
function drawHost(ctx, m, o, x, y, boxes){
  const kids=kidsOf(m,o.it).slice(0,MAX_KIDS), S=HOST_SIZE[kids.length], cx=x+Math.floor(S/2), cy=y+Math.floor(S/2);
  drawShape(ctx, cx, cy, Math.floor(S/2)-1, o.it); boxes.push({i:o.i,x,y,w:S,h:S});
  HOST_SLOTS[kids.length].forEach(([dx,dy],j)=>drawLeaf(ctx,kids[j],cx+dx-6,cy+dy-6,boxes));
}
/* Layout: containers with food on them in a row, then a grid of single foods, then a column of drinks. */
function layoutMeal(m){
  const all=m.items.map((it,i)=>({it,i}));
  const top=all.filter(o=>!isDrink(o.it) && !hostOf(m,o.it));
  const hosts=top.filter(o=>canHold(o.it) && kidsOf(m,o.it).length).sort((a,b)=>kidsOf(m,b.it).length-kidsOf(m,a.it).length);
  const leaves=top.filter(o=>!hosts.includes(o)).slice(0,MAX_LEAVES), drinks=all.filter(o=>isDrink(o.it)).slice(0,MAX_DRINKS);
  const sizes=hosts.map(o=>HOST_SIZE[Math.min(MAX_KIDS,kidsOf(m,o.it).length)]);
  const hostH=Math.max(0,...sizes);
  const rows = hostH ? Math.max(1,Math.floor(hostH/CELL)) : (leaves.length+drinks.length<=4 ? 1 : 2);
  const Hc = Math.max(hostH, Math.min(rows, Math.max(leaves.length, drinks.length, 1))*CELL);
  const out=[]; let x=2;
  hosts.forEach((o,j)=>{ out.push({o,x,y:2+Math.floor((Hc-sizes[j])/2),host:true}); x+=sizes[j]+2; });
  const place=(list)=>{ if (!list.length) return; const r=Math.min(rows,list.length), cols=Math.ceil(list.length/r), y0=2+Math.floor((Hc-r*CELL)/2);
    list.forEach((o,j)=>out.push({o,x:x+Math.floor(j/r)*CELL,y:y0+(j%r)*CELL,host:!!canHold(o.it)})); x+=cols*CELL+2; };
  place(leaves); const dx0=x; if (drinks.length) x+=2; const dstart=out.length; place(drinks);
  if (!out.length) return {W:28,H:28,items:[],empty:true};
  return {W:x+2, H:Hc+6, items:out};
}
function drawMeal(ctx, m, opt={}){
  const L=opt.layout||layoutMeal(m), boxes=[];
  ctx.clearRect(0,0,L.W,L.H);
  if (L.empty){ ctx.fillStyle='rgba(74,52,40,0.25)'; for (let a=0;a<64;a+=2){ const t=a/64*Math.PI*2; ctx.fillRect(Math.round(14+Math.cos(t)*11),Math.round(14+Math.sin(t)*11),1,1); } }
  L.items.forEach(({o,x,y,host})=> host ? drawHost(ctx,m,o,x,y,boxes) : drawLeaf(ctx,o,x,y,boxes));
  if (opt.sel!=null){ const bs=boxes.filter(b=>b.i===opt.sel); if (bs.length){
    const b=bs[0], x0=b.x-1, y0=b.y-1, x1=b.x+b.w, y1=b.y+b.h;
    ctx.fillStyle='#ec5f7a'; for(let x=x0;x<=x1;x+=2){ ctx.fillRect(x,y0,1,1); ctx.fillRect(x,y1,1,1); } for(let y=y0;y<=y1;y+=2){ ctx.fillRect(x0,y,1,1); ctx.fillRect(x1,y,1,1); } } }
  return boxes;
}
function mealCanvas(m, opt={}, cv){ const L=layoutMeal(m); cv=cv||document.createElement('canvas'); cv.width=L.W; cv.height=L.H; const boxes=drawMeal(cv.getContext('2d'), m, {...opt, layout:L}); return {cv, boxes}; }
const PC = {};
function mealURL(m){ const key=JSON.stringify(m.items); if (PC[key]) return PC[key]; const c=mealCanvas(m).cv; return PC[key]={url:c.toDataURL(),W:c.width,H:c.height}; }
/* Meal pictures: fixed pixel scale k; they only shrink when they would not fit their box. */
const plate = (m, cls='pl', k=2) => { const r=mealURL(m); return `<span class="plbox ${cls}"><img class="px" src="${r.url}" data-w="${r.W}" data-h="${r.H}" data-k="${k}" style="width:calc(${r.W} * var(--t${k}));height:calc(${r.H} * var(--t${k}))" alt=""></span>`; };

/* ---------- Nutrition ---------- */
/* Labels only name mystery items; every other food always shows its standard name. */
function itemName(it){ const f=F[it.id]; if (it.label && it.id==='mystery') return it.label; if (!it.tf) return f.name; return TF[it.tf].l+' '+f.name.toLowerCase(); }
function nut(items){
  const o={kcal:0,p:0,f:0,c:0,gs:{}};
  items.forEach(it=>{ const f0=F[it.id]||F.mystery, f=it.nv?{...f0,...it.nv}:f0, a=(!it.nv&&it.tf&&TF[it.tf].add)||{};
    o.kcal+=(f.kcal+(a.kcal||0))*it.q; o.p+=f.p*it.q; o.f+=(f.f+(a.f||0))*it.q; o.c+=f.c*it.q;
    for (const k in f.gs) o.gs[k]=(o.gs[k]||0)+f.gs[k]*it.q; });
  return o;
}
const fmt = n => Math.round(n).toLocaleString('en-US');
const qLabel = q => (q===.5?'½':q%1? Math.floor(q)+'½' : q)+'×';
const esc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function pipsHTML(gs, eatenGs){ return GROUPS.map(g=>{ const e=(eatenGs||gs)[g.k]||0, a=gs[g.k]||0; let p=''; for(let i=0;i<g.t;i++) p+=`<i class="${e>=i+.5?'on':a>=i+.5?'plan':''}"></i>`; return `<div class="grp" title="${g.l}: ${Math.round(e*10)/10} of ${g.t} servings">${spr(g.icon)}<div class="pips">${p}</div></div>`; }).join(''); }

/* ---------- Icon library (for foods people create) ---------- */
const ICON_DISHES = ['sandwich','burger','soup:oO','burrito:c','taco:y','sushi','dumplings','takeout','dish:oO','hotdog','skewer:rb','jar:tT','bar:tT','muffin:tum','cake:tpw','pat:tT'];
const ICON_SHAPES = ['fruit','pear','cluster','cherries','wedge','pepper','onion','mushroom:bcT','coin','stalk','leaf','croissant','cracker','pretzel','bacon','sausage','fillet','shrimp','dollop','bottle','seeds','pat','dice','mound','lumpy','spread','glass','mug','can','bar','cake','donut','chips','cone','soup','dish','jar','skewer','muffin'];
const ICON_COLORS = ['rR','oO','yY','lG','gG','uU','mB','pP','sO','tT','bB','wW','cy','BB'];
function iconSpec(shape, color){ const [n,p]=shape.split(':'); return p ? n+':'+(color||p) : (/[123]/.test(SPR[n]) ? n+':'+(color||'tT') : n); }
function iconURLSpec(spec){ const key='i|'+spec; if (SC[key]) return SC[key]; const g=grid(spec), c=document.createElement('canvas'); c.width=g[0].length; c.height=g.length; drawGrid(c.getContext('2d'),g,null,0,0); return SC[key]=c.toDataURL(); }
const LIB_FOOD_ICONS = [...new Set(FOODS.filter(f=>f.id!=='mystery' && f.form!=='bowl' && SPR[(f.spr||f.id).split(':')[0]]).map(f=>f.spr||f.id))];
const BUILTIN_SPR = new Set(Object.keys(SPR));

/* Catalog changes made by admins through /api/catalog, merged in at startup so new foods and art need no redeploy.
   Hidden foods leave the lists but stay in F, so meals that already have them still draw. */
function applyCatalog(cat){
  if (!cat) return;
  for (const [n,g] of Object.entries(cat.sprites||{})) SPR[n]=g;
  for (const d of cat.foods||[]){
    const {id,name,g,serv,kcal,p,f,c,gs,...o}=d, i=FOODS.findIndex(x=>x.id===id);
    const food=FD(id,name,g,serv,[kcal,p,f,c],gs||{},o);
    F[id]=food;
    if (d.hidden){ if (i>=0) FOODS.splice(i,1); continue; }
    if (i>=0) FOODS[i]=food; else FOODS.splice(FOODS.findIndex(x=>x.id==='mystery'),0,food);
  }
  for (const k in GC) delete GC[k]; for (const k in SC) delete SC[k]; for (const k in PC) delete PC[k];
  LIB_FOOD_ICONS.length=0;
  LIB_FOOD_ICONS.push(...new Set(FOODS.filter(f=>f.id!=='mystery' && f.form!=='bowl' && SPR[(f.spr||f.id).split(':')[0]]).map(f=>f.spr||f.id)));
  for (const n in SPR) if (!BUILTIN_SPR.has(n) && !LIB_FOOD_ICONS.some(x=>x.split(':')[0]===n) && !ICON_SHAPES.includes(n)) LIB_FOOD_ICONS.push(/[123]/.test(SPR[n])?n+':tT':n);
}
