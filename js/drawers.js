/**
 * 侧滑伴随抽屉：
 * 1. 「自由试牌」：复用 engine.js 规则引擎，支持切级牌、经典预设与自由点选左右手牌对比
 * 2. 「1页图解」：极简视觉速查（零长段文字，全靠微缩扑克牌面与符号一眼看懂）
 */

import { RANKS, SUITS, SUIT_INFO, compareMatchup } from './engine.js';
import { renderCardRowHTML } from './cards.js';
import { SANDBOX_PRESETS, CHEAT_BOMB_LADDER, CHEAT_HAND_TYPES, JARGON_GLOSSARY } from './levels.js';
import { sound } from './sound.js';

export function initDrawers() {
  const backdrop = document.getElementById('drawer-backdrop');
  const drawerSandbox = document.getElementById('drawer-sandbox');
  const drawerCheat = document.getElementById('drawer-cheat');
  const btnSandbox = document.getElementById('btn-open-sandbox');
  const btnCheat = document.getElementById('btn-open-cheat');

  let activeDrawer = null;

  function closeAll() {
    activeDrawer = null;
    backdrop.hidden = true;
    drawerSandbox.hidden = true;
    drawerCheat.hidden = true;
  }

  function openDrawer(kind) {
    closeAll();
    activeDrawer = kind;
    backdrop.hidden = false;
    if (kind === 'sandbox') drawerSandbox.hidden = false;
    if (kind === 'cheat') drawerCheat.hidden = false;
    sound.playSelect();
  }

  btnSandbox.addEventListener('click', () => {
    if (activeDrawer === 'sandbox') closeAll();
    else openDrawer('sandbox');
  });

  btnCheat.addEventListener('click', () => {
    if (activeDrawer === 'cheat') closeAll();
    else openDrawer('cheat');
  });

  backdrop.addEventListener('click', closeAll);
  document.querySelectorAll('[data-close-drawer]').forEach((btn) => btn.addEventListener('click', closeAll));

  initSandboxContent();
  initCheatSheetContent();

  return { openDrawer, closeAll, isOpen: () => activeDrawer !== null };
}

function initSandboxContent() {
  const levelSelect = document.getElementById('sb-level-select');
  const body = document.getElementById('sandbox-drawer-body');

  let level = '5';
  let activePreset = SANDBOX_PRESETS[0].id;
  let editSide = 'left';
  const hands = {
    left: [...SANDBOX_PRESETS[0].left],
    right: [...SANDBOX_PRESETS[0].right],
  };

  levelSelect.innerHTML = RANKS.map((r) => `<option value="${r}"${r === level ? ' selected' : ''}>打 ${r}（♥${r} 配）</option>`).join('');

  function countInSide(side, code) {
    return hands[side].filter((c) => c === code).length;
  }

  function shortVerdict(ev) {
    if (ev.cards.length === 0) return '点下方加牌';
    if (!ev.valid) return `<span style="color:var(--vermilion);font-weight:700;">不合法</span> · ${ev.reason}`;
    return `<strong style="color:var(--jade);">${ev.best.label}</strong>`;
  }

  function render() {
    const cmp = compareMatchup(hands.left, hands.right, level);
    const bannerCls = cmp.winner === 'invalid' ? 'is-err' : cmp.winner === 'tie' || cmp.winner === 'incompatible' ? 'is-gold' : '';

    const suitRows = SUITS.map((s) => {
      const info = SUIT_INFO[s];
      const isRed = info.color === 'red';
      const btns = RANKS.map((r) => {
        const code = `${s}${r}`;
        const wild = s === 'H' && r === level;
        const disabled = countInSide(editSide, code) >= 2 || hands[editSide].length >= 10;
        return `<button type="button" class="sb-pick-btn${isRed ? ' is-red' : ''}${wild ? ' is-wild' : ''}" data-sb-pick="${code}" ${disabled ? 'disabled' : ''}>${r}${wild ? '配' : ''}</button>`;
      }).join('');
      return `<div class="sb-deck-row"><span class="sb-suit-tag${isRed ? ' is-red' : ''}">${info.symbol}</span>${btns}</div>`;
    }).join('');

    const jokerRow = `<div class="sb-deck-row"><span class="sb-suit-tag">王</span>${['J1', 'J2']
      .map((code) => {
        const disabled = countInSide(editSide, code) >= 2 || hands[editSide].length >= 10;
        return `<button type="button" class="sb-pick-btn${code === 'J2' ? ' is-red' : ''}" data-sb-pick="${code}" ${disabled ? 'disabled' : ''}>${code === 'J2' ? '大王' : '小王'}</button>`;
      })
      .join('')}</div>`;

    body.innerHTML = `
      <div class="sb-presets">
        ${SANDBOX_PRESETS.map(
          (p) => `<button type="button" class="sb-preset-btn${p.id === activePreset ? ' is-active' : ''}" data-sb-preset="${p.id}">${p.label}</button>`,
        ).join('')}
      </div>

      <div class="sb-bays">
        <div class="sb-bay${editSide === 'left' ? ' is-editing' : ''}" data-sb-focus="left">
          <div class="sb-bay-head">
            <span>左手牌组</span>
            <button type="button" class="sb-preset-btn" data-sb-clear="left">清空</button>
          </div>
          <div class="sb-bay-cards" data-sb-cards="left">
            ${hands.left.length ? renderCardRowHTML(hands.left, { level, size: 'xs', compact: true, interactive: true }) : '<span style="font-size:12px;color:var(--ink-muted);">空</span>'}
          </div>
          <div class="sb-bay-verdict">${shortVerdict(cmp.leftEval)}</div>
        </div>

        <div class="sb-bay${editSide === 'right' ? ' is-editing' : ''}" data-sb-focus="right">
          <div class="sb-bay-head">
            <span>右手牌组</span>
            <button type="button" class="sb-preset-btn" data-sb-clear="right">清空</button>
          </div>
          <div class="sb-bay-cards" data-sb-cards="right">
            ${hands.right.length ? renderCardRowHTML(hands.right, { level, size: 'xs', compact: true, interactive: true }) : '<span style="font-size:12px;color:var(--ink-muted);">空</span>'}
          </div>
          <div class="sb-bay-verdict">${shortVerdict(cmp.rightEval)}</div>
        </div>
      </div>

      <div class="sb-banner ${bannerCls}">${cmp.summary}</div>

      <div class="sb-deck">
        <div style="font-size:12px;font-weight:700;color:var(--ink-secondary);">点牌加入「${editSide === 'left' ? '左手牌组' : '右手牌组'}」（点上方牌面可移出）</div>
        ${suitRows}
        ${jokerRow}
      </div>
    `;
  }

  levelSelect.addEventListener('change', () => {
    level = levelSelect.value;
    activePreset = '';
    sound.playSelect();
    render();
  });

  body.addEventListener('click', (e) => {
    const presetBtn = e.target.closest('[data-sb-preset]');
    if (presetBtn) {
      const p = SANDBOX_PRESETS.find((x) => x.id === presetBtn.dataset.sbPreset);
      if (!p) return;
      activePreset = p.id;
      level = p.level;
      levelSelect.value = level;
      hands.left = [...p.left];
      hands.right = [...p.right];
      sound.playSelect();
      render();
      return;
    }

    const clearBtn = e.target.closest('[data-sb-clear]');
    if (clearBtn) {
      const side = clearBtn.dataset.sbClear;
      hands[side] = [];
      editSide = side;
      activePreset = '';
      sound.playDeselect();
      render();
      return;
    }

    const pickBtn = e.target.closest('[data-sb-pick]');
    if (pickBtn && !pickBtn.disabled) {
      hands[editSide].push(pickBtn.dataset.sbPick);
      activePreset = '';
      sound.playSelect();
      render();
      return;
    }

    const cardBtn = e.target.closest('[data-card-index]');
    if (cardBtn) {
      const sideHolder = cardBtn.closest('[data-sb-cards]');
      if (sideHolder) {
        const side = sideHolder.dataset.sbCards;
        hands[side].splice(Number(cardBtn.dataset.cardIndex), 1);
        editSide = side;
        activePreset = '';
        sound.playDeselect();
        render();
        return;
      }
    }

    const bay = e.target.closest('[data-sb-focus]');
    if (bay) {
      editSide = bay.dataset.sbFocus;
      render();
    }
  });

  render();
}

function initCheatSheetContent() {
  const body = document.getElementById('cheat-drawer-body');
  const level = '5';

  const ladderHTML = CHEAT_BOMB_LADDER.map(
    (step, idx) =>
      `${idx > 0 ? '<span class="cheat-arrow">&lt;</span>' : ''}<div class="cheat-ladder-step"><span>${step.name}</span>${renderCardRowHTML(step.cards, { level, size: 'xs', compact: true })}</div>`,
  ).join('');

  const typesHTML = CHEAT_HAND_TYPES.map(
    (t) => `<div class="cheat-type-tile">
      <div class="cheat-type-head"><span>${t.name}</span><span class="cheat-type-badge">${t.badge}</span></div>
      ${renderCardRowHTML(t.cards, { level, size: 'xs', compact: true })}
    </div>`,
  ).join('');

  body.innerHTML = `
    <div class="cheat-block">
      <div class="cheat-block-title">单牌大小 &amp; 炸弹天梯（以打 5 为例）</div>
      <div class="cheat-pills-row" style="margin-bottom:10px;">
        <span class="cheat-pill">大王 &gt; 小王 &gt; 级牌 &gt; A &gt; K &gt; … &gt; 2</span>
        <span class="cheat-pill" style="background:var(--gold-soft);border-color:var(--gold-border);color:var(--gold);">♥级牌 = 逢人配（禁配王）</span>
      </div>
      <div class="cheat-ladder">${ladderHTML}</div>
    </div>

    <div class="cheat-block">
      <div class="cheat-block-title">11 种合法牌型一览</div>
      <div class="cheat-types-grid">${typesHTML}</div>
    </div>

    <div class="cheat-block">
      <div class="cheat-block-title">升级 · 过 A · 进还贡 / 抗贡</div>
      <div class="cheat-pills-row">
        <span class="cheat-pill">双下（1+2名）升 3 级</span>
        <span class="cheat-pill">单下（1+3名）升 2 级</span>
        <span class="cheat-pill">保级（1+4名）升 1 级</span>
        <span class="cheat-pill">过 A：头游且队友不垫底（3次不过回打2）</span>
        <span class="cheat-pill">进最大非红桃牌 · 还 ≤10 非级牌</span>
        <span class="cheat-pill">双大王抗贡（双下两人合计 2 张即抗，头游先出）</span>
      </div>
    </div>

    <div class="cheat-block">
      <div class="cheat-block-title">牌桌行话 ↔ 大白话对照表</div>
      <div class="cheat-diff-list">
        ${JARGON_GLOSSARY.map(
          (g) => `<div class="cheat-diff-row"><strong>${g.term}</strong><span>${g.plain}</span></div>`,
        ).join('')}
      </div>
    </div>

    <div class="cheat-block">
      <div class="cheat-block-title">国标竞技 vs 课题组休闲局常见小差异</div>
      <div class="cheat-diff-list">
        <div class="cheat-diff-row"><strong>报牌线</strong><span>国标 ≤10 张 · 休闲常见 ≤6 张</span></div>
        <div class="cheat-diff-row"><strong>打 A 三次不过</strong><span>国标回打 2 · 休闲常不退或扣 1 级</span></div>
        <div class="cheat-diff-row"><strong>单下进贡</strong><span>国标进 1 张 · 少数休闲局仅双下进贡</span></div>
      </div>
    </div>
  `;
}
