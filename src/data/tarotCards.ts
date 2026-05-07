export interface TarotCard {
  id: string
  name: string
  zhName: string
  roman: string
  type: 'major' | 'minor'
  suit?: string
  number?: number
  upright: string
  reversed: string
  keywords: string[]
  image: {
    symbol: string
    figure: string
    scene: string
    palette: [string, string, string]
  }
}

const major = (
  id: string,
  number: number,
  name: string,
  zhName: string,
  roman: string,
  upright: string,
  reversed: string,
  keywords: string[],
  symbol: string,
  figure: string,
  scene: string,
  palette: [string, string, string]
): TarotCard => ({
  id,
  name,
  zhName,
  roman,
  type: 'major',
  number,
  upright,
  reversed,
  keywords,
  image: { symbol, figure, scene, palette },
})

export const majorArcana: TarotCard[] = [
  major('fool', 0, 'The Fool', '愚者', 'LE MAT', '新的开始、自由、天真、冒险精神，也代表愿意迈出未知的第一步。', '鲁莽、判断不足、准备不充分，或在自由里失去方向。', ['新开始', '自由', '冒险'], 'white-sun', 'traveler', 'cliff', ['#f7ddb1', '#6fb8b5', '#d55a4a']),
  major('magician', 1, 'The Magician', '魔术师', 'LE BATELEUR', '显化、行动力、资源整合，说明你已经具备启动事情的工具。', '操控、计划不足、能力没有被真正使用，容易想得多做得少。', ['显化', '意志', '资源'], 'lemniscate', 'mage', 'altar', ['#f1c36d', '#bc3f45', '#2d6f95']),
  major('high-priestess', 2, 'The High Priestess', '女祭司', 'LA PAPESSE', '直觉、秘密、潜意识与内在智慧，答案需要安静地向内看。', '与直觉断开、信息不透明、被表象干扰，暂时不宜急着定论。', ['直觉', '秘密', '内在'], 'moon', 'oracle', 'pillars', ['#d8d9ef', '#24366f', '#0f1026']),
  major('empress', 3, 'The Empress', '皇后', "L'IMPERATRICE", '丰盛、滋养、美感、创造力，事情正在进入生长和孕育阶段。', '依赖、停滞、过度照顾他人，或创造力被消耗。', ['丰盛', '滋养', '创造'], 'venus', 'queen', 'garden', ['#f1b6a8', '#4f8b54', '#c69037']),
  major('emperor', 4, 'The Emperor', '皇帝', "L'EMPEREUR", '秩序、结构、边界、掌控力，需要用清晰规则稳定局面。', '僵化、控制欲、冷硬，或缺少真正有效的纪律。', ['秩序', '权威', '边界'], 'ram', 'king', 'throne', ['#c94b3b', '#393a42', '#d8a24a']),
  major('hierophant', 5, 'The Hierophant', '教皇', 'LE PAPE', '传统、导师、信念系统，适合学习经验、遵循成熟路径。', '挑战惯例、寻找个人信念，也可能代表被规则束缚。', ['传统', '导师', '信念'], 'keys', 'priest', 'temple', ['#d8c48e', '#416477', '#7a2f2f']),
  major('lovers', 6, 'The Lovers', '恋人', "L'AMOUREUX", '关系、选择、价值一致，提醒你听见真实的心意。', '失衡、犹豫、价值不一致，关系或选择里有未说清的部分。', ['关系', '选择', '合一'], 'heart', 'twins', 'eden', ['#f1b7c2', '#6d9a6f', '#de8a3b']),
  major('chariot', 7, 'The Chariot', '战车', 'LE CHARIOT', '推进、胜利、方向感和意志力，适合主动掌舵。', '方向混乱、阻力增大、意志分散，需要重新校准目标。', ['胜利', '推进', '掌控'], 'wheels', 'rider', 'road', ['#d7dde8', '#25455f', '#b4773d']),
  major('strength', 8, 'Strength', '力量', 'LA FORCE', '勇气、温柔的掌控、内在力量，真正的力量来自稳定而非强迫。', '自我怀疑、急躁、用蛮力处理细腻问题，容易越用力越紧。', ['勇气', '温柔', '驯服'], 'lion', 'guardian', 'field', ['#e4b45f', '#9b493f', '#f5df9e']),
  major('hermit', 9, 'The Hermit', '隐士', "L'HERMITE", '独处、内省、智慧、灯火，适合暂时离开噪声寻找答案。', '孤立、退缩、害怕连接，或把沉思变成逃避。', ['独处', '智慧', '灯火'], 'lantern', 'sage', 'mountain', ['#c5d3d1', '#31444e', '#d6b35f']),
  major('wheel-of-fortune', 10, 'Wheel of Fortune', '命运之轮', 'ROVE DE FORTVNE', '周期、转机、命运流动，局势正在进入变化节点。', '延迟、重复旧模式、过度想控制结果，需要顺势调整。', ['周期', '转机', '命运'], 'wheel', 'sphinx', 'sky', ['#d7a84f', '#315a86', '#8f3c54']),
  major('justice', 11, 'Justice', '正义', 'LA IVSTICE', '公平、真相、责任、因果，适合基于事实做判断。', '回避责任、不公平、信息失衡，决定前需要看清代价。', ['公平', '真相', '裁决'], 'scales', 'judge', 'court', ['#cf3657', '#253f54', '#d8c17a']),
  major('hanged-man', 12, 'The Hanged Man', '倒吊人', 'LE PENDV', '暂停、臣服、换位视角，暂时放手会带来新的理解。', '抗拒、拖延、牺牲感过重，卡住不是因为不能动，而是不愿换角度。', ['暂停', '换位', '放手'], 'halo', 'suspended', 'tree', ['#80a8a4', '#704b33', '#e2cf89']),
  major('death', 13, 'Death', '死神', 'LA MORT', '结束、蜕变、更新，旧阶段正在退出，为新阶段腾出空间。', '抗拒改变、停滞、害怕结束，越抓紧旧物越难前进。', ['结束', '蜕变', '更新'], 'rose', 'reaper', 'river', ['#20242b', '#f3efe0', '#a33d34']),
  major('temperance', 14, 'Temperance', '节制', 'TEMPERANCE', '调和、疗愈、耐心、平衡，适合缓慢整合而不是激烈推进。', '过量、失衡、急于求成，能量散乱需要重新配比。', ['调和', '疗愈', '平衡'], 'cups', 'angel', 'stream', ['#d7e5dd', '#5d8fa4', '#d99959']),
  major('devil', 15, 'The Devil', '恶魔', 'LE DIABLE', '欲望、束缚、阴影、物质拉力，提醒你看见真正困住自己的东西。', '释放、脱离执念、打破限制性信念，开始从旧绑定中抽身。', ['束缚', '欲望', '阴影'], 'horns', 'shadow', 'cavern', ['#271826', '#9b2f35', '#d27b39']),
  major('tower', 16, 'The Tower', '高塔', 'LA MAISON DIEV', '突变、崩塌、揭示、觉醒，虚假的结构会被迫松动。', '害怕变化、回避必要的重建，表面的稳定可能并不可靠。', ['崩塌', '觉醒', '雷击'], 'lightning', 'tower', 'storm', ['#1b2638', '#e8cc5a', '#b84338']),
  major('star', 17, 'The Star', '星星', "L'ETOILE", '希望、信念、净化、愿景，适合恢复信心并看向更远处。', '失望、疲惫、信念感下降，需要先补充能量再谈远方。', ['希望', '净化', '愿景'], 'star', 'muse', 'spring', ['#bed7eb', '#4568a6', '#e6c25f']),
  major('moon', 18, 'The Moon', '月亮', 'LA LVNE', '梦境、幻象、潜意识、恐惧，事情还在雾里，需要辨认直觉与投射。', '迷雾散去、恐惧释放、混乱逐渐变清晰，但仍需耐心确认。', ['梦境', '幻象', '潜意识'], 'crescent', 'wolf', 'tide', ['#c7cce2', '#253057', '#78659b']),
  major('sun', 19, 'The Sun', '太阳', 'LE SOLEIL', '喜悦、生命力、成功、开放，事情有明亮、坦荡的推进力量。', '短暂低落、清晰度不足、勉强乐观，需要回到真实感受。', ['喜悦', '生命力', '成功'], 'sun', 'child', 'wall', ['#f4c646', '#ed8a39', '#5d9f75']),
  major('judgement', 20, 'Judgement', '审判', 'LE JVGEMENT', '召唤、复苏、觉醒、责任，某个重要阶段正在被重新评估。', '自我怀疑、逃避召唤、内在批判过强，尚未准备好回应改变。', ['召唤', '复苏', '觉醒'], 'trumpet', 'angel', 'graves', ['#e7d9bd', '#567ea4', '#ad5148']),
  major('world', 21, 'The World', '世界', 'LE MONDE', '完成、整合、圆满、成就，意味着一个周期成熟收束。', '未完成的课题、缺少闭环、急着跳到下一步，需要补上最后一环。', ['完成', '整合', '圆满'], 'wreath', 'dancer', 'cosmos', ['#4f8c76', '#d7b65b', '#44365e']),
]

export const tarotCards = majorArcana
