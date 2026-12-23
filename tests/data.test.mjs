import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateHand, canBeat, parseCards, resolveTribute } from '../js/engine.js';
import {
  HERO_TEASER_MODES,
  WILD_DEMOS,
  BOMB_PYRAMID,
  MINI_LOOP_TURNS,
  HAND_CATALOG,
  SANDBOX_PRESETS,
  PITFALL_CARDS,
  TRIBUTE_SCENARIOS,
  HAND_STRUCTURING_DEMO,
  MEMORY_TRAINER_DATA,
  ARENA_LEVELS,
} from '../js/data.js';

test('全部教学图鉴（11 种牌型）示例均可合法解析且通过规则引擎', () => {
  assert.equal(HAND_CATALOG.length, 11);
  for (const item of HAND_CATALOG) {
    const res = evaluateHand(item.cards, item.level);
    assert.equal(res.valid, true, `${item.name} 示例应合法`);
  }
});

test('首屏体验、逢人配演示与炸弹金字塔牌例均合法', () => {
  for (const m of HERO_TEASER_MODES) {
    assert.ok(parseCards(m.cards).length > 0);
  }
  for (const d of Object.values(WILD_DEMOS)) {
    const res = evaluateHand(d.afterCards, '5');
    assert.equal(res.valid, true, `${d.label} 成型牌例应合法`);
  }
  for (const p of BOMB_PYRAMID) {
    const res = evaluateHand(p.cards, p.level);
    assert.equal(res.valid, true, `${p.name} 牌例应合法`);
  }
});

test('第一关三手微型实战标准解法全部通过校验', () => {
  const solutions = [
    ['HK', 'DK'],
    ['H5', 'S7', 'S8', 'S9', 'SJ'],
    ['S4', 'C4'],
  ];
  MINI_LOOP_TURNS.forEach((turn, idx) => {
    const picked = parseCards(solutions[idx]);
    const engineRes = turn.targetCards
      ? canBeat(picked, turn.targetCards, turn.level)
      : evaluateHand(picked, turn.level);
    const verdict = turn.validate(picked, engineRes);
    assert.equal(verdict.ok, true, `第 ${idx + 1} 手标准解应通过: ${verdict.msg}`);
  });
});

test('六大新手踩坑对比卡：正例合法、反例按预期违规或被压制', () => {
  assert.equal(PITFALL_CARDS.length, 6);
  for (const p of PITFALL_CARDS) {
    const okEval = evaluateHand(p.okCards, p.level);
    assert.equal(okEval.valid, true, `${p.title} 正例应合法`);
    if (p.badLabel.startsWith('违规') || p.badLabel.startsWith('误区')) {
      const badEval = evaluateHand(p.badCards, p.level);
      assert.equal(badEval.valid, false, `${p.title} 反例应不合法`);
    } else {
      assert.equal(canBeat(p.okCards, p.badCards, p.level).canBeat, true, `${p.title} 正例应压过反例`);
    }
  }
});

test('理牌对比器（新手 9 手 vs 高手 5 手）使用完全一致的 19 张牌', () => {
  const rookieCards = HAND_STRUCTURING_DEMO.rookie.groups.flatMap((g) => g.cards).sort();
  const proCards = HAND_STRUCTURING_DEMO.pro.groups.flatMap((g) => g.cards).sort();
  assert.equal(rookieCards.length, 19);
  assert.deepEqual(rookieCards, proCards);
  assert.equal(HAND_STRUCTURING_DEMO.rookie.groups.length, 9);
  assert.equal(HAND_STRUCTURING_DEMO.pro.groups.length, 5);
  for (const g of HAND_STRUCTURING_DEMO.pro.groups) {
    assert.equal(evaluateHand(g.cards, HAND_STRUCTURING_DEMO.level).valid, true, `高手分组 ${g.label} 应合法`);
  }
});

test('进还贡预设、记牌器与第四关七关演练数据完整无误', () => {
  for (const sc of Object.values(TRIBUTE_SCENARIOS)) {
    const res = resolveTribute({ mode: sc.mode, level: sc.level, losers: sc.losers });
    assert.ok(res.summary.length > 0);
  }
  for (const p of SANDBOX_PRESETS) {
    assert.ok(parseCards(p.left).length > 0);
    assert.ok(parseCards(p.right).length > 0);
  }
  for (const r of MEMORY_TRAINER_DATA.rounds) {
    assert.ok(parseCards(r.cards).length > 0);
  }

  assert.equal(ARENA_LEVELS.length, 7);
  const arenaCardSolutions = {
    'arena-1': ['S9', 'H9', 'C9', 'D3', 'C3'],
    'arena-2': ['H6', 'D8', 'D9', 'DJ', 'DQ'],
    'arena-6': ['H3'],
  };
  for (const lvl of ARENA_LEVELS) {
    if (lvl.mode === 'cards') {
      const picked = parseCards(arenaCardSolutions[lvl.id]);
      const beatRes = lvl.targetCards
        ? canBeat(picked, lvl.targetCards, lvl.level)
        : evaluateHand(picked, lvl.level);
      assert.equal(lvl.verify(picked, beatRes).ok, true, `${lvl.id} 标准解应通过`);
    } else {
      assert.equal(lvl.options.filter((o) => o.correct).length, 1, `${lvl.id} 应有唯一正解`);
      assert.ok(parseCards(lvl.tableCards).length > 0);
    }
  }
});
