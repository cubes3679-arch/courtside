/* いきものパーク経営記 - データ定義 (DOM非依存) */
(function (root) {
  'use strict';

  // 展示区画と施設。kind:'exhibit'|'service'
  var FACILITIES = {
    grass:    { name:'草原エリア', icon:'🌿', kind:'exhibit', cost:90,  upkeep:1.2, cap:6,  unlock:{rep:0},  desc:'のびのび歩ける草地。草食動物と小型哺乳類に。', colors:['#8fce6e','#6db457'] },
    forest:   { name:'森エリア', icon:'🌲', kind:'exhibit', cost:110, upkeep:1.4, cap:5,  unlock:{rep:0},  desc:'木陰と登り木のある森。樹上性・夜行性に。', colors:['#5da96a','#3f7d4c'] },
    savanna:  { name:'サバンナ', icon:'🦒', kind:'exhibit', cost:220, upkeep:2.6, cap:7,  unlock:{rep:25}, desc:'広い乾いた草原。大型草食と肉食の王様に。', colors:['#e3c878','#c9a94f'] },
    cold:     { name:'寒冷地エリア', icon:'❄️', kind:'exhibit', cost:240, upkeep:3.2, cap:6,  unlock:{rep:35}, desc:'冷房と雪とプール。寒い地方の生き物に。', colors:['#dceef7','#a9cfe4'] },
    reptile:  { name:'爬虫類・両生類館', icon:'🦎', kind:'exhibit', cost:130, upkeep:1.8, cap:8, unlock:{rep:10}, desc:'温度と湿度を細かく管理する屋内館。', colors:['#cbb98a','#a68f5e'] },
    aviary:   { name:'バードケージ', icon:'🦩', kind:'exhibit', cost:150, upkeep:1.9, cap:9,  unlock:{rep:15}, desc:'大きな網の中で鳥が飛び回る。', colors:['#bfe3d8','#8fc7b4'] },
    fresh:    { name:'淡水水槽', icon:'🐟', kind:'exhibit', cost:100, upkeep:1.6, cap:10, unlock:{rep:0},  desc:'川や湖の生き物。水草と流れが鍵。', colors:['#7fc8bc','#4d9c96'] },
    reef:     { name:'サンゴ礁水槽', icon:'🪸', kind:'exhibit', cost:200, upkeep:2.8, cap:12, unlock:{rep:20}, desc:'色とりどりの海。水質管理が命。', colors:['#5fb8d9','#2f7fb8'] },
    deep:     { name:'深海水槽', icon:'🌌', kind:'exhibit', cost:320, upkeep:4.2, cap:8,  unlock:{rep:50,research:60}, desc:'暗く冷たい深海を再現する高難度水槽。', colors:['#2b3a67','#141f3d'] },
    jelly:    { name:'クラゲ水槽', icon:'🪼', kind:'exhibit', cost:160, upkeep:2.2, cap:14, unlock:{rep:15}, desc:'ゆらゆら漂う幻想的な円形水槽。', colors:['#8e7cc3','#5b4b9e'] },
    pool:     { name:'海獣プール', icon:'🐬', kind:'exhibit', cost:300, upkeep:4.0, cap:5,  unlock:{rep:45,research:40}, desc:'イルカやアシカが泳ぐ大きなプール。', colors:['#63c7e6','#2f96c4'] },
    shop:     { name:'ショップ', icon:'🛍️', kind:'service', cost:120, upkeep:1.0, unlock:{rep:0},  desc:'ぬいぐるみと図鑑。来園者1人あたりの売上UP。', colors:['#f2c14e','#dd9b2d'] },
    cafe:     { name:'カフェ', icon:'☕', kind:'service', cost:160, upkeep:1.4, unlock:{rep:10}, desc:'生き物を眺めながら休める。満足度と売上UP。', colors:['#e8a87c','#c97b4a'] },
    rest:     { name:'休憩所', icon:'🪑', kind:'service', cost:60,  upkeep:0.5, unlock:{rep:0},  desc:'ベンチと日陰。混雑時の満足度低下を和らげる。', colors:['#c9d6a3','#9db473'] },
    toilet:   { name:'トイレ', icon:'🚻', kind:'service', cost:70,  upkeep:0.7, unlock:{rep:0},  desc:'地味だけど超重要。ないと満足度が下がる。', colors:['#b8c9d9','#8aa5ba'] },
    sign:     { name:'解説エリア', icon:'📖', kind:'service', cost:80,  upkeep:0.4, unlock:{rep:0},  desc:'「なぜ？」が分かる解説。学びと満足度UP。', colors:['#a3c9a8','#6f9e78'] },
    photo:    { name:'フォトスポット', icon:'📸', kind:'service', cost:90,  upkeep:0.5, unlock:{rep:20}, desc:'SNS映えで評判が広がりやすくなる。', colors:['#f2a7c3','#dd7396'] },
    research: { name:'研究棟', icon:'🔬', kind:'service', cost:260, upkeep:2.4, unlock:{rep:30}, desc:'研究ポイントが毎日たまり、新種解禁が早まる。', colors:['#9db8e8','#6a86c4'] },
    hospital: { name:'動物病院', icon:'🏥', kind:'service', cost:280, upkeep:2.6, unlock:{rep:30}, desc:'健康回復と繁殖の成功率が上がる。', colors:['#e8e3d5','#c4b99a'] }
  };

  // 生き物。habitat=住める区画, plan=描画ボディプラン, social: group|pair|solitary
  // cost/food は万円。pop=人気(0-100)。cons=保全状況。fact=「なぜ？」一文
  function S(id,name,icon,habitat,plan,cost,food,pop,cons,social,life,unlock,colors,fact,pattern){
    return {id:id,name:name,icon:icon,habitat:habitat,plan:plan,cost:cost,food:food,pop:pop,cons:cons,
      social:social,life:life,unlock:unlock||{rep:0},colors:colors,fact:fact,pattern:pattern||'plain'};
  }
  var SPECIES = [
    S('capybara','カピバラ','🦫',['grass','fresh'],'quad',25,0.16,62,'低懸念','group',10,{rep:0},['#a97c50','#8a6238'],'泳ぎが得意なのは、水辺で天敵から逃げてきたから。指の間の水かきが証拠。'),
    S('redpanda','レッサーパンダ','🦊',['forest'],'quad',60,0.20,78,'絶滅危惧','pair',14,{rep:0},['#c96a3b','#8a3b22'],'竹を掴める「第6の指」がある。もとは木登りのための骨が役立った。','mask'),
    S('tanuki','タヌキ','🦝',['forest','grass'],'quad',15,0.10,48,'低懸念','pair',8,{rep:0},['#9a8a76','#5e5142'],'冬に太るのは、食べ物が減る季節を脂肪で乗り切るため。','mask'),
    S('fox','キタキツネ','🦊',['forest','cold'],'quad',20,0.12,58,'低懸念','pair',9,{rep:5},['#d9822b','#f3e2c7'],'雪の下の音を聞き分けて跳びかかる。大きな耳は集音器。'),
    S('deer','ニホンジカ','🦌',['forest','grass'],'quad',18,0.14,45,'低懸念','group',15,{rep:0},['#b08954','#8a6238'],'角は毎年生え替わる。落とした角は森の小動物のカルシウム源になる。'),
    S('macaque','ニホンザル','🐒',['forest'],'primate',22,0.13,55,'低懸念','group',25,{rep:5},['#a89a8a','#c98a7a'],'温泉に入る群れがいるのは、寒さ対策を文化として覚えたから。'),
    S('snowleopard','ユキヒョウ','🐆',['cold','forest'],'quad',140,0.35,92,'危急','solitary',16,{rep:35},['#d9dde2','#8a929c'],'太い尾は急斜面でバランスを取り、寝るときはマフラーになる。','spots'),
    S('tiger','アムールトラ','🐯',['forest','cold'],'quad',160,0.45,95,'絶滅危惧','solitary',16,{rep:35},['#e08a2e','#3a2a1a'],'縞模様は皮膚にもある。毛を剃っても縞が残る。','stripes'),
    S('lion','ライオン','🦁',['savanna'],'quad',150,0.45,90,'危急','group',15,{rep:30},['#d9a95c','#8a5a2b'],'たてがみが濃いほど強い雄の証し。暑さを我慢してまで見せている。','mane'),
    S('giraffe','キリン','🦒',['savanna'],'quad',180,0.40,88,'危急','group',25,{rep:30},['#e6c26e','#a86f2b'],'首の骨は人と同じ7個。1つ1つが長くなっただけ。','spots'),
    S('elephant','ゾウ','🐘',['savanna','grass'],'quad',260,0.70,94,'絶滅危惧','group',60,{rep:45},['#9aa3ad','#6e7883'],'鼻には骨がなく筋肉だけ。4万本の筋肉で水を吸って口へ運ぶ。','trunk'),
    S('zebra','シマウマ','🦓',['savanna','grass'],'quad',70,0.25,66,'準絶滅危惧','group',25,{rep:15},['#f0f0ea','#2b2b2b'],'縞は虫よけ説が有力。アブは縞の上で着地を誤る。','stripes'),
    S('kangaroo','カンガルー','🦘',['grass','savanna'],'hopper',55,0.18,64,'低懸念','group',18,{rep:10},['#b58a5e','#8a6238'],'跳ぶほど速いのに疲れないのは、腱がバネになっているから。'),
    S('polarbear','ホッキョクグマ','🐻‍❄️',['cold'],'quad',190,0.50,93,'危急','solitary',25,{rep:45},['#f4f6f7','#c9d4da'],'毛は透明で中空。光を散らして白く見え、保温にもなる。'),
    S('penguin','フンボルトペンギン','🐧',['cold','pool'],'bird',35,0.14,84,'危急','group',20,{rep:15},['#33404d','#f4f6f7'],'翼は空ではなく水を「飛ぶ」ためのヒレになった。','tux'),
    S('flamingo','フラミンゴ','🦩',['aviary','fresh'],'bird',28,0.10,68,'低懸念','group',30,{rep:10},['#f49ac1','#e05a8a'],'ピンク色はエサの色素。食べるものを変えると白くなる。','longneck'),
    S('owl','シロフクロウ','🦉',['aviary','cold'],'bird',30,0.10,72,'低懸念','pair',15,{rep:15},['#eef0f2','#9aa3ad'],'羽の縁がギザギザで、羽ばたきの音が消える。静かな狩人。','spots'),
    S('puffin','エトピリカ','🐦',['cold','aviary'],'bird',32,0.11,70,'危急','group',25,{rep:25},['#33404d','#e07b2e'],'くちばしの色は繁殖期だけ鮮やかになる。冬は地味に戻る。','tux'),
    S('koala','コアラ','🐨',['forest'],'quad',120,0.22,86,'危急','solitary',15,{rep:40},['#9aa3ad','#e8e3d5'],'ユーカリの毒を分解できるのは、腸内細菌と肝臓のおかげ。'),
    S('panda','ジャイアントパンダ','🐼',['forest'],'quad',300,0.50,98,'危急','solitary',20,{rep:60,research:100},['#f4f6f7','#2b2b2b'],'肉食の体で竹を食べる。消化が下手だから一日中食べ続ける。','mask'),
    S('hippo','カバ','🦛',['fresh','savanna'],'quad',170,0.45,80,'危急','group',40,{rep:40},['#8a7a86','#5e4f5a'],'汗が赤いのは、日焼け止めと抗菌を兼ねた分泌液だから。'),
    S('crocodile','ワニ','🐊',['reptile','fresh'],'reptile',65,0.20,74,'低懸念','solitary',60,{rep:20},['#6a7d4f','#42512f'],'口を開けて寝るのは体温調節。汗をかけない代わりの放熱。'),
    S('tortoise','ゾウガメ','🐢',['reptile','grass'],'turtle',45,0.08,60,'危急','pair',80,{rep:10},['#7d8a5e','#4f5a38'],'甲羅は肋骨が広がったもの。背骨とくっついている。'),
    S('axolotl','ウーパールーパー','🦎',['fresh'],'fish',12,0.04,76,'絶滅危惧','group',10,{rep:5},['#f2c9d4','#e08aa8'],'大人になっても幼生の姿のまま。再生能力も桁外れ。'),
    S('koi','ニシキゴイ','🐟',['fresh'],'fish',8,0.03,44,'低懸念','group',30,{rep:0},['#f0e6d8','#d94f2e'],'模様は人の選抜で作られた。野生のコイは地味な色。','spots'),
    S('clownfish','カクレクマノミ','🐠',['reef'],'fish',10,0.03,72,'低懸念','group',8,{rep:10},['#f28a2e','#ffffff'],'群れで一番大きい個体が雌になる。性転換する魚。','stripes'),
    S('seahorse','タツノオトシゴ','🐴',['reef','fresh'],'fish',14,0.03,74,'危急','pair',5,{rep:15},['#e6c26e','#a86f2b'],'子育て袋を持つのは雄。お父さんが産む魚。'),
    S('jellyfish','ミズクラゲ','🪼',['jelly'],'jelly',6,0.02,78,'低懸念','group',2,{rep:10},['#cfe4f2','#8ab6d9'],'脳も心臓もないのに、光と重力を感じて泳ぐ。'),
    S('moonjelly2','タコクラゲ','🪼',['jelly','reef'],'jelly',9,0.03,70,'低懸念','group',2,{rep:20},['#d9b8e6','#9a6ac4'],'傘の中の藻と共生して、光合成の栄養をもらう。'),
    S('octopus','マダコ','🐙',['reef','deep'],'octopus',16,0.06,82,'低懸念','solitary',4,{rep:15},['#c96a5e','#8a3b2e'],'腕に脳のような神経の集まりがあり、腕ごとに味が分かる。'),
    S('seaotter','ラッコ','🦦',['pool','cold'],'quad',110,0.30,90,'絶滅危惧','pair',15,{rep:40},['#7a5a42','#c9b49a'],'毛の密度は哺乳類トップ級。空気の層で冷たい海を乗り切る。'),
    S('dolphin','バンドウイルカ','🐬',['pool'],'dolphin',220,0.55,96,'低懸念','group',40,{rep:50,research:50},['#7fa8c9','#e8f2f7'],'眠るとき脳の半分だけ休む。呼吸を忘れないため。'),
    S('sealion','カリフォルニアアシカ','🦭',['pool'],'quad',90,0.28,80,'低懸念','group',20,{rep:35},['#8a6a4f','#5e4632'],'前ヒレで「歩ける」のはアシカ科の特徴。アザラシは這う。'),
    S('whaleshark','ジンベエザメ','🦈',['reef','pool'],'fish',320,0.60,97,'絶滅危惧','solitary',70,{rep:65,research:120},['#6a86a8','#e8f2f7'],'世界最大の魚なのに、食べるのはプランクトン。','spots'),
    S('manta','マンタ','🪽',['reef'],'ray',180,0.35,89,'危急','pair',40,{rep:55},['#3a4a5e','#e8f2f7'],'脳が魚の中で最大級。鏡に映る自分を調べる行動も見られる。'),
    S('seaturtle','アオウミガメ','🐢',['reef','pool'],'turtle',85,0.15,84,'絶滅危惧','pair',60,{rep:35},['#6a9a7d','#42512f'],'生まれた浜を磁場で覚えて、何十年後かに戻ってくる。'),
    S('deepfish','デメニギス','🐟',['deep'],'fish',40,0.05,85,'低懸念','solitary',10,{rep:55,research:60},['#4a5a7d','#a8e6d9'],'頭が透明で、筒状の目が中を向いている深海魚。'),
    S('angler','チョウチンアンコウ','🎣',['deep'],'fish',48,0.06,88,'低懸念','solitary',15,{rep:60,research:80},['#3a2f4d','#ffe28a'],'光るのは共生する発光バクテリア。雄は雌にくっついて一生を終える。')
  ];

  var STAFF = {
    keeper:  { name:'飼育員', icon:'🧑‍🌾', wage:1.1, hire:20, desc:'陸の生き物の世話。福祉と健康に効く。' },
    aqua:    { name:'アクアリスト', icon:'🤿', wage:1.1, hire:20, desc:'水槽の水質と水生生物の世話。' },
    vet:     { name:'獣医', icon:'🩺', wage:1.8, hire:45, desc:'健康回復・病気予防・繁殖成功率。' },
    educator:{ name:'解説員', icon:'🎤', wage:0.9, hire:15, desc:'ガイドツアーで満足度と研究ポイント。' },
    cleaner: { name:'清掃スタッフ', icon:'🧹', wage:0.7, hire:10, desc:'園内の清潔さ。満足度に直結。' }
  };

  var NAMES = ['ソラ','ハル','ユキ','モモ','カイ','リン','テン','ヒカリ','アオ','サクラ','レオ','ミント','ノア','ルナ','コハク','シロ','クロ','アカネ','ユズ','マロン','ピース','ホシ','ツキ','カゼ','ウミ','モリ','ハナ','タロ','ジロ','ポン','メイ','ラン','キキ','トト','ナナ','フク','ダイ','ショウ','ワカ','リク'];

  // 選択肢つきイベント。choices[].apply は sim.js 側の effect キーで処理
  var EVENTS = [
    { id:'rescue', icon:'🛟', title:'保護された生き物の受け入れ', text:'近くの施設から、行き場のない生き物を受け入れてほしいと連絡が来た。受け入れれば保全評価が上がるが、世話の負担も増える。',
      choices:[{label:'受け入れる（費用30万円）', effect:'rescue_yes'},{label:'今回は見送る', effect:'rescue_no'}] },
    { id:'heat', icon:'🥵', title:'猛暑日が続く', text:'連日の猛暑。来園者と生き物の両方に負担がかかっている。',
      choices:[{label:'ミストと日陰を増やす（25万円）', effect:'heat_care'},{label:'様子を見る', effect:'heat_ignore'}] },
    { id:'breakdown', icon:'🔧', title:'設備の故障', text:'水槽のろ過設備に異常が見つかった。放置すると水質が悪化する。',
      choices:[{label:'すぐ修理する（40万円）', effect:'fix_now'},{label:'応急処置でしのぐ（10万円）', effect:'fix_cheap'}] },
    { id:'school', icon:'🎒', title:'学校見学の依頼', text:'地元の小学校から見学学習の依頼が来た。解説員が忙しくなるが、地域の評判が上がる。',
      choices:[{label:'受け入れる', effect:'school_yes'},{label:'日程が合わないと断る', effect:'school_no'}] },
    { id:'sns', icon:'📱', title:'SNSで話題に', text:'来園者の撮った写真が大きく拡散した！ 明日から来園者が増えそうだ。',
      choices:[{label:'公式でも発信する（宣伝費15万円）', effect:'sns_push'},{label:'自然に任せる', effect:'sns_calm'}] },
    { id:'sick', icon:'🤒', title:'病気の兆候', text:'一部の生き物に食欲低下が見られる。早めの対応が肝心だ。',
      choices:[{label:'全頭健診する（30万円）', effect:'sick_check'},{label:'経過観察する', effect:'sick_wait'}] },
    { id:'donation', icon:'💝', title:'寄付の申し出', text:'地元企業から寄付の申し出があった。使い道を公表する条件つきだ。',
      choices:[{label:'保全活動に使うと公表して受ける', effect:'donate_cons'},{label:'施設改善に使うと公表して受ける', effect:'donate_facility'}] },
    { id:'rainfest', icon:'☔', title:'雨の日の集客', text:'週末は雨予報。屋内展示を活かす企画を打てる。',
      choices:[{label:'雨の日限定イベント（20万円）', effect:'rain_event'},{label:'通常営業', effect:'rain_normal'}] },
    { id:'research_offer', icon:'🔬', title:'大学との共同研究', text:'大学から共同研究の提案。研究は進むが、スタッフの手間が増える。',
      choices:[{label:'協力する', effect:'uni_yes'},{label:'今は余裕がない', effect:'uni_no'}] },
    { id:'foodprice', icon:'🥕', title:'餌の価格高騰', text:'餌の仕入れ値が上がっている。まとめ買いで単価を抑えられる。',
      choices:[{label:'まとめ買いする（50万円）', effect:'food_bulk'},{label:'通常購入を続ける', effect:'food_normal'}] },
    { id:'volunteer', icon:'🙋', title:'ボランティア希望者', text:'生き物が好きな地元の人が、ボランティアを希望している。',
      choices:[{label:'受け入れて育てる', effect:'vol_yes'},{label:'体制が整うまで待ってもらう', effect:'vol_no'}] },
    { id:'night', icon:'🌙', title:'夜の特別開園', text:'夜行性の生き物を見せる夜間開園を企画できる。準備は大変だが話題になる。',
      choices:[{label:'開催する（35万円）', effect:'night_yes'},{label:'今年は見送る', effect:'night_no'}] }
  ];

  var MISSIONS = [
    { id:'m1', icon:'🏗️', text:'空き区画に展示を1つ建てる', check:'build1', reward:30 },
    { id:'m2', icon:'🐾', text:'生き物を合計10頭にする', check:'animals10', reward:40 },
    { id:'m3', icon:'🛍️', text:'ショップかカフェを建てる', check:'shopcafe', reward:40 },
    { id:'m4', icon:'⭐', text:'評判を40にする', check:'rep40', reward:60 },
    { id:'m5', icon:'🧑‍🌾', text:'スタッフを合計6人にする', check:'staff6', reward:50 },
    { id:'m6', icon:'🌈', text:'生き物の種類を8種にする', check:'species8', reward:80 },
    { id:'m7', icon:'👶', text:'繁殖で子どもを1頭誕生させる', check:'baby1', reward:100 },
    { id:'m8', icon:'⭐', text:'評判を60にする', check:'rep60', reward:120 },
    { id:'m9', icon:'🏆', text:'施設ランク★★★になる', check:'rank3', reward:200 },
    { id:'m10', icon:'🌊', text:'水生生物を10頭にする', check:'aqua10', reward:150 },
    { id:'m11', icon:'⭐', text:'評判を80にする', check:'rep80', reward:300 },
    { id:'m12', icon:'👑', text:'施設ランク★★★★★になる', check:'rank5', reward:600 }
  ];

  var ACHIEVEMENTS = [
    { id:'a_first_baby', icon:'👶', name:'はじめての誕生', desc:'繁殖で子どもが生まれた' },
    { id:'a_10000vis', icon:'🎉', name:'来園者1万人', desc:'累計来園者が10,000人を超えた' },
    { id:'a_species15', icon:'🌈', name:'多様性の園', desc:'15種の生き物を展示した' },
    { id:'a_welfare', icon:'💚', name:'福祉の園', desc:'平均幸福度85以上を達成' },
    { id:'a_black', icon:'📈', name:'黒字経営', desc:'1日の利益が50万円を超えた' },
    { id:'a_year', icon:'🎂', name:'開園1周年', desc:'365日運営した' },
    { id:'a_cons', icon:'🌏', name:'保全の拠点', desc:'保全スコアが100を超えた' }
  ];

  var DATA = { FACILITIES:FACILITIES, SPECIES:SPECIES, STAFF:STAFF, NAMES:NAMES, EVENTS:EVENTS, MISSIONS:MISSIONS, ACHIEVEMENTS:ACHIEVEMENTS,
    speciesById:{}, };
  SPECIES.forEach(function(s){ DATA.speciesById[s.id]=s; });

  root.ParkData = DATA;
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
