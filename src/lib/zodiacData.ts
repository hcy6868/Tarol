// 12 星座 — 主星相对坐标（已归一化到 [-1, 1] 框内）+ 连线 + 信息
// 坐标按真实星图大致比例还原，连线参考 IAU 官方连法
// star.m 表示视星等（数值越小越亮），用于决定渲染时的发光强度

export type Star = {
  id: string
  name: string  // 主星拉丁/中文名
  x: number
  y: number
  z: number
  m: number     // magnitude
}

export type ZodiacSign = {
  id: string
  name: string       // 中文名
  latin: string      // 拉丁名
  symbol: string     // ♈ ♉ ...
  date: string       // 日期区间
  element: '火' | '土' | '风' | '水'
  modality: '本位' | '固定' | '变动'
  planet: string     // 守护星
  color: string      // 主色 (hex)
  position: [number, number, number] // 在大星团里的位置
  stars: Star[]
  lines: [string, string][] // 连线 (star.id 对)
  personality: string  // 性格解析
  style: string        // 行事风格
  tips: string[]       // 相处注意事项
}

// 颜色取每个元素一个调子，统一暖色系不至于太杂
const FIRE = '#ffb766'
const EARTH = '#d8e082'
const AIR = '#bcdcff'
const WATER = '#a9b8ff'

export const ZODIAC_SIGNS: ZodiacSign[] = [
  {
    id: 'aries', name: '白羊座', latin: 'Aries', symbol: '♈',
    date: '3.21 – 4.19', element: '火', modality: '本位', planet: '火星',
    color: FIRE,
    position: [0.0, 2.5, 1.4],
    stars: [
      { id: 'a1', name: 'Hamal',     x: -0.4, y:  0.5, z: 0.0, m: 2.0 },
      { id: 'a2', name: 'Sheratan',  x: -0.1, y:  0.2, z: 0.0, m: 2.6 },
      { id: 'a3', name: 'Mesarthim', x:  0.05, y:  0.05, z: 0.0, m: 3.9 },
      { id: 'a4', name: '41 Arietis',x:  0.55, y: -0.45, z: 0.0, m: 3.6 },
    ],
    lines: [['a1','a2'],['a2','a3'],['a1','a4']],
    personality: '心思藏不住，开心写脸上、生气也写脸上。三分钟热度但热情起来真心实意，最讨厌弯弯绕绕。受不了被忽视，更受不了被否定，嘴硬心软是常态。',
    style: '想到就做，做完再说。计划是写给别人看的，自己上手才踏实。冲在最前面那个一定是它，遇到障碍第一反应是怼回去而不是绕过去。',
    tips: [
      '有事直说，别给它打哑谜，它不会猜也猜不对',
      '吵架别冷战，它消气快，但被晾着会越想越气',
      '夸要夸得具体，"你做得真好"不如"这个细节绝了"',
      '别打压它的兴头，哪怕你觉得幼稚，先陪它疯一次',
    ],
  },
  {
    id: 'taurus', name: '金牛座', latin: 'Taurus', symbol: '♉',
    date: '4.20 – 5.20', element: '土', modality: '固定', planet: '金星',
    color: EARTH,
    position: [3.2, 1.4, -1.8],
    stars: [
      { id: 't1', name: 'Aldebaran', x:  0.0,  y:  0.0,  z: 0.0, m: 0.9 },
      { id: 't2', name: 'Ain',       x: -0.3,  y:  0.15, z: 0.0, m: 3.5 },
      { id: 't3', name: 'Hyadum I',  x: -0.5,  y:  0.05, z: 0.0, m: 3.6 },
      { id: 't4', name: 'Elnath',    x:  0.7,  y:  0.7,  z: 0.0, m: 1.7 },
      { id: 't5', name: 'Tianguan',  x:  0.55, y:  0.2,  z: 0.0, m: 3.0 },
      { id: 't6', name: 'Alcyone',   x: -0.95, y:  0.55, z: 0.0, m: 2.9 },
    ],
    lines: [['t3','t2'],['t2','t1'],['t1','t5'],['t5','t4'],['t6','t3']],
    personality: '看着温吞其实超有主见，认定的人和事十年不变。爱在细节里，嘴上不甜但行动到位。安全感来自存款、好吃的、和稳定的人，三者缺一会焦虑。',
    style: '慢热到让你怀疑它是不是不感兴趣，但它一旦决定投入，是真的全身心。不喜欢被催，更不喜欢被改变节奏，按它的步调走反而最快。',
    tips: [
      '别催它做决定，越催越倔，给时间它自己会动',
      '物质投喂真的有用，一顿好饭胜过一百句安慰',
      '答应的事就要做到，它把承诺当合同',
      '不要随便动它的东西、改它的习惯，会真的生气',
    ],
  },
  {
    id: 'gemini', name: '双子座', latin: 'Gemini', symbol: '♊',
    date: '5.21 – 6.21', element: '风', modality: '变动', planet: '水星',
    color: AIR,
    position: [2.0, -0.4, -2.0],
    stars: [
      { id: 'g1', name: 'Castor',  x: -0.4, y:  0.6, z: 0.0, m: 1.6 },
      { id: 'g2', name: 'Pollux',  x:  0.0, y:  0.4, z: 0.0, m: 1.1 },
      { id: 'g3', name: 'Alhena',  x:  0.0, y: -0.6, z: 0.0, m: 1.9 },
      { id: 'g4', name: 'Wasat',   x: -0.2, y: -0.1, z: 0.0, m: 3.5 },
      { id: 'g5', name: 'Mebsuta', x: -0.6, y:  0.05, z: 0.0, m: 3.0 },
      { id: 'g6', name: 'Tejat',   x: -0.7, y: -0.3, z: 0.0, m: 2.9 },
    ],
    lines: [['g1','g5'],['g5','g6'],['g6','g3'],['g2','g4'],['g4','g3']],
    personality: '大脑像开了二十个浏览器标签页，下一秒在想什么连它自己都不一定知道。看似花心其实是好奇，对什么都想试一下。怕无聊胜过怕一切，沉默对它是惩罚。',
    style: '同时推进 N 件事还能聊得头头是道，但真要它专注一件事就开始走神。沟通能力点满，能把死的说成活的，吵架基本赢，因为词太多。',
    tips: [
      '别试图困住它，给空间它反而离不开你',
      '聊天千万不能没意思，没新鲜话题它会神游',
      '它说"随便"的时候是真的随便，别脑补深意',
      '别拿它前后说的话对账，它真的会忘',
    ],
  },
  {
    id: 'cancer', name: '巨蟹座', latin: 'Cancer', symbol: '♋',
    date: '6.22 – 7.22', element: '水', modality: '本位', planet: '月亮',
    color: WATER,
    position: [-1.2, -0.6, 0.8],
    stars: [
      { id: 'c1', name: 'Acubens',    x:  0.4, y: -0.4, z: 0.0, m: 4.2 },
      { id: 'c2', name: 'Asellus B.', x:  0.1, y:  0.1, z: 0.0, m: 3.5 },
      { id: 'c3', name: 'Asellus A.', x: -0.1, y:  0.2, z: 0.0, m: 4.7 },
      { id: 'c4', name: 'Tarf',       x:  0.5, y: -0.7, z: 0.0, m: 3.5 },
      { id: 'c5', name: 'Iota Cnc',   x: -0.2, y:  0.6, z: 0.0, m: 4.0 },
    ],
    lines: [['c5','c3'],['c3','c2'],['c2','c1'],['c1','c4']],
    personality: '外壳硬，内里软到稀里哗啦。情绪上来了一秒钟掉眼泪，但绝不在你面前掉。记仇也记恩，谁对它好十年后还记得清清楚楚。',
    style: '把家、把人、把回忆都护得死死的。决定之前要反复琢磨，看似优柔寡断其实是怕伤到人。喜欢就拼命付出，不喜欢直接装死。',
    tips: [
      '它情绪低落不是矫情，先抱抱再说',
      '不要在它家人面前说它不好，绝对底线',
      '小礼物、小惊喜、纪念日，比你想的重要',
      '你说一句重话它能反复想三天，吵架嘴下留情',
    ],
  },
  {
    id: 'leo', name: '狮子座', latin: 'Leo', symbol: '♌',
    date: '7.23 – 8.22', element: '火', modality: '固定', planet: '太阳',
    color: FIRE,
    position: [2.4, 1.0, 3.2],
    stars: [
      { id: 'l1', name: 'Regulus',   x: -0.3, y: -0.5, z: 0.0, m: 1.4 },
      { id: 'l2', name: 'Algieba',   x: -0.2, y: -0.05, z: 0.0, m: 2.2 },
      { id: 'l3', name: 'Adhafera',  x: -0.3, y:  0.2, z: 0.0, m: 3.4 },
      { id: 'l4', name: 'Rasalas',   x: -0.5, y:  0.4, z: 0.0, m: 3.8 },
      { id: 'l5', name: 'Algenubi',  x: -0.6, y:  0.15, z: 0.0, m: 3.5 },
      { id: 'l6', name: 'Zosma',     x:  0.4, y:  0.2, z: 0.0, m: 2.5 },
      { id: 'l7', name: 'Denebola',  x:  0.7, y:  0.0, z: 0.0, m: 2.1 },
      { id: 'l8', name: 'Chertan',   x:  0.4, y: -0.2, z: 0.0, m: 3.3 },
    ],
    lines: [['l5','l4'],['l4','l3'],['l3','l2'],['l2','l1'],['l2','l6'],['l6','l7'],['l7','l8'],['l8','l1']],
    personality: '走到哪里都自带聚光灯，自信是天生的不是装的。要面子但不虚伪，对自己人是真的大方。被冷落时表面云淡风轻心里已经爆炸。',
    style: '做事爱走大方向，细节交给别人。喜欢被需要、被仰望，会主动揽事顶事。一旦决定保护谁，那就是用全部光芒罩住的那种。',
    tips: [
      '夸它要大声、当众、真心，私下夸效果减半',
      '别在公共场合驳它面子，回家关起门怎么说都行',
      '它对你好的时候请明显地接住，它需要回响',
      '别和它比谁更厉害，捧它它反而把功劳让给你',
    ],
  },
  {
    id: 'virgo', name: '处女座', latin: 'Virgo', symbol: '♍',
    date: '8.23 – 9.22', element: '土', modality: '变动', planet: '水星',
    color: EARTH,
    position: [-2.2, 1.5, 1.0],
    stars: [
      { id: 'v1', name: 'Spica',    x:  0.2, y: -0.6, z: 0.0, m: 1.0 },
      { id: 'v2', name: 'Porrima',  x: -0.1, y: -0.2, z: 0.0, m: 2.7 },
      { id: 'v3', name: 'Auva',     x: -0.4, y:  0.05, z: 0.0, m: 3.4 },
      { id: 'v4', name: 'Vindemia.',x: -0.6, y:  0.3, z: 0.0, m: 2.8 },
      { id: 'v5', name: 'Zavijava', x: -0.8, y:  0.55, z: 0.0, m: 3.6 },
      { id: 'v6', name: 'Heze',     x:  0.0, y: -0.4, z: 0.0, m: 3.4 },
      { id: 'v7', name: 'Syrma',    x:  0.45, y: -0.4, z: 0.0, m: 4.1 },
    ],
    lines: [['v5','v4'],['v4','v3'],['v3','v2'],['v2','v6'],['v6','v1'],['v1','v7']],
    personality: '不是挑别人，是挑自己。脑子里有一套精细到刻度的标准，达不到自己先难受。看着冷静，其实内心戏密密麻麻每天都在自我审判。',
    style: '一件事能拆成十二步，每一步都要做到位。该批评的当面就说，但出发点是真为你好。讨厌敷衍、讨厌将就、最讨厌别人替它做决定。',
    tips: [
      '它指出问题不是嫌弃你，是它表达关心的方式',
      '别说"差不多就行了"，它会觉得你不上心',
      '它批评自己的时候请认真接住，别打哈哈过去',
      '它需要被理解大于被夸，听懂它的话比赞美管用',
    ],
  },
  {
    id: 'libra', name: '天秤座', latin: 'Libra', symbol: '♎',
    date: '9.23 – 10.23', element: '风', modality: '本位', planet: '金星',
    color: AIR,
    position: [1.0, -1.2, 2.6],
    stars: [
      { id: 'b1', name: 'Zubenelg.', x: -0.4, y: -0.2, z: 0.0, m: 2.7 },
      { id: 'b2', name: 'Zubenes.',  x:  0.3, y:  0.4, z: 0.0, m: 2.6 },
      { id: 'b3', name: 'Brachium',  x: -0.5, y: -0.6, z: 0.0, m: 3.3 },
      { id: 'b4', name: 'Zubenel.',  x:  0.4, y: -0.5, z: 0.0, m: 3.9 },
    ],
    lines: [['b3','b1'],['b1','b2'],['b2','b4'],['b4','b1']],
    personality: '看上去人间和气，其实心里那架秤一直在称。讨厌冲突所以会先笑、先让，但这不代表它没意见。颜值、品位、氛围对它都重要，不是肤浅是天生敏感。',
    style: '决定一件事能纠结到天荒地老，因为它真的能看到每一面。喜欢对话、讨论、达成共识，最擅长把对立的两个人撮合到一起。',
    tips: [
      '它说"都行""你定"是真没想法的时候，别逼它选',
      '别在它面前态度粗糙，它对气氛极度敏感',
      '吵架也要好好说话，不然它会直接把人静音',
      '帮它做小决定（吃什么、看哪部）就是帮大忙',
    ],
  },
  {
    id: 'scorpio', name: '天蝎座', latin: 'Scorpio', symbol: '♏',
    date: '10.24 – 11.22', element: '水', modality: '固定', planet: '冥王星',
    color: WATER,
    position: [-2.6, -0.2, -1.2],
    stars: [
      { id: 's1', name: 'Antares',  x:  0.0, y:  0.1, z: 0.0, m: 1.0 },
      { id: 's2', name: 'Graffias', x: -0.4, y:  0.6, z: 0.0, m: 2.6 },
      { id: 's3', name: 'Dschubba', x: -0.2, y:  0.4, z: 0.0, m: 2.3 },
      { id: 's4', name: 'Pi Sco',   x: -0.3, y:  0.55, z: 0.0, m: 2.9 },
      { id: 's5', name: 'Sargas',   x:  0.5, y: -0.7, z: 0.0, m: 1.9 },
      { id: 's6', name: 'Shaula',   x:  0.65, y: -0.5, z: 0.0, m: 1.6 },
      { id: 's7', name: 'Lesath',   x:  0.7, y: -0.45, z: 0.0, m: 2.7 },
      { id: 's8', name: 'Epsilon',  x:  0.3, y: -0.4, z: 0.0, m: 2.3 },
    ],
    lines: [['s2','s3'],['s3','s4'],['s3','s1'],['s1','s8'],['s8','s5'],['s5','s6'],['s6','s7']],
    personality: '看一眼能看到第三层，谁在演戏、谁在敷衍它都明白，就是不戳破。爱起来用命，恨起来也用命，对它来说没有"差不多"这件事。',
    style: '不轻易交底，但一旦认你就是认到底。喜欢主动权，讨厌被牵着走。报仇是真的会报，但前提是你先动手。沉默的时候最可怕，那是它在重新评估你。',
    tips: [
      '不要骗它，再小的谎都不要，它真的看得出来',
      '不要试探它的底线，它的底线没有第二次',
      '它沉默不一定是生气，可能是在消化情绪，给点时间',
      '别在它面前提前任，无论怎么提都不行',
    ],
  },
  {
    id: 'sagittarius', name: '射手座', latin: 'Sagittarius', symbol: '♐',
    date: '11.23 – 12.21', element: '火', modality: '变动', planet: '木星',
    color: FIRE,
    position: [1.4, -2.4, -0.8],
    stars: [
      { id: 'q1', name: 'Kaus Aus.',x:  0.0,  y: -0.1, z: 0.0, m: 1.8 },
      { id: 'q2', name: 'Nunki',    x:  0.4,  y:  0.3, z: 0.0, m: 2.1 },
      { id: 'q3', name: 'Ascella',  x:  0.55, y:  0.2, z: 0.0, m: 2.6 },
      { id: 'q4', name: 'Kaus Med.',x: -0.05, y:  0.15, z: 0.0, m: 2.7 },
      { id: 'q5', name: 'Kaus Bor.',x: -0.1,  y:  0.4, z: 0.0, m: 2.8 },
      { id: 'q6', name: 'Alnasl',   x: -0.3,  y:  0.0, z: 0.0, m: 3.0 },
    ],
    lines: [['q6','q1'],['q1','q4'],['q4','q5'],['q5','q2'],['q2','q3'],['q3','q1']],
    personality: '嘴巴像没装拉链，心里想啥说啥，说完才反应过来对方脸色变了。乐观到有点离谱，世界塌一半也能开玩笑。讨厌被定义、讨厌被绑住，自由比什么都重要。',
    style: '说走就走，三句话决定旅行目的地。容易上头，热情来得快走得也快。给承诺很豪气，但执行力得看心情，做计划不如赌运气。',
    tips: [
      '它说话不过脑请别太往心里去，没恶意',
      '不要管它太死，越收得紧它越想跑',
      '陪它探索新东西，它对死水一潭的关系会失去兴趣',
      '别和它讲大道理，幽默感比说教好用一万倍',
    ],
  },
  {
    id: 'capricorn', name: '摩羯座', latin: 'Capricorn', symbol: '♑',
    date: '12.22 – 1.19', element: '土', modality: '本位', planet: '土星',
    color: EARTH,
    position: [-3.0, -1.6, 1.6],
    stars: [
      { id: 'p1', name: 'Algedi',   x: -0.55, y:  0.4, z: 0.0, m: 3.6 },
      { id: 'p2', name: 'Dabih',    x: -0.45, y:  0.3, z: 0.0, m: 3.0 },
      { id: 'p3', name: 'Nashira',  x:  0.45, y:  0.0, z: 0.0, m: 3.7 },
      { id: 'p4', name: 'Deneb Al.',x:  0.6,  y:  0.05, z: 0.0, m: 2.8 },
      { id: 'p5', name: 'Theta Cap',x:  0.2,  y: -0.2, z: 0.0, m: 4.0 },
      { id: 'p6', name: 'Iota Cap', x:  0.05, y: -0.05, z: 0.0, m: 4.2 },
    ],
    lines: [['p1','p2'],['p2','p6'],['p6','p5'],['p5','p3'],['p3','p4'],['p4','p2']],
    personality: '不太相信运气，只相信自己干出来的成果。表面冷淡其实心里有一团火，只是不轻易给人看。情绪自己消化、压力自己扛，有事先解决再说，不爱诉苦。',
    style: '目标清晰、节奏稳定，认定的路慢慢走也能走到顶。务实到不解风情，但答应的事永远算数。喜欢一个人会非常克制地表达，但行动上把所有事都安排好。',
    tips: [
      '别说大话空话，它在心里默默扣分',
      '它累了不会主动说，请你先看出来',
      '陪伴比甜言蜜语有用，长期稳定它最受用',
      '它的"不需要帮忙"通常是真的，请尊重边界',
    ],
  },
  {
    id: 'aquarius', name: '水瓶座', latin: 'Aquarius', symbol: '♒',
    date: '1.20 – 2.18', element: '风', modality: '固定', planet: '天王星',
    color: AIR,
    position: [-1.4, 2.0, -1.6],
    stars: [
      { id: 'w1', name: 'Sadalsuud',x: -0.6, y:  0.4, z: 0.0, m: 2.9 },
      { id: 'w2', name: 'Sadalmel.',x: -0.2, y:  0.3, z: 0.0, m: 3.0 },
      { id: 'w3', name: 'Sadachbia',x:  0.05, y:  0.4, z: 0.0, m: 3.8 },
      { id: 'w4', name: 'Skat',     x:  0.4, y: -0.3, z: 0.0, m: 3.3 },
      { id: 'w5', name: 'Ancha',    x:  0.1, y:  0.0, z: 0.0, m: 4.2 },
      { id: 'w6', name: 'Albali',   x: -0.7, y:  0.0, z: 0.0, m: 3.7 },
    ],
    lines: [['w6','w1'],['w1','w2'],['w2','w3'],['w2','w5'],['w5','w4']],
    personality: '脑回路自带卫星导航，永远在想别人没想到的角度。看似冷淡其实是太理智，对人类整体有大爱，对身边人反而容易抽离。讨厌随大流，越流行越要反着来。',
    style: '决定起来不讲感情讲逻辑，亲妈劝都没用。喜欢和懂的人深度聊，不喜欢应酬式社交。承诺的事不太爱说出口，但事到临头会做，只是别指望它温柔交代。',
    tips: [
      '别要求它热情，它的关心藏在不动声色里',
      '不要逼它表态，它怕被绑定',
      '吵架别上情绪，讲事实、摆逻辑，它才听得进去',
      '它一个人安静的时候是在充电，别打扰',
    ],
  },
  {
    id: 'pisces', name: '双鱼座', latin: 'Pisces', symbol: '♓',
    date: '2.19 – 3.20', element: '水', modality: '变动', planet: '海王星',
    color: WATER,
    position: [0.3, 0.6, -0.4],
    stars: [
      { id: 'i1', name: 'Alrescha', x:  0.0,  y: -0.1, z: 0.0, m: 3.8 },
      { id: 'i2', name: 'Fum al S.',x:  0.5,  y: -0.4, z: 0.0, m: 4.5 },
      { id: 'i3', name: 'Eta Psc',  x:  0.4,  y:  0.5, z: 0.0, m: 3.6 },
      { id: 'i4', name: 'Gamma Psc',x:  0.6,  y:  0.65, z: 0.0, m: 3.7 },
      { id: 'i5', name: 'Omega Psc',x: -0.4,  y: -0.3, z: 0.0, m: 4.0 },
      { id: 'i6', name: 'Iota Psc', x: -0.6,  y:  0.0, z: 0.0, m: 4.1 },
      { id: 'i7', name: 'Theta Psc',x: -0.7,  y:  0.3, z: 0.0, m: 4.3 },
    ],
    lines: [['i2','i1'],['i1','i3'],['i3','i4'],['i1','i5'],['i5','i6'],['i6','i7']],
    personality: '情绪天线 24 小时开机，能接收到别人没说出口的难过。爱做梦，对世界保留一点天真。心软到不会拒绝，结果常常委屈自己成全别人。',
    style: '凭感觉走，逻辑反而是后到的。喜欢氛围、艺术、温柔的东西，对粗暴的环境会本能逃跑。看起来软，但被伤透后是真的会消失，连个招呼都不打。',
    tips: [
      '它哭不一定要解决方案，先抱着就够了',
      '别用冷暴力，它会自己脑补出最坏的剧情',
      '它说"没事"通常都有事，再问一句它就崩了',
      '保护它的小幻想，别用现实把它戳醒',
    ],
  },
]
