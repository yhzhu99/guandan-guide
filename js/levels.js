/**
 * 10 关沉浸式教学战役剧本（纯数据 + 规则校验，零 DOM 耦合）
 * 严格遵循“零大段文字、气泡 ≤22 字、全由出牌与动画驱动理解”的原则
 */

import { parseCards, evaluateHand, canBeat, formatCardCode } from './engine.js';

export const CAMPAIGN_LEVELS = [
  /* ===================== 第一幕 · 2 分钟抓主要矛盾 ===================== */
  {
    id: 1,
    act: '第一幕 · 抓主要矛盾',
    title: '对面是队友',
    level: '2',
    kind: 'play',
    clearTakeaway: '对面是战友，包揽前二叫双下，直接连升 3 级！',
    clearUpgradeToggle: true,
    steps: [
      {
        prompt: '队友已拿头游！点选对 A 冲二游赢双下',
        seats: {
          top: { name: '队友', count: 0, badge: '头游 ✓', badgeTone: 'gold', bubble: '我头游啦！快甩牌双下！' },
          left: { name: '上家', count: 5, bubble: '' },
          right: { name: '下家', count: 6, bubble: '' },
        },
        center: { label: '队友刚跑完 · 你接风出牌', cards: [] },
        hand: ['SA', 'HA'],
        guidedIndices: [0, 1],
        allowPass: false,
        hintText: '点亮两张 A，再点「出牌」',
        expectedSolution: ['SA', 'HA'],
        validate(selected, evalRes) {
          if (selected.length === 2 && evalRes.valid && evalRes.best.type === 'pair') {
            return {
              ok: true,
              callout: '双下！头游 + 二游，连升 3 级（2 → 5）！',
              impact: true,
            };
          }
          return { ok: false, msg: '把两张 A 一起选上，一步跑完赢双下！' };
        },
      },
    ],
  },

  {
    id: 2,
    act: '第一幕 · 抓主要矛盾',
    title: '管上还是过',
    level: '2',
    kind: 'play',
    clearTakeaway: '同型更大才能压，队友大牌压住放心点不出！',
    steps: [
      {
        prompt: '同型比大！选出「对 K」压过上家的对 8',
        seats: {
          top: { name: '队友', count: 6, bubble: '我没大对，看你的！' },
          left: { name: '上家', count: 7, bubble: '对 8，谁要？' },
          right: { name: '下家', count: 8, bubble: '' },
        },
        center: { label: '上家出牌：对 8', cards: ['S8', 'C8'], from: 'left' },
        hand: ['HK', 'DK', 'S9', 'C5', 'D4'],
        guidedIndices: [0, 1],
        allowPass: false,
        hintText: '选中两张 K，点「出牌」管上',
        expectedSolution: ['HK', 'DK'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'pair') {
            return { ok: true, callout: '稳稳压住！抢下出牌权！' };
          }
          return { ok: false, msg: '必须用更大的对子压对 8！选两张 K 试试' };
        },
      },
      {
        prompt: '队友拍出超大「对 2」控场，点「不出」让队友走',
        seats: {
          top: { name: '队友', count: 4, badge: '已控场', badgeTone: 'jade', bubble: '对 2 压住！你直接过！' },
          left: { name: '上家', count: 5, bubble: '不出' },
          right: { name: '下家', count: 7, bubble: '不出' },
        },
        center: { label: '队友出牌：对 2（最大对）', cards: ['S2', 'C2'], from: 'top' },
        hand: ['S9', 'C5', 'D4'],
        guidedIndices: [],
        guidePass: true,
        allowPass: true,
        hintText: '直接点击左下角「不出」按钮',
        expectedSolution: 'PASS',
        validate(selected, beatRes, action) {
          if (action === 'pass') {
            return { ok: true, callout: '默契让牌！队友继续领出！' };
          }
          return { ok: false, msg: '牌压不住且队友控场，点「不出」省心！' };
        },
      },
    ],
  },

  {
    id: 3,
    act: '第一幕 · 抓主要矛盾',
    title: '打几，几变老大',
    level: '5',
    introFromLevel: '2',
    kind: 'play',
    clearTakeaway: '每局打几几就升格为级牌，单张仅次大小王！',
    steps: [
      {
        prompt: '现在打 5，所有 5 都大过 A！拍出金光 ♠5',
        seats: {
          top: { name: '队友', count: 5, bubble: '打 5 啦，5 比 A 大！' },
          left: { name: '上家', count: 6, bubble: '单 A！这总最大了吧？' },
          right: { name: '下家', count: 7, bubble: '' },
        },
        center: { label: '上家出牌：单张 ♦A', cards: ['DA'], from: 'left' },
        hand: ['S5', 'HK', 'CQ', 'D9'],
        guidedIndices: [0],
        allowPass: false,
        hintText: '点选最左侧发金光的 ♠5，再点「出牌」',
        expectedSolution: ['S5'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && selected.length === 1 && selected[0].rank === '5') {
            return {
              ok: true,
              callout: '级牌 5 压死 A！大王 > 小王 > 级牌 > A',
              impact: true,
            };
          }
          return { ok: false, msg: 'K、Q、9 都压不过 A，拍金光级牌 ♠5！' };
        },
      },
    ],
  },

  {
    id: 4,
    act: '第一幕 · 抓主要矛盾',
    title: '红桃万能变身！',
    level: '5',
    kind: 'play',
    clearTakeaway: '红桃级牌是万能逢人配；同花顺大 5 炸、小 6 炸！',
    steps: [
      {
        prompt: '♥5 万能百搭！选 5 张红桃变身同花顺掀桌',
        seats: {
          top: { name: '队友', count: 4, bubble: '用红桃 5 配同花顺炸他！' },
          left: { name: '上家', count: 3, badge: '5 炸！', badgeTone: 'red', bubble: '五个 9 炸弹！谁敢管？' },
          right: { name: '下家', count: 6, bubble: '要不起！' },
        },
        center: { label: '上家砸出：五张 9 炸弹', cards: ['S9', 'H9', 'C9', 'D9', 'S9'], from: 'left' },
        hand: ['H5', 'H6', 'H7', 'H9', 'H10', 'S4', 'C4'],
        guidedIndices: [0, 1, 2, 3, 4],
        allowPass: false,
        hintText: '选中 5 张红桃（含 ♥5 逢人配）点「出牌」',
        expectedSolution: ['H5', 'H6', 'H7', 'H9', 'H10'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'straight_flush') {
            return {
              ok: true,
              callout: '同花顺掀桌！碾压五张炸弹！',
              morphMap: { 0: '变 ♥8' },
              impact: true,
              wildEffect: true,
            };
          }
          return { ok: false, msg: '选齐 ♥5 ♥6 ♥7 ♥9 ♥10 五张凑同花顺！' };
        },
      },
    ],
  },

  /* ===================== 第二幕 · 亲手扫雷 ===================== */
  {
    id: 5,
    act: '第二幕 · 亲手扫雷',
    title: '牌型排雷三连',
    level: '8',
    kind: 'play',
    clearTakeaway: '三带二必须带对子；顺子严格 5 张；钢板连两组三张！',
    steps: [
      {
        prompt: '1/3 组「三带二」压过 666+44（别带散单！）',
        seats: {
          top: { name: '队友', count: 6, bubble: '三带二只看三张大小！' },
          left: { name: '上家', count: 7, bubble: '三个 6 带对 4！' },
          right: { name: '下家', count: 7, bubble: '' },
        },
        center: { label: '上家出牌：666 + 44', cards: ['S6', 'H6', 'C6', 'D4', 'S4'], from: 'left' },
        hand: ['S9', 'H9', 'C9', 'D5', 'S5', 'D3', 'C7'],
        guidedIndices: [],
        allowPass: false,
        hintText: '选中 三个 9 + 对 5（共 5 张）',
        expectedSolution: ['S9', 'H9', 'C9', 'D5', 'S5'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'full_house') {
            return { ok: true, callout: '漂亮！三带二必须带对子！' };
          }
          if (selected.length === 5) {
            return { ok: false, msg: '三带二必须带对子，不能带两张散单！' };
          }
          return { ok: false, msg: '选三个 9 再配一对 5，凑成 5 张三带二！' };
        },
      },
      {
        prompt: '2/3 组「顺子」压过 A2345（注意张数限制！）',
        seats: {
          top: { name: '队友', count: 5, bubble: '顺子只能 5 张，别多选！' },
          left: { name: '上家', count: 6, bubble: '最小顺 A-2-3-4-5！' },
          right: { name: '下家', count: 6, bubble: '' },
        },
        center: { label: '上家出牌：A2345 顺子', cards: ['SA', 'H2', 'C3', 'D4', 'S5'], from: 'left' },
        hand: ['S4', 'H5', 'C6', 'D7', 'S8', 'H9'],
        guidedIndices: [],
        allowPass: false,
        hintText: '只选 5 张连续牌（如 5-6-7-8-9）',
        expectedSolution: ['H5', 'C6', 'D7', 'S8', 'H9'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'straight') {
            return { ok: true, callout: '答对！顺子严格 5 张，A2345 最小！' };
          }
          if (selected.length >= 6) {
            return { ok: false, msg: '顺子严格只能 5 张！取消 1 张再出！' };
          }
          return { ok: false, msg: '挑恰好 5 张连续单牌组成顺子！' };
        },
      },
      {
        prompt: '3/3 用「钢板」（2 组连三张）压过 333444',
        seats: {
          top: { name: '队友', count: 4, bubble: '两连三张就是钢板！' },
          left: { name: '上家', count: 5, bubble: '钢板 333444！' },
          right: { name: '下家', count: 6, bubble: '' },
        },
        center: { label: '上家出牌：333444 钢板', cards: ['S3', 'H3', 'C3', 'S4', 'H4', 'D4'], from: 'left' },
        hand: ['S6', 'H6', 'C6', 'S7', 'H7', 'D7', 'SJ'],
        guidedIndices: [0, 1, 2, 3, 4, 5],
        allowPass: false,
        hintText: '选中三个 6 + 三个 7（共 6 张）',
        expectedSolution: ['S6', 'H6', 'C6', 'S7', 'H7', 'D7'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'plate') {
            return { ok: true, callout: '钢板 666777 压制成功！', impact: true };
          }
          return { ok: false, msg: '钢板是 2 组连续三张（选 666777 共 6 张）！' };
        },
      },
    ],
  },

  {
    id: 6,
    act: '第二幕 · 亲手扫雷',
    title: '进贡与双大王抗贡',
    level: '6',
    kind: 'tribute',
    clearTakeaway: '进除红桃配外最大牌，还 ≤10；双大王直接抗贡！',
    steps: [
      {
        mode: 'pay',
        prompt: '上局垫底，交出除 ♥6 外的最大单牌进贡',
        seats: {
          top: { name: '队友', count: 27, bubble: '红桃配免贡，交大王！' },
          left: { name: '对手头游', count: 27, badge: '收贡方', badgeTone: 'gold', bubble: '把最大牌交出来吧~' },
          right: { name: '下家', count: 27, bubble: '' },
        },
        hand: ['H6', 'J2', 'SA', 'SK', 'D9', 'C4'],
        guidedIndices: [1],
        returnCard: 'D4',
        expectedSolution: ['J2'],
        hintText: '选中「大王」点「确认进贡」',
        validate(selected) {
          if (selected.length !== 1) return { ok: false, msg: '进贡只选 1 张牌！' };
          const code = formatCardCode(selected[0]);
          if (code === 'H6') return { ok: false, msg: '红桃 6 是逢人配，免于进贡！选大王！' };
          if (code === 'J2') {
            return { ok: true, callout: '进贡大王 → 对手还回 ♦4，本局你先出！' };
          }
          return { ok: false, msg: '必须交出除红桃配外最大的牌（大王）！' };
        },
      },
      {
        mode: 'anti',
        prompt: '抓到两张大王！拍下金色按钮直接抗贡！',
        seats: {
          top: { name: '队友', count: 27, bubble: '哇！双大王直接抗贡！' },
          left: { name: '对手头游', count: 27, badge: '上局头游', badgeTone: 'gold', bubble: '啥？居然有双大王！' },
          right: { name: '下家', count: 27, bubble: '' },
        },
        hand: ['J2', 'J2', 'SA', 'CK', 'H9', 'D5'],
        guidedIndices: [0, 1],
        expectedSolution: 'ANTI',
        hintText: '点击桌中央金色「双大王抗贡！」按钮',
      },
    ],
  },

  /* ===================== 第三幕 · 套路心法 ===================== */
  {
    id: 7,
    act: '第三幕 · 套路心法',
    title: '理牌魔术：9手变4手',
    level: '7',
    kind: 'group',
    clearTakeaway: '理牌核心是压手数：逢人配优先凑同花顺或炸弹！',
    initialHandCount: 9,
    initialHand: ['D6', 'H7', 'D8', 'D9', 'D10', 'S4', 'H4', 'C4', 'S5', 'H5', 'C5', 'SJ', 'HJ', 'CJ', 'C3', 'D3', 'J2'],
    groupSteps: [
      {
        prompt: '① 用 ♥7 逢人配合出「方块同花顺」，一口减 3 手！',
        targetCodes: ['D6', 'H7', 'D8', 'D9', 'D10'],
        groupLabel: '方块同花顺（强炸）',
        morphMap: { 1: '变 ♦7' },
        afterCount: 6,
        callout: '手数 9 → 6！逢人配造出同花顺！',
        wildEffect: true,
        hintText: '选中 ♥7 和 ♦6 ♦8 ♦9 ♦10 共 5 张，点「合拢一手」',
        wrongMsg: '先挑 ♥7 + ♦6 ♦8 ♦9 ♦10 拼出方块同花顺！',
      },
      {
        prompt: '② 把三个 4 和三个 5 合成一手「钢板」！',
        targetCodes: ['S4', 'H4', 'C4', 'S5', 'H5', 'C5'],
        groupLabel: '444555 钢板',
        afterCount: 5,
        callout: '手数 6 → 5！两手三张合并为一手钢板！',
        hintText: '选中全部三张 4 和三张 5（共 6 张）',
        wrongMsg: '把三个 4 和三个 5 一起选中合成钢板！',
      },
      {
        prompt: '③ 把三个 J 和对 3 合成「三带二」，大王留作回手！',
        targetCodes: ['SJ', 'HJ', 'CJ', 'C3', 'D3'],
        groupLabel: 'JJJ + 33 三带二',
        afterCount: 4,
        callout: '9 手变 4 手（稳赢牌型）！',
        impact: true,
        hintText: '选中三个 J 和两张 3（共 5 张）',
        wrongMsg: '把三个 J 和一对 3 合成一手三带二！',
      },
    ],
  },

  {
    id: 8,
    act: '第三幕 · 套路心法',
    title: '顶下家，送对家',
    level: '8',
    kind: 'play',
    clearTakeaway: '下家报单坚决顶大，队友报对果断送牌权！',
    steps: [
      {
        prompt: '下家红灯只剩 1 张！上家放小 3，你怎么出？',
        seats: {
          top: { name: '队友', count: 2, badge: '剩 2 张！', badgeTone: 'jade', bubble: '我手里是大对，顶住下家！' },
          left: { name: '上家', count: 6, bubble: '放个小 3 试试~' },
          right: { name: '下家', count: 1, badge: '剩 1 张！', badgeTone: 'red', bubble: '放小我就跑啦！' },
        },
        center: { label: '上家出牌：单张 ♣3', cards: ['C3'], from: 'left' },
        hand: ['SA', 'S7', 'H7', 'D4'],
        guidedIndices: [],
        allowPass: false,
        hintText: '出「♠A」直接顶死下家，绝不放小单 ♦4！',
        expectedSolution: ['SA'],
        validate(selected, beatRes) {
          if (selected.length === 1 && selected[0].rank === 'A') {
            return { ok: true, callout: '大 A 顶死！下家过牌，牌权归你！' };
          }
          if (selected.length === 1 && selected[0].rank === '4') {
            return {
              ok: false,
              failDemo: { seat: 'right', cards: ['SK'], bubble: '谢啦！♠K 我头游！' },
              msg: '下家只剩 1 张，放小 4 必被偷跑！改用 ♠A 顶死！',
            };
          }
          return { ok: false, msg: '上家出的是单张 3，选最大单张 ♠A 顶住下家！' };
        },
      },
      {
        prompt: '牌权到手！队友剩 2 张要对子，送他冲头游！',
        seats: {
          top: { name: '队友', count: 2, badge: '剩 2 张！', badgeTone: 'jade', bubble: '快送一对，我稳头游！' },
          left: { name: '上家', count: 6, bubble: '不出' },
          right: { name: '下家', count: 1, badge: '剩 1 张！', badgeTone: 'red', bubble: '不出…' },
        },
        center: { label: '全场过牌 · 你自由出牌', cards: [] },
        hand: ['S7', 'H7', 'D4'],
        guidedIndices: [],
        allowPass: false,
        hintText: '选中两张 7（对 7）送给队友接牌！',
        expectedSolution: ['S7', 'H7'],
        validate(selected, evalRes) {
          if (evalRes.valid && evalRes.best.type === 'pair') {
            return {
              ok: true,
              callout: '队友接对 Q 拿头游，你借风出 ♦4 双下！',
              impact: true,
            };
          }
          if (selected.length === 1 && selected[0].rank === '4') {
            return {
              ok: false,
              failDemo: { seat: 'right', cards: ['SK'], bubble: '哈哈！单张我又跑啦！' },
              msg: '放单 4 会被下家 1 张偷跑！送「对 7」给队友！',
            };
          }
          return { ok: false, msg: '选两张 7 凑成「对 7」送队友冲头游！' };
        },
      },
    ],
  },

  {
    id: 9,
    act: '第三幕 · 套路心法',
    title: '闪电记牌：只盯大牌',
    level: '6',
    kind: 'memory',
    clearTakeaway: '降维记牌：盯紧 4 王和 2 张红桃配就够赢！',
    rounds: [
      { actor: 'left', label: '第 1 轮 · 下家亮出小王', cards: ['SA', 'S6', 'J1'] },
      { actor: 'bottom', label: '第 2 轮 · 桌上飞出 1 张红桃 6 配', cards: ['D7', 'D8', 'H6', 'D10', 'DJ'], morphMap: { 2: '变 ♦9' } },
      { actor: 'left', label: '第 3 轮 · 上家甩出 1 张大王压场', cards: ['DK', 'J2'] },
    ],
    questions: [
      {
        id: 'mem-bj',
        cardIcon: 'J2',
        prompt: '总共 2 张大王，还剩几张没出？',
        options: ['0 张', '1 张', '2 张'],
        answerIndex: 1,
      },
      {
        id: 'mem-wild',
        cardIcon: 'H6',
        prompt: '总共 2 张红桃 6，还剩几张没出？',
        options: ['0 张', '1 张', '2 张'],
        answerIndex: 1,
      },
    ],
  },

  /* ===================== 终局 · 过 A 决战 ===================== */
  {
    id: 10,
    act: '终局 · 过 A 决战',
    title: '过 A 终极决战',
    level: 'A',
    kind: 'play',
    isBoss: true,
    clearTakeaway: '打 A 拿头游且队友不垫底即通关，你已能自信上桌！',
    steps: [
      {
        prompt: '1/4 上家出对 Q，选最省牌的大对压上',
        seats: {
          top: { name: '队友', count: 5, bubble: '打 A 决胜局，稳着打！' },
          left: { name: '上家', count: 7, bubble: '对 Q 先探路！' },
          right: { name: '下家', count: 6, bubble: '' },
        },
        center: { label: '上家出牌：对 Q', cards: ['HQ', 'DQ'], from: 'left' },
        hand: ['J2', 'HA', 'S8', 'S9', 'S10', 'SQ', 'HK', 'DK', 'S5', 'C5', 'D3'],
        guidedIndices: [],
        allowPass: false,
        hintText: '用「对 K」稳压对 Q，保留 ♥A 同花顺！',
        expectedSolution: ['HK', 'DK'],
        validate(selected, beatRes) {
          const codes = selected.map(formatCardCode).sort();
          if (codes.length === 2 && codes[0] === 'DK' && codes[1] === 'HK') {
            return { ok: true, callout: '漂亮！省下逢人配，稳压对 Q！' };
          }
          if (beatRes.canBeat && selected.some((c) => c.suit === 'H' && c.rank === 'A')) {
            return { ok: false, msg: '别浪费 ♥A 逢人配！直接用「对 K」压上！' };
          }
          if (beatRes.canBeat) {
            return { ok: false, msg: '先把炸弹留着反杀，这手出「对 K」最划算！' };
          }
          return { ok: false, msg: '选两张 K 凑「对 K」压过对 Q！' };
        },
      },
      {
        prompt: '2/4 下家砸五张 7！用 ♥A 凑大牌反杀',
        seats: {
          top: { name: '队友', count: 4, bubble: '你有黑桃同花顺，炸他！' },
          left: { name: '上家', count: 5, bubble: '好炸！' },
          right: { name: '下家', count: 1, badge: '剩 1 张！', badgeTone: 'red', bubble: '五个 7！下把我就走！' },
        },
        center: { label: '下家砸出：五张 7 炸弹', cards: ['S7', 'H7', 'C7', 'D7', 'S7'], from: 'right' },
        hand: ['J2', 'HA', 'S8', 'S9', 'S10', 'SQ', 'S5', 'C5', 'D3'],
        guidedIndices: [],
        allowPass: false,
        hintText: '选 ♥A（变 ♠J）+ ♠8 ♠9 ♠10 ♠Q 凑同花顺！',
        expectedSolution: ['HA', 'S8', 'S9', 'S10', 'SQ'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'straight_flush') {
            return {
              ok: true,
              callout: '♥A 化身 ♠J！黑桃同花顺反杀五炸！',
              morphMap: { 0: '变 ♠J' },
              impact: true,
              wildEffect: true,
            };
          }
          return { ok: false, msg: '用 ♥A 搭四张黑桃 8 9 10 Q 凑同花顺反杀 5 炸！' };
        },
      },
      {
        prompt: '3/4 上家放级牌 ♠A，果断顶死保牌权！',
        seats: {
          top: { name: '队友', count: 2, badge: '剩 2 张！', badgeTone: 'jade', bubble: '压住这手，下一轮送我！' },
          left: { name: '上家', count: 4, bubble: '级牌单 A 压场！' },
          right: { name: '下家', count: 1, badge: '剩 1 张！', badgeTone: 'red', bubble: '' },
        },
        center: { label: '上家出牌：单张 ♠A（级牌）', cards: ['SA'], from: 'left' },
        hand: ['J2', 'S5', 'C5', 'D3'],
        guidedIndices: [],
        allowPass: false,
        hintText: '只有「大王」能压过当前级牌 A！',
        expectedSolution: ['J2'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && selected.length === 1 && selected[0].rank === 'J2') {
            return { ok: true, callout: '大王拍下！绝对牌权回到你手！' };
          }
          return { ok: false, msg: '现在打 A，只有「大王」压得过单张 ♠A！' };
        },
      },
      {
        prompt: '4/4 队友剩 2 张、下家剩 1 张，绝杀过 A！',
        seats: {
          top: { name: '队友', count: 2, badge: '剩 2 张！', badgeTone: 'jade', bubble: '送我对子，冲头游过 A！' },
          left: { name: '上家', count: 4, bubble: '不出' },
          right: { name: '下家', count: 1, badge: '剩 1 张！', badgeTone: 'red', bubble: '放单我就跑…' },
        },
        center: { label: '决胜自由牌权 · 一手定胜负', cards: [] },
        hand: ['S5', 'C5', 'D3'],
        guidedIndices: [],
        allowPass: false,
        hintText: '出「对 5」送队友冲头游，绝不放单 3！',
        expectedSolution: ['S5', 'C5'],
        validate(selected, evalRes) {
          if (evalRes.valid && evalRes.best.type === 'pair') {
            return {
              ok: true,
              callout: '过 A 胜利！队友接对 A 头游，你借风双下！',
              impact: true,
            };
          }
          if (selected.length === 1 && selected[0].rank === '3') {
            return {
              ok: false,
              failDemo: { seat: 'right', cards: ['J1'], bubble: '小王偷跑成功！' },
              msg: '放单 3 会被下家 1 张跑掉！送「对 5」给队友！',
            };
          }
          return { ok: false, msg: '选两张 5 凑「对 5」送队友冲头游过 A！' };
        },
      },
    ],
  },
];

// 自由试牌抽屉预设 & 1页图解数据（极简零废话）
export const SANDBOX_PRESETS = [
  { id: 'sf-b5', label: '同花顺 vs 5炸', level: '5', left: ['SA', 'S2', 'S3', 'S4', 'S5'], right: ['SA', 'HA', 'CA', 'DA', 'SA'] },
  { id: 'b6-sf', label: '6炸 vs 同花顺', level: '5', left: ['S3', 'H3', 'C3', 'D3', 'S3', 'H3'], right: ['D10', 'DJ', 'DQ', 'DK', 'DA'] },
  { id: 'a-str', label: 'A2345 vs 10JQKA', level: '8', left: ['SA', 'H2', 'C3', 'D4', 'S5'], right: ['S10', 'HJ', 'CQ', 'DK', 'SA'] },
  { id: 'wild2', label: '双逢人配变身', level: '8', left: ['S4', 'H4', 'C5', 'D5', 'H8', 'H8'], right: ['S3', 'H3', 'C4', 'D4', 'S5', 'H5'] },
  { id: 'no-jk', label: '红桃配禁配王', level: '5', left: ['H5', 'J1', 'J2', 'J2'], right: ['S7', 'H7', 'C7', 'D7'] },
];

export const CHEAT_BOMB_LADDER = [
  { name: '4 炸', cards: ['SA', 'HA', 'CA', 'DA'] },
  { name: '5 炸', cards: ['S6', 'H6', 'C6', 'D6', 'S6'] },
  { name: '同花顺', cards: ['H7', 'H8', 'H9', 'H10', 'HJ'] },
  { name: '6 炸+', cards: ['S3', 'H3', 'C3', 'D3', 'S3', 'H3'] },
  { name: '天王炸', cards: ['J2', 'J2', 'J1', 'J1'] },
];

export const CHEAT_HAND_TYPES = [
  { name: '单张', badge: '1张', cards: ['S5'] },
  { name: '对子', badge: '2张', cards: ['SJ', 'HJ'] },
  { name: '三同张', badge: '3张', cards: ['S8', 'H8', 'C8'] },
  { name: '三带二', badge: '5张', cards: ['S9', 'H9', 'C9', 'D3', 'S3'] },
  { name: '顺子', badge: '严5张', cards: ['SA', 'H2', 'C3', 'D4', 'S5'] },
  { name: '三连对', badge: '严6张', cards: ['S3', 'H3', 'C4', 'D4', 'S5', 'C5'] },
  { name: '钢板', badge: '严6张', cards: ['S7', 'H7', 'C7', 'S8', 'H8', 'D8'] },
  { name: '4–5炸', badge: '炸弹', cards: ['S10', 'H10', 'C10', 'D10'] },
  { name: '同花顺', badge: '大5炸', cards: ['D8', 'D9', 'D10', 'DJ', 'DQ'] },
  { name: '6–10炸', badge: '大顺', cards: ['S6', 'H6', 'C6', 'D6', 'S6', 'H6'] },
  { name: '天王炸', badge: '无敌', cards: ['J2', 'J2', 'J1', 'J1'] },
];
