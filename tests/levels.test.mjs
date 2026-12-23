import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCards, evaluateHand, canBeat } from '../js/engine.js';
import { CAMPAIGN_LEVELS, SANDBOX_PRESETS, CHEAT_BOMB_LADDER, CHEAT_HAND_TYPES, JARGON_GLOSSARY } from '../js/levels.js';

// 第一幕（第 1–4 关）开场与桌面上严禁出现未先体验就抛出的黑话术语
const FORBIDDEN_EARLY_JARGON = [
  '甩牌', '头游', '二游', '末游', '双下', '单下', '保级',
  '管上', '牌权', '接风', '偷跑', '报牌', '级牌', '逢人配',
  '钢板', '三连对', '木板', '进贡', '还贡', '抗贡', '过A', '过 A',
];

test('纯新手友好硬校验：第 1–4 关简报、引导、座位标签与气泡零未解释黑话', () => {
  const earlyLevels = CAMPAIGN_LEVELS.slice(0, 4);
  for (const lvl of earlyLevels) {
    const texts = [lvl.title, lvl.briefing];
    for (const step of lvl.steps) {
      texts.push(step.prompt, step.hintText, step.center.label, step.spotlightLabel || '');
      for (const seat of Object.values(step.seats)) {
        if (seat) texts.push(seat.name || '', seat.badge || '', seat.bubble || '');
      }
    }
    const combined = texts.join('\n');
    for (const term of FORBIDDEN_EARLY_JARGON) {
      assert.equal(
        combined.includes(term),
        false,
        `第 ${lvl.id} 关体验前出现了未经解释的行话「${term}」`,
      );
    }
  }
});

test('14 关每关均具备大白话简报、因果复盘、行话解锁卡且零软锁', () => {
  assert.equal(CAMPAIGN_LEVELS.length, 14);
  assert.ok(JARGON_GLOSSARY.length >= 8);

  CAMPAIGN_LEVELS.forEach((lvl, idx) => {
    assert.equal(lvl.id, idx + 1);
    assert.ok(lvl.briefing && lvl.briefing.length >= 16, `第 ${lvl.id} 关缺少开场大白话简报`);
    assert.ok(lvl.clearSummary && lvl.clearSummary.length >= 10, `第 ${lvl.id} 关缺少过关因果复盘`);
    assert.ok(lvl.clearTakeaway && lvl.clearTakeaway.length <= 28, `第 ${lvl.id} 关金句异常: ${lvl.clearTakeaway}`);
    assert.ok(Array.isArray(lvl.jargonUnlock) && lvl.jargonUnlock.length >= 1, `第 ${lvl.id} 关缺少过关行话解锁卡`);
    for (const item of lvl.jargonUnlock) {
      assert.ok(item.term && item.def, `第 ${lvl.id} 关行话词条不完整`);
    }
  });
});

test('全部 11 个出牌关标准解完全通过规则引擎与关卡校验', () => {
  const playLevels = CAMPAIGN_LEVELS.filter((l) => l.kind === 'play');
  assert.equal(playLevels.length, 11);

  for (const lvl of playLevels) {
    for (const [sIdx, step] of lvl.steps.entries()) {
      assert.ok(parseCards(step.hand).length > 0);
      if (step.center.cards.length > 0) {
        assert.equal(evaluateHand(step.center.cards, lvl.level).valid, true, `L${lvl.id}-S${sIdx + 1} 桌面牌应合法`);
      }

      if (step.expectedSolution === 'PASS') {
        assert.equal(step.allowPass, true);
        const res = step.validate([], null, 'pass');
        assert.equal(res.ok, true, `L${lvl.id}-S${sIdx + 1} 跳过应通过`);
      } else {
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

test('所有战术误操作后果小回放（7b/9/10/11/12/14 关）均正确触发且牌例合法', () => {
  const l7 = CAMPAIGN_LEVELS[6];
  assert.equal(l7.steps[0].validate(parseCards(['H6'])).ok, false);
  assert.equal(l7.steps[0].validate(parseCards(['J2'])).ok, true);
  const r7b5 = l7.steps[1].validate(parseCards(['H5']));
  assert.equal(r7b5.ok, false);
  assert.equal(evaluateHand(r7b5.failReplay.cards, l7.level).best.type, 'straight');
  const r7b10 = l7.steps[1].validate(parseCards(['C10']));
  assert.equal(r7b10.ok, false);
  assert.equal(evaluateHand(r7b10.failReplay.cards, l7.level).best.type, 'straight');
  assert.equal(l7.steps[1].validate(parseCards(['D4'])).ok, true);

  const l9 = CAMPAIGN_LEVELS[8];
  assert.ok(l9.steps[0].validate(parseCards(['SQ', 'HQ']), canBeat(['SQ', 'HQ'], ['S6', 'H6'], '4'), 'play').failReplay);
  assert.ok(l9.steps[1].validate([], null, 'pass').failReplay);

  const l10 = CAMPAIGN_LEVELS[9];
  assert.ok(l10.steps[0].validate(parseCards(['SA']), canBeat(['SA'], ['C3'], '8'), 'play').failReplay);
  assert.ok(l10.steps[1].validate(parseCards(['D6']), canBeat(['D6'], ['C5'], '8'), 'play').failReplay);
  assert.ok(l10.steps[2].validate(parseCards(['D6']), evaluateHand(['D6'], '8'), 'play').failReplay);

  const l11 = CAMPAIGN_LEVELS[10];
  assert.ok(l11.steps[0].validate(parseCards(['S9']), evaluateHand(['S9'], '9'), 'play').failReplay);
  assert.ok(l11.steps[0].validate(parseCards(['S8', 'H8']), evaluateHand(['S8', 'H8'], '9'), 'play').failReplay);

  const l12 = CAMPAIGN_LEVELS[11];
  assert.ok(l12.steps[0].validate(parseCards(['S6', 'H6', 'C6', 'D6']), canBeat(['S6', 'H6', 'C6', 'D6'], ['SK', 'HK'], '10'), 'play').failReplay);
  assert.ok(l12.steps[1].validate([], null, 'pass').failReplay);

  const l14 = CAMPAIGN_LEVELS[13];
  assert.deepEqual(l14.steps.map((s) => s.hand.length), [10, 9, 4, 1]);
  // L14 S1：非法出牌（♥3 压不住 ♣K）必须直接判错而非演出战术回放；选择跳过才演出被对手 ♠A 抢头游的后果
  const l14Illegal = l14.steps[0].validate(parseCards(['H3']), canBeat(['H3'], ['CK'], 'A'), 'play');
  assert.equal(l14Illegal.ok, false);
  assert.equal(Boolean(l14Illegal.failReplay), false);
  const l14Pass = l14.steps[0].validate([], null, 'pass');
  assert.equal(l14Pass.ok, false);
  assert.ok(l14Pass.failReplay);
  assert.equal(canBeat(l14Pass.failReplay.cards, ['CK'], 'A').canBeat, true);
  assert.ok(l14.steps[2].validate(parseCards(['H3']), evaluateHand(['H3'], 'A'), 'play').failReplay);
});

test('关卡文案、动效方向与新手过渡细节回归校验', () => {
  // L2 S2 使用一对 A，避免在第 3 关之前提前困惑“为何一对 2 很大”
  const l2s2 = CAMPAIGN_LEVELS[1].steps[1];
  assert.deepEqual(l2s2.center.cards, ['SA', 'CA']);

  // L3 简报区分“第 3 关”与“5 级”，不写“第 5 关”
  const l3 = CAMPAIGN_LEVELS[2];
  assert.equal(l3.briefing.includes('第 5 关'), false);
  assert.equal(l3.briefing.includes('5 级'), true);

  // L7 S3 左侧座位名称与徽章不重复
  const l7s3Left = CAMPAIGN_LEVELS[6].steps[2].seats.left;
  assert.notEqual(l7s3Left.name, l7s3Left.badge);

  // L13 第 1 轮“右边亮出”与 actor: 'right' 一致
  const l13r1 = CAMPAIGN_LEVELS[12].rounds[0];
  assert.equal(l13r1.actor, 'right');
});

test('第 8 关理牌魔术（17 张 9→4 手）、第 13 关记大牌与双抽屉数据校验', () => {
  const l8 = CAMPAIGN_LEVELS[7];
  const pool = [...l8.initialHand];
  for (const gs of l8.groupSteps) {
    assert.equal(evaluateHand(gs.targetCodes, l8.level).valid, true);
    for (const c of gs.targetCodes) {
      const idx = pool.indexOf(c);
      assert.ok(idx >= 0);
      pool.splice(idx, 1);
    }
  }
  assert.deepEqual(pool, ['J2']);

  const l13 = CAMPAIGN_LEVELS[12];
  const allPlayed = l13.rounds.flatMap((r) => r.cards);
  assert.equal(allPlayed.filter((c) => c === 'J2').length, 1);
  assert.equal(allPlayed.filter((c) => c === 'H6').length, 1);

  for (const p of SANDBOX_PRESETS) {
    assert.ok(parseCards(p.left).length > 0 && parseCards(p.right).length > 0);
  }
  for (const s of CHEAT_BOMB_LADDER) {
    assert.equal(evaluateHand(s.cards, '5').valid, true);
  }
  assert.equal(CHEAT_HAND_TYPES.length, 11);
  for (const t of CHEAT_HAND_TYPES) {
    assert.equal(evaluateHand(t.cards, '5').valid, true);
  }
});
