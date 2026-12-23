/**
 * 10 关沉浸式掼蛋游戏主控制器
 * 全视口（100dvh）牌桌状态机 + 飞牌/逢人配变身/炸弹特效 + 进度持久化
 */

import { parseCards, evaluateHand, canBeat, formatCardCode } from './engine.js';
import { renderCardHTML, renderCardRowHTML } from './cards.js';
import { CAMPAIGN_LEVELS } from './levels.js';
import { sound } from './sound.js';
import { initDrawers } from './drawers.js';

const SAVE_KEY = 'guandan_v2_campaign_save';

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { completed: [], mistakes: {}, currentLevelId: 1 };
    const parsed = JSON.parse(raw);
    return {
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      mistakes: parsed.mistakes && typeof parsed.mistakes === 'object' ? parsed.mistakes : {},
      currentLevelId: Number(parsed.currentLevelId) || 1,
    };
  } catch {
    return { completed: [], mistakes: {}, currentLevelId: 1 };
  }
}

function persistSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore
  }
}

const save = loadSave();

const state = {
  levelIdx: Math.max(0, Math.min(CAMPAIGN_LEVELS.length - 1, save.currentLevelId - 1)),
  stepIdx: 0,
  selected: new Set(),
  playedIndices: new Set(),
  wiggle: new Set(),
  levelMistakes: 0,
  busy: false,
  promptOverride: null, // { text, tone: 'error' | 'good' }
  hintRevealed: false,
  centerPlayOverride: null, // { label, cards, from, morphMap }
  impactText: '',
  // 第 3 关开场级牌翻牌跃升动画标志
  promoteAnimActive: false,
  // 第 6 关还贡飞行态
  tributeHandOverride: null,
  // 第 7 关理牌魔术状态
  groupRemaining: [],
  groupCollected: [],
  groupHandCount: 9,
  // 第 9 关闪电记牌状态
  memPhase: 'playing', // playing | quiz
  memRoundIdx: 0,
  memAnswers: {},
  // 过关浮层与第 1 关升级胶囊
  clearModalOpen: false,
  clearUpgradeTab: 'double',
};

const timers = [];
function after(ms, fn) {
  const id = setTimeout(() => {
    const i = timers.indexOf(id);
    if (i >= 0) timers.splice(i, 1);
    fn();
  }, ms);
  timers.push(id);
  return id;
}

function clearTimers() {
  while (timers.length) clearTimeout(timers.pop());
}

// DOM 引用
const dom = {
  levelMenuBtn: document.getElementById('level-menu-btn'),
  levelDropdown: document.getElementById('level-dropdown'),
  hudLevelNum: document.getElementById('hud-level-num'),
  hudLevelTitle: document.getElementById('hud-level-title'),
  hudDots: document.getElementById('hud-dots'),
  btnSound: document.getElementById('btn-sound'),
  soundWavePath: document.getElementById('sound-wave-path'),
  soundLabel: document.getElementById('sound-label'),
  feltBoard: document.getElementById('felt-board'),
  levelPlaque: document.getElementById('level-plaque'),
  plaqueRank: document.getElementById('plaque-rank'),
  plaqueWild: document.getElementById('plaque-wild'),
  actBadge: document.getElementById('act-badge'),
  cornerRight: document.getElementById('board-corner-right'),
  seatTop: document.getElementById('seat-top'),
  seatLeft: document.getElementById('seat-left'),
  seatRight: document.getElementById('seat-right'),
  impactBanner: document.getElementById('impact-banner'),
  centerContent: document.getElementById('center-content'),
  promptPill: document.getElementById('prompt-pill'),
  handTray: document.getElementById('hand-tray'),
  actionBar: document.getElementById('action-bar'),
  clearOverlay: document.getElementById('clear-overlay'),
  confettiLayer: document.getElementById('confetti-layer'),
  clearCard: document.getElementById('clear-card'),
};

function currentLevel() {
  return CAMPAIGN_LEVELS[state.levelIdx];
}

function currentStep() {
  const lvl = currentLevel();
  if (lvl.kind === 'play' || lvl.kind === 'tribute') {
    return lvl.steps[Math.min(state.stepIdx, lvl.steps.length - 1)];
  }
  if (lvl.kind === 'group') {
    return lvl.groupSteps[Math.min(state.stepIdx, lvl.groupSteps.length - 1)];
  }
  return null;
}

function loadLevel(idx) {
  clearTimers();
  state.levelIdx = Math.max(0, Math.min(CAMPAIGN_LEVELS.length - 1, idx));
  state.stepIdx = 0;
  state.selected.clear();
  state.playedIndices.clear();
  state.wiggle.clear();
  state.levelMistakes = 0;
  state.busy = false;
  state.promptOverride = null;
  state.hintRevealed = false;
  state.centerPlayOverride = null;
  state.impactText = '';
  state.promoteAnimActive = false;
  state.tributeHandOverride = null;
  state.clearModalOpen = false;
  state.clearUpgradeTab = 'double';

  const lvl = currentLevel();
  save.currentLevelId = lvl.id;
  persistSave(save);

  if (lvl.kind === 'group') {
    state.groupRemaining = [...lvl.initialHand];
    state.groupCollected = [];
    state.groupHandCount = lvl.initialHandCount;
  }

  if (lvl.kind === 'memory') {
    state.memPhase = 'playing';
    state.memRoundIdx = 0;
    state.memAnswers = {};
    renderAll();
    startMemoryPlayback();
    return;
  }

  // 第 3 关专属：级牌翻牌跃升视觉特效（打 2 → 打 5，♠5 金光滑到最左）
  if (lvl.introFromLevel) {
    state.promoteAnimActive = true;
    renderAll();
    dom.plaqueRank.textContent = `打 ${lvl.introFromLevel}`;
    dom.plaqueWild.textContent = `♥${lvl.introFromLevel} 万能`;
    after(350, () => {
      dom.levelPlaque.classList.remove('is-flipping');
      void dom.levelPlaque.offsetWidth;
      dom.levelPlaque.classList.add('is-flipping');
      dom.plaqueRank.textContent = `打 ${lvl.level}`;
      dom.plaqueWild.textContent = `♥${lvl.level} 万能`;
      sound.playWildMorph();
      const firstCard = dom.handTray.querySelector('[data-card-index="0"]');
      if (firstCard) firstCard.classList.add('anim-promote');
    });
    after(1200, () => {
      state.promoteAnimActive = false;
    });
    return;
  }

  renderAll();
}

function startMemoryPlayback() {
  clearTimers();
  const lvl = currentLevel();
  state.memPhase = 'playing';
  state.memRoundIdx = 0;
  state.memAnswers = {};
  state.promptOverride = null;
  renderAll();
  sound.playSnap();

  for (let i = 1; i < lvl.rounds.length; i++) {
    after(i * 1550, () => {
      state.memRoundIdx = i;
      sound.playSnap();
      renderAll();
    });
  }

  after(lvl.rounds.length * 1550 + 250, () => {
    state.memPhase = 'quiz';
    sound.playSuccess();
    renderAll();
  });
}

function renderHUD() {
  const lvl = currentLevel();
  dom.hudLevelNum.textContent = `第 ${lvl.id}/${CAMPAIGN_LEVELS.length} 关`;
  dom.hudLevelTitle.textContent = lvl.title;

  dom.hudDots.innerHTML = CAMPAIGN_LEVELS.map((l, idx) => {
    const done = save.completed.includes(l.id);
    const cur = idx === state.levelIdx;
    return `<button type="button" class="hud-dot tabular${done ? ' is-done' : ''}${cur ? ' is-current' : ''}" data-jump-level="${idx}" title="第 ${l.id} 关 · ${l.title}" aria-label="第 ${l.id} 关 ${l.title}">${done ? '✓' : l.id}</button>`;
  }).join('');

  dom.levelDropdown.innerHTML = CAMPAIGN_LEVELS.map((l, idx) => {
    const done = save.completed.includes(l.id);
    const cur = idx === state.levelIdx;
    return `<button type="button" class="level-drop-item${cur ? ' is-current' : ''}" data-jump-level="${idx}" role="menuitem">
      <span>第 ${l.id} 关 · ${l.title}</span>
      <span class="level-drop-check">${done ? '✓' : ''}</span>
    </button>`;
  }).join('');

  dom.btnSound.setAttribute('aria-pressed', String(sound.enabled));
  dom.btnSound.classList.toggle('is-muted', !sound.enabled);
  dom.soundWavePath.style.display = sound.enabled ? '' : 'none';
  dom.soundLabel.textContent = sound.enabled ? '音效' : '静音';
}

function renderSeat(el, seat, isAlly = false) {
  if (!seat) {
    el.innerHTML = '';
    return;
  }
  const badgeHTML = seat.badge
    ? `<span class="seat-badge tone-${seat.badgeTone || 'jade'}">${seat.badge}</span>`
    : '';
  const countHTML = typeof seat.count === 'number'
    ? `<span class="seat-count tabular">${seat.count} 张</span>`
    : '';
  const bubbleHTML = seat.bubble ? `<div class="speech-bubble">${seat.bubble}</div>` : '';

  el.innerHTML = `
    <div class="seat-card${isAlly ? ' is-ally' : ''}">
      <span class="seat-avatar">${seat.name[0]}</span>
      <span class="seat-name">${seat.name}</span>
      ${countHTML}
      ${badgeHTML}
    </div>
    ${bubbleHTML}
  `;
}

function renderBoard() {
  const lvl = currentLevel();
  const isCompactViewport = window.innerWidth <= 720;
  const handCardSize = isCompactViewport ? 'md' : 'lg';
  const centerCardSize = isCompactViewport ? 'sm' : 'md';

  // 左上角级牌牌匾
  if (!state.promoteAnimActive) {
    dom.plaqueRank.textContent = `打 ${lvl.level}`;
    dom.plaqueWild.textContent = `♥${lvl.level} 万能`;
  }
  dom.actBadge.textContent = lvl.act;

  // 右上角：第 7 关显示手数跳动计数，其他关显示当前步数徽章
  if (lvl.kind === 'group') {
    const cls = state.groupHandCount <= 4 ? 'is-win' : state.groupHandCount <= 6 ? 'is-better' : '';
    const mood = state.groupHandCount <= 4 ? '稳赢！' : state.groupHandCount <= 6 ? '好转！' : '难赢';
    dom.cornerRight.innerHTML = `<div class="hand-count-meter tabular ${cls}">当前：${state.groupHandCount} 手（${mood}）</div>`;
  } else if ((lvl.kind === 'play' || lvl.kind === 'tribute') && lvl.steps.length > 1) {
    dom.cornerRight.innerHTML = `<span class="act-badge tabular">回合 ${state.stepIdx + 1} / ${lvl.steps.length}</span>`;
  } else {
    dom.cornerRight.innerHTML = '';
  }

  // 冲击横幅
  if (state.impactText) {
    dom.impactBanner.hidden = false;
    dom.impactBanner.textContent = state.impactText;
  } else {
    dom.impactBanner.hidden = true;
  }

  // 按关卡类型渲染座位、中央桌面、手牌与按钮
  if (lvl.kind === 'play') {
    renderPlayLevel(lvl, handCardSize, centerCardSize, isCompactViewport);
  } else if (lvl.kind === 'tribute') {
    renderTributeLevel(lvl, handCardSize, centerCardSize, isCompactViewport);
  } else if (lvl.kind === 'group') {
    renderGroupLevel(lvl, handCardSize, isCompactViewport);
  } else if (lvl.kind === 'memory') {
    renderMemoryLevel(lvl, centerCardSize);
  }

  // 过关浮层
  if (state.clearModalOpen) {
    renderClearModal(lvl);
  } else {
    dom.clearOverlay.hidden = true;
    dom.clearCard.innerHTML = '';
  }
}

function renderPlayLevel(lvl, handCardSize, centerCardSize, isMobile) {
  const step = currentStep();
  const seats = step.seats;
  renderSeat(dom.seatTop, seats.top, true);
  renderSeat(dom.seatLeft, seats.left, false);
  renderSeat(dom.seatRight, seats.right, false);

  const centerData = state.centerPlayOverride || step.center;
  dom.centerContent.innerHTML = `
    <span class="center-play-label">${centerData.label}</span>
    ${
      centerData.cards && centerData.cards.length
        ? renderCardRowHTML(centerData.cards, {
            level: lvl.level,
            size: centerCardSize,
            compact: isMobile && centerData.cards.length >= 5,
            flyFrom: centerData.from || '',
            morphMap: centerData.morphMap || {},
          })
        : ''
    }
  `;

  // 提示气泡
  const promptText = state.promptOverride ? state.promptOverride.text : step.prompt;
  dom.promptPill.textContent = promptText;
  dom.promptPill.className = `prompt-pill${state.promptOverride ? ` is-${state.promptOverride.tone}` : ''}`;

  // 手牌引导高亮（若点击了提示则也高亮标准解）
  const guided = new Set(step.guidedIndices || []);
  if (state.hintRevealed && Array.isArray(step.expectedSolution)) {
    const remainingTargets = [...step.expectedSolution];
    step.hand.forEach((code, idx) => {
      const pos = remainingTargets.indexOf(code);
      if (pos >= 0) {
        guided.add(idx);
        remainingTargets.splice(pos, 1);
      }
    });
  }

  const visibleHand = state.playedIndices.size > 0
    ? step.hand.filter((_, idx) => !state.playedIndices.has(idx))
    : step.hand;

  dom.handTray.innerHTML = visibleHand.length
    ? renderCardRowHTML(visibleHand, {
        level: lvl.level,
        size: handCardSize,
        fan: visibleHand.length >= 7 || (isMobile && visibleHand.length >= 6),
        fanDense: visibleHand.length >= 10,
        interactive: true,
        selectedIndices: state.selected,
        guidedIndices: state.playedIndices.size > 0 ? new Set() : guided,
        dimNonGuided: state.playedIndices.size === 0 && ((step.guidedIndices && step.guidedIndices.length > 0) || step.guidePass),
        wiggleIndices: state.wiggle,
      })
    : '<span class="center-play-label">手牌已出完！</span>';

  const canPlayNow = !state.busy && state.selected.size > 0;
  dom.actionBar.innerHTML = `
    <button type="button" class="g-btn g-btn-ghost" data-action="hint" ${state.busy ? 'disabled' : ''}>提示</button>
    ${
      step.allowPass
        ? `<button type="button" class="g-btn g-btn-secondary${step.guidePass ? ' is-guided' : ''}" data-action="pass" ${state.busy ? 'disabled' : ''}>不出</button>`
        : ''
    }
    <button type="button" class="g-btn g-btn-secondary" data-action="clear" ${state.busy || state.selected.size === 0 ? 'disabled' : ''}>重选</button>
    <button type="button" class="g-btn g-btn-primary" data-action="play" ${canPlayNow ? '' : 'disabled'}>出牌</button>
  `;
}

function renderTributeLevel(lvl, handCardSize, centerCardSize, isMobile) {
  const step = currentStep();
  renderSeat(dom.seatTop, step.seats.top, true);
  renderSeat(dom.seatLeft, step.seats.left, false);
  renderSeat(dom.seatRight, step.seats.right, false);

  const hand = state.tributeHandOverride || step.hand;

  if (step.mode === 'anti') {
    dom.centerContent.innerHTML = state.centerPlayOverride
      ? `<span class="center-play-label">${state.centerPlayOverride.label}</span>${renderCardRowHTML(state.centerPlayOverride.cards, { level: lvl.level, size: centerCardSize, flyFrom: 'bottom' })}`
      : `<button type="button" class="anti-tribute-btn" data-action="anti-tribute" ${state.busy ? 'disabled' : ''}>双大王抗贡！</button>`;
  } else {
    const centerData = state.centerPlayOverride || { label: '挑出除 ♥6 外的最大单牌飞给头游', cards: [] };
    dom.centerContent.innerHTML = `
      <span class="center-play-label">${centerData.label}</span>
      ${
        centerData.cards.length
          ? renderCardRowHTML(centerData.cards, { level: lvl.level, size: centerCardSize, flyFrom: centerData.from || 'bottom' })
          : ''
      }
    `;
  }

  const promptText = state.promptOverride ? state.promptOverride.text : step.prompt;
  dom.promptPill.textContent = promptText;
  dom.promptPill.className = `prompt-pill${state.promptOverride ? ` is-${state.promptOverride.tone}` : ''}`;

  const exemptSet = new Set();
  if (step.mode === 'pay') {
    hand.forEach((c, idx) => {
      if (c === `H${lvl.level}`) exemptSet.add(idx);
    });
  }

  const guided = new Set(step.guidedIndices || []);
  dom.handTray.innerHTML = renderCardRowHTML(hand, {
    level: lvl.level,
    size: handCardSize,
    fan: isMobile,
    interactive: step.mode === 'pay',
    selectedIndices: state.selected,
    guidedIndices: guided,
    exemptIndices: exemptSet,
    wiggleIndices: state.wiggle,
  });

  if (step.mode === 'anti') {
    dom.actionBar.innerHTML = `<button type="button" class="g-btn g-btn-primary" data-action="anti-tribute" ${state.busy ? 'disabled' : ''}>拍下双大王抗贡！</button>`;
  } else {
    dom.actionBar.innerHTML = `
      <button type="button" class="g-btn g-btn-ghost" data-action="hint" ${state.busy ? 'disabled' : ''}>提示</button>
      <button type="button" class="g-btn g-btn-primary" data-action="play" ${state.busy || state.selected.size === 0 ? 'disabled' : ''}>确认进贡</button>
    `;
  }
}

function renderGroupLevel(lvl, handCardSize, isMobile) {
  const step = currentStep();
  renderSeat(dom.seatTop, { name: '理牌助手', count: state.groupRemaining.length, badge: `已合 ${state.groupCollected.length}/3 组`, badgeTone: 'gold', bubble: '把散牌合拢，手数越少越稳赢！' }, true);
  renderSeat(dom.seatLeft, null);
  renderSeat(dom.seatRight, null);

  const slotsHTML = state.groupCollected.length
    ? `<div class="grouped-slots">${state.groupCollected
        .map(
          (g) => `<div class="grouped-slot-card">
            <span class="grouped-slot-title">${g.label}</span>
            ${renderCardRowHTML(g.cards, { level: lvl.level, size: 'xs', tightGap: true, morphMap: g.morphMap || {} })}
          </div>`,
        )
        .join('')}</div>`
    : `<span class="center-play-label">下方点选能合拢的大牌组合，看右上角手数跳变！</span>`;

  dom.centerContent.innerHTML = slotsHTML;

  const promptText = state.promptOverride ? state.promptOverride.text : step.prompt;
  dom.promptPill.textContent = promptText;
  dom.promptPill.className = `prompt-pill${state.promptOverride ? ` is-${state.promptOverride.tone}` : ''}`;

  // 高亮本步可合拢的牌（零学习负荷！）
  const guided = new Set();
  const targetPool = [...step.targetCodes];
  state.groupRemaining.forEach((code, idx) => {
    const pos = targetPool.indexOf(code);
    if (pos >= 0) {
      guided.add(idx);
      targetPool.splice(pos, 1);
    }
  });

  dom.handTray.innerHTML = renderCardRowHTML(state.groupRemaining, {
    level: lvl.level,
    size: state.groupRemaining.length >= 13 ? 'sm' : 'md',
    fan: true,
    fanDense: state.groupRemaining.length >= 10,
    interactive: true,
    selectedIndices: state.selected,
    guidedIndices: guided,
    dimNonGuided: true,
    wiggleIndices: state.wiggle,
  });

  dom.actionBar.innerHTML = `
    <button type="button" class="g-btn g-btn-secondary" data-action="auto-pick-group" ${state.busy ? 'disabled' : ''}>一键选中本组</button>
    <button type="button" class="g-btn g-btn-primary" data-action="group-merge" ${state.busy || state.selected.size === 0 ? 'disabled' : ''}>合拢一手</button>
  `;
}

function renderMemoryLevel(lvl, centerCardSize) {
  renderSeat(dom.seatTop, { name: '队友', bubble: state.memPhase === 'playing' ? '紧盯王和红桃 6！' : '凭直觉选答案！' }, true);
  renderSeat(dom.seatLeft, { name: '上家' }, false);
  renderSeat(dom.seatRight, { name: '下家' }, false);

  if (state.memPhase === 'playing') {
    const r = lvl.rounds[state.memRoundIdx];
    dom.centerContent.innerHTML = `
      <span class="center-play-label">${r.label}</span>
      ${renderCardRowHTML(r.cards, {
        level: lvl.level,
        size: centerCardSize,
        flyFrom: r.actor,
        morphMap: r.morphMap || {},
      })}
    `;
    dom.promptPill.textContent = `别背 108 张！只盯 4 张王和 2 张 ♥6（${state.memRoundIdx + 1}/${lvl.rounds.length}）`;
    dom.promptPill.className = 'prompt-pill';
    dom.handTray.innerHTML = `<span class="center-play-label">观察飞过的大牌… 即将作答</span>`;
    dom.actionBar.innerHTML = `<button type="button" class="g-btn g-btn-secondary" data-action="mem-skip">记好了，直接答题</button>`;
  } else {
    const qHTML = lvl.questions
      .map((q) => {
        const picked = state.memAnswers[q.id];
        return `<div class="memory-q-card">
          <div class="memory-q-head">
            ${renderCardHTML(q.cardIcon, { level: lvl.level, size: 'xs' })}
            <span>${q.prompt}</span>
          </div>
          <div class="memory-opt-group">
            ${q.options
              .map((opt, idx) => {
                let cls = '';
                if (picked !== undefined) {
                  if (idx === q.answerIndex && picked === idx) cls = 'is-correct';
                  else if (picked === idx && idx !== q.answerIndex) cls = 'is-wrong';
                }
                return `<button type="button" class="mem-opt-btn ${cls}" data-mem-q="${q.id}" data-mem-opt="${idx}">${opt}</button>`;
              })
              .join('')}
          </div>
        </div>`;
      })
      .join('');

    dom.centerContent.innerHTML = `<div class="memory-quiz-row">${qHTML}</div>`;
    dom.promptPill.textContent = state.promptOverride ? state.promptOverride.text : '选出两题正确答案即刻通关！';
    dom.promptPill.className = `prompt-pill${state.promptOverride ? ` is-${state.promptOverride.tone}` : ''}`;
    dom.handTray.innerHTML = '';
    dom.actionBar.innerHTML = `<button type="button" class="g-btn g-btn-secondary" data-action="mem-replay">重放 3 轮</button>`;
  }
}

/* ========== 过关庆典与第 10 关通关证 ========== */
function triggerConfetti() {
  const colors = ['#e5b754', '#2a8f68', '#c43a2b', '#f7f4ed', '#8be0b8'];
  dom.confettiLayer.innerHTML = Array.from({ length: 28 }, (_, i) => {
    const left = Math.round((i / 28) * 100 + (i % 3) * 1.4);
    const delay = (i % 7) * 65;
    const color = colors[i % colors.length];
    return `<span class="confetti-piece" style="left:${left}%;background:${color};animation-delay:${delay}ms;"></span>`;
  }).join('');
}

function openClearModal() {
  const lvl = currentLevel();
  if (!save.completed.includes(lvl.id)) {
    save.completed.push(lvl.id);
  }
  save.mistakes[lvl.id] = state.levelMistakes;
  persistSave(save);

  state.clearModalOpen = true;
  sound.playLevelClear();
  triggerConfetti();
  renderHUD();
  renderBoard();
}

function renderClearModal(lvl) {
  dom.clearOverlay.hidden = false;
  const stars = state.levelMistakes === 0 ? '★★★' : state.levelMistakes === 1 ? '★★☆' : '★☆☆';

  // 第 10 关终极通关证
  if (lvl.isBoss) {
    const totalDone = save.completed.length;
    const totalMistakes = Object.values(save.mistakes).reduce((a, b) => a + b, 0);
    const title = totalMistakes <= 2 ? '掼蛋过 A 大师' : totalMistakes <= 6 ? '课题组大牌手' : '牌桌新锐主力';
    dom.clearCard.innerHTML = `
      <div class="clear-stars" aria-label="三星通关">${stars}</div>
      <h2 class="clear-title">科研掼蛋通关证</h2>
      <div class="clear-tagline">${lvl.clearTakeaway}</div>
      <div class="diploma-stats tabular">
        <div class="diploma-stat"><span class="diploma-stat-val">${totalDone} / 10</span><span class="diploma-stat-key">关卡完成</span></div>
        <div class="diploma-stat"><span class="diploma-stat-val">${totalMistakes} 次</span><span class="diploma-stat-key">累计失误</span></div>
        <div class="diploma-stat"><span class="diploma-stat-val">${title}</span><span class="diploma-stat-key">获得段位</span></div>
      </div>
      <div class="clear-actions">
        <button type="button" class="modal-btn-secondary" data-modal-action="replay-all">从头再玩</button>
        <button type="button" class="modal-btn-primary" data-modal-action="open-sandbox">打开自由试牌</button>
      </div>
    `;
    return;
  }

  // 第 1 关附带可选 3 态升级胶囊
  const upgradeNotes = {
    double: '头游 + 二游（双下）→ 连升 3 级',
    single: '头游 + 三游（单下）→ 稳升 2 级',
    hold: '头游 + 末游（保级）→ 只升 1 级',
  };
  const upgradeWidgetHTML = lvl.clearUpgradeToggle
    ? `<div class="mini-upgrade-pills">
        <button type="button" class="mini-up-btn${state.clearUpgradeTab === 'double' ? ' is-active' : ''}" data-up-tab="double">双下 +3</button>
        <button type="button" class="mini-up-btn${state.clearUpgradeTab === 'single' ? ' is-active' : ''}" data-up-tab="single">单下 +2</button>
        <button type="button" class="mini-up-btn${state.clearUpgradeTab === 'hold' ? ' is-active' : ''}" data-up-tab="hold">保级 +1</button>
      </div>
      <div class="mini-up-note">${upgradeNotes[state.clearUpgradeTab]}</div>`
    : '';

  dom.clearCard.innerHTML = `
    <div class="clear-stars" aria-label="过关星级">${stars}</div>
    <h2 class="clear-title">第 ${lvl.id} 关通过 · ${lvl.title}</h2>
    <div class="clear-tagline">${lvl.clearTakeaway}</div>
    ${upgradeWidgetHTML}
    <div class="clear-actions">
      <button type="button" class="modal-btn-secondary" data-modal-action="replay-level">再练一次</button>
      <button type="button" class="modal-btn-primary" data-modal-action="next-level">下一关 →</button>
    </div>
  `;
}

/* ========== 玩家出牌 / 过牌 / 抗贡 / 合拢核心交互 ========== */
function triggerWrong(msg, failDemo = null) {
  state.levelMistakes += 1;
  sound.playError();
  state.wiggle = new Set(state.selected);
  state.promptOverride = { text: msg, tone: 'error' };

  if (failDemo) {
    state.busy = true;
    state.centerPlayOverride = {
      label: `${failDemo.seat === 'right' ? '下家' : '上家'}反手偷跑！`,
      cards: failDemo.cards,
      from: failDemo.seat,
    };
    renderBoard();
    const seatEl = failDemo.seat === 'right' ? dom.seatRight : dom.seatLeft;
    const bubble = seatEl.querySelector('.speech-bubble');
    if (bubble) bubble.textContent = failDemo.bubble;
    after(1250, () => {
      state.busy = false;
      state.wiggle.clear();
      state.selected.clear();
      state.centerPlayOverride = null;
      renderBoard();
    });
    return;
  }

  renderBoard();
  after(420, () => {
    state.wiggle.clear();
    renderBoard();
  });
}

function handlePlayAction(actionType = 'play') {
  if (state.busy || state.clearModalOpen) return;
  const lvl = currentLevel();
  const step = currentStep();

  // 第 6 关 6b 抗贡按钮
  if (lvl.kind === 'tribute' && actionType === 'anti-tribute') {
    state.busy = true;
    state.centerPlayOverride = { label: '双大王亮牌抗贡！免进贡，头游先出！', cards: ['J2', 'J2'], from: 'bottom' };
    state.impactText = '双大王抗贡成功！免交牌！';
    sound.playImpact();
    pulseBoard();
    renderBoard();
    after(1050, () => openClearModal());
    return;
  }

  // 第 7 关理牌合拢
  if (lvl.kind === 'group') {
    if (actionType === 'auto-pick-group') {
      state.selected.clear();
      const targetPool = [...step.targetCodes];
      state.groupRemaining.forEach((code, idx) => {
        const pos = targetPool.indexOf(code);
        if (pos >= 0) {
          state.selected.add(idx);
          targetPool.splice(pos, 1);
        }
      });
      sound.playSelect();
      renderBoard();
      return;
    }

    const pickedCodes = [...state.selected].sort((a, b) => a - b).map((i) => state.groupRemaining[i]);
    const sortedPicked = [...pickedCodes].sort().join(',');
    const sortedTarget = [...step.targetCodes].sort().join(',');
    if (sortedPicked !== sortedTarget) {
      triggerWrong(step.wrongMsg);
      return;
    }

    state.busy = true;
    // 从剩余手牌中移除所选牌
    const removeSet = new Set(state.selected);
    state.groupRemaining = state.groupRemaining.filter((_, idx) => !removeSet.has(idx));
    state.groupCollected.push({ label: step.groupLabel, cards: pickedCodes, morphMap: step.morphMap || {} });
    state.groupHandCount = step.afterCount;
    state.selected.clear();
    state.promptOverride = { text: step.callout, tone: 'good' };
    state.impactText = step.callout;
    if (step.wildEffect) sound.playWildMorph();
    else if (step.impact) sound.playImpact();
    else sound.playSuccess();
    renderBoard();

    after(950, () => {
      state.busy = false;
      state.impactText = '';
      state.promptOverride = null;
      if (state.stepIdx === lvl.groupSteps.length - 1) {
        openClearModal();
      } else {
        state.stepIdx += 1;
        renderBoard();
      }
    });
    return;
  }

  // 第 6 关 6a 进贡校验
  if (lvl.kind === 'tribute' && step.mode === 'pay') {
    const pickedCodes = [...state.selected].sort((a, b) => a - b).map((i) => step.hand[i]);
    const pickedCards = parseCards(pickedCodes);
    const verdict = step.validate(pickedCards);
    if (!verdict.ok) {
      triggerWrong(verdict.msg);
      return;
    }

    state.busy = true;
    sound.playSnap();
    state.centerPlayOverride = { label: '大王飞给对手头游…', cards: pickedCodes, from: 'bottom' };
    state.promptOverride = { text: verdict.callout, tone: 'good' };
    renderBoard();

    after(650, () => {
      sound.playSuccess();
      state.centerPlayOverride = { label: '头游还回 ♦4（≤10）· 你获得先出权！', cards: [step.returnCard], from: 'left' };
      state.tributeHandOverride = [...step.hand.filter((c) => c !== 'J2'), step.returnCard];
      state.selected.clear();
      renderBoard();
    });

    after(1650, () => {
      state.busy = false;
      state.tributeHandOverride = null;
      state.centerPlayOverride = null;
      state.promptOverride = null;
      state.stepIdx += 1;
      renderBoard();
    });
    return;
  }

  // 常规出牌关（play）
  const pickedCodes = [...state.selected].sort((a, b) => a - b).map((i) => step.hand[i]);
  const pickedCards = parseCards(pickedCodes);
  let engineRes = null;
  if (actionType !== 'pass') {
    engineRes = step.center.cards.length > 0
      ? canBeat(pickedCards, step.center.cards, lvl.level)
      : evaluateHand(pickedCards, lvl.level);
  }

  const verdict = step.validate(pickedCards, engineRes, actionType);
  if (!verdict.ok) {
    triggerWrong(verdict.msg, verdict.failDemo || null);
    return;
  }

  state.busy = true;
  state.playedIndices = actionType === 'pass' ? new Set() : new Set(state.selected);
  state.selected.clear();
  state.hintRevealed = false;
  state.promptOverride = { text: verdict.callout, tone: 'good' };

  if (actionType !== 'pass') {
    state.centerPlayOverride = {
      label: '你的出牌',
      cards: pickedCodes,
      from: 'bottom',
      morphMap: verdict.morphMap || {},
    };
  }

  if (verdict.impact) {
    state.impactText = verdict.callout;
    pulseBoard();
    if (verdict.wildEffect) sound.playWildMorph();
    sound.playImpact();
  } else {
    sound.playSnap();
    after(120, () => sound.playSuccess());
  }

  renderBoard();

  const holdMs = verdict.impact ? 1150 : 880;
  after(holdMs, () => {
    state.busy = false;
    state.playedIndices.clear();
    state.impactText = '';
    state.promptOverride = null;
    state.centerPlayOverride = null;
    if (state.stepIdx === lvl.steps.length - 1) {
      openClearModal();
    } else {
      state.stepIdx += 1;
      renderBoard();
    }
  });
}

function pulseBoard() {
  dom.feltBoard.classList.remove('is-shake');
  void dom.feltBoard.offsetWidth;
  dom.feltBoard.classList.add('is-shake');
}

function renderAll() {
  renderHUD();
  renderBoard();
}

/* ========== 全局事件绑定 ========== */
function bindEvents(drawers) {
  // 顶部关卡下拉菜单
  dom.levelMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const opening = dom.levelDropdown.hidden;
    dom.levelDropdown.hidden = !opening;
    dom.levelMenuBtn.setAttribute('aria-expanded', String(opening));
  });

  document.addEventListener('click', (e) => {
    if (!dom.levelDropdown.hidden && !e.target.closest('.level-menu-wrap')) {
      dom.levelDropdown.hidden = true;
      dom.levelMenuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // 10 点进度栏 & 下拉项跳关
  document.addEventListener('click', (e) => {
    const jump = e.target.closest('[data-jump-level]');
    if (!jump) return;
    dom.levelDropdown.hidden = true;
    dom.levelMenuBtn.setAttribute('aria-expanded', 'false');
    sound.playSelect();
    loadLevel(Number(jump.dataset.jumpLevel));
  });

  // 音效开关
  dom.btnSound.addEventListener('click', () => {
    sound.toggle();
    renderHUD();
  });

  // 点击手牌选牌 / 取消选牌
  dom.handTray.addEventListener('click', (e) => {
    const cardBtn = e.target.closest('[data-card-index]');
    if (!cardBtn || state.busy || state.clearModalOpen) return;
    const idx = Number(cardBtn.dataset.cardIndex);
    const lvl = currentLevel();
    const step = currentStep();

    // 第 6 关进贡仅允许单选，点新牌自动切换
    if (lvl.kind === 'tribute' && step.mode === 'pay') {
      if (state.selected.has(idx)) {
        state.selected.clear();
        sound.playDeselect();
      } else {
        state.selected = new Set([idx]);
        sound.playSelect();
      }
      state.promptOverride = null;
      renderBoard();
      return;
    }

    if (state.selected.has(idx)) {
      state.selected.delete(idx);
      sound.playDeselect();
    } else {
      state.selected.add(idx);
      sound.playSelect();
    }
    state.promptOverride = null;
    renderBoard();
  });

  // 中央区交互（第 6 关抗贡 & 第 9 关闪电记牌选项）
  dom.centerContent.addEventListener('click', (e) => {
    const antiBtn = e.target.closest('[data-action="anti-tribute"]');
    if (antiBtn) {
      handlePlayAction('anti-tribute');
      return;
    }

    const memBtn = e.target.closest('[data-mem-q]');
    if (memBtn && !state.busy && !state.clearModalOpen) {
      const lvl = currentLevel();
      const qId = memBtn.dataset.memQ;
      const optIdx = Number(memBtn.dataset.memOpt);
      const q = lvl.questions.find((x) => x.id === qId);
      if (!q) return;
      state.memAnswers[qId] = optIdx;
      if (optIdx === q.answerIndex) {
        sound.playSuccess();
        state.promptOverride = { text: '记准啦！继续答另一题', tone: 'good' };
      } else {
        state.levelMistakes += 1;
        sound.playError();
        state.promptOverride = { text: '差一点！点「重放 3 轮」再看一眼大牌', tone: 'error' };
      }
      renderBoard();

      const allRight = lvl.questions.every((item) => state.memAnswers[item.id] === item.answerIndex);
      if (allRight) {
        state.busy = true;
        state.promptOverride = { text: '两题全中！降维记牌轻松拿捏！', tone: 'good' };
        renderBoard();
        after(650, () => {
          state.busy = false;
          openClearModal();
        });
      }
    }
  });

  // 底部按钮栏
  dom.actionBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;

    if (action === 'play') handlePlayAction('play');
    else if (action === 'pass') handlePlayAction('pass');
    else if (action === 'anti-tribute') handlePlayAction('anti-tribute');
    else if (action === 'group-merge') handlePlayAction('group-merge');
    else if (action === 'auto-pick-group') handlePlayAction('auto-pick-group');
    else if (action === 'clear') {
      state.selected.clear();
      state.promptOverride = null;
      sound.playDeselect();
      renderBoard();
    } else if (action === 'hint') {
      const step = currentStep();
      state.hintRevealed = true;
      state.promptOverride = { text: step.hintText || step.prompt, tone: 'good' };
      sound.playSelect();
      renderBoard();
    } else if (action === 'mem-skip') {
      clearTimers();
      state.memPhase = 'quiz';
      sound.playSelect();
      renderBoard();
    } else if (action === 'mem-replay') {
      startMemoryPlayback();
    }
  });

  // 过关弹窗按钮 & 第 1 关 3 态小胶囊
  dom.clearCard.addEventListener('click', (e) => {
    const upBtn = e.target.closest('[data-up-tab]');
    if (upBtn) {
      state.clearUpgradeTab = upBtn.dataset.upTab;
      sound.playSelect();
      renderClearModal(currentLevel());
      return;
    }

    const modalBtn = e.target.closest('[data-modal-action]');
    if (!modalBtn) return;
    const act = modalBtn.dataset.modalAction;
    if (act === 'next-level') {
      sound.playSelect();
      loadLevel(state.levelIdx + 1);
    } else if (act === 'replay-level') {
      sound.playSelect();
      loadLevel(state.levelIdx);
    } else if (act === 'replay-all') {
      sound.playSelect();
      loadLevel(0);
    } else if (act === 'open-sandbox') {
      state.clearModalOpen = false;
      dom.clearOverlay.hidden = true;
      drawers.openDrawer('sandbox');
    }
  });

  // 键盘快捷键：Esc 关闭抽屉/菜单；Enter / Space 确认下一关或出牌
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (drawers.isOpen()) drawers.closeAll();
      if (!dom.levelDropdown.hidden) {
        dom.levelDropdown.hidden = true;
        dom.levelMenuBtn.setAttribute('aria-expanded', 'false');
      }
      return;
    }
    if (drawers.isOpen()) return;
    if (e.key === 'Enter' || e.key === ' ') {
      if (state.clearModalOpen) {
        e.preventDefault();
        const nextBtn = dom.clearCard.querySelector('[data-modal-action="next-level"]');
        if (nextBtn) nextBtn.click();
      } else if (e.key === 'Enter' && state.selected.size > 0 && !state.busy) {
        e.preventDefault();
        const lvl = currentLevel();
        handlePlayAction(lvl.kind === 'group' ? 'group-merge' : 'play');
      }
    }
  });

  // 响应式尺寸切换重新计算牌面尺寸
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderBoard(), 120);
  });
}

function bootstrap() {
  const drawers = initDrawers();
  bindEvents(drawers);
  loadLevel(state.levelIdx);
}

bootstrap();
