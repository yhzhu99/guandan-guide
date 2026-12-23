/**
 * 14 关纯新手手把手沉浸战役（V3：先用大白话玩懂，过关再教牌桌行话）
 *
 * 硬规则：
 * - 第 1–4 关的开场说明、引导提示、座位标签与气泡严禁出现未经体验的牌桌行话
 *   （禁用：甩牌/头游/二游/末游/双下/单下/管上/牌权/接风/偷跑/报牌/级牌/逢人配/钢板/三连对/木板/进贡/还贡/抗贡/过A）
 * - 每关通关后通过 jargonUnlock（「顺便记个牌桌行话」）自然解锁对应的真实牌桌术语
 */

import { formatCardCode } from './engine.js';

export const JARGON_GLOSSARY = [
  { term: '头游 / 二游 / 末游', plain: '第 1 个出完牌的人 / 第 2 名 / 最后一名' },
  { term: '双下 / 单下 / 保级', plain: '队友包揽第 1、2 名（升 3 级）/ 拿 1、3 名（升 2 级）/ 拿 1、4 名（升 1 级）' },
  { term: '管上 / 不出（过）', plain: '出同牌型更大的牌压住对手 / 跳过本轮不出' },
  { term: '接风', plain: '队友刚把牌出完且没人压，由你接手随便先出' },
  { term: '级牌', plain: '当前打几（如打 5），所有 5 都升成仅次于大小王的大牌' },
  { term: '逢人配', plain: '当前级牌里的 2 张红桃，能百搭除大小王外的任意牌' },
  { term: '钢板 / 木板（三连对）', plain: '连着的 2 组三张（6 张） / 连着的 3 组对子（6 张）' },
  { term: '进贡 / 还贡 / 抗贡', plain: '输方交最大牌 / 赢方还 ≤10 小牌 / 握两张大王可免交' },
  { term: '过 A', plain: '打到最后一级 A 时，必须我方拿第 1 名且队友不当最后一名才赢' },
];

export const CAMPAIGN_LEVELS = [
  /* ===================== 第一幕 · 2 分钟上手小闭环（第 1–4 关，100% 纯大白话） ===================== */
  {
    id: 1,
    act: '第一幕 · 2分钟上手',
    title: '对面是战友',
    level: '2',
    showWildInPlaque: false,
    kind: 'play',
    guidedMode: 'full',
    briefing: '坐你对面的人是你的队友！他刚刚第一个把牌全部出完。你手里只剩最后 2 张 A，一起打出去，你们队就能包揽第 1、2 名直接连升 3 级！',
    clearSummary: '队友第 1 个出完 + 你第 2 个出完  ➜  全队直接连升 3 级（从 2 升到 5）！',
    clearTakeaway: '对面是战友，两人一起抢前两名升级最快！',
    jargonUnlock: [
      { term: '头游', def: '第 1 个把牌全部出完的人' },
      { term: '双下', def: '你和队友包揽第 1、2 名（直接升 3 级）' },
    ],
    clearUpgradeToggle: true,
    steps: [
      {
        spotlight: 'seat-top',
        spotlightLabel: '队友已出完！',
        prompt: '队友已经第 1 个出完！把最后两张 A 一起打出去',
        seats: {
          top: { name: '队友', count: 0, badge: '第 1 名 ✓', badgeTone: 'gold', bubble: '我出完啦！快把最后两张打了！' },
          left: { name: '左边对手', count: 5, bubble: '' },
          right: { name: '右边对手', count: 6, bubble: '' },
        },
        center: { label: '大家都没压 · 轮到你随便先出', cards: [] },
        hand: ['SA', 'HA'],
        guidedIndices: [0, 1],
        allowPass: false,
        hintText: '先分别点一下两张发金光的 A，再点「出牌」',
        expectedSolution: ['SA', 'HA'],
        validate(selected, evalRes) {
          if (selected.length === 2 && evalRes.valid && evalRes.best.type === 'pair') {
            return {
              ok: true,
              callout: '太棒了！你和队友拿第 1、2 名，连升 3 级（2 → 5）！',
              impact: true,
            };
          }
          return { ok: false, msg: '把两张 A 一起选上，一次打完拿第 2 名！' };
        },
      },
    ],
  },

  {
    id: 2,
    act: '第一幕 · 2分钟上手',
    title: '比它大就压，压不住就跳过',
    level: '2',
    showWildInPlaque: false,
    kind: 'play',
    guidedMode: 'full',
    briefing: '左边对手先出了一对 8。规则很简单：必须出同样形状（也是一对）且点数更大的牌才能压住它；如果压不住或者队友已经压住了，点「跳过（不出）」就行！',
    clearSummary: '一对 K 压住对手的一对 8  ➜  队友压出超大一对 A 时，你点跳过省心让队友出',
    clearTakeaway: '形状一样且更大才能压；队友压住场时放心点跳过！',
    jargonUnlock: [
      { term: '管上', def: '出同样形状、点数更大的牌压住桌上的牌' },
      { term: '不出 / 过', def: '本轮跳过不打，轮到下一个人' },
    ],
    steps: [
      {
        spotlight: 'seat-left',
        spotlightLabel: '对手出一对 8',
        prompt: '对手出了一对 8！选手里更大的一对 K 压住它',
        seats: {
          top: { name: '队友', count: 6, bubble: '我手里没大对，看你的！' },
          left: { name: '左边对手', count: 7, bubble: '我出一对 8！' },
          right: { name: '右边对手', count: 8, bubble: '' },
        },
        center: { label: '左边对手出牌：一对 8', cards: ['S8', 'C8'], from: 'left' },
        hand: ['HK', 'DK', 'S9', 'C5', 'D4'],
        guidedIndices: [0, 1],
        allowPass: false,
        hintText: '分别点选两张 K，再点「出牌」压住一对 8',
        expectedSolution: ['HK', 'DK'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'pair') {
            return { ok: true, callout: '压住啦！接下来轮到你先出！' };
          }
          return { ok: false, msg: '只能用更大的一对压一对 8！点选两张 K 试试' };
        },
      },
      {
        spotlight: 'seat-top',
        spotlightLabel: '队友压住了！',
        prompt: '桌上是队友出的超大一对 A，点「跳过（不出）」让队友继续出',
        seats: {
          top: { name: '队友', count: 4, badge: '最大压场', badgeTone: 'jade', bubble: '我用一对 A 压住了，你跳过！' },
          left: { name: '左边对手', count: 5, bubble: '跳过' },
          right: { name: '右边对手', count: 7, bubble: '跳过' },
        },
        center: { label: '队友出牌：一对 A（超大对子）', cards: ['SA', 'CA'], from: 'top' },
        hand: ['S9', 'C5', 'D4'],
        guidedIndices: [],
        guidePass: true,
        allowPass: true,
        hintText: '直接点击下方「跳过（不出）」让队友继续先出',
        expectedSolution: 'PASS',
        validate(selected, beatRes, action) {
          if (action === 'pass') {
            return { ok: true, callout: '配合真好！大家都跳过，轮到队友随便先出！' };
          }
          return { ok: false, msg: '手里牌压不住且队友已经压场，直接点「跳过（不出）」！' };
        },
      },
    ],
  },

  {
    id: 3,
    act: '第一幕 · 2分钟上手',
    title: '现在打几，几就变老大',
    level: '5',
    introFromLevel: '2',
    showWildInPlaque: false,
    kind: 'play',
    guidedMode: 'full',
    briefing: '掼蛋最有趣的变化来啦：刚才你们升到了 5 级（现在打 5），于是这一整局里所有的「5」都自动变大，比 A 还大，只比大小王小！亲自用 ♠5 压死对手的 A 吧！',
    clearSummary: '本局升级到打 5  ➜  所有 5 自动跳到 A 前面  ➜  ♠5 一张压死 ♦A！',
    clearTakeaway: '大小顺序：大王 > 小王 > 当前打的数 > A > K',
    jargonUnlock: [
      { term: '级牌', def: '当前打几（如打 5），这个点数的 8 张牌就叫级牌，比 A 还大' },
    ],
    steps: [
      {
        spotlight: 'plaque',
        spotlightLabel: '现在打 5！',
        prompt: '现在打 5，所有 5 都比 A 大！点选发金光的 ♠5 压死它',
        seats: {
          top: { name: '队友', count: 5, bubble: '这局打 5，5 比 A 还大！' },
          left: { name: '左边对手', count: 6, bubble: '单出 A！够大了吧？' },
          right: { name: '右边对手', count: 7, bubble: '' },
        },
        center: { label: '左边对手出牌：单张 ♦A', cards: ['DA'], from: 'left' },
        hand: ['S5', 'HK', 'CQ', 'D9'],
        guidedIndices: [0],
        allowPass: false,
        hintText: '点选最左侧发金光的 ♠5，再点「出牌」',
        expectedSolution: ['S5'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && selected.length === 1 && selected[0].rank === '5') {
            return {
              ok: true,
              callout: '♠5 直接压死 A！大王 > 小王 > 当前打的 5 > A',
              impact: true,
            };
          }
          return { ok: false, msg: 'K、Q、9 都比 A 小，点最左发金光的 ♠5 压死它！' };
        },
      },
    ],
  },

  {
    id: 4,
    act: '第一幕 · 2分钟上手',
    title: '红桃万能变身，掀翻 5 张炸弹',
    level: '5',
    showWildInPlaque: true,
    kind: 'play',
    guidedMode: 'full',
    briefing: '现在打 5，其中两张「红桃 5」自带超能力：除了不能变大小王，它可以变成任何一张你缺的牌！快让红桃 5 变成红桃 8，凑出同花色 5 连张（同花顺），直接碾压对手 5 个 9！',
    clearSummary: '万能红桃 5 变成红桃 8  ➜  凑成红桃 6-7-8-9-10 同花顺  ➜  碾压 5 张炸弹！',
    clearTakeaway: '红桃当前数万能百搭；同花顺居然大过 5 炸！',
    jargonUnlock: [
      { term: '逢人配', def: '当前级牌里的 2 张红桃（万能百搭牌，不能变大小王）' },
      { term: '同花顺', def: '同花色 5 张连着的数字，属于强力炸弹，大过 5 张炸弹！' },
    ],
    steps: [
      {
        spotlight: 'seat-left',
        spotlightLabel: '5 张炸弹！',
        prompt: '红桃 5 能变红桃 8！把 5 张红桃全选上凑同花顺掀桌',
        seats: {
          top: { name: '队友', count: 4, bubble: '用万能红桃 5 凑同花顺压他！' },
          left: { name: '左边对手', count: 3, badge: '5 张炸弹', badgeTone: 'red', bubble: '五个 9 炸弹！谁压得住？' },
          right: { name: '右边对手', count: 6, bubble: '压不住！' },
        },
        center: { label: '左边对手打出：5 个 9 炸弹', cards: ['S9', 'H9', 'C9', 'D9', 'S9'], from: 'left' },
        hand: ['H5', 'H6', 'H7', 'H9', 'H10', 'S4', 'C4'],
        guidedIndices: [0, 1, 2, 3, 4],
        allowPass: false,
        hintText: '点选全部 5 张发金光的红桃（含万能 ♥5），再点「出牌」',
        expectedSolution: ['H5', 'H6', 'H7', 'H9', 'H10'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'straight_flush') {
            return {
              ok: true,
              callout: '同花顺掀桌！直接碾压 5 张炸弹！',
              morphMap: { 0: '变 ♥8' },
              impact: true,
              wildEffect: true,
            };
          }
          return { ok: false, msg: '选齐 ♥5 ♥6 ♥7 ♥9 ♥10 五张红桃，凑成同花顺！' };
        },
      },
    ],
  },

  /* ===================== 第二幕 · 亲手扫雷全规则（第 5–7 关） ===================== */
  {
    id: 5,
    act: '第二幕 · 扫雷全规则',
    title: '四种特殊组合，动手一遍记牢',
    level: '8',
    showWildInPlaque: true,
    kind: 'play',
    guidedMode: 'full',
    briefing: '不用死背规则书！连打 4 手，亲手记住最容易出岔子的四种组合：三张必须带一对、顺子只能正好 5 张、连着的两组三张（6 张）、连着的三组对子（6 张）。',
    clearSummary: '三张带一对 · 顺子严格 5 张 · 连着 2 组三张 · 连着 3 组对子',
    clearTakeaway: '三带二必带对、顺子严 5 张、连三连对都 6 张！',
    jargonUnlock: [
      { term: '三带二', def: '三张相同 + 一对（不能带两张单牌，比大小只看三张）' },
      { term: '钢板', def: '连着的 2 组三张（共 6 张，如 666777）' },
      { term: '三连对（木板）', def: '连着的 3 组对子（共 6 张，如 556677）' },
    ],
    steps: [
      {
        spotlight: 'center',
        prompt: '1/4 选「三个 9 + 一对 5」压住对手（不能带两张散单！）',
        seats: {
          top: { name: '队友', count: 6, bubble: '三张带一对，只比三张大小！' },
          left: { name: '左边对手', count: 7, bubble: '三个 6 带一对 4！' },
          right: { name: '右边对手', count: 7, bubble: '' },
        },
        center: { label: '左边对手出牌：三个 6 + 一对 4', cards: ['S6', 'H6', 'C6', 'D4', 'S4'], from: 'left' },
        hand: ['S9', 'H9', 'C9', 'D5', 'S5', 'D3', 'C7'],
        guidedIndices: [0, 1, 2, 3, 4],
        allowPass: false,
        hintText: '选中三个 9 和一对 5（共 5 张），再点「出牌」',
        expectedSolution: ['S9', 'H9', 'C9', 'D5', 'S5'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'full_house') {
            return { ok: true, callout: '答对了！三张必须带一对，不能带散牌！' };
          }
          if (selected.length === 5) {
            return { ok: false, msg: '三带二必须带一对，不能带两张单牌！' };
          }
          return { ok: false, msg: '选三个 9 再配一对 5，一共 5 张！' };
        },
      },
      {
        spotlight: 'center',
        prompt: '2/4 选正好 5 张连牌压过 A-2-3-4-5（不能选 6 张！）',
        seats: {
          top: { name: '队友', count: 5, bubble: '顺子只能 5 张，多 1 张都不行！' },
          left: { name: '左边对手', count: 6, bubble: '最小顺子 A-2-3-4-5！' },
          right: { name: '右边对手', count: 6, bubble: '' },
        },
        center: { label: '左边对手出牌：A-2-3-4-5（最小顺子）', cards: ['SA', 'H2', 'C3', 'D4', 'S5'], from: 'left' },
        hand: ['S9', 'H10', 'CJ', 'DQ', 'SK', 'HA'],
        guidedIndices: [1, 2, 3, 4, 5],
        allowPass: false,
        hintText: '只选 5 张连牌：10-J-Q-K-A（最大顺子）',
        expectedSolution: ['H10', 'CJ', 'DQ', 'SK', 'HA'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'straight') {
            return { ok: true, callout: '顺子严格 5 张！A2345 最小，10JQKA 最大！' };
          }
          if (selected.length >= 6) {
            return { ok: false, msg: '顺子严格只能 5 张！点掉 1 张再出！' };
          }
          return { ok: false, msg: '挑正好 5 张连着的单牌（10-J-Q-K-A）！' };
        },
      },
      {
        spotlight: 'center',
        prompt: '3/4 选「连着的 2 组三张」（666777）压过 333444',
        seats: {
          top: { name: '队友', count: 5, bubble: '连着两组三张，一次能出 6 张！' },
          left: { name: '左边对手', count: 5, bubble: '三个 3 连三个 4！' },
          right: { name: '右边对手', count: 6, bubble: '' },
        },
        center: { label: '左边对手出牌：333444（两组连三张）', cards: ['S3', 'H3', 'C3', 'S4', 'H4', 'D4'], from: 'left' },
        hand: ['S6', 'H6', 'C6', 'S7', 'H7', 'D7', 'SJ'],
        guidedIndices: [0, 1, 2, 3, 4, 5],
        allowPass: false,
        hintText: '选中三个 6 和三个 7（共 6 张）压过去',
        expectedSolution: ['S6', 'H6', 'C6', 'S7', 'H7', 'D7'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'plate') {
            return { ok: true, callout: '666777 压住啦！这种牌型叫「钢板」！' };
          }
          return { ok: false, msg: '选连着的两组三张：三个 6 + 三个 7（共 6 张）！' };
        },
      },
      {
        spotlight: 'center',
        prompt: '4/4 选「连着的 3 组对子」（556677）压过 AA2233',
        seats: {
          top: { name: '队友', count: 4, bubble: 'AA2233 是最小的三连对！' },
          left: { name: '左边对手', count: 4, bubble: '对 A 连对 2 连对 3！' },
          right: { name: '右边对手', count: 5, bubble: '' },
        },
        center: { label: '左边对手出牌：AA2233（三组连对）', cards: ['SA', 'HA', 'C2', 'D2', 'S3', 'C3'], from: 'left' },
        hand: ['S5', 'H5', 'C6', 'D6', 'S7', 'H7', 'DK'],
        guidedIndices: [0, 1, 2, 3, 4, 5],
        allowPass: false,
        hintText: '选中对 5 + 对 6 + 对 7（共 6 张）压过去',
        expectedSolution: ['S5', 'H5', 'C6', 'D6', 'S7', 'H7'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'tube') {
            return { ok: true, callout: '556677 稳压！四大特殊组合全学会啦！', impact: true };
          }
          return { ok: false, msg: '选连着的三组对子：对 5 + 对 6 + 对 7（共 6 张）！' };
        },
      },
    ],
  },

  {
    id: 6,
    act: '第二幕 · 扫雷全规则',
    title: '炸弹谁大谁小？三连对轰',
    level: '5',
    showWildInPlaque: true,
    kind: 'play',
    guidedMode: 'full',
    briefing: '炸弹能直接打断任何普通牌型，但炸弹之间也要分大小！三手爽快对轰：用同花顺压 5 张炸、用 6 张小 3 压最大同花顺、最后亮出四个王封顶！',
    clearSummary: '同花顺压 5 张炸  ➜  6 张小 3 压最大同花顺  ➜  四个王压 8 张炸！',
    clearTakeaway: '4炸 < 5炸 < 同花顺 < 6炸+ < 四个王！',
    jargonUnlock: [
      { term: '炸弹天梯', def: '张数越多越大；同花顺夹在 5 炸和 6 炸之间' },
      { term: '天王炸（四大天王）', def: '2 张大王 + 2 张小王，全场绝对最大，逢人配不能凑' },
    ],
    steps: [
      {
        spotlight: 'seat-left',
        spotlightLabel: '5 张炸弹',
        prompt: '1/3 对手砸 5 张 K 炸弹！选出能压住它的 5 张同花顺',
        seats: {
          top: { name: '队友', count: 5, bubble: '同花顺比 5 张炸弹更大！' },
          left: { name: '左边对手', count: 4, badge: '5 张炸', badgeTone: 'red', bubble: '五个 K！看你怎么压！' },
          right: { name: '右边对手', count: 6, bubble: '' },
        },
        center: { label: '左边对手打出：5 张 K 炸弹', cards: ['SK', 'HK', 'CK', 'DK', 'SK'], from: 'left' },
        hand: ['D6', 'D7', 'D8', 'D9', 'D10', 'S5', 'C5', 'D5', 'S5'],
        guidedIndices: [0, 1, 2, 3, 4],
        allowPass: false,
        hintText: '4 张 5 压不过 5 张 K！选 5 张方块 6-7-8-9-10 同花顺',
        expectedSolution: ['D6', 'D7', 'D8', 'D9', 'D10'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'straight_flush') {
            return { ok: true, callout: '同花顺大过 5 张炸弹！压制成功！', impact: true };
          }
          return { ok: false, msg: '4 张炸弹压不过 5 张炸弹！改选 5 张方块同花顺！' };
        },
      },
      {
        spotlight: 'seat-left',
        spotlightLabel: '最大同花顺',
        prompt: '2/3 对手甩最大同花顺 10JQKA！选 6 张 3 反压它',
        seats: {
          top: { name: '队友', count: 4, bubble: '6 张炸弹能压一切同花顺！' },
          left: { name: '左边对手', count: 3, badge: '同花顺', badgeTone: 'gold', bubble: '最大同花顺，怕了吧？' },
          right: { name: '右边对手', count: 5, bubble: '' },
        },
        center: { label: '左边对手打出：黑桃 10JQKA 同花顺', cards: ['S10', 'SJ', 'SQ', 'SK', 'SA'], from: 'left' },
        hand: ['S3', 'H3', 'C3', 'D3', 'S3', 'H3', 'S5', 'C5', 'D5', 'S5', 'C5'],
        guidedIndices: [0, 1, 2, 3, 4, 5],
        allowPass: false,
        hintText: '5 张炸弹压不过同花顺！选全部 6 张 3 炸弹',
        expectedSolution: ['S3', 'H3', 'C3', 'D3', 'S3', 'H3'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.bombSize === 6) {
            return { ok: true, callout: '6 张小 3 照样碾压最大同花顺！张数 > 点数！', impact: true };
          }
          return { ok: false, msg: '5 张炸弹压不过同花顺！选全部 6 张 3 炸弹！' };
        },
      },
      {
        spotlight: 'seat-right',
        spotlightLabel: '8 张超级炸',
        prompt: '3/3 对手砸 8 张 Q 超级炸弹！亮出 4 张王封顶',
        seats: {
          top: { name: '队友', count: 3, bubble: '四个王一出，全场无敌！' },
          left: { name: '左边对手', count: 4, bubble: '压不住！' },
          right: { name: '右边对手', count: 2, badge: '8 张炸', badgeTone: 'red', bubble: '八张 Q！无敌了吧？' },
        },
        center: { label: '右边对手打出：8 张 Q 超级炸弹', cards: ['SQ', 'HQ', 'CQ', 'DQ', 'SQ', 'HQ', 'CQ', 'DQ'], from: 'right' },
        hand: ['J2', 'J2', 'J1', 'J1', 'SA'],
        guidedIndices: [0, 1, 2, 3],
        allowPass: false,
        hintText: '选中两张大王 + 两张小王，亮出全场最大炸弹！',
        expectedSolution: ['J2', 'J2', 'J1', 'J1'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'heavenly_bomb') {
            return { ok: true, callout: '四大天王封顶！全场绝对无敌！', impact: true };
          }
          return { ok: false, msg: '选齐两张大王 + 两张小王！' };
        },
      },
    ],
  },

  {
    id: 7,
    act: '第二幕 · 扫雷全规则',
    title: '开局换牌规矩与双大王免疫',
    level: '6',
    showWildInPlaque: true,
    kind: 'tribute',
    guidedMode: 'tactical',
    briefing: '从第二局开始，上局输家开打前要把最大单牌交给赢家，赢家回还一张 ≤10 的小牌；但如果输家摸齐了两张大王，就能直接拒绝交牌！亲手体验这三步！',
    clearSummary: '交大王（万能红桃免交） ➜ 避开 5 和 10 还小 4 ➜ 双大王拒绝交牌！',
    clearTakeaway: '交最大非红桃牌；还小牌避开 5 和 10；双大王免交！',
    jargonUnlock: [
      { term: '进贡', def: '输家把除红桃逢人配外最大的单牌交给赢家' },
      { term: '还贡', def: '赢家回还一张 ≤10 且非级牌的小牌（慎还 5 和 10）' },
      { term: '抗贡', def: '输方握齐 2 张大王即可免交牌，由上局第 1 名先出' },
    ],
    steps: [
      {
        mode: 'pay',
        spotlight: 'seat-left',
        spotlightLabel: '把最大牌交给他',
        prompt: '1/3 上局输了，选 1 张除万能 ♥6 外的最大牌交出去',
        seats: {
          top: { name: '队友', count: 27, bubble: '红桃 6 可以留着，交大王！' },
          left: { name: '上局第1名', count: 27, badge: '收牌方', badgeTone: 'gold', bubble: '把最大单牌交给我吧~' },
          right: { name: '右边对手', count: 27, bubble: '' },
        },
        hand: ['H6', 'J2', 'SA', 'SK', 'D9', 'C4'],
        guidedIndices: [1],
        returnCard: 'D4',
        expectedSolution: ['J2'],
        hintText: '万能红桃 6 可以免交，点选「大王」交出去',
        validate(selected) {
          if (selected.length !== 1) return { ok: false, msg: '只能选 1 张牌交出去！' };
          const code = formatCardCode(selected[0]);
          if (code === 'H6') return { ok: false, msg: '万能红桃 6 可以留着免交！改选大王！' };
          if (code === 'J2') return { ok: true, callout: '交出大王 → 对手还回 ♦4，这局由你先出！' };
          return { ok: false, msg: '必须交出除红桃 6 外最大的牌（大王）！' };
        },
      },
      {
        mode: 'return',
        spotlight: 'seat-left',
        spotlightLabel: '别帮他凑顺子',
        prompt: '2/3 轮到你还回 1 张 ≤10 的小牌，还哪张最安全？',
        seats: {
          top: { name: '队友', count: 27, bubble: '别还 5 和 10，防他连顺！' },
          left: { name: '上局输家', count: 26, badge: '等你还牌', badgeTone: 'red', bubble: '求给张 5 或 10 凑顺子~' },
          right: { name: '右边对手', count: 27, bubble: '' },
        },
        hand: ['J2', 'SA', 'H5', 'C10', 'D4'],
        guidedIndices: [],
        expectedSolution: ['D4'],
        hintText: '5 和 10 最容易帮对手凑顺子，选孤单的 ♦4 最安全！',
        validate(selected) {
          if (selected.length !== 1) return { ok: false, msg: '只能选 1 张牌还回去！' };
          const code = formatCardCode(selected[0]);
          if (code === 'J2' || code === 'SA') {
            return { ok: false, msg: '规则限制：还回去的牌必须 ≤10 且不能是本局级牌！' };
          }
          if (code === 'H5') {
            return {
              ok: false,
              failReplay: {
                seat: 'left',
                label: '对手拿走 ♥5 秒拼出 5 张顺子！',
                cards: ['S3', 'C4', 'H5', 'D6', 'S7'],
                bubble: '谢啦！顺子 34567 成型！',
                msg: '看！5 是顺子关键桥牌，帮对手连顺啦！换还孤单的 ♦4',
              },
            };
          }
          if (code === 'C10') {
            return {
              ok: false,
              failReplay: {
                seat: 'left',
                label: '对手拿走 ♣10 秒拼出大顺子！',
                cards: ['S8', 'H9', 'C10', 'DJ', 'SQ'],
                bubble: '正缺 10！8910JQ 成型！',
                msg: '看！10 极易帮对手凑大顺！换还孤单的 ♦4 更安全',
              },
            };
          }
          return { ok: true, callout: '老道！还孤单小 4，不帮对手也不伤自己！' };
        },
      },
      {
        mode: 'anti',
        spotlight: 'center',
        prompt: '3/3 摸到两张大王！直接拍下金色按钮拒绝交牌！',
        seats: {
          top: { name: '队友', count: 27, bubble: '哇！两张大王直接免交！' },
          left: { name: '上局第1名', count: 27, badge: '等你交牌', badgeTone: 'gold', bubble: '啥？居然有两张大王！' },
          right: { name: '右边对手', count: 27, bubble: '' },
        },
        hand: ['J2', 'J2', 'SA', 'CK', 'H9', 'D5'],
        guidedIndices: [0, 1],
        expectedSolution: 'ANTI',
        hintText: '直接点击桌中央金色「双大王免交！」按钮',
      },
    ],
  },

  /* ===================== 第三幕 · 高手精髓与团队配合（第 8–13 关） ===================== */
  {
    id: 8,
    act: '第三幕 · 精髓与配合',
    title: '理牌魔术：9 轮变 4 轮出完',
    level: '7',
    showWildInPlaque: true,
    kind: 'group',
    guidedMode: 'full',
    briefing: '同样的 17 张牌，新手随手排要打 9 次才出完，高手合拢成大组合只需要 4 次！亲手把下面三组大牌合拢，看右上角剩余次数从 9 掉到 4！',
    clearSummary: '17 张散牌（要出 9 次） ➜ 合出同花顺 + 钢板 + 三带二 ➜ 只需 4 次！',
    clearTakeaway: '理牌核心是减少出牌次数：逢人配优先凑同花顺或大炸弹！',
    jargonUnlock: [
      { term: '算手数', def: '把整手牌出完最少需要几次，手数越少胜率越高' },
    ],
    initialHandCount: 9,
    initialHand: ['D6', 'H7', 'D8', 'D9', 'D10', 'S4', 'H4', 'C4', 'S5', 'H5', 'C5', 'SJ', 'HJ', 'CJ', 'C3', 'D3', 'J2'],
    groupSteps: [
      {
        spotlight: 'meter',
        prompt: '① 用万能 ♥7 配出「方块同花顺」，一口少出 3 次！',
        targetCodes: ['D6', 'H7', 'D8', 'D9', 'D10'],
        groupLabel: '方块同花顺（强炸）',
        morphMap: { 1: '变 ♦7' },
        afterCount: 6,
        callout: '手数 9 → 6！万能红桃 7 造出同花顺！',
        wildEffect: true,
        hintText: '点选 ♦6 ♥7 ♦8 ♦9 ♦10（或点一键选中），再点「合拢一手」',
        wrongMsg: '先挑 ♦6 ♥7 ♦8 ♦9 ♦10 拼出方块同花顺！',
      },
      {
        spotlight: 'meter',
        prompt: '② 把三个 4 和三个 5 合成一手「钢板」！',
        targetCodes: ['S4', 'H4', 'C4', 'S5', 'H5', 'C5'],
        groupLabel: '444555 钢板',
        afterCount: 5,
        callout: '手数 6 → 5！两组三张合并成一手钢板！',
        hintText: '选中全部三张 4 和三张 5（共 6 张）合成钢板',
        wrongMsg: '把三个 4 和三个 5 一起选中合成钢板！',
      },
      {
        spotlight: 'meter',
        prompt: '③ 把三个 J 和对 3 合成「三带二」，留大王兜底！',
        targetCodes: ['SJ', 'HJ', 'CJ', 'C3', 'D3'],
        groupLabel: 'JJJ + 33 三带二',
        afterCount: 4,
        callout: '9 手变 4 手（稳赢好牌）！',
        impact: true,
        hintText: '选中三个 J 和两张 3（共 5 张）合成三带二',
        wrongMsg: '把三个 J 和一对 3 合成一手三带二！',
      },
    ],
  },

  {
    id: 9,
    act: '第三幕 · 精髓与配合',
    title: '当好队友：不压队友、帮骗炸',
    level: '4',
    showWildInPlaque: true,
    kind: 'play',
    guidedMode: 'tactical',
    briefing: '学会团队配合的第一课：当队友正在顺畅出牌时，就算你能压住也别手痒去压他；当队友快出完但对手藏着炸弹时，你要先拍大牌帮队友把炸弹逼出来！',
    clearSummary: '不抢队友对 6 领出机会  ➜  拍双大王逼出对手炸弹，护送队友冲第 1 名！',
    clearTakeaway: '队友顺牌绝不抢风头；手握大牌先替队友逼出对手炸弹！',
    jargonUnlock: [
      { term: '打助攻', def: '自己牌散时不抢第 1，专心托举牌好的队友冲头游' },
      { term: '骗炸', def: '先用大牌强逼对手交出炸弹，替队友清光路障' },
    ],
    steps: [
      {
        spotlight: 'seat-top',
        spotlightLabel: '队友在顺牌！',
        prompt: '1/2 队友主动出一对 6，你手里有一对 Q，压还是跳过？',
        seats: {
          top: { name: '队友', count: 4, badge: '顺牌快出完', badgeTone: 'jade', bubble: '我出对 6 顺牌，别压我！' },
          left: { name: '左边对手', count: 7, bubble: '跳过' },
          right: { name: '右边对手', count: 7, bubble: '跳过' },
        },
        center: { label: '队友出牌：一对 6（对手都跳过）', cards: ['S6', 'H6'], from: 'top' },
        hand: ['SQ', 'HQ', 'S9', 'C7', 'D3'],
        guidedIndices: [],
        allowPass: true,
        hintText: '队友牌顺快出完了，点「跳过（不出）」让他继续出！',
        expectedSolution: 'PASS',
        validate(selected, beatRes, action) {
          if (action === 'pass') {
            return { ok: true, callout: '好配合！队友顺手清光直冲第 1 名！' };
          }
          if (beatRes && beatRes.canBeat) {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '你压了队友，反手被右边对手一对 A 抢走机会！',
                cards: ['SA', 'DA'],
                bubble: '谢谢接手！一对 A 归我啦！',
                partnerBubble: '哎呀，压我干嘛，我手牌卡死啦！',
                msg: '看！手痒压队友会打断队友节奏！点「跳过（不出）」让队友走',
              },
            };
          }
          return { ok: false, msg: '点「跳过（不出）」让队友继续出牌！' };
        },
      },
      {
        spotlight: 'seat-left',
        spotlightLabel: '对手藏有炸弹',
        prompt: '2/2 队友只剩 3 张怕被炸！拍大牌帮队友把炸弹逼出来',
        seats: {
          top: { name: '队友', count: 3, badge: '只剩 3 张！', badgeTone: 'jade', bubble: '左边有炸弹，帮我逼出来！' },
          left: { name: '左边对手', count: 6, badge: '藏有炸弹', badgeTone: 'red', bubble: '对 10 试试水，炸弹留着！' },
          right: { name: '右边对手', count: 7, bubble: '' },
        },
        center: { label: '左边对手出牌：一对 10', cards: ['S10', 'C10'], from: 'left' },
        hand: ['J2', 'J2', 'D5', 'C3'],
        guidedIndices: [],
        allowPass: true,
        hintText: '选两张大王（对大王）强逼对手交出炸弹！',
        expectedSolution: ['J2', 'J2'],
        validate(selected, beatRes, action) {
          if (action === 'pass') {
            return {
              ok: false,
              failReplay: {
                seat: 'left',
                label: '队友被迫出手，惨遭左边对手 4 张炸弹截杀！',
                cards: ['S9', 'H9', 'C9', 'D9'],
                bubble: '哈哈，炸弹正好留给你的队友！',
                partnerBubble: '没帮我逼出炸弹，被拦住啦！',
                msg: '看！不先逼炸，队友冲线必被拦截！拍双大王逼炸！',
              },
            };
          }
          if (beatRes && beatRes.canBeat && selected.length === 2 && selected[0].rank === 'J2') {
            return {
              ok: true,
              callout: '逼出对手 4 张炸弹！路障清空，队友稳拿第 1 名！',
              impact: true,
            };
          }
          return { ok: false, msg: '选两张大王（对大王）强逼对手交出炸弹！' };
        },
      },
    ],
  },

  {
    id: 10,
    act: '第三幕 · 精髓与配合',
    title: '看座位出牌：顺小、顶大、送队友',
    level: '8',
    showWildInPlaque: true,
    kind: 'play',
    guidedMode: 'tactical',
    briefing: '右边对手紧挨着你出牌：他牌多时你顺手溜小牌；他只剩 1 张时必须用大牌狠狠堵死；一旦没人压轮到你先出，立刻送队友想要的牌帮他冲线！',
    clearSummary: '右边牌多顺 ♦4  ➜  右边剩 1 张拍 ♠A 堵死  ➜  送对 7 助队友赢双下！',
    clearTakeaway: '右边牌多溜小牌，右边剩 1 张狠顶大，轮到自己送队友！',
    jargonUnlock: [
      { term: '上顺、下顶、对家送', def: '上家放小顺着溜、下家剩少顶大牌、拿到牌权送对家' },
    ],
    steps: [
      {
        spotlight: 'seat-left',
        spotlightLabel: '左边放小单',
        prompt: '1/3 右边对手还剩 9 张很安全，顺手溜掉最小单牌',
        seats: {
          top: { name: '队友', count: 6, bubble: '右边牌还多，先溜小单！' },
          left: { name: '左边对手', count: 8, bubble: '放个小 3 试试~' },
          right: { name: '右边对手', count: 9, bubble: '牌还多着呢' },
        },
        center: { label: '左边对手出牌：单张 ♣3', cards: ['C3'], from: 'left' },
        hand: ['SA', 'S7', 'H7', 'D4'],
        guidedIndices: [],
        allowPass: false,
        hintText: '趁右边牌多先溜掉 ♦4，把大 A 留到关键时刻！',
        expectedSolution: ['D4'],
        validate(selected, beatRes) {
          if (!beatRes || !beatRes.canBeat) {
            return { ok: false, msg: '左边出单 3，需要出更大的单张！选 ♦4 顺手溜牌！' };
          }
          if (selected.length === 1 && selected[0].rank === '4') {
            return { ok: true, callout: '漂亮！溜掉小 4，完整留住 ♠A 防守！' };
          }
          if (selected.length === 1 && selected[0].rank === 'A') {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '右边对手轻松跳过，你白白交出唯一大单！',
                cards: [],
                bubble: '跳过，谢你早早交掉大 A！',
                msg: '右边还有 9 张牌，急着交大 A 太亏！先顺出 ♦4！',
              },
            };
          }
          return { ok: false, msg: '左边出单 3 且右边安全，选 ♦4 顺手溜牌！' };
        },
      },
      {
        spotlight: 'seat-right',
        spotlightLabel: '右边只剩 1 张！',
        prompt: '2/3 局势突变！右边对手红灯只剩 1 张，怎么堵死？',
        seats: {
          top: { name: '队友', count: 2, badge: '只剩 2 张！', badgeTone: 'jade', bubble: '我手里是大对，堵死右边！' },
          left: { name: '左边对手', count: 6, bubble: '放个小 5 掩护！' },
          right: { name: '右边对手', count: 1, badge: '只剩 1 张！', badgeTone: 'red', bubble: '放小我就出完啦！' },
        },
        center: { label: '左边对手出牌：单张 ♣5', cards: ['C5'], from: 'left' },
        hand: ['SA', 'S7', 'H7', 'D6'],
        guidedIndices: [],
        allowPass: false,
        hintText: '右边只剩 1 张绝不能放小，出「♠A」狠狠堵死！',
        expectedSolution: ['SA'],
        validate(selected, beatRes) {
          if (!beatRes || !beatRes.canBeat) {
            return { ok: false, msg: '左边出单 5，需要出更大的单张！选 ♠A 堵死右边！' };
          }
          if (selected.length === 1 && selected[0].rank === 'A') {
            return { ok: true, callout: '大 A 堵死！右边被迫跳过，轮到你随便先出！' };
          }
          if (selected.length === 1 && selected[0].rank === '6') {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '右边对手秒接 ♠K 直接出完拿第 1 名！',
                cards: ['SK'],
                bubble: '谢啦！靠你送的小 6 跑了！',
                msg: '看！右边只剩 1 张，放小 6 立刻被跑掉！改出 ♠A 堵死！',
              },
            };
          }
          return { ok: false, msg: '选最大单张 ♠A 堵死只剩 1 张的右边对手！' };
        },
      },
      {
        spotlight: 'seat-top',
        spotlightLabel: '送队友出完！',
        prompt: '3/3 轮到你先出！队友剩 2 张要对子，送他赢双下！',
        seats: {
          top: { name: '队友', count: 2, badge: '只剩 2 张！', badgeTone: 'jade', bubble: '快送一对，我稳第 1 名！' },
          left: { name: '左边对手', count: 6, bubble: '跳过' },
          right: { name: '右边对手', count: 1, badge: '只剩 1 张！', badgeTone: 'red', bubble: '跳过…' },
        },
        center: { label: '大家都跳过 · 轮到你随便先出', cards: [] },
        hand: ['S7', 'H7', 'D6'],
        guidedIndices: [],
        allowPass: false,
        hintText: '选两张 7（一对 7）送给队友直接接牌出完！',
        expectedSolution: ['S7', 'H7'],
        validate(selected, evalRes) {
          if (evalRes.valid && evalRes.best.type === 'pair') {
            return { ok: true, callout: '队友接对 Q 拿头游，你顺手出 ♦6 锁定双下！', impact: true };
          }
          if (selected.length === 1 && selected[0].rank === '6') {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '右边对手秒拍 ♠K 单张直接出完！',
                cards: ['SK'],
                bubble: '哈哈，又送我单张跑啦！',
                msg: '放单 6 会被右边 1 张跑掉！送「一对 7」给队友！',
              },
            };
          }
          return { ok: false, msg: '选两张 7 凑成「一对 7」送队友出完！' };
        },
      },
    ],
  },

  {
    id: 11,
    act: '第三幕 · 精髓与配合',
    title: '看懂队友留下的“出牌暗号”',
    level: '9',
    showWildInPlaque: true,
    kind: 'play',
    guidedMode: 'tactical',
    briefing: '打牌时不能说话报牌，全靠观察！队友只剩 5 张牌，前面他主动出过「三带二」，但见到单张直接跳过。轮到你随便先出，喂哪一手能让他正好全部出完？',
    clearSummary: '看懂「剩 5 张 + 爱出三带二」 ➜ 精准喂出 444+66 ➜ 队友一手清光！',
    clearTakeaway: '看队友主动出过啥、跳过啥，手里顺牌直接喂过去！',
    jargonUnlock: [
      { term: '牌语暗号', def: '通过队友主动领出的牌型和跳过的牌型，推算出他要啥牌' },
    ],
    steps: [
      {
        spotlight: 'seat-top',
        spotlightLabel: '看队友信号！',
        prompt: '看清队友上方标签！轮到你先出，喂哪一手送他清光？',
        seats: {
          top: {
            name: '队友',
            count: 5,
            badge: '刚出过三带二 ✓ · 见单跳过 ✗',
            badgeTone: 'gold',
            bubble: '只剩 5 张！懂我意思吧？',
          },
          left: { name: '左边对手', count: 6, bubble: '跳过' },
          right: { name: '右边对手', count: 7, bubble: '跳过' },
        },
        center: { label: '轮到你随便先出 · 观察队友余牌与信号', cards: [] },
        hand: ['S4', 'H4', 'C4', 'S6', 'D6', 'S8', 'H8', 'S9'],
        guidedIndices: [],
        allowPass: false,
        hintText: '队友剩 5 张且刚出过三带二，选「三个 4 + 对 6」喂他！',
        expectedSolution: ['S4', 'H4', 'C4', 'S6', 'D6'],
        validate(selected, evalRes) {
          if (evalRes.valid && evalRes.best.type === 'full_house') {
            return {
              ok: true,
              callout: '绝配！队友秒接 KKK+77 一手清光冲头游！',
              impact: true,
            };
          }
          if (evalRes.valid && evalRes.best.type === 'single') {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '队友接不住单张被迫跳过，右边对手顺手接管！',
                cards: ['SA'],
                bubble: '谢谢喂单！轮到我们出牌啦！',
                partnerBubble: '我刚才见单张就跳过啦，接不住！',
                msg: '队友剩 5 张且见单跳过！改送「444+66」三带二！',
              },
            };
          }
          if (evalRes.valid && evalRes.best.type === 'pair') {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '队友剩 5 张凑三带二，对子拆不开接不上！',
                cards: ['SK', 'HK'],
                bubble: '一对 K 接手！',
                partnerBubble: '我剩 5 张要三带二，对子接不上！',
                msg: '队友剩 5 张且刚出过三带二！改送「444+66」！',
              },
            };
          }
          return { ok: false, msg: '选三个 4 + 对 6（三带二）精准喂给队友！' };
        },
      },
    ],
  },

  {
    id: 12,
    act: '第三幕 · 精髓与配合',
    title: '炸弹什么时候出？忍住 vs 亮剑',
    level: '10',
    showWildInPlaque: true,
    kind: 'play',
    guidedMode: 'tactical',
    briefing: '炸弹是最宝贵的核武器，不是爽就乱扔的鞭炮！对比两局：开局满手散牌时要忍住别乱炸；残局对手快出完且你自己只剩 2 手时，果断砸炸弹定胜负！',
    clearSummary: '开局散牌多忍住不炸  ➜  残局对手冲线果断砸炸 + 顺子清光！',
    clearTakeaway: '散牌多时忍住扣炸威慑，对手冲线或自己能清场再炸！',
    jargonUnlock: [
      { term: '扣炸威慑', def: '散牌多时故意忍住不炸，留到决胜一手抢牌权或封门' },
    ],
    steps: [
      {
        spotlight: 'seat-left',
        spotlightLabel: '开局别乱炸',
        prompt: '1/2 才刚开局你满手散牌，对手出一对 K，炸还是跳过？',
        seats: {
          top: { name: '队友', count: 16, bubble: '才开局，别乱交炸弹！' },
          left: { name: '左边对手', count: 15, bubble: '一对 K！有本事炸我呀？' },
          right: { name: '右边对手', count: 17, bubble: '' },
        },
        center: { label: '开局首轮 · 左边对手出牌：一对 K', cards: ['SK', 'HK'], from: 'left' },
        hand: ['S6', 'H6', 'C6', 'D6', 'S9', 'C7', 'D5', 'H3'],
        guidedIndices: [],
        allowPass: true,
        hintText: '手里散牌太多炸了也控不住，点「跳过（不出）」忍一手！',
        expectedSolution: 'PASS',
        validate(selected, beatRes, action) {
          if (action === 'pass') {
            return { ok: true, callout: '好定力！忍住留着炸弹，等关键一手再出！' };
          }
          if (beatRes && beatRes.canBeat) {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '你炸完出小单立刻被大王反压，没炸弹护身崩盘！',
                cards: ['J2'],
                bubble: '哈哈，骗出你唯一炸弹，后面全归我！',
                msg: '看！开局散牌多乱炸等于送核武器！点「跳过（不出）」忍一手',
              },
            };
          }
          return { ok: false, msg: '点「跳过（不出）」忍住别炸，留到决胜轮次！' };
        },
      },
      {
        spotlight: 'seat-right',
        spotlightLabel: '对手要出完了！',
        prompt: '2/2 右边只剩 5 张甩顺子冲线！你剩 2 手，果断砸炸！',
        seats: {
          top: { name: '队友', count: 6, bubble: '他要出完了，快炸断他！' },
          left: { name: '左边对手', count: 5, bubble: '稳了稳了！' },
          right: { name: '右边对手', count: 5, badge: '剩 5 张冲线！', badgeTone: 'red', bubble: '顺子 8-9-10-J-Q 走人！' },
        },
        center: { label: '右边对手出牌：8-9-10-J-Q 顺子', cards: ['S8', 'H9', 'C10', 'DJ', 'SQ'], from: 'right' },
        hand: ['S6', 'H6', 'C6', 'D6', 'S7', 'H8', 'C9', 'D10', 'SJ'],
        guidedIndices: [],
        allowPass: true,
        hintText: '砸出「4 张 6 炸弹」断掉对手，下轮顺子 7-8-9-10-J 清光！',
        expectedSolution: ['S6', 'H6', 'C6', 'D6'],
        validate(selected, beatRes, action) {
          if (action === 'pass') {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '右边顺子畅通无阻直接出完拿第 1 名！',
                cards: ['S8', 'H9', 'C10', 'DJ', 'SQ'],
                bubble: '居然不炸？我先出完啦！',
                msg: '对手冲线且你剩 2 手稳清场！必须砸 4 张 6 炸弹！',
              },
            };
          }
          if (beatRes && beatRes.canBeat && beatRes.winningPlay?.type === 'bomb') {
            return {
              ok: true,
              callout: '一锤定音！炸停对手，下轮顺子 7-8-9-10-J 清光！',
              impact: true,
            };
          }
          return { ok: false, msg: '选中全部 4 张 6 炸弹，果断炸停对手！' };
        },
      },
    ],
  },

  {
    id: 13,
    act: '第三幕 · 精髓与配合',
    title: '轻松记大牌：只盯王和红桃配',
    level: '6',
    showWildInPlaque: true,
    kind: 'memory',
    guidedMode: 'tactical',
    briefing: '两副牌一共 108 张根本不用全背！高手只记最关键的 6 张大牌：2 张大王、2 张小王、2 张万能红桃。看下面快速闪过 3 轮牌，数一数还剩几张大牌！',
    clearSummary: '场上已出 1 张大王 + 1 张红桃 6  ➜  轻松算出外面各剩 1 张大牌！',
    clearTakeaway: '降维记牌：盯死 4 张王和 2 张万能红桃就够赢！',
    jargonUnlock: [
      { term: '4-2-2 重点记牌法', def: '只记 4 张王、2 张逢人配与本局级牌，大幅减负' },
    ],
    rounds: [
      { actor: 'right', label: '第 1 轮 · 右边亮出 1 张小王', cards: ['SA', 'S6', 'J1'] },
      { actor: 'bottom', label: '第 2 轮 · 桌上飞出 1 张万能红桃 6', cards: ['D7', 'D8', 'H6', 'D10', 'DJ'], morphMap: { 2: '变 ♦9' } },
      { actor: 'left', label: '第 3 轮 · 左边甩出 1 张大王压场', cards: ['DK', 'J2'] },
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

  /* ===================== 第四幕 · 终极实战大考（第 14 关） ===================== */
  {
    id: 14,
    act: '第四幕 · 终极实战大考',
    title: '决胜打 A：先救队友再通关',
    level: 'A',
    showWildInPlaque: true,
    kind: 'play',
    guidedMode: 'boss',
    isBoss: true,
    briefing: '终极打 A 决胜局！规则红线：打到最后一关 A 时，必须你们队拿第 1 名，而且队友绝对不能垫底才算赢！不提前高亮牌（卡住随时点「教我点哪」），打赢这 4 手拿毕业证！',
    clearSummary: '大王堵死 ➜ ♥A 同花顺破 5 炸 ➜ 送三个 5 救队友第 1 名 ➜ 双下毕业！',
    clearTakeaway: '打 A 拿头游且队友不垫底才算真正过 A，你已出师！',
    jargonUnlock: [
      { term: '过 A 铁律', def: '打 A 必须头游且队友不能末游；连续 3 次不过回退打 2' },
    ],
    steps: [
      {
        prompt: '1/4 右边只剩 1 张！左边放单 K，压住守住牌权',
        seats: {
          top: { name: '队友', count: 3, badge: '剩 3 张 · 三个 9', badgeTone: 'jade', bubble: '打 A 局千万别让我垫底！' },
          left: { name: '左边对手', count: 7, bubble: '单 K 掩护右边！' },
          right: { name: '右边对手', count: 1, badge: '只剩 1 张！', badgeTone: 'red', bubble: '放小我就跑！' },
        },
        center: { label: '左边对手出牌：单张 ♣K', cards: ['CK'], from: 'left' },
        hand: ['J2', 'HA', 'S8', 'S9', 'S10', 'SQ', 'S5', 'C5', 'D5', 'H3'],
        guidedIndices: [],
        allowPass: true,
        hintText: '拍出「大王」堵死右边，把万能 ♥A 留着凑同花顺！',
        expectedSolution: ['J2'],
        validate(selected, beatRes, action) {
          if (action === 'pass') {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '你选择跳过，右边对手秒拍 ♠A 抢先拿第 1 名，打 A 失败！',
                cards: ['SA'],
                bubble: '谢谢跳过，我拿第 1 名啦！',
                msg: '右边只剩 1 张绝不能跳过放单！拍「大王」稳稳堵死！',
              },
            };
          }
          if (!beatRes || !beatRes.canBeat) {
            return { ok: false, msg: '打出的牌压不住桌上的 ♣K！拍「大王」狠狠堵死右边！' };
          }
          if (selected.length === 1 && selected[0].rank === 'J2') {
            return { ok: true, callout: '大王拍下！堵死右边稳守出牌权！' };
          }
          if (selected.length === 1 && selected[0].rank === 'A') {
            return { ok: false, msg: '别把万能 ♥A 当普通单张浪费！拍「大王」堵死右边！' };
          }
          return { ok: false, msg: '拍「大王」堵死只剩 1 张的右边，留着 ♥A 凑大牌！' };
        },
      },
      {
        prompt: '2/4 左边急眼砸出五张 7 炸！用万能 ♥A 组织反杀',
        seats: {
          top: { name: '队友', count: 3, badge: '剩 3 张 · 三个 9', badgeTone: 'jade', bubble: '你有黑桃同花顺，反炸他！' },
          left: { name: '左边对手', count: 1, badge: '炸完剩 1 张！', badgeTone: 'red', bubble: '五个 7 炸！我也剩 1 张！' },
          right: { name: '右边对手', count: 1, badge: '只剩 1 张！', badgeTone: 'red', bubble: '好炸！' },
        },
        center: { label: '左边对手砸出：5 张 7 炸弹', cards: ['S7', 'H7', 'C7', 'D7', 'S7'], from: 'left' },
        hand: ['HA', 'S8', 'S9', 'S10', 'SQ', 'S5', 'C5', 'D5', 'H3'],
        guidedIndices: [],
        allowPass: false,
        hintText: '选万能 ♥A（变 ♠J）+ ♠8 ♠9 ♠10 ♠Q 凑黑桃同花顺反杀！',
        expectedSolution: ['HA', 'S8', 'S9', 'S10', 'SQ'],
        validate(selected, beatRes) {
          if (beatRes.canBeat && beatRes.winningPlay?.type === 'straight_flush') {
            return {
              ok: true,
              callout: '♥A 化身 ♠J！黑桃同花顺反杀 5 张炸弹！',
              morphMap: { 0: '变 ♠J' },
              impact: true,
              wildEffect: true,
            };
          }
          return { ok: false, msg: '用 ♥A 搭 ♠8 ♠9 ♠10 ♠Q 凑黑桃同花顺压 5 炸！' };
        },
      },
      {
        prompt: '3/4 两对手各剩 1 张！先送哪一手救队友脱离垫底？',
        seats: {
          top: { name: '队友', count: 3, badge: '剩 3 张 · 三个 9', badgeTone: 'gold', bubble: '快送三张！别让我垫底！' },
          left: { name: '左边对手', count: 1, badge: '只剩 1 张！', badgeTone: 'red', bubble: '跳过…' },
          right: { name: '右边对手', count: 1, badge: '只剩 1 张！', badgeTone: 'red', bubble: '放单我就跑！' },
        },
        center: { label: '打 A 决胜先出权 · 先救队友脱离最后一名！', cards: [] },
        hand: ['S5', 'C5', 'D5', 'H3'],
        guidedIndices: [],
        allowPass: false,
        hintText: '出「三个 5」先送队友用三个 9 拿第 1 名，切忌放单 3！',
        expectedSolution: ['S5', 'C5', 'D5'],
        validate(selected, evalRes) {
          if (evalRes.valid && evalRes.best.type === 'triple') {
            return {
              ok: true,
              callout: '漂亮！队友接三个 9 冲第 1 名，彻底摆脱垫底！',
              impact: true,
            };
          }
          if (selected.length === 1 && selected[0].rank === '3') {
            return {
              ok: false,
              failReplay: {
                seat: 'right',
                label: '右边秒接单张跑掉，队友 3 张垫底打 A 失败！',
                cards: ['J1'],
                bubble: '小王拿第 1，你队友垫底啦！',
                partnerBubble: '打 A 我垫底就白打啦！',
                msg: '看！放单让对手跑光，队友垫底过不了 A！改送「三个 5」！',
              },
            };
          }
          return { ok: false, msg: '选三个 5 送队友用三个 9 冲第 1 名！' };
        },
      },
      {
        prompt: '4/4 队友已拿第 1 名稳过 A！打出最后 ♥3 双下毕业！',
        seats: {
          top: { name: '队友', count: 0, badge: '第 1 名 ✓', badgeTone: 'gold', bubble: '稳赢啦！打出最后一张毕业！' },
          left: { name: '左边对手', count: 1, bubble: '跳过' },
          right: { name: '右边对手', count: 1, bubble: '跳过' },
        },
        center: { label: '大家都跳过 · 轮到你打出最后一张！', cards: [] },
        hand: ['H3'],
        guidedIndices: [0],
        allowPass: false,
        hintText: '点选最后一张 ♥3 打出去，赢下过 A 毕业证！',
        expectedSolution: ['H3'],
        validate(selected) {
          if (selected.length === 1) {
            return {
              ok: true,
              callout: '过 A 大捷！双下通关，正式出师！',
              impact: true,
            };
          }
          return { ok: false, msg: '点选最后一张 ♥3 打出去完成毕业！' };
        },
      },
    ],
  },
];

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
