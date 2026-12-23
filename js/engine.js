/**
 * 竞技掼蛋核心规则引擎（纯 ES Module，零 DOM 依赖）
 * 遵循国家体育总局棋牌运动管理中心《竞技掼蛋竞赛规则》
 *
 * 牌码约定：
 * - 普通牌：<花色><点数>，花色为 S(♠) H(♥) C(♣) D(♦)，点数为 2..10 J Q K A（例如 SJ = ♠J, H5 = ♥5）
 * - 大小王：J1 = 小王，J2 = 大王（suit = 'J'）
 */

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['S', 'H', 'C', 'D'];

export const SUIT_INFO = {
  S: { symbol: '♠', name: '黑桃', color: 'black' },
  H: { symbol: '♥', name: '红桃', color: 'red' },
  C: { symbol: '♣', name: '梅花', color: 'black' },
  D: { symbol: '♦', name: '方块', color: 'red' },
  J: { symbol: '★', name: '王', color: 'joker' },
};

export const NATURAL_VALUE = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, '10': 10, J: 11, Q: 12, K: 13, A: 14,
};

// 顺子 / 三连对 / 钢板使用的连续点数窗口（A 可作 1 也可作 14，不可循环 K-A-2）
const SEQ_RANK_ORDER = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

function buildWindows(length) {
  const windows = [];
  for (let i = 0; i <= SEQ_RANK_ORDER.length - length; i++) {
    const ranks = SEQ_RANK_ORDER.slice(i, i + length);
    const highValue = i === 0 ? length : i + length;
    windows.push({
      ranks,
      highValue,
      label: ranks.join(''),
    });
  }
  return windows;
}

export const STRAIGHT_WINDOWS = buildWindows(5);
export const TUBE_WINDOWS = buildWindows(3);
export const PLATE_WINDOWS = buildWindows(2);

export const HAND_TYPE_META = {
  single: { id: 'single', name: '单张', short: '单张', isBomb: false },
  pair: { id: 'pair', name: '对子', short: '对子', isBomb: false },
  triple: { id: 'triple', name: '三同张', short: '三张', isBomb: false },
  full_house: { id: 'full_house', name: '三带二', short: '三带二', isBomb: false },
  straight: { id: 'straight', name: '顺子', short: '顺子', isBomb: false },
  tube: { id: 'tube', name: '三连对（木板）', short: '三连对', isBomb: false },
  plate: { id: 'plate', name: '三同连张（钢板）', short: '钢板', isBomb: false },
  bomb: { id: 'bomb', name: '炸弹', short: '炸弹', isBomb: true },
  straight_flush: { id: 'straight_flush', name: '同花顺', short: '同花顺', isBomb: true },
  heavenly_bomb: { id: 'heavenly_bomb', name: '天王炸（四大天王）', short: '天王炸', isBomb: true },
};

/**
 * 解析简写牌码（如 "H5", "SJ"(=♠J), "S10", "DA", "J1"(=小王), "J2"(=大王)）或规范化牌对象
 */
export function parseCard(input) {
  if (typeof input === 'object' && input !== null && input.rank) {
    const rank = String(input.rank).toUpperCase();
    const suit = rank === 'J1' || rank === 'J2' ? 'J' : String(input.suit || '').toUpperCase();
    if (!isValidCard(rank, suit)) {
      throw new Error(`无效牌面: ${JSON.stringify(input)}`);
    }
    return { rank, suit, ...(input.id !== undefined ? { id: input.id } : {}) };
  }
  const str = String(input).trim().toUpperCase();
  if (str === 'J1' || str === 'J2') {
    return { rank: str, suit: 'J' };
  }
  const suit = str[0];
  const rank = str.slice(1);
  if (!isValidCard(rank, suit)) {
    throw new Error(`无效牌码: ${input}`);
  }
  return { rank, suit };
}

export function parseCards(list) {
  return list.map(parseCard);
}

function isValidCard(rank, suit) {
  if (rank === 'J1' || rank === 'J2') return suit === 'J';
  return SUITS.includes(suit) && RANKS.includes(rank);
}

export function isJoker(card) {
  return card.rank === 'J1' || card.rank === 'J2';
}

export function isLevelCard(card, level = '2') {
  return !isJoker(card) && card.rank === level;
}

export function isWild(card, level = '2') {
  return card.suit === 'H' && card.rank === level;
}

/**
 * 单张/对子/三张/三带二/普通炸弹使用的牌点大小值
 * 顺序：大王(17) > 小王(16) > 级牌(15) > A(14) > K(13) > ... > 2(2)
 */
export function getPowerValue(rank, level = '2') {
  if (rank === 'J2') return 17;
  if (rank === 'J1') return 16;
  if (rank === level) return 15;
  return NATURAL_VALUE[rank] ?? 0;
}

export function getCardPower(card, level = '2') {
  return getPowerValue(card.rank, level);
}

export function formatRank(rank) {
  if (rank === 'J2') return '大王';
  if (rank === 'J1') return '小王';
  return rank;
}

export function formatCard(card) {
  if (card.rank === 'J2') return '大王';
  if (card.rank === 'J1') return '小王';
  return `${SUIT_INFO[card.suit].symbol}${card.rank}`;
}

export function formatCardCode(card) {
  if (isJoker(card)) return card.rank;
  return `${card.suit}${card.rank}`;
}

/**
 * 按当前级牌从大到小排序手牌（用于展示与理牌）
 */
export function sortCardsDesc(cards, level = '2') {
  const suitOrder = { J: 5, H: 4, S: 3, C: 2, D: 1 };
  return [...cards].sort((a, b) => {
    const wa = isWild(a, level) ? 1 : 0;
    const wb = isWild(b, level) ? 1 : 0;
    const pa = getCardPower(a, level);
    const pb = getCardPower(b, level);
    if (pb !== pa) return pb - pa;
    if (wb !== wa) return wb - wa;
    return (suitOrder[b.suit] || 0) - (suitOrder[a.suit] || 0);
  });
}

function interpretationPriority(interp) {
  if (interp.tier > 0) {
    return 100000 + interp.tier * 1000 + interp.primaryValue;
  }
  const typeWeight = {
    plate: 700,
    tube: 600,
    straight: 500,
    full_house: 400,
    triple: 300,
    pair: 200,
    single: 100,
  };
  return (typeWeight[interp.type] || 0) + interp.primaryValue;
}

/**
 * 评估一组牌在指定级牌下的所有合法牌型解释
 * 返回 { valid, best, interpretations, reason, wildCount, cards }
 */
export function evaluateHand(rawCards, level = '2') {
  if (!RANKS.includes(level)) {
    throw new Error(`无效级牌: ${level}`);
  }
  const cards = parseCards(rawCards);
  if (cards.length === 0) {
    return { valid: false, best: null, interpretations: [], reason: '请选择至少 1 张牌。', wildCount: 0, cards };
  }

  const wilds = cards.filter((c) => isWild(c, level));
  const nonWilds = cards.filter((c) => !isWild(c, level));
  const jokers = nonWilds.filter(isJoker);
  const wildCount = wilds.length;
  const n = cards.length;
  const interpretations = [];

  // 1. 单张
  if (n === 1) {
    const c = cards[0];
    const power = getCardPower(c, level);
    const note = isWild(c, level)
      ? `红桃${level}（逢人配）单出时按本位级牌算，大过 A、小于小王。`
      : isLevelCard(c, level)
        ? `当前级牌 ${level}，单张仅次于大小王。`
        : '';
    interpretations.push({
      type: 'single',
      label: `单张 ${formatRank(c.rank)}`,
      tier: 0,
      primaryValue: power,
      cardCount: 1,
      substitutions: [],
      detail: note,
    });
  }

  // 2. 对子
  if (n === 2) {
    if (jokers.length === 2) {
      if (jokers[0].rank === jokers[1].rank) {
        interpretations.push({
          type: 'pair',
          label: `对${formatRank(jokers[0].rank)}`,
          tier: 0,
          primaryValue: getPowerValue(jokers[0].rank, level),
          cardCount: 2,
          substitutions: [],
          detail: '双大王或双小王可作对子打出，一大一小两张王不能配对。',
        });
      }
    } else if (jokers.length === 0) {
      if (wildCount === 2) {
        interpretations.push({
          type: 'pair',
          label: `对${level}（级牌对）`,
          tier: 0,
          primaryValue: getPowerValue(level, level),
          cardCount: 2,
          substitutions: [],
          detail: `两张红桃${level}一起打对子时，默认按最高非王点数（级牌 ${level} 对）计。`,
        });
      } else if (wildCount === 1) {
        const target = nonWilds[0].rank;
        const subs = target === level ? [] : [{ from: `♥${level}`, to: target }];
        interpretations.push({
          type: 'pair',
          label: `对${target}`,
          tier: 0,
          primaryValue: getPowerValue(target, level),
          cardCount: 2,
          substitutions: subs,
          detail: subs.length > 0 ? `红桃${level}百搭为 ${target}，组成对${target}。` : `级牌 ${level} 对，仅次于王对。`,
        });
      } else if (nonWilds[0].rank === nonWilds[1].rank) {
        const target = nonWilds[0].rank;
        interpretations.push({
          type: 'pair',
          label: `对${target}`,
          tier: 0,
          primaryValue: getPowerValue(target, level),
          cardCount: 2,
          substitutions: [],
          detail: target === level ? `当前级牌对，仅次于王对。` : '',
        });
      }
    }
  }

  // 3. 三同张
  if (n === 3 && jokers.length === 0) {
    const uniqueRanks = [...new Set(nonWilds.map((c) => c.rank))];
    if (uniqueRanks.length === 1) {
      const target = uniqueRanks[0];
      const subs = wildCount > 0 && target !== level
        ? Array.from({ length: wildCount }, () => ({ from: `♥${level}`, to: target }))
        : [];
      interpretations.push({
        type: 'triple',
        label: `三个 ${target}`,
        tier: 0,
        primaryValue: getPowerValue(target, level),
        cardCount: 3,
        substitutions: subs,
        detail: subs.length > 0 ? `${wildCount} 张红桃${level}补齐三个 ${target}。` : '',
      });
    }
  }

  // 4. 天王炸（四大天王）
  if (n === 4 && wildCount === 0 && jokers.length === 4) {
    const smallCount = jokers.filter((c) => c.rank === 'J1').length;
    const bigCount = jokers.filter((c) => c.rank === 'J2').length;
    if (smallCount === 2 && bigCount === 2) {
      interpretations.push({
        type: 'heavenly_bomb',
        label: '天王炸（四大天王）',
        tier: 100,
        primaryValue: 100,
        cardCount: 4,
        substitutions: [],
        detail: '两张大王加两张小王，全场绝对最大牌型，逢人配不能替代王来凑天王炸。',
      });
    }
  }

  // 5. 普通炸弹（4~10张同点数，不含大小王）
  if (n >= 4 && n <= 10 && jokers.length === 0) {
    const uniqueRanks = [...new Set(nonWilds.map((c) => c.rank))];
    if (uniqueRanks.length === 1) {
      const target = uniqueRanks[0];
      const maxNatural = target === level ? 6 : 8;
      if (nonWilds.length <= maxNatural) {
        const subs = wildCount > 0 && target !== level
          ? Array.from({ length: wildCount }, () => ({ from: `♥${level}`, to: target }))
          : [];
        interpretations.push({
          type: 'bomb',
          bombSize: n,
          label: `${n}张 ${target} 炸弹`,
          tier: n,
          primaryValue: getPowerValue(target, level),
          cardCount: n,
          substitutions: subs,
          detail: subs.length > 0
            ? `${wildCount} 张红桃${level}百搭为 ${target}，升级为 ${n} 张炸弹。`
            : target === level
              ? `级牌 ${level} 组成的 ${n} 张炸弹，在同张数炸弹中最大。`
              : '',
        });
      }
    }
  }

  // 6. 三带二（5张，不含大小王，三同张 + 另一点数的对子）
  if (n === 5 && jokers.length === 0) {
    const counts = new Map();
    for (const c of nonWilds) {
      counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
    }
    const presentRanks = [...counts.keys()];
    if (presentRanks.length <= 2) {
      const candidateTripleRanks = presentRanks.length === 2
        ? presentRanks
        : [...new Set([...presentRanks, level])];
      const bestFullHouseByTriple = new Map();

      for (const tRank of candidateTripleRanks) {
        const tCount = counts.get(tRank) || 0;
        if (tCount > 3) continue;
        const needForTriple = 3 - tCount;
        if (needForTriple > wildCount) continue;

        const pairCandidates = presentRanks.filter((r) => r !== tRank);
        const possiblePairRanks = pairCandidates.length === 1
          ? pairCandidates
          : RANKS.filter((r) => r !== tRank);

        for (const pRank of possiblePairRanks) {
          const pCount = counts.get(pRank) || 0;
          if (pCount > 2) continue;
          const needForPair = 2 - pCount;
          if (needForTriple + needForPair !== wildCount) continue;
          if (tCount + pCount !== nonWilds.length) continue;

          const subs = [];
          for (let i = 0; i < needForTriple; i++) {
            if (tRank !== level) subs.push({ from: `♥${level}`, to: tRank });
          }
          for (let i = 0; i < needForPair; i++) {
            if (pRank !== level) subs.push({ from: `♥${level}`, to: pRank });
          }

          const candidate = {
            type: 'full_house',
            tripleRank: tRank,
            pairRank: pRank,
            label: `三带二（${tRank}${tRank}${tRank} 带 ${pRank}${pRank}）`,
            tier: 0,
            primaryValue: getPowerValue(tRank, level),
            cardCount: 5,
            substitutions: subs,
            detail: subs.length > 0
              ? `${subs.map((s) => `${s.from}→${s.to}`).join('、')}，三带二比大小时只看三张 ${tRank}。`
              : `只比三同张 ${tRank} 的大小，不看所带的对${pRank}。`,
          };
          const prev = bestFullHouseByTriple.get(tRank);
          if (!prev || getPowerValue(pRank, level) > getPowerValue(prev.pairRank, level)) {
            bestFullHouseByTriple.set(tRank, candidate);
          }
        }
      }
      for (const fh of bestFullHouseByTriple.values()) {
        interpretations.push(fh);
      }
    }
  }

  // 7. 顺子与同花顺（严格 5 张连续单牌，不含大小王，级牌按本位自然点数算）
  if (n === 5 && jokers.length === 0) {
    const rankSet = new Set(nonWilds.map((c) => c.rank));
    if (rankSet.size === nonWilds.length) {
      const suits = new Set(nonWilds.map((c) => c.suit));
      const canBeSameSuit = suits.size <= 1;
      const flushSuit = suits.size === 1 ? [...suits][0] : 'H';

      let bestStraightFlush = null;
      let bestStraight = null;

      for (const win of STRAIGHT_WINDOWS) {
        if (!nonWilds.every((c) => win.ranks.includes(c.rank))) continue;

        const missingRanks = win.ranks.filter((r) => !rankSet.has(r));
        if (missingRanks.length !== wildCount) continue;

        if (canBeSameSuit) {
          const suitSym = SUIT_INFO[flushSuit].symbol;
          const subs = missingRanks
            .filter((r) => !(r === level && flushSuit === 'H'))
            .map((r) => ({ from: `♥${level}`, to: `${suitSym}${r}` }));
          const sf = {
            type: 'straight_flush',
            window: win.ranks,
            suit: flushSuit,
            label: `${SUIT_INFO[flushSuit].name}同花顺（${win.ranks.join('-')}）`,
            tier: 5.5,
            primaryValue: win.highValue,
            cardCount: 5,
            substitutions: subs,
            detail: subs.length > 0
              ? `${subs.map((s) => `${s.from}→${s.to}`).join('、')}，同花顺大过 5 炸、小于 6 炸。`
              : '同花顺属于强力炸弹：大过 5 张炸弹，小于 6 张炸弹；同花顺之间只比最大点数不比花色。',
          };
          if (!bestStraightFlush || sf.primaryValue > bestStraightFlush.primaryValue) {
            bestStraightFlush = sf;
          }
        } else {
          const subs = missingRanks
            .filter((r) => r !== level)
            .map((r) => ({ from: `♥${level}`, to: r }));
          const st = {
            type: 'straight',
            window: win.ranks,
            label: `顺子（${win.ranks.join('-')}）`,
            tier: 0,
            primaryValue: win.highValue,
            cardCount: 5,
            substitutions: subs,
            detail: subs.length > 0
              ? `${subs.map((s) => `${s.from}→${s.to}`).join('、')}，顺子严格 5 张，级牌按本位点数入顺。`
              : win.ranks[0] === 'A'
                ? 'A2345 是合法的最小顺子。'
                : win.ranks[4] === 'A'
                  ? '10JQKA 是最大顺子。'
                  : '顺子严格 5 张，级牌在顺子中按本位自然点数计算。',
          };
          if (!bestStraight || st.primaryValue > bestStraight.primaryValue) {
            bestStraight = st;
          }
        }
      }

      if (bestStraightFlush) interpretations.push(bestStraightFlush);
      if (bestStraight) interpretations.push(bestStraight);
    }
  }

  // 8. 三连对（木板，严格 6 张：3 组连续对子，不含大小王）
  if (n === 6 && jokers.length === 0) {
    const counts = new Map();
    for (const c of nonWilds) {
      counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
    }
    let bestTube = null;
    for (const win of TUBE_WINDOWS) {
      let ok = true;
      let needed = 0;
      const subs = [];
      for (const [r, cnt] of counts.entries()) {
        if (!win.ranks.includes(r) || cnt > 2) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (const r of win.ranks) {
        const diff = 2 - (counts.get(r) || 0);
        needed += diff;
        for (let i = 0; i < diff; i++) {
          if (r !== level) subs.push({ from: `♥${level}`, to: r });
        }
      }
      if (needed !== wildCount) continue;

      const tube = {
        type: 'tube',
        window: win.ranks,
        label: `三连对·木板（${win.ranks.map((r) => `${r}${r}`).join('-')}）`,
        tier: 0,
        primaryValue: win.highValue,
        cardCount: 6,
        substitutions: subs,
        detail: subs.length > 0
          ? `${subs.map((s) => `${s.from}→${s.to}`).join('、')}，三连对严格 3 对（6张）。`
          : '三连对（木板）必须恰好 3 组连续对子，最小 AA2233，最大 QQKKAA。',
      };
      if (!bestTube || tube.primaryValue > bestTube.primaryValue) {
        bestTube = tube;
      }
    }
    if (bestTube) interpretations.push(bestTube);
  }

  // 9. 三同连张（钢板，严格 6 张：2 组连续三同张，不含大小王）
  if (n === 6 && jokers.length === 0) {
    const counts = new Map();
    for (const c of nonWilds) {
      counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
    }
    let bestPlate = null;
    for (const win of PLATE_WINDOWS) {
      let ok = true;
      let needed = 0;
      const subs = [];
      for (const [r, cnt] of counts.entries()) {
        if (!win.ranks.includes(r) || cnt > 3) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (const r of win.ranks) {
        const diff = 3 - (counts.get(r) || 0);
        needed += diff;
        for (let i = 0; i < diff; i++) {
          if (r !== level) subs.push({ from: `♥${level}`, to: r });
        }
      }
      if (needed !== wildCount) continue;

      const plate = {
        type: 'plate',
        window: win.ranks,
        label: `钢板·三同连张（${win.ranks.map((r) => `${r}${r}${r}`).join('-')}）`,
        tier: 0,
        primaryValue: win.highValue,
        cardCount: 6,
        substitutions: subs,
        detail: subs.length > 0
          ? `${subs.map((s) => `${s.from}→${s.to}`).join('、')}，钢板严格 2 组连续三张（6张）。`
          : '钢板（三同连张）必须恰好 2 组连续三同张，最小 AAA222，最大 KKKAAA。',
      };
      if (!bestPlate || plate.primaryValue > bestPlate.primaryValue) {
        bestPlate = plate;
      }
    }
    if (bestPlate) interpretations.push(bestPlate);
  }

  if (interpretations.length === 0) {
    return {
      valid: false,
      best: null,
      interpretations: [],
      reason: diagnoseInvalidHand(cards, level, wildCount, jokers),
      wildCount,
      cards,
    };
  }

  interpretations.sort((a, b) => interpretationPriority(b) - interpretationPriority(a));
  return {
    valid: true,
    best: interpretations[0],
    interpretations,
    reason: '',
    wildCount,
    cards,
  };
}

function diagnoseInvalidHand(cards, level, wildCount, jokers) {
  const n = cards.length;
  if (jokers.length > 0) {
    if (wildCount > 0) {
      return `红桃${level}（逢人配）不能替代大王或小王，也不能与大小王配成对子或天王炸。`;
    }
    if (n === 2) return '一大一小两张王不能配成对子，只有双大王或双小王才算对子。';
    if (n === 4) return '天王炸必须是两张大王加两张小王（四大天王）。';
    if (n === 5) return '大小王不能带入顺子、同花顺或三带二。';
    return '大小王只能单出、成对（双大王/双小王）或凑齐四大天王。';
  }
  if (n === 4) return '4 张牌只能组成 4 张同点数炸弹（掼蛋没有“三带一”和“两连对”）。';
  if (n === 5) return '5 张牌只能组成 5 炸、同花顺、顺子或三带二（三带二必须带一对，不能带两张单牌）。';
  if (n === 6) return '6 张牌只能组成 6 炸、三连对（3 组连续对子）或钢板（2 组连续三张）；顺子严格限 5 张。';
  if (n >= 7) return `${n} 张牌在掼蛋中只能组成 ${n} 张同点数炸弹（顺子严格 5 张，木板和钢板严格 6 张）。`;
  return '当前选牌不符合掼蛋合法牌型。';
}

export function compareInterpretations(a, b) {
  if (!a || !b) return null;
  if (a.tier > 0 || b.tier > 0) {
    if (a.tier !== b.tier) return a.tier > b.tier ? 1 : -1;
    if (a.primaryValue !== b.primaryValue) return a.primaryValue > b.primaryValue ? 1 : -1;
    return 0;
  }
  if (a.type !== b.type) return null;
  if (a.primaryValue !== b.primaryValue) return a.primaryValue > b.primaryValue ? 1 : -1;
  return 0;
}

export function canBeat(playCards, targetCards, level = '2') {
  const playEval = evaluateHand(playCards, level);
  const targetEval = evaluateHand(targetCards, level);

  if (!targetEval.valid) {
    return {
      canBeat: false,
      playEval,
      targetEval,
      winningPlay: null,
      reason: `目标牌型不合法：${targetEval.reason}`,
    };
  }
  if (!playEval.valid) {
    return {
      canBeat: false,
      playEval,
      targetEval,
      winningPlay: null,
      reason: `出牌不合法：${playEval.reason}`,
    };
  }

  const target = targetEval.best;
  for (const cand of playEval.interpretations) {
    const cmp = compareInterpretations(cand, target);
    if (cmp === 1) {
      let reason = '';
      if (cand.tier > 0 && target.tier === 0) {
        reason = `${cand.label}属于炸弹，可直接压制常规牌型「${target.label}」。`;
      } else if (cand.tier > 0 && target.tier > 0) {
        reason = cand.tier > target.tier
          ? `${cand.label}在炸弹层级上高于${target.label}。`
          : `同级炸弹比点数：${cand.label}大过${target.label}。`;
      } else {
        reason = `同牌型压制：${cand.label}大过${target.label}。`;
      }
      return {
        canBeat: true,
        playEval,
        targetEval,
        winningPlay: cand,
        reason,
      };
    }
  }

  const bestPlay = playEval.best;
  const cmp = compareInterpretations(bestPlay, target);
  let reason = '';
  if (cmp === null) {
    reason = `牌型不同无法互压：「${bestPlay.label}」不能压「${target.label}」，必须同型更大或使用炸弹/同花顺。`;
  } else if (cmp === 0) {
    reason = `两者大小相等（「${bestPlay.label}」与「${target.label}」同大），必须严格大过才能管上。`;
  } else if (bestPlay.tier > 0 && target.tier > 0 && bestPlay.tier < target.tier) {
    reason = `炸弹层级不足：${bestPlay.label}压不过${target.label}（口诀：4炸 < 5炸 < 同花顺 < 6炸+ < 天王炸）。`;
  } else {
    reason = `点数不足：${bestPlay.label}压不过${target.label}。`;
  }

  return {
    canBeat: false,
    playEval,
    targetEval,
    winningPlay: null,
    reason,
  };
}

export function compareMatchup(leftCards, rightCards, level = '2') {
  const leftEval = evaluateHand(leftCards, level);
  const rightEval = evaluateHand(rightCards, level);

  if (!leftEval.valid || !rightEval.valid) {
    return {
      winner: 'invalid',
      leftEval,
      rightEval,
      summary: !leftEval.valid ? `左侧牌组不合法：${leftEval.reason}` : `右侧牌组不合法：${rightEval.reason}`,
    };
  }

  const leftBeatsRight = canBeat(leftCards, rightCards, level);
  const rightBeatsLeft = canBeat(rightCards, leftCards, level);

  if (leftBeatsRight.canBeat && !rightBeatsLeft.canBeat) {
    return {
      winner: 'left',
      leftEval,
      rightEval,
      leftUsed: leftBeatsRight.winningPlay,
      rightUsed: rightEval.best,
      summary: `左侧更大：${leftBeatsRight.reason}`,
    };
  }
  if (rightBeatsLeft.canBeat && !leftBeatsRight.canBeat) {
    return {
      winner: 'right',
      leftEval,
      rightEval,
      leftUsed: leftEval.best,
      rightUsed: rightBeatsLeft.winningPlay,
      summary: `右侧更大：${rightBeatsLeft.reason}`,
    };
  }
  const directCmp = compareInterpretations(leftEval.best, rightEval.best);
  if (directCmp === 0) {
    return {
      winner: 'tie',
      leftEval,
      rightEval,
      leftUsed: leftEval.best,
      rightUsed: rightEval.best,
      summary: `两手牌大小相同（${leftEval.best.label} = ${rightEval.best.label}），后手无法管上先手。`,
    };
  }
  return {
    winner: 'incompatible',
    leftEval,
    rightEval,
    leftUsed: leftEval.best,
    rightUsed: rightEval.best,
    summary: `常规牌型不同无法互压：「${leftEval.best.label}」与「${rightEval.best.label}」只能同型相压，或用炸弹掀桌。`,
  };
}

export function calculateUpgrade({ currentLevel = '2', partnerRank, failACount = 0 }) {
  const idx = RANKS.indexOf(currentLevel);
  if (idx === -1) throw new Error(`无效级别: ${currentLevel}`);
  if (![2, 3, 4].includes(partnerRank)) throw new Error(`无效搭档名次: ${partnerRank}`);

  const outcomeMap = {
    2: { name: '双下', delta: 3 },
    3: { name: '单下', delta: 2 },
    4: { name: '保级（头游配末游）', delta: 1 },
  };
  const outcome = outcomeMap[partnerRank];

  if (currentLevel === 'A') {
    if (partnerRank === 2 || partnerRank === 3) {
      return {
        outcome: outcome.name,
        delta: 0,
        nextLevel: 'A',
        passedA: true,
        resetTo2: false,
        nextFailACount: 0,
        summary: `打 A 局拿到「头游 + ${partnerRank === 2 ? '二游（双下）' : '三游（单下）'}」，成功过 A，赢下整场比赛！`,
      };
    }
    const nextFail = failACount + 1;
    if (nextFail >= 3) {
      return {
        outcome: '打 A 三次不过',
        delta: 0,
        nextLevel: '2',
        passedA: false,
        resetTo2: true,
        nextFailACount: 0,
        summary: '连续 3 次打 A 未过（头游但搭档垫底），按竞技规则直接回退到 2 级重打！',
      };
    }
    return {
      outcome: '打 A 不过',
      delta: 0,
      nextLevel: 'A',
      passedA: false,
      resetTo2: false,
      nextFailACount: nextFail,
      summary: `打 A 局队友垫底（第 ${nextFail}/3 次不过），继续停留在 A 级；满 3 次不过将退回打 2。`,
    };
  }

  const rawNextIdx = idx + outcome.delta;
  const cappedAtA = rawNextIdx >= RANKS.length - 1;
  const nextLevel = RANKS[Math.min(rawNextIdx, RANKS.length - 1)];

  return {
    outcome: outcome.name,
    delta: outcome.delta,
    nextLevel,
    passedA: false,
    resetTo2: false,
    nextFailACount: 0,
    summary: cappedAtA && rawNextIdx > RANKS.length - 1
      ? `${outcome.name}（+${outcome.delta} 级），从 ${currentLevel} 升至 A 级（不可直接飞过 A，下一局进入打 A 决胜局）。`
      : `${outcome.name}（+${outcome.delta} 级），从打 ${currentLevel} 升至打 ${nextLevel}。`,
  };
}

export function getRequiredTributeCandidates(rawHand, level = '2') {
  const hand = parseCards(rawHand);
  const eligible = hand.filter((c) => !isWild(c, level));
  if (eligible.length === 0) return [];
  const maxPower = Math.max(...eligible.map((c) => getCardPower(c, level)));
  return eligible.filter((c) => getCardPower(c, level) === maxPower);
}

export function getLegalReturnCards(rawHand, level = '2') {
  const hand = parseCards(rawHand);
  const underTen = hand.filter((c) => !isJoker(c) && c.rank !== level && NATURAL_VALUE[c.rank] <= 10);
  if (underTen.length > 0) return underTen;
  const minPower = Math.min(...hand.map((c) => getCardPower(c, level)));
  return hand.filter((c) => getCardPower(c, level) === minPower);
}

export function resolveTribute({ mode, level = '2', losers }) {
  const parsedLosers = losers.map((l) => ({
    player: l.player,
    hand: parseCards(l.hand),
  }));

  const totalBigJokers = parsedLosers.reduce(
    (sum, l) => sum + l.hand.filter((c) => c.rank === 'J2').length,
    0,
  );

  if (totalBigJokers >= 2) {
    return {
      antiTribute: true,
      firstLead: '头游',
      transfers: [],
      summary: mode === 'double_down'
        ? '输方两人合计持有两张大王，触发抗贡！本局免进贡、免还贡，由上局头游直接先出牌。'
        : '末游一人独揽两张大王，触发抗贡！本局免进贡、免还贡，由上局头游直接先出牌。',
    };
  }

  const tributePicks = parsedLosers.map((l) => {
    const candidates = getRequiredTributeCandidates(l.hand, level);
    const card = candidates[0];
    return {
      from: l.player,
      card,
      power: getCardPower(card, level),
    };
  });

  if (mode === 'single_down') {
    const pick = tributePicks[0];
    return {
      antiTribute: false,
      firstLead: pick.from,
      transfers: [{ from: pick.from, to: '头游', card: pick.card, role: '单下进贡' }],
      summary: `单下进贡：${pick.from} 交出除红桃${level}外最大的 ${formatCard(pick.card)} 给头游；头游回还一张 ≤10 的非级牌后，由 ${pick.from} 先出牌。`,
    };
  }

  const [a, b] = tributePicks;
  if (a.power > b.power) {
    return {
      antiTribute: false,
      firstLead: a.from,
      transfers: [
        { from: a.from, to: '头游', card: a.card, role: '大贡' },
        { from: b.from, to: '二游', card: b.card, role: '小贡' },
      ],
      summary: `双下双进贡：${a.from} 的 ${formatCard(a.card)} 更大（大贡给头游），${b.from} 的 ${formatCard(b.card)} 给二游；双方各还一张 ≤10 后，由进大贡的 ${a.from} 先出牌。`,
    };
  }
  if (b.power > a.power) {
    return {
      antiTribute: false,
      firstLead: b.from,
      transfers: [
        { from: b.from, to: '头游', card: b.card, role: '大贡' },
        { from: a.from, to: '二游', card: a.card, role: '小贡' },
      ],
      summary: `双下双进贡：${b.from} 的 ${formatCard(b.card)} 更大（大贡给头游），${a.from} 的 ${formatCard(a.card)} 给二游；双方各还一张 ≤10 后，由进大贡的 ${b.from} 先出牌。`,
    };
  }
  return {
    antiTribute: false,
    firstLead: '头游下家',
    transfers: [
      { from: a.from, to: '头游', card: a.card, role: '同点进贡' },
      { from: b.from, to: '二游', card: b.card, role: '同点进贡' },
    ],
    summary: `双下同点进贡：两人最高牌同为 ${formatRank(a.card.rank)}，依次分给头游与二游；还贡后由「头游下家」先出牌。`,
  };
}
