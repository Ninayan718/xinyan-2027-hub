/* 小言 2027 总台 · 静态内容（忠实于年度总结报告；月度/周度为按季度目标推算的建议值，可调整） */
const CONTENT = {
  title: '小言的 2027 总台',
  subtitle: '方向 → 季 / 月 / 周 / 日 → 反馈 → 优化',

  // 三大方向
  directions: [
    {
      id: 'money', tag: '方向一 · 钱', name: '清到 0 · 从亏到稳', color: 'green',
      goal: '库存 359 → 0；月净利向 3 万爬坡（12-12 自定的北极星）',
      path: 'Q1 ≥3,000 → Q2 ≥8,000 → Q3 ≥12,000 → Q4 冲 15,000+',
      method: '每周二周报核算 → 三源诊断 → 单变量调广告（先否定→再降价→最后关停）'
    },
    {
      id: 'name', tag: '方向二 · 名', name: '立起来 · 先练命中', color: 'coral',
      goal: '双号周更，不追粉丝；质量看「30 天中位阅读 ≥300」',
      path: '「小言在路上」周更视频 ≥45 期；「小言的爱与成长」周更 1~2 篇，主攻「把乱账讲清楚」',
      method: '星球/陪跑推迟到 Q3 决策点：净增关注≥100 且有人主动问才开'
    },
    {
      id: 'self', tag: '方向三 · 己', name: '稳得住 · 不透支', color: 'amber',
      goal: '年底 105 斤（月降≤2 斤健康线）；日记覆盖 ≥80%',
      path: '漏了不算断；儿子的成长书每月顺手攒一章，不设 KPI；股息池照常自动跑',
      method: '不节食、不算卡路里，按慢慢瘦「三不」；全年不新增交易系统'
    }
  ],

  // 季度战役
  quarters: [
    { q: 'Q1', title: '定型 + 攻坚', items: ['库存 ≤150，月净利 ≥3,000', '双账号周更节奏跑满 12 周', '「第一笔钱」系列 4 条视频发完'], profitTarget: 3000, stockTarget: 150 },
    { q: 'Q2', title: '见钱 + 见人', items: ['月净利 ≥8,000，库存 ≤80', '4 月底数据校准：中位阅读<200 只改选题不改频率', '尝试第一件低成本实物（纸质记录本）'], profitTarget: 8000, stockTarget: 80 },
    { q: 'Q3', title: '收网 + 放大', items: ['库存 ≤50，月净利 ≥12,000', '星球/陪跑决策点（净增≥100 且有人问才开）', '旺季前固化内容排期'], profitTarget: 12000, stockTarget: 50 },
    { q: 'Q4', title: '清零 + 收官', items: ['库存 = 0，月净利冲 15,000+', '成长书 2027 卷打印成册', '年度复盘 + 2028 规划'], profitTarget: 15000, stockTarget: 0 }
  ],

  // 月度里程碑（按季度目标线性拆的建议值，可调整；metric+target 用于自动算进度/偏离）
  // dir: money / name / self
  months: [
    { id: '2027-01', q: 'Q1', label: '1 月', goals: [
      { id: 'm01-stock', dir: 'money', text: '库存 ≤260', metric: 'stock', target: 260, dirRule: 'lower' },
      { id: 'm01-profit', dir: 'money', text: '月净利 ≥1,000（起步）', metric: 'profit', target: 1000, dirRule: 'higher' },
      { id: 'm01-name', dir: 'name', text: '双号周更跑满 4 周；「第一笔钱」系列发前 2 条' },
      { id: 'm01-self', dir: 'self', text: '日记 ≥80%；按慢慢瘦「三不」起步，不称体重焦虑' }
    ]},
    { id: '2027-02', q: 'Q1', label: '2 月', goals: [
      { id: 'm02-stock', dir: 'money', text: '库存 ≤205', metric: 'stock', target: 205, dirRule: 'lower' },
      { id: 'm02-profit', dir: 'money', text: '月净利 ≥2,000', metric: 'profit', target: 2000, dirRule: 'higher' },
      { id: 'm02-name', dir: 'name', text: '双号周更满 4 周；「第一笔钱」后 2 条发完' },
      { id: 'm02-self', dir: 'self', text: '日记 ≥80%；体重月降 ≤2 斤' }
    ]},
    { id: '2027-03', q: 'Q1', label: '3 月', goals: [
      { id: 'm03-stock', dir: 'money', text: '库存 ≤150（Q1 达标）', metric: 'stock', target: 150, dirRule: 'lower' },
      { id: 'm03-profit', dir: 'money', text: '月净利 ≥3,000（Q1 达标）', metric: 'profit', target: 3000, dirRule: 'higher' },
      { id: 'm03-name', dir: 'name', text: 'Q1 12 周周更跑满，做一次季度数据复盘' },
      { id: 'm03-self', dir: 'self', text: '日记 ≥80%；成长书 2027 卷攒第 1 章' }
    ]},
    { id: '2027-04', q: 'Q2', label: '4 月', goals: [
      { id: 'm04-stock', dir: 'money', text: '库存 ≤120', metric: 'stock', target: 120, dirRule: 'lower' },
      { id: 'm04-profit', dir: 'money', text: '月净利 ≥4,500', metric: 'profit', target: 4500, dirRule: 'higher' },
      { id: 'm04-name', dir: 'name', text: '4 月底数据校准：中位阅读<200 只改选题不改频率' },
      { id: 'm04-self', dir: 'self', text: '日记 ≥80%；体重月降 ≤2 斤' }
    ]},
    { id: '2027-05', q: 'Q2', label: '5 月', goals: [
      { id: 'm05-stock', dir: 'money', text: '库存 ≤100', metric: 'stock', target: 100, dirRule: 'lower' },
      { id: 'm05-profit', dir: 'money', text: '月净利 ≥6,000', metric: 'profit', target: 6000, dirRule: 'higher' },
      { id: 'm05-name', dir: 'name', text: '第一件低成本实物（纸质记录本）做出来' },
      { id: 'm05-self', dir: 'self', text: '日记 ≥80%；成长书攒第 2 章' }
    ]},
    { id: '2027-06', q: 'Q2', label: '6 月', goals: [
      { id: 'm06-stock', dir: 'money', text: '库存 ≤80（Q2 达标）', metric: 'stock', target: 80, dirRule: 'lower' },
      { id: 'm06-profit', dir: 'money', text: '月净利 ≥8,000（Q2 达标）', metric: 'profit', target: 8000, dirRule: 'higher' },
      { id: 'm06-name', dir: 'name', text: '半年数据复盘，定下半年选题线' },
      { id: 'm06-self', dir: 'self', text: '日记 ≥80%；半年身体状态回看' }
    ]},
    { id: '2027-07', q: 'Q3', label: '7 月', goals: [
      { id: 'm07-stock', dir: 'money', text: '库存 ≤65', metric: 'stock', target: 65, dirRule: 'lower' },
      { id: 'm07-profit', dir: 'money', text: '月净利 ≥9,500', metric: 'profit', target: 9500, dirRule: 'higher' },
      { id: 'm07-name', dir: 'name', text: '旺季前固化内容排期；中位阅读向 300 靠' },
      { id: 'm07-self', dir: 'self', text: '日记 ≥80%；体重月降 ≤2 斤' }
    ]},
    { id: '2027-08', q: 'Q3', label: '8 月', goals: [
      { id: 'm08-stock', dir: 'money', text: '库存 ≤55', metric: 'stock', target: 55, dirRule: 'lower' },
      { id: 'm08-profit', dir: 'money', text: '月净利 ≥11,000', metric: 'profit', target: 11000, dirRule: 'higher' },
      { id: 'm08-name', dir: 'name', text: '双号周更不断；记录净增关注与主动询问' },
      { id: 'm08-self', dir: 'self', text: '日记 ≥80%；成长书攒第 3 章' }
    ]},
    { id: '2027-09', q: 'Q3', label: '9 月', goals: [
      { id: 'm09-stock', dir: 'money', text: '库存 ≤50（Q3 达标）', metric: 'stock', target: 50, dirRule: 'lower' },
      { id: 'm09-profit', dir: 'money', text: '月净利 ≥12,000（Q3 达标）', metric: 'profit', target: 12000, dirRule: 'higher' },
      { id: 'm09-name', dir: 'name', text: '星球/陪跑决策点（净增≥100 且有人主动问才开）' },
      { id: 'm09-self', dir: 'self', text: '日记 ≥80%；Q3 复盘' }
    ]},
    { id: '2027-10', q: 'Q4', label: '10 月', goals: [
      { id: 'm10-stock', dir: 'money', text: '库存 ≤30', metric: 'stock', target: 30, dirRule: 'lower' },
      { id: 'm10-profit', dir: 'money', text: '月净利 ≥13,000', metric: 'profit', target: 13000, dirRule: 'higher' },
      { id: 'm10-name', dir: 'name', text: '旺季内容节奏保持；周更不断' },
      { id: 'm10-self', dir: 'self', text: '日记 ≥80%；成长书 2027 卷开始收尾' }
    ]},
    { id: '2027-11', q: 'Q4', label: '11 月', goals: [
      { id: 'm11-stock', dir: 'money', text: '库存 ≤10', metric: 'stock', target: 10, dirRule: 'lower' },
      { id: 'm11-profit', dir: 'money', text: '月净利 ≥14,000', metric: 'profit', target: 14000, dirRule: 'higher' },
      { id: 'm11-name', dir: 'name', text: '双号周更；沉淀年度爆款选题' },
      { id: 'm11-self', dir: 'self', text: '日记 ≥80%；体重向 105 收尾' }
    ]},
    { id: '2027-12', q: 'Q4', label: '12 月', goals: [
      { id: 'm12-stock', dir: 'money', text: '库存 = 0（清仓完成）', metric: 'stock', target: 0, dirRule: 'lower' },
      { id: 'm12-profit', dir: 'money', text: '月净利 ≥15,000（冲 3 万北极星）', metric: 'profit', target: 15000, dirRule: 'higher' },
      { id: 'm12-name', dir: 'name', text: '年度内容数据复盘' },
      { id: 'm12-self', dir: 'self', text: '成长书 2027 卷打印成册 + 年度复盘 + 2028 规划' }
    ]}
  ],

  // 周度节奏（按方向，配合 weeklyActions）
  weekRhythm: [
    { dir: 'money', text: '周二上传周报→核算→一页行动清单；按当月库存目标均摊到每周清货（建议每周约 8~10 件，Q1）' },
    { dir: 'name', text: '「小言在路上」1 条视频 + 「爱与成长」1~2 篇；周日 10 分钟周复盘看 30 天中位阅读' },
    { dir: 'self', text: '慢慢瘦保底项每天做；周末一个小尝试；每周称一次体重只看趋势不评判' }
  ],

  // 每日动作
  dailyActions: [
    { id: 'diary', name: '三行日记', desc: '【瞬间】【我试的一个小动作】【结果／还没看】', tool: '今日记录 jinri-jilu' },
    { id: 'slim', name: '慢慢瘦保底 1 项', desc: '饭后走 10 分钟就算数，只做一项也没断', tool: '慢慢瘦 / 轻盈日记' },
    { id: 'lihen', name: '留痕两下（可选）', desc: '通勤／等电梯，记情境 + 余味', tool: '留痕' }
  ],

  // 每周动作（按星期几出现，0=周日 ... 6=周六）
  weeklyActions: [
    { id: 'report', name: '周报核算', desc: '上传周报 → 核算 → 一页行动清单', tool: '亚马逊工作台', days: [2] },
    { id: 'review', name: '10 分钟周复盘', desc: '看「今天往哪条线走了吗」', tool: '今日记录·周复盘', days: [0] },
    { id: 'try', name: '一个周末小尝试', desc: '兴趣探索，不算 KPI', tool: '12-07 项目照旧', days: [0, 6] }
  ],

  // 关键数字
  metrics: [
    { id: 'stock', name: '剩余库存', unit: '件', start: 359, target: 0, lowerBetter: true, hint: '359 → 0，进度以工作台最新数据为准' },
    { id: 'profit', name: '本月净利', unit: '元', start: 0, target: 3000, lowerBetter: false, dynamicTarget: true, hint: '目标按当前季度自动切换，北极星 3 万/月' },
    { id: 'read', name: '30天中位阅读', unit: '次', start: 0, target: 300, lowerBetter: false, hint: '双号 30 天累计阅读中位数 ≥300' },
    { id: 'weight', name: '体重', unit: '斤', start: 121, target: 105, lowerBetter: true, hint: '起点可在看板改；月降 ≤2 斤为健康线' }
  ],

  // 不做清单
  donts: [
    '不新增任何月费订阅工具（Sif / H10 / 优麦云类）',
    '不做需要资质认证的事，不承诺结果的课程收费',
    '不在笔记／评论里贴站外链接（导流高风险）',
    '不写老公儿子的具体事件（11-24 定的隐私边界）',
    '数据差时禁止加更「发泄式补偿」，只允许改选题',
    '不新开第 26 个工具，除非先停掉一个旧的'
  ],

  // 风险预案
  risks: [
    { risk: '现金流吃紧', signal: '连续 3 个月月净利 <2,000 且库存下降 <30%', plan: '重估清仓策略（降价加速／换渠道清），不硬扛；清仓是止损不是面子' },
    { risk: '数据低迷自我怀疑', signal: '连续 4 周单篇阅读 <100', plan: '只允许带 30 天窗口复盘选题，禁止发「我是不是不适合」的结论' },
    { risk: '健康反弹', signal: '月降 >2 斤或出现节食冲动', plan: '回慢慢瘦「三不」原则；PCOS 减脂慢就是快' },
    { risk: '家庭时间被挤占', signal: '一周 3 天以上 23 点后还在发内容', plan: '自动降档：内容周更改双周更，优先还给出觉和儿子' }
  ],

  // 年度三句话
  ending: [
    '先清到 0，再谈从 0 到 1',
    '信任是副产品，记录是主产品',
    '多来几个三分钟——但每个三分钟，都落在同一条线上'
  ]
};
