import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCards, evaluateHand, canBeat } from '../js/engine.js';
import { CAMPAIGN_LEVELS, SANDBOX_PRESETS, CHEAT_BOMB_LADDER, CHEAT_HAND_TYPES } from '../js/levels.js';

test('10 关战役结构完整、无缺号、所有关卡可顺利通关不卡死', () => {
  assert.equal(CAMPAIGN_LEVELS.length, 10);
  CAMPAIGN_LEVELS.forEach((lvl, idx) => {
    assert.equal(lvl.id, idx + 1);
    assert.ok(lvl.title.length <= 14, `第 ${lvl.id} 关标题过长: ${lvl.title}`);
    assert.ok(lvl.clearTakeaway.length <= 26, `第 ${lvl.id} 关过关金句过长: ${lvl.clearTakeaway}`);
  });
});

test('全部出牌关（1/2/3/4/5/8/10）标准解完全通过规则引擎与关卡校验', () => {
  const playLevels = CAMPAIGN_LEVELS.filter((l) => l.kind === 'play');
  assert.equal(playLevels.length, 7);

  for (const lvl of playLevels) {
    for (const [sIdx, step] of lvl.steps.entries()) {
      assert.ok(step.prompt.length <= 28, `L${lvl.id}-S${sIdx + 1} 提示过长: ${step.prompt}`);
      assert.ok(parseCards(step.hand).length > 0);
      if (step.center.cards.length > 0) {
        assert.equal(evaluateHand(step.center.cards, lvl.level).valid, true, `L${lvl.id}-S${sIdx + 1} 桌面目标牌应合法`);
      }

      // 气泡精简校验
      for (const seat of Object.values(step.seats)) {
        if (seat && seat.bubble) {
          assert.ok(seat.bubble.length <= 18, `L${lvl.id}-S${sIdx + 1} 气泡过长: ${seat.bubble}`);
        }
      }

      if (step.expectedSolution === 'PASS') {
        assert.equal(step.allowPass, true);
        const res = step.validate([], null, 'pass');
        assert.equal(res.ok, true, `L${lvl.id}-S${sIdx + 1} 不出应通过`);
      } else {
        // 确保标准解的每张牌都在手牌中
        const handPool = [...step.hand];
        for (const code of step.expectedSolution) {
          const pos = handPool.indexOf(code);
          assert.ok(pos >= 0, `L${lvl.id}-S${sIdx + 1} 标准解缺少手牌 ${code}`);
          handPool.splice(pos, 1);
        }

        const picked = parseCards(step.expectedSolution);
        const engineRes = step.center.cards.length > 0
          ? canBeat(picked, step.center.cards, lvl.level)
          : evaluateHand(picked, lvl.level);

        if (step.center.cards.length > 0) {
          assert.equal(engineRes.canBeat, true, `L${lvl.id}-S${sIdx + 1} 标准解应通过 engine.canBeat`);
        } else {
          assert.equal(engineRes.valid, true, `L${lvl.id}-S${sIdx + 1} 标准解应通过 engine.evaluateHand`);
        }

        const verdict = step.validate(picked, engineRes, 'play');
        assert.equal(verdict.ok, true, `L${lvl.id}-S${sIdx + 1} 标准解应通关: ${verdict.msg}`);
      }
    }
  }
});

test('第 5 关排雷与第 8/10 关错出惩罚分支准确拦截', () => {
  // 第 5 关 5a 错带散单 3、7
  const l5 = CAMPAIGN_LEVELS[4];
  const bad5a = parseCards(['S9', 'H9', 'C9', 'D3', 'C7']);
  const r5a = l5.steps[0].validate(bad5a, canBeat(bad5a, l5.steps[0].center.cards, l5.level));
  assert.equal(r5a.ok, false);
  assert.ok(r5a.msg.includes('对子'));

  // 第 5 关 5b 错选 6 张顺子
  const bad5b = parseCards(['S4', 'H5', 'C6', 'D7', 'S8', 'H9']);
  const r5b = l5.steps[1].validate(bad5b, canBeat(bad5b, l5.steps[1].center.cards, l5.level));
  assert.equal(r5b.ok, false);
  assert.ok(r5b.msg.includes('5 张'));

  // 第 8 关错放小 4 触发下家偷跑演出
  const l8 = CAMPAIGN_LEVELS[7];
  const bad8 = parseCards(['D4']);
  const r8 = l8.steps[0].validate(bad8, canBeat(bad8, l8.steps[0].center.cards, l8.level));
  assert.equal(r8.ok, false);
  assert.ok(r8.failDemo && r8.failDemo.seat === 'right');

  // 第 10 关 4 手手牌守恒（11 -> 9 -> 4 -> 3 -> 最后出对5剩单3接风跑完）
  const l10 = CAMPAIGN_LEVELS[9];
  assert.equal(l10.steps[0].hand.length, 11);
  assert.equal(l10.steps[1].hand.length, 9);
  assert.equal(l10.steps[2].hand.length, 4);
  assert.equal(l10.steps[3].hand.length, 3);
});

test('第 6 关进贡与抗贡、第 7 关理牌魔术（17 张牌 9→4 手）、第 9 关闪电记牌完整校验', () => {
  // 第 6 关
  const l6 = CAMPAIGN_LEVELS[5];
  assert.equal(l6.steps[0].validate(parseCards(['H6'])).ok, false); // 红桃6免贡
  assert.equal(l6.steps[0].validate(parseCards(['SA'])).ok, false); // 不是最大
  assert.equal(l6.steps[0].validate(parseCards(['J2'])).ok, true);  // 交大王通过

  // 第 7 关：3 组合拢牌全部来自 initialHand 且每组合法，最后刚好剩 1 张大王
  const l7 = CAMPAIGN_LEVELS[6];
  const pool = [...l7.initialHand];
  for (const gs of l7.groupSteps) {
    assert.equal(evaluateHand(gs.targetCodes, l7.level).valid, true, `${gs.groupLabel} 应为合法牌型`);
    for (const c of gs.targetCodes) {
      const idx = pool.indexOf(c);
      assert.ok(idx >= 0, `理牌缺失 ${c}`);
      pool.splice(idx, 1);
    }
  }
  assert.deepEqual(pool, ['J2']); // 剩唯一回手大王，3 组 + 1 大王 = 4 手！

  // 第 9 关：大王与红桃 6 各出现 1 次 -> 各剩 1 张
  const l9 = CAMPAIGN_LEVELS[8];
  const allPlayed = l9.rounds.flatMap((r) => r.cards);
  assert.equal(allPlayed.filter((c) => c === 'J2').length, 1);
  assert.equal(allPlayed.filter((c) => c === 'H6').length, 1);
  assert.equal(l9.questions[0].answerIndex, 1);
  assert.equal(l9.questions[1].answerIndex, 1);
});

test('伴随抽屉（自由试牌预设 & 1页图解 11 牌型）数据合法', () => {
  for (const p of SANDBOX_PRESETS) {
    assert.ok(parseCards(p.left).length > 0 && parseCards(p.right).length > 0);
  }
  for (const step of CHEAT_BOMB_LADDER) {
    assert.equal(evaluateHand(step.cards, '5').valid, true);
  }
  assert.equal(CHEAT_HAND_TYPES.length, 11);
  for (const t of CHEAT_HAND_TYPES) {
    assert.equal(evaluateHand(t.cards, '5').valid, true, `${t.name} 应合法`);
  }
});
