export const spreads = {
  'single-card': {
    name: '单张指引',
    subtitle: '当下提醒',
    positions: ['核心提醒'],
    bestFor: ['快速判断', '每日指引', '一个明确问题'],
  },
  'three-card': {
    name: '三张牌阵',
    subtitle: '过去 / 现在 / 未来',
    positions: ['过去', '现在', '未来'],
    bestFor: ['趋势判断', '近期运势', '关系走向'],
  },
  'five-card': {
    name: '五张趋势',
    subtitle: '现状 / 阻碍 / 资源 / 变化 / 建议',
    positions: ['当前状态', '主要阻碍', '可用资源', '即将变化', '行动建议'],
    bestFor: ['事业', '财运', '学业', '中期趋势'],
  },
  relationship: {
    name: '关系牌阵',
    subtitle: '你 / 对方 / 连接 / 阻碍 / 走向',
    positions: ['你的状态', '对方状态', '关系连接', '隐藏阻碍', '发展走向'],
    bestFor: ['感情关系', '人际关系', '复合暧昧'],
  },
  decision: {
    name: '选择牌阵',
    subtitle: '选项 A / 选项 B / 隐藏变量 / 建议',
    positions: ['选项 A 倾向', '选项 B 倾向', '隐藏变量', '最终建议'],
    bestFor: ['二选一', '是否继续', '关键决策'],
  },
  'celtic-cross': {
    name: '凯尔特十字',
    subtitle: '完整局势、阻碍与结果',
    positions: [
      '当前局势',
      '核心挑战',
      '显意识目标',
      '过去根基',
      '近期影响',
      '近未来',
      '你的态度',
      '外部影响',
      '希望与恐惧',
      '最终走向',
    ],
    bestFor: ['复杂问题', '长期趋势', '完整复盘'],
  },
} as const
