import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateHand,
  canBeat,
  compareMatchup,
  calculateUpgrade,
  resolveTribute,
  getLegalReturnCards,
  getRequiredTributeCandidates,
  getPowerValue,
  parseCard,
  RANKS,
} from '../js/engine.js';

test('牌码解析无冲突：SJ 为黑桃J，J1/J2 为大小王', () => {
  assert.deepEqual(parseCard('SJ'), { suit: 'S', rank: 'J' });
  assert.deepEqual(parseCard('J1'), { suit: 'J', rank: 'J1' });
  assert.deepEqual(parseCard('J2'), { suit: 'J', rank: 'J2' });
});

test('级牌与牌点排序正确（覆盖全部 2 到 A 级牌）', () => {
  for (const lv of RANKS) {
    assert.equal(getPowerValue('J2', lv), 17);
    assert.equal(getPowerValue('J1', lv), 16);
    assert.equal(getPowerValue(lv, lv), 15);
    for (const r of RANKS) {
      if (r !== lv) {
        assert.ok(getPowerValue(lv, lv) > getPowerValue(r, lv), `打${lv}时级牌应大于${r}`);
      }
    }
  }
  assert.ok(getPowerValue('A', '5') > getPowerValue('K', '5'));
  assert.ok(getPowerValue('5', '5') > getPowerValue('A', '5'));
});

test('11 类合法牌型完整识别与大小顺序', () => {
  assert.equal(evaluateHand(['S9'], '2').best.type, 'single');
  assert.equal(evaluateHand(['S9', 'H9'], '2').best.type, 'pair');
  assert.equal(evaluateHand(['J1', 'J1'], '2').best.type, 'pair');
  assert.equal(evaluateHand(['J2', 'J2'], '2').best.type, 'pair');
  assert.equal(evaluateHand(['J1', 'J2'], '2').valid, false); // 一大一小王不是对子
  assert.equal(evaluateHand(['S8', 'H8', 'C8'], '2').best.type, 'triple');
  assert.equal(evaluateHand(['S8', 'H8', 'C8', 'D4', 'S4'], '2').best.type, 'full_house');
  assert.equal(evaluateHand(['SA', 'H2', 'C3', 'D4', 'S5'], '2').best.type, 'straight');
  assert.equal(evaluateHand(['S10', 'SJ', 'SQ', 'SK', 'SA'], '2').best.type, 'straight_flush');
  assert.equal(evaluateHand(['S3', 'H3', 'C4', 'D4', 'S5', 'H5'], '2').best.type, 'tube');
  assert.equal(evaluateHand(['S3', 'H3', 'C3', 'D4', 'S4', 'H4'], '2').best.type, 'plate');
  assert.equal(evaluateHand(['S7', 'H7', 'C7', 'D7'], '2').best.bombSize, 4);
  assert.equal(evaluateHand(['S7', 'H7', 'C7', 'D7', 'S7'], '2').best.bombSize, 5);
  assert.equal(evaluateHand(['S7', 'H7', 'C7', 'D7', 'S7', 'H7'], '2').best.bombSize, 6);
  assert.equal(evaluateHand(['S7', 'H7', 'C7', 'D7', 'S7', 'H7', 'C7', 'D7'], '2').best.bombSize, 8);
  assert.equal(evaluateHand(['S7', 'H7', 'C7', 'D7', 'S7', 'H7', 'C7', 'D7', 'H2', 'H2'], '2').best.bombSize, 10);
  assert.equal(evaluateHand(['J1', 'J1', 'J2', 'J2'], '2').best.type, 'heavenly_bomb');
});

test('A2345 最小顺、10JQKA 最大顺、严格 5 张且级牌按本位点数入顺', () => {
  const lowStraight = evaluateHand(['SA', 'H2', 'C3', 'D4', 'S5'], '5');
  const midStraight = evaluateHand(['S3', 'H4', 'S5', 'C6', 'D7'], '5'); // 打5时黑桃5按本位5入顺
  const highStraight = evaluateHand(['S10', 'HJ', 'CQ', 'DK', 'SA'], '5');

  assert.equal(lowStraight.valid, true);
  assert.equal(lowStraight.best.primaryValue, 5);
  assert.equal(midStraight.valid, true);
  assert.equal(midStraight.best.primaryValue, 7);
  assert.equal(highStraight.valid, true);
  assert.equal(highStraight.best.primaryValue, 14);

  assert.equal(canBeat(['S2', 'H3', 'C4', 'D5', 'S6'], ['SA', 'H2', 'C3', 'D4', 'S5'], '5').canBeat, true);
  assert.equal(canBeat(['S10', 'HJ', 'CQ', 'DK', 'SA'], ['S9', 'H10', 'CJ', 'DQ', 'SK'], '5').canBeat, true);

  // 6 张顺子不合法、循环 K-A-2 不合法
  assert.equal(evaluateHand(['S3', 'H4', 'C5', 'D6', 'S7', 'H8'], '2').valid, false);
  assert.equal(evaluateHand(['SQ', 'HK', 'CA', 'D2', 'S3'], '2').valid, false);

  // 同花顺 A2345 < 23456 < 10JQKA，且不比花色
  assert.equal(canBeat(['H2', 'H3', 'H4', 'H5', 'H6'], ['SA', 'S2', 'S3', 'S4', 'S5'], '8').canBeat, true);
  assert.equal(compareMatchup(['S10', 'SJ', 'SQ', 'SK', 'SA'], ['D10', 'DJ', 'DQ', 'DK', 'DA'], '8').winner, 'tie');
});

test('炸弹金字塔：4炸 < 5炸 < 同花顺 < 6炸 < 7炸 < 8炸 < 天王炸', () => {
  const b4A = ['SA', 'HA', 'CA', 'DA'];
  const b4Lv = ['S5', 'H5', 'C5', 'D5']; // 打5时级牌4炸最大
  const b5_2 = ['S2', 'H2', 'C2', 'D2', 'S2'];
  const sfLow = ['SA', 'S2', 'S3', 'S4', 'S5'];
  const sfHigh = ['D10', 'DJ', 'DQ', 'DK', 'DA'];
  const b6_3 = ['S3', 'H3', 'C3', 'D3', 'S3', 'H3'];
  const b7_2 = ['S2', 'H2', 'C2', 'D2', 'S2', 'H2', 'C2'];
  const b8_2 = ['S2', 'H2', 'C2', 'D2', 'S2', 'H2', 'C2', 'D2'];
  const heavenly = ['J1', 'J1', 'J2', 'J2'];

  assert.equal(canBeat(b4Lv, b4A, '5').canBeat, true);
  assert.equal(canBeat(b5_2, b4Lv, '5').canBeat, true);
  assert.equal(canBeat(sfLow, b5_2, '5').canBeat, true);
  assert.equal(canBeat(sfHigh, sfLow, '5').canBeat, true);
  assert.equal(canBeat(b6_3, sfHigh, '5').canBeat, true);
  assert.equal(canBeat(b7_2, b6_3, '5').canBeat, true);
  assert.equal(canBeat(b8_2, b7_2, '5').canBeat, true);
  assert.equal(canBeat(heavenly, b8_2, '5').canBeat, true);
  assert.equal(canBeat(b8_2, heavenly, '5').canBeat, false);
});

test('新手高频踩坑边界检验', () => {
  // 三带二不能带两张单牌，也不能带王对，且只比三张大小
  assert.equal(evaluateHand(['S8', 'H8', 'C8', 'D4', 'S5'], '2').valid, false);
  assert.equal(evaluateHand(['S8', 'H8', 'C8', 'J1', 'J1'], '2').valid, false);
  assert.equal(canBeat(['S9', 'H9', 'C9', 'D3', 'S3'], ['S8', 'H8', 'C8', 'DA', 'SA'], '2').canBeat, true);
  // 打5时 555+33 > AAA+KK
  assert.equal(canBeat(['S5', 'H5', 'C5', 'D3', 'S3'], ['SA', 'HA', 'CA', 'DK', 'SK'], '5').canBeat, true);

  // 无三带一、无两连对、无四连对、无三连三
  assert.equal(evaluateHand(['S8', 'H8', 'C8', 'D4'], '2').valid, false);
  assert.equal(evaluateHand(['S4', 'H4', 'C5', 'D5'], '2').valid, false);
  assert.equal(evaluateHand(['S3', 'H3', 'C4', 'D4', 'S5', 'H5', 'C6', 'D6'], '2').valid, false);

  // AA2233 最小木板 & AAA222 最小钢板
  assert.equal(evaluateHand(['SA', 'HA', 'C2', 'D2', 'S3', 'H3'], '7').best.type, 'tube');
  assert.equal(evaluateHand(['SA', 'HA', 'CA', 'D2', 'S2', 'H2'], '7').best.type, 'plate');
  assert.equal(canBeat(['SQ', 'HQ', 'CK', 'DK', 'SA', 'HA'], ['SJ', 'HJ', 'CQ', 'DQ', 'SK', 'HK'], '7').canBeat, true);
  assert.equal(canBeat(['SK', 'HK', 'CK', 'DA', 'SA', 'HA'], ['SQ', 'HQ', 'CQ', 'DK', 'SK', 'HK'], '7').canBeat, true);
});

test('逢人配（0/1/2 张红桃级牌）最优配牌、双义解释与禁配大小王', () => {
  // 禁配大小王 & 禁配天王炸
  assert.equal(evaluateHand(['H5', 'J2'], '5').valid, false);
  assert.equal(evaluateHand(['H5', 'J1', 'J2', 'J2'], '5').valid, false);
  assert.equal(evaluateHand(['H5', 'H5', 'J2', 'J2'], '5').valid, false);

  // 1 张逢人配补同花顺且选最高窗口：H5(配) + H6 H7 H8 H9 -> 6-7-8-9-10 同花顺
  const sfOpt = evaluateHand(['H5', 'H6', 'H7', 'H8', 'H9'], '5');
  assert.equal(sfOpt.valid, true);
  assert.equal(sfOpt.best.type, 'straight_flush');
  assert.equal(sfOpt.best.primaryValue, 10);

  // 1 张逢人配补黑桃同花顺：H5(配) + S8 S9 S10 SQ -> 黑桃 8-9-10-J-Q 同花顺
  const sfSpade = evaluateHand(['H5', 'S8', 'S9', 'S10', 'SQ'], '5');
  assert.equal(sfSpade.valid, true);
  assert.equal(sfSpade.best.type, 'straight_flush');
  assert.equal(sfSpade.best.suit, 'S');
  assert.equal(sfSpade.best.primaryValue, 12);

  // 2 张逢人配把三张变成 5 炸
  const bomb5 = evaluateHand(['H5', 'H5', 'SK', 'HK', 'CK'], '5');
  assert.equal(bomb5.best.type, 'bomb');
  assert.equal(bomb5.best.bombSize, 5);
  assert.equal(bomb5.best.primaryValue, 13);

  // 2 张逢人配 + 4455 的双义牌：既能按木板(445566)压 334455，也能按钢板(444555)压 333444
  const dualCards = ['S4', 'H4', 'C5', 'D5', 'H8', 'H8'];
  assert.equal(canBeat(dualCards, ['S3', 'H3', 'C4', 'D4', 'S5', 'H5'], '8').canBeat, true);
  assert.equal(canBeat(dualCards, ['S3', 'H3', 'C3', 'D4', 'S4', 'H4'], '8').canBeat, true);

  // 单出红桃级牌按级牌计，大过 A、小于小王
  assert.equal(canBeat(['H7'], ['SA'], '7').canBeat, true);
  assert.equal(canBeat(['J1'], ['H7'], '7').canBeat, true);
});

test('升级规则与过 A 铁律（双下+3 / 单下+2 / 保级+1 / 不可飞A / 三次不过回打2）', () => {
  assert.equal(calculateUpgrade({ currentLevel: '2', partnerRank: 2 }).nextLevel, '5');
  assert.equal(calculateUpgrade({ currentLevel: '2', partnerRank: 3 }).nextLevel, '4');
  assert.equal(calculateUpgrade({ currentLevel: '2', partnerRank: 4 }).nextLevel, '3');

  // Q 双下 +3 不可飞过 A，必须停在 A
  const capA = calculateUpgrade({ currentLevel: 'Q', partnerRank: 2 });
  assert.equal(capA.nextLevel, 'A');
  assert.equal(capA.passedA, false);

  // 打 A 局：头游+二游 / 头游+三游 均过 A 获胜
  assert.equal(calculateUpgrade({ currentLevel: 'A', partnerRank: 2 }).passedA, true);
  assert.equal(calculateUpgrade({ currentLevel: 'A', partnerRank: 3 }).passedA, true);

  // 打 A 局：头游+末游 算不过 A，第 3 次回打 2
  const f1 = calculateUpgrade({ currentLevel: 'A', partnerRank: 4, failACount: 0 });
  assert.equal(f1.passedA, false);
  assert.equal(f1.nextLevel, 'A');
  assert.equal(f1.nextFailACount, 1);

  const f2 = calculateUpgrade({ currentLevel: 'A', partnerRank: 4, failACount: 1 });
  assert.equal(f2.nextFailACount, 2);
  assert.equal(f2.resetTo2, false);

  const f3 = calculateUpgrade({ currentLevel: 'A', partnerRank: 4, failACount: 2 });
  assert.equal(f3.resetTo2, true);
  assert.equal(f3.nextLevel, '2');
  assert.equal(f3.nextFailACount, 0);
});

test('进贡 / 还贡 / 抗贡与先出权计算', () => {
  // 进贡不能选红桃级牌（逢人配）
  const cands = getRequiredTributeCandidates(['H5', 'SA', 'SK', 'D3'], '5');
  assert.equal(cands.length, 1);
  assert.equal(cands[0].rank, 'A');

  // 还贡必须 ≤10 且非级牌
  const retCards = getLegalReturnCards(['J2', 'SA', 'S5', 'D10', 'C7', 'H4'], '5');
  assert.deepEqual(retCards.map((c) => c.rank).sort(), ['10', '4', '7']);

  // 单下：末游进贡且先出
  const single = resolveTribute({
    mode: 'single_down',
    level: '6',
    losers: [{ player: '末游', hand: ['H6', 'J1', 'SA', 'D8'] }],
  });
  assert.equal(single.antiTribute, false);
  assert.equal(single.transfers[0].card.rank, 'J1');
  assert.equal(single.firstLead, '末游');

  // 双下：大贡给头游、小贡给二游，大贡者先出
  const dbl = resolveTribute({
    mode: 'double_down',
    level: '6',
    losers: [
      { player: '三游', hand: ['S6', 'SK', 'D4'] },
      { player: '末游', hand: ['J2', 'DQ', 'C3'] },
    ],
  });
  assert.equal(dbl.antiTribute, false);
  assert.equal(dbl.transfers[0].to, '头游');
  assert.equal(dbl.transfers[0].from, '末游');
  assert.equal(dbl.transfers[0].card.rank, 'J2');
  assert.equal(dbl.firstLead, '末游');

  // 双下同点：头游下家先出
  const dblTie = resolveTribute({
    mode: 'double_down',
    level: '6',
    losers: [
      { player: '三游', hand: ['SA', 'D4'] },
      { player: '末游', hand: ['HA', 'C3'] },
    ],
  });
  assert.equal(dblTie.firstLead, '头游下家');

  // 抗贡：双下两人各持一张大王，免贡且头游先出
  const anti = resolveTribute({
    mode: 'double_down',
    level: '6',
    losers: [
      { player: '三游', hand: ['J2', 'SK'] },
      { player: '末游', hand: ['J2', 'SA'] },
    ],
  });
  assert.equal(anti.antiTribute, true);
  assert.equal(anti.firstLead, '头游');

  // 抗贡：单下末游一人独揽双大王，免贡且头游先出
  const antiSingle = resolveTribute({
    mode: 'single_down',
    level: '6',
    losers: [{ player: '末游', hand: ['J2', 'J2', 'SA'] }],
  });
  assert.equal(antiSingle.antiTribute, true);
  assert.equal(antiSingle.firstLead, '头游');

  // 抗贡：双下其中一人独揽双大王，同样触发抗贡
  const antiDoubleOne = resolveTribute({
    mode: 'double_down',
    level: '6',
    losers: [
      { player: '三游', hand: ['SA', 'SK'] },
      { player: '末游', hand: ['J2', 'J2', 'DQ'] },
    ],
  });
  assert.equal(antiDoubleOne.antiTribute, true);
  assert.equal(antiDoubleOne.firstLead, '头游');

  // 全手大于 10 时还贡回退到最小牌
  const allHighRet = getLegalReturnCards(['J2', 'SA', 'SK', 'SQ', 'SJ'], '2');
  assert.deepEqual(allHighRet.map((c) => c.rank), ['J']);
});

test('进阶边界：级牌炸弹压A炸、逢人配最优三带二、牌型不兼容提示与两副牌张数上限', () => {
  // 打2时，5张2炸 > 5张A炸
  assert.equal(
    canBeat(['S2', 'H2', 'C2', 'D2', 'S2'], ['SA', 'HA', 'CA', 'DA', 'SA'], '2').canBeat,
    true,
  );

  // 打5时，红桃5 + 77 + 88 优先配成 888+77（三张8 > 三张7）
  const fhOpt = evaluateHand(['H5', 'S7', 'H7', 'C8', 'D8'], '5');
  assert.equal(fhOpt.valid, true);
  assert.equal(fhOpt.best.type, 'full_house');
  assert.equal(fhOpt.best.tripleRank, '8');

  // 打7时，红桃7 + 77 + 88 优先配成 777+88（级牌7 > 8），且大过 AAA+KK
  const fhLv = evaluateHand(['H7', 'S7', 'C7', 'S8', 'H8'], '7');
  assert.equal(fhLv.best.tripleRank, '7');
  assert.equal(canBeat(['H7', 'S7', 'C7', 'S8', 'H8'], ['SA', 'HA', 'CA', 'DK', 'SK'], '7').canBeat, true);

  // 常规牌型不同无法互压（顺子 vs 三带二）
  const incompat = compareMatchup(['S3', 'H4', 'C5', 'D6', 'S7'], ['SA', 'HA', 'CA', 'DK', 'SK'], '2');
  assert.equal(incompat.winner, 'incompatible');

  // 级牌最多 8 张（两副牌共 8 张），9 张级牌不合法
  const impossible9Lv = evaluateHand(['S5', 'C5', 'D5', 'S5', 'C5', 'D5', 'S5', 'H5', 'H5'], '5');
  assert.equal(impossible9Lv.valid, false);
});
