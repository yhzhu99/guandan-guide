/**
 * 教学内容、情景案例与闯关题库数据
 * 牌码约定：S(♠) H(♥) C(♣) D(♦) + 2..10,J,Q,K,A；J1 = 小王，J2 = 大王
 */

// 首屏即时体验卡片：点击即可直观感受红桃逢人配变身
export const HERO_TEASER_MODES = [
  {
    id: 'sf',
    label: '红桃配补同花顺',
    level: '5',
    cards: ['S7', 'S8', 'S9', 'H5', 'SJ'],
    morphMap: { 3: '变 ♠10' },
    caption: '当前打 5，红桃 5 作为逢人配化身为黑桃 10，四张黑桃瞬间跃升为同花顺，直接大过五张炸弹。',
  },
  {
    id: 'bomb5',
    label: '红桃配升五张炸',
    level: '5',
    cards: ['SQ', 'HQ', 'CQ', 'DQ', 'H5'],
    morphMap: { 4: '变 Q' },
    caption: '四张 Q 原本只是最小一级炸弹，嵌入一张红桃 5 后立即升级为五张 Q 炸弹，火力直接跃升一档。',
  },
  {
    id: 'level',
    label: '级牌跃升压过 A',
    level: '5',
    cards: ['J2', 'J1', 'S5', 'SA', 'SK'],
    morphMap: {},
    caption: '当前打 5 时，全部 8 张 5 自动跃升到仅次于大小王的位置，黑桃 5 单张就能稳压黑桃 A。',
  },
];

// 第一关 1.1：2v2 团队名次与升级结果
export const TEAM_OUTCOMES = {
  double: {
    key: 'double',
    label: '双下（升 3 级）',
    deltaText: '+3 级',
    badgeName: '双下大胜',
    seats: {
      top: { role: '对家（队友）', medal: '二游', medalClass: 'is-second', ally: true },
      bottom: { role: '你（我方）', medal: '头游', medalClass: 'is-first', ally: true },
      left: { role: '上家（对手）', medal: '三游', medalClass: '', ally: false },
      right: { role: '下家（对手）', medal: '末游', medalClass: 'is-last', ally: false },
    },
    explanation: '你和坐在对面的搭档包揽前两名，对手双双垫底。我方连跳 3 级，且下局对手两人均需向我方进贡。',
  },
  single: {
    key: 'single',
    label: '单下（升 2 级）',
    deltaText: '+2 级',
    badgeName: '单下稳赢',
    seats: {
      top: { role: '对家（队友）', medal: '三游', medalClass: '', ally: true },
      bottom: { role: '你（我方）', medal: '头游', medalClass: 'is-first', ally: true },
      left: { role: '上家（对手）', medal: '二游', medalClass: 'is-second', ally: false },
      right: { role: '下家（对手）', medal: '末游', medalClass: 'is-last', ally: false },
    },
    explanation: '你抢下头游，队友守住第三名没有垫底。我方稳升 2 级，下局由对方末游向头游进贡一张最大牌。',
  },
  hold: {
    key: 'hold',
    label: '保级（升 1 级）',
    deltaText: '+1 级',
    badgeName: '险胜保级',
    seats: {
      top: { role: '对家（队友）', medal: '末游', medalClass: 'is-last', ally: true },
      bottom: { role: '你（我方）', medal: '头游', medalClass: 'is-first', ally: true },
      left: { role: '上家（对手）', medal: '二游', medalClass: 'is-second', ally: false },
      right: { role: '下家（对手）', medal: '三游', medalClass: '', ally: false },
    },
    explanation: '你虽拿到头游，但搭档不幸垫底。普通局仅升 1 级且双方免进贡；若正值打 A 决胜局，则判为“过 A 失败”。',
  },
};

// 第一关 1.2：逢人配三类高价值变身
export const WILD_DEMOS = {
  sf: {
    label: '补齐同花顺',
    beforeCards: ['C6', 'C7', 'C9', 'C10'],
    wildCard: 'H5',
    afterCards: ['C6', 'C7', 'H5', 'C9', 'C10'],
    morphMap: { 2: '变 ♣8' },
    note: '原本 4 张梅花差一张 8 只是零散单牌，放入逢人配后瞬间变成同花顺，直接拥有压制五张炸弹的火力。',
  },
  bomb: {
    label: '升级五张炸弹',
    beforeCards: ['SK', 'HK', 'CK', 'DK'],
    wildCard: 'H5',
    afterCards: ['SK', 'HK', 'CK', 'DK', 'H5'],
    morphMap: { 4: '变 K' },
    note: '四张 K 加上红桃逢人配立刻变成五张 K 炸弹，既能管住全场一切四张炸弹，又能节省宝贵的出牌手数。',
  },
  plate: {
    label: '拼出六张钢板',
    beforeCards: ['S8', 'H8', 'C8', 'S9', 'D9'],
    wildCard: 'H5',
    afterCards: ['S8', 'H8', 'C8', 'S9', 'D9', 'H5'],
    morphMap: { 5: '变 9' },
    note: '关键冲刺轮次，逢人配把“三个 8 + 一对 9”合体为 888999 钢板，一口气甩掉 6 张牌抢占头游先机。',
  },
};

// 第一关 1.3：炸弹金字塔
export const BOMB_PYRAMID = [
  {
    id: 'normal',
    rankNum: '底座',
    name: '常规牌型',
    hint: '单/对/三/顺/板',
    level: '5',
    cards: ['S9', 'H10', 'CJ', 'DQ', 'SK'],
    desc: '常规 7 种牌型只能在同牌型之间比大小，顺子不能压对子，钢板也不能压三带二。',
  },
  {
    id: 'b4',
    rankNum: '第 1 级',
    name: '四张炸弹',
    hint: '4 张同点',
    level: '5',
    cards: ['SA', 'HA', 'CA', 'DA'],
    desc: '四张同点数牌组成最小级别炸弹，可直接掀翻一切常规牌型；同为四炸时，级牌 4 炸最大。',
  },
  {
    id: 'b5',
    rankNum: '第 2 级',
    name: '五张炸弹',
    hint: '大过所有 4 炸',
    level: '5',
    cards: ['S6', 'H6', 'C6', 'D6', 'S6'],
    desc: '五张炸弹无视点数压制全部四张炸弹，哪怕五个 3 也能轻松管住四个级牌。',
  },
  {
    id: 'sf',
    rankNum: '第 3 级',
    name: '同花顺',
    hint: '大 5 炸 · 小 6 炸',
    level: '5',
    cards: ['H8', 'H9', 'H10', 'HJ', 'HQ'],
    desc: '同花色五连顺是掼蛋最经典的“中坚大杀器”：稳压五张炸弹，只怕六张及以上炸弹与天王炸。',
  },
  {
    id: 'b6',
    rankNum: '第 4 级',
    name: '六张以上炸',
    hint: '6 炸至 10 炸',
    level: '5',
    cards: ['S9', 'H9', 'C9', 'D9', 'S9', 'C9'],
    desc: '六张、七张直至十张炸弹（含逢人配），张数越多火力越大，六张 3 即可碾压皇家同花顺。',
  },
  {
    id: 'heaven',
    rankNum: '顶峰',
    name: '天王炸',
    hint: '双大王 + 双小王',
    level: '5',
    cards: ['J2', 'J2', 'J1', 'J1'],
    desc: '两张大王加两张小王组成四大天王，全场绝对无敌；红桃逢人配不能替代大小王来凑天王炸。',
  },
];

// 第一关 1.4：三手微型实战闭环（当前打 5）
export const MINI_LOOP_TURNS = [
  {
    turn: 1,
    title: '第一手 · 同型管上',
    level: '5',
    partnerCards: 6,
    partnerNote: '对家已过牌，等你接管',
    leftPlayLabel: '上家打出：对 10',
    targetCards: ['S10', 'C10'],
    hand: ['H5', 'S7', 'S8', 'S9', 'SJ', 'HK', 'DK', 'S4', 'C4', 'D3'],
    prompt: '上家打出「对 10」。请从手牌点选一对更大的牌管上，夺回出牌权（别把红桃 5 逢人配浪费在普通对子上）。',
    validate(selectedCards, evalResult) {
      const codes = selectedCards.map((c) => `${c.suit}${c.rank}`).sort();
      if (codes.length === 2 && codes[0] === 'DK' && codes[1] === 'HK') {
        return {
          ok: true,
          msg: '干脆利落！用「对 K」稳稳压过「对 10」，同时完整保留了红桃 5 逢人配与黑桃同花顺结构。',
        };
      }
      if (evalResult.canBeat && selectedCards.some((c) => c.suit === 'H' && c.rank === '5')) {
        return {
          ok: false,
          msg: '这样确实能管上，但把稀缺的红桃 5 逢人配拆去配普通对子太亏了！点选两张 K 直接管上试试。',
        };
      }
      if (evalResult.canBeat) {
        return {
          ok: false,
          msg: '尽量用「对 K」管上，把同花顺留给下一手关键反击！',
        };
      }
      return { ok: false, msg: evalResult.reason };
    },
  },
  {
    turn: 2,
    title: '第二手 · 逢人配掀桌',
    level: '5',
    partnerCards: 2,
    partnerNote: '对家报牌：仅剩 2 张！',
    leftPlayLabel: '上家打出：顺子 9-10-J-Q-K',
    targetCards: ['H9', 'C10', 'DJ', 'SQ', 'HK'],
    hand: ['H5', 'S7', 'S8', 'S9', 'SJ', 'S4', 'C4', 'D3'],
    prompt: '上家借大顺子 9-10-J-Q-K 企图冲刺！把你的「♥5 逢人配」与四张黑桃 ♠7 ♠8 ♠9 ♠J 一起打出，变身黑桃同花顺直接掀桌。',
    validate(selectedCards, evalResult) {
      if (evalResult.canBeat && evalResult.winningPlay?.type === 'straight_flush') {
        return {
          ok: true,
          msg: '漂亮！红桃 5 瞬间化身黑桃 10，轰出「黑桃 7-8-9-10-J 同花顺」强行断掉上家冲刺，牌权回到你手里！',
        };
      }
      return {
        ok: false,
        msg: evalResult.canBeat
          ? '试试选齐 ♠7、♠8、♠9、♠J 和 ♥5 五张牌，体验逢人配补齐同花顺的爆发力！'
          : `${evalResult.reason} 提示：选中 ♥5 + ♠7 ♠8 ♠9 ♠J 共 5 张牌。`,
      };
    },
  },
  {
    turn: 3,
    title: '第三手 · 送对家赢双下',
    level: '5',
    partnerCards: 2,
    partnerNote: '对家仅剩 2 张（此前连跟小对，极大概率是对子）',
    leftPlayLabel: '全场过牌 · 你手握自由出牌权',
    targetCards: null,
    hand: ['S4', 'C4', 'D3'],
    prompt: '对家只剩最后 2 张且暗示要对子，对手还剩 9 张牌。打出正确的一手送对家冲头游，下轮你接风甩掉尾牌锁定双下！',
    validate(selectedCards, evalResult) {
      if (evalResult.valid && evalResult.best?.type === 'pair') {
        return {
          ok: true,
          msg: '完美配合！你送出「对 4」，对家用大对直接走完拿头游，全场无人接牌由你接风甩出 ♦3 稳拿二游——实现双下，从打 5 直接跳升到打 8！',
        };
      }
      return {
        ok: false,
        msg: '如果这时出单张 ♦3，对家手里的对子会被拆散，容易被对手用大单拦截。选中两张 4 凑成「对 4」送对家走！',
      };
    },
  },
];

// 第二关 2.1：11 种合法牌型图鉴（全部示例以当前打 5 展示）
export const HAND_CATALOG = [
  {
    id: 'single',
    category: 'normal',
    name: '单张',
    countTag: '1 张',
    cards: ['S5'],
    level: '5',
    rule: '大王 > 小王 > 级牌 > A > K > … > 2。打 5 时，任意花色的 5 单张都大过 A。',
  },
  {
    id: 'pair',
    category: 'normal',
    name: '对子',
    countTag: '2 张',
    cards: ['SJ', 'HJ'],
    level: '5',
    rule: '两张同点数牌；双大王或双小王合法，一大一小王不能配对。',
  },
  {
    id: 'triple',
    category: 'normal',
    name: '三同张',
    countTag: '3 张',
    cards: ['S8', 'H8', 'C8'],
    level: '5',
    rule: '三张同点数牌（不含王），仅与三同张互比大小，不能压三带二。',
  },
  {
    id: 'full_house',
    category: 'normal',
    name: '三带二',
    countTag: '5 张',
    cards: ['S9', 'H9', 'C9', 'D3', 'S3'],
    level: '5',
    rule: '三同张配一对（不含王），比大小只看三张点数，不看所带对子。',
  },
  {
    id: 'straight',
    category: 'normal',
    name: '顺子',
    countTag: '严格 5 张',
    cards: ['SA', 'H2', 'C3', 'D4', 'S5'],
    level: '5',
    rule: '必须恰好 5 张连续单牌。A2345 最小，10JQKA 最大；级牌按本位自然点数入顺。',
  },
  {
    id: 'tube',
    category: 'normal',
    name: '三连对（木板）',
    countTag: '严格 6 张',
    cards: ['S3', 'H3', 'C4', 'D4', 'S5', 'C5'],
    level: '5',
    rule: '恰好 3 组连续对子，最小 AA2233，最大 QQKKAA；没有两连对或四连对。',
  },
  {
    id: 'plate',
    category: 'normal',
    name: '三同连张（钢板）',
    countTag: '严格 6 张',
    cards: ['S7', 'H7', 'C7', 'S8', 'H8', 'D8'],
    level: '5',
    rule: '恰好 2 组连续三同张，最小 AAA222，最大 KKKAAA；走牌效率极高。',
  },
  {
    id: 'bomb45',
    category: 'bomb',
    name: '四至五张炸弹',
    countTag: '4–5 张',
    cards: ['S10', 'H10', 'C10', 'D10', 'S10'],
    level: '5',
    rule: '五炸无条件压过全部四炸；同张数炸弹比点数，级牌炸弹为同张数最大。',
  },
  {
    id: 'sf',
    category: 'bomb',
    name: '同花顺',
    countTag: '同花 5 张',
    cards: ['D8', 'D9', 'D10', 'DJ', 'DQ'],
    level: '5',
    rule: '同花色五连顺。火力稳压五张炸弹，小于六张炸弹；同花顺之间只比最大点不比花色。',
  },
  {
    id: 'bomb6plus',
    category: 'bomb',
    name: '六至十张炸弹',
    countTag: '6–10 张',
    cards: ['S6', 'H6', 'C6', 'D6', 'S6', 'H6'],
    level: '5',
    rule: '六张起即压制全部同花顺；借助两张逢人配理论上最高可配出十张超级炸弹。',
  },
  {
    id: 'heavenly',
    category: 'bomb',
    name: '天王炸（四大天王）',
    countTag: '4 张王',
    cards: ['J2', 'J2', 'J1', 'J1'],
    level: '5',
    rule: '双大王加双小王，压制全场一切炸弹与牌型；逢人配不可替代大小王。',
  },
];

// 第二关 2.2：规则沙盒经典预设对决
export const SANDBOX_PRESETS = [
  {
    id: 'sf-vs-b5',
    label: '同花顺 vs 五张 A 炸',
    level: '5',
    left: ['SA', 'S2', 'S3', 'S4', 'S5'],
    right: ['SA', 'HA', 'CA', 'DA', 'SA'],
  },
  {
    id: 'b6-vs-sf',
    label: '六张 3 炸 vs 最大同花顺',
    level: '5',
    left: ['S3', 'H3', 'C3', 'D3', 'S3', 'H3'],
    right: ['D10', 'DJ', 'DQ', 'DK', 'DA'],
  },
  {
    id: 'wild-sf',
    label: '红桃配补同花顺',
    level: '5',
    left: ['H5', 'H6', 'H7', 'H8', 'H9'],
    right: ['S8', 'S9', 'S10', 'SJ', 'SQ'],
  },
  {
    id: 'dual-wild',
    label: '双配双义（木板/钢板）',
    level: '8',
    left: ['S4', 'H4', 'C5', 'D5', 'H8', 'H8'],
    right: ['S3', 'H3', 'C4', 'D4', 'S5', 'H5'],
  },
  {
    id: 'lv-fh',
    label: '级牌三带二压 AAA',
    level: '5',
    left: ['S5', 'H5', 'C5', 'D3', 'S3'],
    right: ['SA', 'HA', 'CA', 'DK', 'SK'],
  },
  {
    id: 'wild-joker',
    label: '逢人配禁配大王',
    level: '5',
    left: ['H5', 'J1', 'J2', 'J2'],
    right: ['S7', 'H7', 'C7', 'D7'],
  },
];

// 第二关 2.3：新手六大高频踩坑对比卡
export const PITFALL_CARDS = [
  {
    title: '顺子严格五张，不能六连或循环',
    desc: '习惯斗地主的玩家常想甩六张顺子，在掼蛋中属于违规；A 可作 A2345 最小顺，也可作 10JQKA 最大顺。',
    level: 'J',
    okLabel: '合法 · A2345 五张顺',
    okCards: ['SA', 'H2', 'C3', 'D4', 'S5'],
    badLabel: '违规 · 六张长顺',
    badCards: ['S3', 'H4', 'C5', 'D6', 'S7', 'H8'],
  },
  {
    title: '木板严卡三连对，钢板严卡二连三',
    desc: '连对必须刚好 3 对（6 张），钢板必须刚好 2 组三同张（6 张），多一组或少一组都不成立。',
    level: '8',
    okLabel: '合法 · 334455 木板',
    okCards: ['S3', 'H3', 'C4', 'D4', 'S5', 'H5'],
    badLabel: '违规 · 两连对 4455',
    badCards: ['S4', 'H4', 'C5', 'D5'],
  },
  {
    title: '三带二必须带对子，且只比三张',
    desc: '没有三带一，也不能带两张散牌或双王；比大小时 999+33 稳压 888+AA，所带对子不影响胜负。',
    level: '9',
    okLabel: '合法 · 888 带 44',
    okCards: ['S8', 'H8', 'C8', 'D4', 'S4'],
    badLabel: '违规 · 888 带 4、5 散牌',
    badCards: ['S8', 'H8', 'C8', 'D4', 'S5'],
  },
  {
    title: '炸弹排序陷阱：同花顺夹在 5 炸与 6 炸之间',
    desc: '很多新手以为同花顺天下无敌，或误以为 5 炸能管同花顺。牢记：五炸 < 同花顺 < 六炸。',
    level: '5',
    okLabel: '更大 · 六张 3 炸',
    okCards: ['S3', 'H3', 'C3', 'D3', 'S3', 'H3'],
    badLabel: '被压 · 同花顺 10JQKA',
    badCards: ['S10', 'SJ', 'SQ', 'SK', 'SA'],
  },
  {
    title: '逢人配不能替代大王和小王',
    desc: '红桃级牌能变身除王之外的任意点数和花色，但永远不能配大小王成对，更不能凑出天王炸。',
    level: '5',
    okLabel: '合法 · 配出四张 A 炸',
    okCards: ['SA', 'CA', 'DA', 'H5'],
    badLabel: '违规 · 配王凑天王炸',
    badCards: ['J2', 'J2', 'J1', 'H5'],
  },
  {
    title: '级牌入顺按本位点数，单对三炸才跃升',
    desc: '打 5 时，普通 5 可以正常参与 34567 顺子（按自然点数 5 算）；单独出单、对、三、炸弹时 5 才大于 A。',
    level: '5',
    okLabel: '合法 · ♠5 本位入顺 34567',
    okCards: ['S3', 'H4', 'S5', 'C6', 'D7'],
    badLabel: '误区 · 试图排成 QKA5',
    badCards: ['SJ', 'HQ', 'CK', 'DA', 'S5'],
  },
];

// 第二关 2.5：进贡 / 还贡 / 抗贡模拟器预设
export const TRIBUTE_SCENARIOS = {
  double_down: {
    key: 'double_down',
    label: '双下双进贡',
    level: '6',
    mode: 'double_down',
    winners: [
      { player: '头游（你）', hand: ['J1', 'SK', 'SQ', 'D10', 'C8', 'H4', 'S3'] },
      { player: '二游（对家）', hand: ['SA', 'DJ', 'C9', 'D7', 'S5', 'H2'] },
    ],
    losers: [
      { player: '三游（上家）', hand: ['H6', 'S6', 'SK', 'DQ', 'C5', 'D4'] },
      { player: '末游（下家）', hand: ['J2', 'DA', 'C10', 'H7', 'S3', 'C2'] },
    ],
    tip: '注意三游手里有红桃 6（逢人配）和黑桃 6（普通级牌）：逢人配不参与进贡，三游必须交出黑桃 6；末游交出大王。大王更大，故大王给头游、黑桃 6 给二游，并由交大王的末游先出牌。',
  },
  single_down: {
    key: 'single_down',
    label: '单下末游进贡',
    level: '6',
    mode: 'single_down',
    winners: [
      { player: '头游（你）', hand: ['J2', 'SA', 'SK', 'D9', 'S7', 'C4', 'D3'] },
    ],
    losers: [
      { player: '末游（对手）', hand: ['H6', 'J1', 'CA', 'DQ', 'H8', 'S4'] },
    ],
    tip: '单下只需末游一人向头游进贡。末游手里的红桃 6 是逢人配可以留着，交出除逢人配外最大的小王，还贡后由末游先出牌。',
  },
  anti_tribute: {
    key: 'anti_tribute',
    label: '双大王抗贡',
    level: '6',
    mode: 'double_down',
    winners: [
      { player: '头游（你）', hand: ['J1', 'SA', 'CK', 'D10', 'S8', 'H5'] },
      { player: '二游（对家）', hand: ['S6', 'HA', 'DQ', 'C9', 'D4', 'S3'] },
    ],
    losers: [
      { player: '三游（上家）', hand: ['J2', 'SK', 'DJ', 'C7', 'H4', 'D2'] },
      { player: '末游（下家）', hand: ['J2', 'CA', 'HQ', 'S9', 'C5', 'S3'] },
    ],
    tip: '双下时两名输方各摸到一张大王（或单下末游一人独揽双大王），只要进贡方凑齐两张大王即刻亮牌抗贡：双方免进贡、免还贡，直接由头游先出牌！',
  },
};

// 第三关 3.1：同一手 19 张牌（打 7）新手 9 手 vs 高手 5 手对比
export const HAND_STRUCTURING_DEMO = {
  level: '7',
  rookie: {
    count: 9,
    summary: '随手把同点数排在一起，既把四张方块拆成孤单，又把红桃 7 逢人配浪费去凑普通对 10，原本一套钢板也拆成两手三张——整整 9 手牌且零炸弹。',
    groups: [
      { label: '浪费逢人配凑对 10', cards: ['H7', 'D10'] },
      { label: '孤单 9', cards: ['D9'] },
      { label: '孤单 8', cards: ['D8'] },
      { label: '孤单 6', cards: ['D6'] },
      { label: '三个 4', cards: ['S4', 'H4', 'C4'] },
      { label: '三个 5', cards: ['S5', 'H5', 'C5'] },
      { label: '三带二 JJJ+33', cards: ['SJ', 'HJ', 'CJ', 'C3', 'D3'] },
      { label: '对 K', cards: ['SK', 'HK'] },
      { label: '单大王', cards: ['J2'] },
    ],
  },
  pro: {
    count: 5,
    summary: '先提同花顺再合钢板：红桃 7 化身方块 7 直接补成方块 6-7-8-9-10 同花顺（大过五炸），444 与 555 合并为一手钢板——完全相同的 19 张牌，手数从 9 手压缩到 5 手！',
    groups: [
      { label: '方块同花顺（强炸）', cards: ['D6', 'H7', 'D8', 'D9', 'D10'], morphMap: { 1: '变 ♦7' } },
      { label: '444555 钢板', cards: ['S4', 'H4', 'C4', 'S5', 'H5', 'C5'] },
      { label: '三带二 JJJ+33', cards: ['SJ', 'HJ', 'CJ', 'C3', 'D3'] },
      { label: '对 K', cards: ['SK', 'HK'] },
      { label: '大王（保牌权）', cards: ['J2'] },
    ],
  },
};

// 第三关微型决策练习
export const STRATEGY_DRILLS = {
  structuring: {
    id: 'drill-structuring',
    question: '当前打 5，手里有 ♥5（逢人配），以下哪种用法收益最高？',
    options: [
      { text: '把三张 9 补成四张 9 炸弹，或把同花 7-8-9-J 补成同花顺', correct: true },
      { text: '开局第一轮直接单出 ♥5，用来抢第一手牌权', correct: false },
      { text: '把孤单的 ♦4 配成对 4，方便跟对手的小对子', correct: false },
    ],
    explain: '逢人配的核心价值在于“质变”：把散牌升级成同花顺、把四炸升成五炸、或拼出钢板大幅减少手数。开局单出或配小对都是巨大浪费。',
  },
  role: {
    id: 'drill-role',
    question: '起手 27 张牌算下来有 13 手零散小单、没有炸弹，但对家开局连续用顺子和钢板猛冲，你应该怎么定位？',
    options: [
      { text: '立刻转入助攻位：顶住上家、卡死下家顺牌，留小对和单张随时给对家送牌权', correct: true },
      { text: '硬憋大牌保自己不垫底，对家出什么都不管', correct: false },
      { text: '把手里唯一的大王尽早单出抢权，把小单全部先甩光', correct: false },
    ],
    explain: '掼蛋赢在 2v2 团队节奏。手数多且缺火力时主动做助攻，帮强势对家拿下头游并牵制对手，远比各自为战更容易赢牌。',
  },
  position: {
    id: 'drill-position',
    question: '残局下家（对手）已报牌只剩 4 张，上家放出一张小单 7，你手里有单 8、单 Q、单 A，最稳妥的一手是？',
    options: [
      { text: '直接用单 Q 或单 A 果断顶高，不让下家用中等单张舒舒服服溜牌', correct: true },
      { text: '出单 8 顺手过一张小牌，省着自己的 Q 和 A', correct: false },
      { text: '直接过牌，等对家去管', correct: false },
    ],
    explain: '“上家顶、下家顺”的反面警示就是绝不能给报牌的下家喂小单。此时出 8 等于帮下家白过一张中等牌，果断出高单顶住才能卡死下家冲线。',
  },
  tribute: {
    id: 'drill-tribute',
    question: '当前打 8，你拿头游收了对手进贡的大王。准备从以下四张合法还贡牌中选一张还回去（其余牌均已凑齐顺子与三带二），哪张最安全？',
    options: [
      { text: '孤立的 ♣3（不沾顺子关键桥牌 5 和 10，也不破坏自身结构）', correct: true },
      { text: '♣5（顺子最关键的衔接点数之一）', correct: false },
      { text: '♦10（既容易帮对手连大顺，也是大对子好牌）', correct: false },
    ],
    explain: '还贡口诀：宁还孤小单（如 3、4、2），慎还 5 和 10。5 和 10 是顺子高频骨架牌，随手还出去很容易帮对手直接补齐顺子或同花顺。',
  },
};

// 第三关 3.4：互动记牌小训练器（当前打 6，4 轮出牌回放）
export const MEMORY_TRAINER_DATA = {
  level: '6',
  rounds: [
    { round: 1, actor: '上家先出', desc: '单张 ♦A → 对家出 ♠6（级牌） → 下家出 小王 → 你过牌', cards: ['DA', 'S6', 'J1'] },
    { round: 2, actor: '下家接手', desc: '下家甩顺子 ♠7-8-9-10-J → 你用 ♥6（逢人配）配出方块同花顺反炸', cards: ['S7', 'S8', 'S9', 'S10', 'SJ', 'H6'] },
    { round: 3, actor: '你控牌领出', desc: '你出单张 ♣A → 上家出 大王 强压 → 对家过牌', cards: ['CA', 'J2'] },
    { round: 4, actor: '上家再出', desc: '上家出 对 6（♣6 + ♦6） → 对家出 双小王（不对，小王已出 1 张！对家出 ♠6+♣6？不，场上一共 2 张小王，对家出另一张大王？改为：上家出对 K → 对家用双 6（♦6+♠6）管上）', cards: ['SK', 'HK', 'D6', 'C6'] },
  ],
};

// 修正第 4 轮出牌描述，确保 100% 精准一致、零歧义！
MEMORY_TRAINER_DATA.rounds[3] = {
  round: 4,
  actor: '上家再出',
  desc: '上家出对 K → 对家用「♣6 + ♦6」级牌对稳稳管上',
  cards: ['SK', 'HK', 'C6', 'D6'],
};

MEMORY_TRAINER_DATA.questions = [
  {
    id: 'q-bj',
    prompt: '两副牌共 2 张大王，经过以上 4 轮后，场上还剩几张大王未出现？',
    options: ['0 张', '1 张', '2 张'],
    answerIndex: 1,
    explain: '第 3 轮上家出过 1 张大王，总计 2 张，所以外面或你手中还剩 1 张大王。',
  },
  {
    id: 'q-wild',
    prompt: '当前打 6，共有 2 张红桃 6（逢人配）。目前还剩几张红桃 6 未出现？',
    options: ['0 张', '1 张', '2 张'],
    answerIndex: 1,
    explain: '第 2 轮你打出了 1 张红桃 6，因此全场还剩 1 张红桃 6 需要重点提防。',
  },
  {
    id: 'q-lv',
    prompt: '两副牌共有 8 张级牌 6（含 2 张红桃 6）。前 4 轮一共出现了几张 6？',
    options: ['2 张', '4 张', '6 张'],
    answerIndex: 1,
    explain: '第 1 轮对家 ♠6（1张）+ 第 2 轮你 ♥6（1张）+ 第 4 轮对家 ♣6♦6（2张）= 共出现 4 张 6，还剩 4 张 6！',
  },
];

// 第四关：全真实战闯关演练场（7 关递进：含实操选牌 + 关键决策）
export const ARENA_LEVELS = [
  {
    id: 'arena-1',
    num: 1,
    title: '精准管牌：识破三带二',
    mode: 'cards',
    level: '5',
    situation: '当前打 5。上家甩出「三带二（888 带 AA）」，试图用超大对子吓退新手。请从手牌选出合法且最省牌的一手管上。',
    targetLabel: '上家出牌：888 + AA（三带二）',
    targetCards: ['S8', 'H8', 'C8', 'SA', 'HA'],
    hand: ['S9', 'H9', 'C9', 'D3', 'C3', 'S7', 'H7', 'C7', 'SK', 'HK'],
    verify(selected, beatRes) {
      if (beatRes.canBeat && beatRes.winningPlay?.type === 'full_house' && beatRes.winningPlay.tripleRank === '9') {
        const pairRank = beatRes.winningPlay.pairRank;
        if (pairRank === '3') {
          return {
            ok: true,
            review: '标准高手打法！三带二只看三同张（9 > 8），带最小的「对 3」就能稳压「888+AA」，同时完整保住大对子「对 K」留作后手控牌。',
          };
        }
        return {
          ok: true,
          review: '成功管上！三带二确实只比三张（9 > 8）。顺带一提：下次可以带「对 3」把「对 K」留到关键轮次，收益更高。',
        };
      }
      return {
        ok: false,
        review: `${beatRes.reason} 提示：三带二只比较三张的大小，带对子越小越划算，试试「三个 9 + 对 3」。`,
      };
    },
  },
  {
    id: 'arena-2',
    num: 2,
    title: '逢人配反杀五张炸弹',
    mode: 'cards',
    level: '6',
    situation: '当前打 6。对手下家直接砸出「五张 9 炸弹」想要强行清场冲头游！利用手里的红桃 6（逢人配）组织一手反杀牌型。',
    targetLabel: '下家出牌：五张 9 炸弹',
    targetCards: ['S9', 'H9', 'C9', 'D9', 'S9'],
    hand: ['H6', 'D8', 'D9', 'DJ', 'DQ', 'SK', 'HK', 'CK', 'DK'],
    verify(selected, beatRes) {
      if (beatRes.canBeat && beatRes.winningPlay?.type === 'straight_flush') {
        return {
          ok: true,
          review: '一击制胜！四张 K 炸弹压不住五张 9 炸，但用 ♥6 化身 ♦10 拼出「方块 8-9-10-J-Q 同花顺」，刚好在炸弹金字塔中稳压五张炸弹！',
        };
      }
      return {
        ok: false,
        review: `${beatRes.reason} 提示：记住炸弹顺序 4 炸 < 5 炸 < 同花顺，把 ♥6 与四张方块 8、9、J、Q 合体试试。`,
      };
    },
  },
  {
    id: 'arena-3',
    num: 3,
    title: '炸弹层级判断：谁压谁？',
    mode: 'choice',
    level: '10',
    situation: '当前打 10。对手上家打出一手黑桃同花顺「10-J-Q-K-A」，且此时对家只剩 3 张牌正等着你夺回牌权送走。你手里握有「五张 10 炸弹」和「六张 4 炸弹」。',
    tableCards: ['S10', 'SJ', 'SQ', 'SK', 'SA'],
    options: [
      { text: '用「六张 4 炸弹」直接轰掉同花顺，夺权送对家拿头游', correct: true },
      { text: '用「五张 10 炸弹」压制，因为 10 是当前级牌', correct: false },
      { text: '同花顺 10JQKA 已经是最大同花顺，除了天王炸没人能管，只能过牌', correct: false },
    ],
    review: '五张级牌炸弹依然属于 5 炸，压不过任何同花顺；而六张 4 炸弹属于 6 炸，无视点数直接碾压 10JQKA 同花顺！此时果断出 6 炸抢权送对家冲头游最为关键。',
  },
  {
    id: 'arena-4',
    num: 4,
    title: '残局借风：舍己成全头游',
    mode: 'choice',
    level: '8',
    situation: '对家已报牌仅剩 1 张（前面刚压过单张 K），轮到你自由出牌，你手里还剩「♠3、♥A、♦A、♣A」（4 张牌，2 手）。对手两人各剩 6 张。',
    tableCards: ['S3', 'HA', 'DA', 'CA'],
    options: [
      { text: '先放单张 ♠3 让对家用大单直接走完拿头游，随后全场过牌由你接风甩出三个 A 锁定双下', correct: true },
      { text: '先打三个 A，再打单张 ♠3，争取自己先走拿头游', correct: false },
      { text: '把三个 A 拆成一个对 A 加两个单张慢慢试探', correct: false },
    ],
    review: '先出三个 A 后只剩极小的 ♦3，几乎必然被对手管住断节奏；而先送 ♠3 既稳送对家拿头游，又能借助“接风”机制让自己空接牌权甩掉三个 A，干净利落拿下双下！',
  },
  {
    id: 'arena-5',
    num: 5,
    title: '卡死下家：报牌防线怎么顶？',
    mode: 'choice',
    level: '9',
    situation: '当前打 9。下家（对手）报牌仅剩 3 张，刚才出过单张后没有接对子；上家（对手）此时放出一张单张 ♣6。你手牌有「♦7、♠J、♥K、♣9（级牌）」。',
    tableCards: ['C6'],
    options: [
      { text: '直接出 ♥K 甚至 ♣9（级牌）强硬顶高，绝不让下家用中等单张溜走', correct: true },
      { text: '出 ♦7 顺带清理手里的最小单牌', correct: false },
      { text: '先过牌观望，把 K 和级牌留给自己最后走牌', correct: false },
    ],
    review: '下家仅剩 3 张已到冲线边缘，上家出 ♣6 明显是在给队友送桥。此时出 ♦7 等于替对手铺路，必须果断顶出 K 或级牌逼下家交出大牌或断掉节奏。',
  },
  {
    id: 'arena-6',
    num: 6,
    title: '还贡决策：既合法又不资敌',
    mode: 'cards',
    level: '4',
    situation: '当前打 4。上局我方单下获胜，末游刚向你进贡了大王。请从以下 6 张候选手牌中点选 1 张最合理、且完全合法的牌还给对手。',
    targetLabel: '规则：还贡必须 ≤10 且非级牌；尽量避开顺子枢纽 5/10',
    targetCards: null,
    hand: ['J2', 'SA', 'S4', 'D10', 'C5', 'H3'],
    verify(selected) {
      if (selected.length !== 1) {
        return { ok: false, review: '还贡只能点选恰好 1 张牌。' };
      }
      const c = selected[0];
      if (c.rank === 'J2' || c.rank === 'A') {
        return { ok: false, review: '规则限制：还贡牌点数不能大于 10（大王与 A 均不可还）。' };
      }
      if (c.rank === '4') {
        return { ok: false, review: '当前打 4，4 是级牌（大小仅次于大小王），不能作为 ≤10 的牌还贡！' };
      }
      if (c.rank === '3') {
        return {
          ok: true,
          review: '老道的选择！♥3 既完全符合“≤10 且非级牌”的规则，又不属于 5、10 这类容易帮对手补齐顺子的枢纽点数，安全系数最高。',
        };
      }
      return {
        ok: false,
        review: `${c.rank} 虽然符合规则，但 5 和 10 是顺子最关键的衔接桥牌，很容易帮对手凑出顺子甚至同花顺。试试点选更孤立的小牌 ♥3！`,
      };
    },
  },
  {
    id: 'arena-7',
    num: 7,
    title: '打 A 决胜局：宁舍头游不丢搭档',
    mode: 'choice',
    level: 'A',
    situation: '决胜局我方打 A（已累计 2 次打 A 不过，再不过将退回打 2）。你手里只剩「对 4、四个 9 炸弹、单张大王」，随时可以自己强冲头游；但对家还剩 11 张牌正被对手压制，两名对手分别仅剩 4 张和 5 张。此时轮到你自由出牌，该如何决策？',
    tableCards: ['S4', 'H4', 'S9', 'H9', 'C9', 'D9', 'J2'],
    options: [
      { text: '先送「对 4」给对家创造过牌权，用炸弹和大王帮对家清路障，宁可自己晚一步也要先保队友脱离末游', correct: true },
      { text: '直接甩出四个 9 炸弹再出对 4 和大王强冲头游，只要我方有头游就稳过 A', correct: false },
      { text: '打 A 局头游配末游也能正常保级不吃亏，先抢头游最安全', correct: false },
    ],
    review: '过 A 铁律：必须拿头游且队友不能垫底！打 A 局拿到「头游 + 末游」判为过 A 失败，三次失败直接从 A 跌回打 2。当你自己稳走但队友危急时，必须优先控节奏帮队友跑脱末游。',
  },
];

// 竞技规则 vs 常见休闲局差异对照
export const VARIANT_DIFFS = [
  {
    item: '报牌提醒线',
    official: '手牌 ≤ 10 张时必须主动报出剩余张数',
    casual: '部分民间局改为 ≤ 6 张或 ≤ 5 张才报牌',
  },
  {
    item: '打 A 三次不过',
    official: '连续 3 次打 A 未过，直接退回打 2 重来',
    casual: '部分好友聚会局取消回打 2，或仅扣 1 级',
  },
  {
    item: '单下进贡',
    official: '末游向头游进贡一张非逢人配最大牌',
    casual: '少数休闲局仅在双下时进贡，单下免进贡',
  },
  {
    item: '还贡点数上限',
    official: '必须还点数 ≤ 10 且非级牌的单张（无则还最小）',
    casual: '部分线下局允许任意花色点数自由还贡',
  },
];
