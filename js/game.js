/**
 * 14 关纯新手手把手沉浸式掼蛋主控制器（V3）
 * 核心体验：
 * 1. 首次访问 15 秒三图视觉导览（零行话、零长段文字）
 * 2. 每关开场 2 秒大白话任务简报卡（可随时重看）
 * 3. 手把手步骤教练条 + 跳动悬浮指针（点我选中 ▼ / 点这里出牌！▼ / 点这里跳过 ▼）+ 空点出牌温柔引导
 * 4. 战术关随时可点「教我点哪」激活救援指针 + 误操作后果牌桌小回放
 * 5. 过关“刚才发生了什么”因果复盘 + 「顺便记个牌桌行话」解锁词卡
 */

import { parseCards, evaluateHand, canBeat, formatCard, isWild } from './engine.js';
import { renderCardHTML, renderCardRowHTML, downPointerSvg } from './cards.js';
import { CAMPAIGN_LEVELS } from './levels.js';
import { sound } from './sound.js';
import { initDrawers } from './drawers.js';

const SAVE_KEY = 'guandan_v3_campaign_save';

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { welcomed: false, completed: [], mistakes: {}, currentLevelId: 1 };
    const parsed = JSON.parse(raw);
    return {
      welcomed: Boolean(parsed.welcomed),
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      mistakes: parsed.mistakes && typeof parsed.mistakes === 'object' ? parsed.mistakes : {},
      currentLevelId: Number(parsed.currentLevelId) || 1,
    };
  } catch {
    return { welcomed: false, completed: [], mistakes: {}, currentLevelId: 1 };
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
  flashHand: false,
  levelMistakes: 0,
  busy: false,
  promptOverride: null, // { text, tone: 'error' | 'good' }
  rescueActive: false,
  centerPlayOverride: null,
  impactText: '',
  replayState: null,
  promoteAnimActive: false,
  tributeHandOverride: null,
  // 第 8 关理牌魔术
  groupRemaining: [],
  groupCollected: [],
  groupHandCount: 9,
  // 第 13 关闪电记牌
  memPhase: 'playing',
  memRoundIdx: 0,
  memAnswers: {},
  // 导览 / 任务简报 / 过关浮层
  welcomeOpen: !save.welcomed,
  welcomeOpenedManually: false,
  briefingOpen: false,
  clearModalOpen: false,
  clearUpgradeTab: 'double',
};

// 记录各区域上次渲染签名，避免点选手牌时无谓重写桌面牌与对手气泡造成闪烁
const lastRenderSig = {
  seatTop: '',
  seatLeft: '',
  seatRight: '',
  center: '',
  cornerRight: '',
  handKey: '',
};

function resetRenderSigs() {
  lastRenderSig.seatTop = '';
  lastRenderSig.seatLeft = '';
  lastRenderSig.seatRight = '';
  lastRenderSig.center = '';
  lastRenderSig.cornerRight = '';
  lastRenderSig.handKey = '';
}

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

const dom = {
  levelMenuBtn: document.getElementById('level-menu-btn'),
  levelDropdown: document.getElementById('level-dropdown'),
  hudLevelNum: document.getElementById('hud-level-num'),
  hudLevelTitle: document.getElementById('hud-level-title'),
  hudDots: document.getElementById('hud-dots'),
  btnWelcome: document.getElementById('btn-open-welcome'),
  btnReopenBriefing: document.getElementById('btn-reopen-briefing'),
  btnSound: document.getElementById('btn-sound'),
  soundWavePath: document.getElementById('sound-wave-path'),
  soundLabel: document.getElementById('sound-label'),
  feltBoard: document.getElementById('felt-board'),
  levelPlaque: document.getElementById('level-plaque'),
  plaqueRank: document.getElementById('plaque-rank'),
  plaqueWild: document.getElementById('plaque-wild'),
  actBadge: document.getElementById('act-badge'),
  cornerRight: document.getElementById('board-corner-right'),
  tableMidRow: document.querySelector('.table-mid-row'),
  seatTop: document.getElementById('seat-top'),
  seatLeft: document.getElementById('seat-left'),
  seatRight: document.getElementById('seat-right'),
  impactBanner: document.getElementById('impact-banner'),
  centerContent: document.getElementById('center-content'),
  coachBar: document.getElementById('coach-bar'),
  previewPill: document.getElementById('preview-pill'),
  handTray: document.getElementById('hand-tray'),
  actionBar: document.getElementById('action-bar'),
  welcomeOverlay: document.getElementById('welcome-overlay'),
  welcomeCard: document.getElementById('welcome-card'),
  briefingOverlay: document.getElementById('briefing-overlay'),
  briefingCard: document.getElementById('briefing-card'),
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

function isBlockingModalOpen() {
  return state.welcomeOpen || state.briefingOpen || state.clearModalOpen;
}

function loadLevel(idx, { showBriefing = true } = {}) {
  clearTimers();
  state.levelIdx = Math.max(0, Math.min(CAMPAIGN_LEVELS.length - 1, idx));
  state.stepIdx = 0;
  state.selected.clear();
  state.playedIndices.clear();
  state.wiggle.clear();
  state.flashHand = false;
  state.levelMistakes = 0;
  state.busy = false;
  state.promptOverride = null;
  state.rescueActive = false;
  state.centerPlayOverride = null;
  state.impactText = '';
  state.replayState = null;
  state.promoteAnimActive = false;
  state.tributeHandOverride = null;
  state.clearModalOpen = false;
  state.clearUpgradeTab = 'double';
  state.briefingOpen = showBriefing && !state.welcomeOpen;
  resetRenderSigs();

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
  }

  renderAll();

  if (!state.welcomeOpen && !state.briefingOpen) {
    startLevelRuntime();
  }
}

function startLevelRuntime() {
  const lvl = currentLevel();
  if (lvl.kind === 'memory') {
    startMemoryPlayback();
    return;
  }

  if (lvl.introFromLevel) {
    state.promoteAnimActive = true;
    renderAll();
    dom.plaqueRank.textContent = `当前打 ${lvl.introFromLevel}`;
    dom.plaqueWild.hidden = true;
    after(320, () => {
      dom.levelPlaque.classList.remove('is-flipping');
      void dom.levelPlaque.offsetWidth;
      dom.levelPlaque.classList.add('is-flipping');
      dom.plaqueRank.textContent = `当前打 ${lvl.level}（${lvl.level} 比 A 大）`;
      sound.playWildMorph();
      const firstCard = dom.handTray.querySelector('[data-card-index="0"]');
      if (firstCard) firstCard.classList.add('anim-promote');
    });
    after(1200, () => {
      state.promoteAnimActive = false;
      dom.handTray.querySelectorAll('.anim-promote').forEach((el) => el.classList.remove('anim-promote'));
    });
  }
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
    after(i * 1500, () => {
      state.memRoundIdx = i;
      sound.playSnap();
      renderAll();
    });
  }

  after(lvl.rounds.length * 1500 + 250, () => {
    state.memPhase = 'quiz';
    sound.playSuccess();
    renderAll();
  });
}

/* ========== 手把手步骤计算（动态计算当前应指哪张牌 / 哪个按钮 + 教练条文案） ========== */
function getTargetIndices(hand, targetCodes) {
  if (!Array.isArray(targetCodes)) return [];
  const pool = [...targetCodes];
  const indices = [];
  hand.forEach((code, idx) => {
    const pos = pool.indexOf(code);
    if (pos >= 0) {
      indices.push(idx);
      pool.splice(pos, 1);
    }
  });
  return indices;
}

function computeCoachDirective() {
  const lvl = currentLevel();
  const step = currentStep();
  const rp = state.replayState;

  if (rp) {
    return { stepTag: '看看后果', text: rp.msg, tone: 'error', pointerCardIndex: -1, pointerButton: '' };
  }

  if (state.promptOverride) {
    return {
      stepTag: state.promptOverride.tone === 'error' ? '小提示' : '好球',
      text: state.promptOverride.text,
      tone: state.promptOverride.tone,
      pointerCardIndex: -1,
      pointerButton: '',
    };
  }

  if (lvl.kind === 'memory') {
    if (state.memPhase === 'playing') {
      return {
        stepTag: `观察 ${state.memRoundIdx + 1}/${lvl.rounds.length}`,
        text: '别背 108 张！只数飞过几张「大王」和「红桃 6」',
        tone: '',
        pointerCardIndex: -1,
        pointerButton: '',
      };
    }
    return {
      stepTag: '作答',
      text: '点选上面两题的正确答案就能过关，拿不准可点重放',
      tone: '',
      pointerCardIndex: -1,
      pointerButton: '',
    };
  }

  const isGuided = lvl.guidedMode === 'full' || state.rescueActive || (lvl.kind === 'tribute' && (step.mode === 'pay' || step.mode === 'anti'));

  // 第 7 关抗贡按钮
  if (lvl.kind === 'tribute' && step.mode === 'anti') {
    return {
      stepTag: '一键免交',
      text: '你同时摸到两张大王！直接点桌中央金色「双大王免交！」',
      tone: 'ready',
      pointerCardIndex: -1,
      pointerButton: 'anti-tribute',
      pointerBtnLabel: '点这里免交！',
    };
  }

  // 第 8 关理牌合拢
  if (lvl.kind === 'group') {
    const targetIndices = getTargetIndices(state.groupRemaining, step.targetCodes);
    const targetSet = new Set(targetIndices);
    const matched = [...state.selected].filter((i) => targetSet.has(i));
    const extras = [...state.selected].filter((i) => !targetSet.has(i));

    if (extras.length > 0) {
      return {
        stepTag: '取消多余',
        text: '点到了不在本组里的牌，再点一下取消，或点「一键选中本组」',
        tone: 'error',
        pointerCardIndex: extras[0],
        pointerCardLabel: '再点取消',
        pointerButton: '',
      };
    }
    if (matched.length < targetIndices.length) {
      const nextIdx = targetIndices.find((i) => !state.selected.has(i));
      return {
        stepTag: `步骤 1/2`,
        text: `${step.prompt}（已选 ${matched.length}/${targetIndices.length}）`,
        tone: '',
        pointerCardIndex: nextIdx,
        pointerCardLabel: '点我选中',
        pointerButton: '',
      };
    }
    return {
      stepTag: '步骤 2/2',
      text: '这一组牌已选齐！点击下方「合拢一手」减少出牌次数！',
      tone: 'ready',
      pointerCardIndex: -1,
      pointerButton: 'group-merge',
      pointerBtnLabel: '点这里合拢！',
    };
  }

  // 需要点「跳过（不出）」的步骤（如第 2 关第 2 步，或在 9a/12a 触发救援指针）
  if (step.expectedSolution === 'PASS') {
    if (isGuided || step.guidePass) {
      return {
        stepTag: state.rescueActive ? '教练指点' : '点跳过',
        text: state.rescueActive ? step.hintText : step.prompt,
        tone: 'ready',
        pointerCardIndex: -1,
        pointerButton: 'pass',
        pointerBtnLabel: '点这里跳过',
      };
    }
    return { stepTag: '动脑选', text: step.prompt, tone: '', pointerCardIndex: -1, pointerButton: '' };
  }

  // 需要选牌并打出的步骤
  if (isGuided && Array.isArray(step.expectedSolution)) {
    const hand = state.tributeHandOverride || step.hand;
    const targetIndices = getTargetIndices(hand, step.expectedSolution);
    const targetSet = new Set(targetIndices);
    const matched = [...state.selected].filter((i) => targetSet.has(i));
    const extras = [...state.selected].filter((i) => !targetSet.has(i));
    const need = targetIndices.length;

    if (extras.length > 0) {
      return {
        stepTag: '点错啦',
        text: '这张牌不需要选，再点它一下取消（只留发金光的牌）',
        tone: 'error',
        pointerCardIndex: extras[0],
        pointerCardLabel: '再点取消',
        pointerButton: '',
      };
    }

    if (matched.length < need) {
      const nextIdx = targetIndices.find((i) => !state.selected.has(i));
      const baseText = matched.length === 0
        ? (state.rescueActive ? step.hintText : `点下面发金光的 ${need} 张牌选中（已选 0/${need}）`)
        : `很好！继续点下一张发金光的牌（已选 ${matched.length}/${need}）`;
      return {
        stepTag: state.rescueActive ? '教练指点' : '步骤 1/2',
        text: baseText,
        tone: '',
        pointerCardIndex: nextIdx,
        pointerCardLabel: '点我选中',
        pointerButton: '',
      };
    }

    const actionWord = lvl.kind === 'tribute' ? (step.mode === 'pay' ? '确认交牌' : '确认还牌') : '出牌';
    return {
      stepTag: '步骤 2/2',
      text: `牌已选齐！点击下方金色「${actionWord}」打出去！`,
      tone: 'ready',
      pointerCardIndex: -1,
      pointerButton: 'play',
      pointerBtnLabel: `点这里${actionWord}！`,
    };
  }

  return {
    stepTag: lvl.isBoss ? '终极决战' : '动脑选',
    text: step.prompt,
    tone: '',
    pointerCardIndex: -1,
    pointerButton: '',
  };
}

/* ========== 实时选牌预览胶囊 ========== */
function computeSelectionPreview() {
  if (state.busy || state.replayState || isBlockingModalOpen() || state.selected.size === 0) {
    return null;
  }
  const lvl = currentLevel();
  const step = currentStep();
  if (!step) return null;

  if (lvl.kind === 'group') {
    const pickedCodes = [...state.selected].sort((a, b) => a - b).map((i) => state.groupRemaining[i]);
    const sortedPicked = [...pickedCodes].sort().join(',');
    const sortedTarget = [...step.targetCodes].sort().join(',');
    if (sortedPicked === sortedTarget) {
      return { text: `✓ ${step.groupLabel} 已选齐！点「合拢一手」`, tone: 'ready' };
    }
    return { text: `已选 ${pickedCodes.length} / ${step.targetCodes.length} 张 · 继续点选亮光牌`, tone: 'weak' };
  }

  if (lvl.kind === 'tribute') {
    const pickedCodes = [...state.selected].sort((a, b) => a - b).map((i) => step.hand[i]);
    const cards = parseCards(pickedCodes);
    if (cards.length > 1) return { text: '只能选 1 张单牌', tone: 'invalid' };
    const c = cards[0];
    if (step.mode === 'pay') {
      if (isWild(c, lvl.level)) return { text: `万能红桃 ${lvl.level} 可以留着免交 · 改选大王`, tone: 'invalid' };
      if (c.rank === 'J2') return { text: '✓ 大王 · 除红桃外最大单牌，点「确认交牌」', tone: 'ready' };
      return { text: `${formatCard(c)} · 还有更大的大王必须先交`, tone: 'weak' };
    }
    if (step.mode === 'return') {
      if (c.rank === 'J2' || c.rank === 'A') return { text: `${formatCard(c)} 太大了 · 还回去的牌必须 ≤10`, tone: 'invalid' };
      return { text: `已选 ${formatCard(c)}（≤10 符合规则）· 点「确认还牌」看看结果`, tone: 'ready' };
    }
    return null;
  }

  if (lvl.kind === 'play') {
    const pickedCodes = [...state.selected].sort((a, b) => a - b).map((i) => step.hand[i]);
    const ev = evaluateHand(pickedCodes, lvl.level);
    if (!ev.valid) {
      const shortReason = shortenInvalidHint(pickedCodes.length, ev.reason);
      return { text: `已选 ${pickedCodes.length} 张 · ${shortReason}`, tone: 'invalid' };
    }
    const best = ev.best;
    const subTag = best.substitutions.length
      ? `（${best.substitutions.map((s) => `${s.from}→${s.to}`).join(' ')}）`
      : '';
    if (step.center.cards.length > 0) {
      const beat = canBeat(pickedCodes, step.center.cards, lvl.level);
      if (beat.canBeat) {
        const win = beat.winningPlay;
        const winSub = win.substitutions.length
          ? `（${win.substitutions.map((s) => `${s.from}→${s.to}`).join(' ')}）`
          : '';
        return { text: `✓ ${win.label}${winSub} · 比桌上的大，可以压住！`, tone: 'ready' };
      }
      return { text: `${best.label}${subTag} · 压不住桌上的牌`, tone: 'weak' };
    }
    return { text: `✓ ${best.label}${subTag} · 可以打出`, tone: 'ready' };
  }

  return null;
}

function shortenInvalidHint(count, fullReason) {
  if (fullReason.includes('大小王')) return '万能红桃不能当大小王用';
  if (count === 4) return '4 张只能出 4 张点数一样的炸弹';
  if (count === 5) return '5 张只能出三带一对、5 张顺子或 5 张炸弹';
  if (count === 6) return '顺子只能 5 张；6 张只能连对、连三或 6 炸';
  if (count >= 7) return '顺子只能 5 张，7 张以上只能是同点炸弹';
  return '暂不成合法组合，继续选牌';
}

/* ========== 渲染首次三图新手导览 & 每关大白话任务简报 ========== */
function renderWelcomeModal() {
  if (!state.welcomeOpen) {
    dom.welcomeOverlay.hidden = true;
    return;
  }
  dom.welcomeOverlay.hidden = false;
  dom.welcomeCard.innerHTML = `
    <div class="welcome-head">
      <h2 id="welcome-heading">15 秒看懂掼蛋怎么玩</h2>
      <p>完全没打过也没关系！先看懂下面 3 张小图，马上进牌桌手把手带你打完第一局。</p>
    </div>

    <div class="welcome-grid">
      <div class="welcome-step-card">
        <div class="welcome-step-title"><span class="welcome-step-num">1</span>谁是一伙的？</div>
        <div class="welcome-diagram">
          <div class="mini-team-grid">
            <span></span><span class="mt-ally">对面队友</span><span></span>
            <span class="mt-foe">左边对手</span><span class="mt-line"></span><span class="mt-foe">右边对手</span>
            <span></span><span class="mt-ally">你（我方）</span><span></span>
          </div>
        </div>
        <p class="welcome-caption">4 人分两队，<strong>坐你对面的是战友</strong>，左右是对手。目标是和你队友一起把牌出完！</p>
      </div>

      <div class="welcome-step-card">
        <div class="welcome-step-title"><span class="welcome-step-num">2</span>怎么才算赢？</div>
        <div class="welcome-diagram">
          <div class="mini-ladder-row">
            <span class="ml-pill is-gold">第 1 个出完</span>
            <span>➜</span>
            <span class="ml-pill">全队升级</span>
          </div>
          <div class="mini-ladder-row tabular">
            <span class="ml-pill">2</span><span>→</span>
            <span class="ml-pill">5</span><span>→</span>
            <span class="ml-pill">…</span><span>→</span>
            <span class="ml-pill is-gold">打过 A 赢全场</span>
          </div>
        </div>
        <p class="welcome-caption">先把牌出光拿第 1 名；按你和队友的名次从 2 一路升级，<strong>先打过 A 赢整场！</strong></p>
      </div>

      <div class="welcome-step-card">
        <div class="welcome-step-title"><span class="welcome-step-num">3</span>轮到我怎么出？</div>
        <div class="welcome-diagram">
          <div style="display:flex;align-items:center;gap:8px;">
            ${renderCardRowHTML(['S8', 'C8'], { level: '2', size: 'xs', hideLevelBadges: true, compact: true })}
            <span style="font-weight:800;color:#f5cc5d;">➜</span>
            ${renderCardRowHTML(['HK', 'DK'], { level: '2', size: 'xs', hideLevelBadges: true, compact: true })}
          </div>
          <span style="font-size:11.5px;color:#c9e8d9;">压得住就出更大同形状 · 压不住点「跳过（不出）」</span>
        </div>
        <p class="welcome-caption">先点选下方要打的牌（点中会上移），再点<strong>「出牌」</strong>；压不住就点<strong>「跳过（不出）」</strong>！</p>
      </div>
    </div>

    <div class="welcome-cta-row">
      <button type="button" class="modal-btn-primary" id="btn-welcome-start">${
        state.welcomeOpenedManually
          ? `返回当前第 ${currentLevel().id} 关 →`
          : `我懂了，手把手打第 ${currentLevel().id} 关 →`
      }</button>
    </div>
  `;
}

function renderBriefingModal() {
  if (!state.briefingOpen || state.welcomeOpen) {
    dom.briefingOverlay.hidden = true;
    return;
  }
  const lvl = currentLevel();
  dom.briefingOverlay.hidden = false;
  dom.briefingCard.innerHTML = `
    <div class="brief-meta">
      <span class="brief-meta-pill">${lvl.act}</span>
      <span class="tabular">第 ${lvl.id} / ${CAMPAIGN_LEVELS.length} 关</span>
    </div>
    <h2 class="brief-title">${lvl.title}</h2>
    <div class="brief-situation">${lvl.briefing}</div>
    <div class="brief-actions">
      <button type="button" class="modal-btn-primary" id="btn-briefing-go">开始本关 →</button>
    </div>
  `;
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

function renderSeat(el, slotKey, seat, { isAlly = false, spotlight = false, spotlightLabel = '', overrideBubble = '' } = {}) {
  const sig = JSON.stringify({ seat, isAlly, spotlight, spotlightLabel, overrideBubble });
  if (lastRenderSig[slotKey] === sig) return;
  lastRenderSig[slotKey] = sig;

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
  const bubbleText = overrideBubble || seat.bubble;
  const bubbleHTML = bubbleText ? `<div class="speech-bubble">${bubbleText}</div>` : '';
  const spotTagHTML = spotlight && spotlightLabel ? `<span class="spotlight-tag">${spotlightLabel}</span>` : '';

  el.innerHTML = `
    ${spotTagHTML}
    <div class="seat-card${isAlly ? ' is-ally' : ''}${spotlight ? ' is-spotlight' : ''}">
      <span class="seat-main-row">
        <span class="seat-avatar">${seat.name[0]}</span>
        <span class="seat-name">${seat.name}</span>
        ${countHTML}
      </span>
      ${badgeHTML}
    </div>
    ${bubbleHTML}
  `;
}

function setCenterHTMLIfChanged(sig, html) {
  if (lastRenderSig.center === sig) return;
  lastRenderSig.center = sig;
  dom.centerContent.innerHTML = html;
}

const pointerState = {
  idx: -1,
  label: '',
};

function positionHandPointer(pointerIdx, label) {
  pointerState.idx = pointerIdx;
  pointerState.label = label || '';
  const existing = dom.handTray.querySelector('.hand-float-pointer');
  if (existing) existing.remove();
  if (pointerIdx < 0 || !label) return;

  const cardEl = dom.handTray.querySelector(`[data-card-index="${pointerIdx}"]`);
  if (!cardEl) return;

  const ptr = document.createElement('span');
  ptr.className = 'float-pointer card-pointer hand-float-pointer';
  ptr.setAttribute('aria-hidden', 'true');
  ptr.innerHTML = `<span>${label}</span>${downPointerSvg()}`;
  dom.handTray.appendChild(ptr);

  let x = cardEl.offsetLeft;
  let y = cardEl.offsetTop;
  let parent = cardEl.offsetParent;
  while (parent && parent !== dom.handTray) {
    x += parent.offsetLeft;
    y += parent.offsetTop;
    parent = parent.offsetParent;
  }

  const inSplit = Boolean(dom.handTray.querySelector('.card-rows-split'));
  const isSelected = cardEl.classList.contains('is-selected');
  const liftOffset = isSelected ? (inSplit ? -12 : window.innerWidth <= 720 ? -14 : -16) : 0;
  const cx = x + cardEl.offsetWidth / 2;
  const trayW = dom.handTray.clientWidth || 360;
  const halfW = (ptr.offsetWidth || 72) / 2;
  const clampedX = Math.max(halfW + 4, Math.min(trayW - halfW - 4, cx));

  ptr.style.left = `${clampedX}px`;
  ptr.style.top = `${y + liftOffset - 36}px`;
}

function renderHandTray(cards, opts, pointerIdx = -1, pointerLabel = '点我选中') {
  if (!cards.length) {
    lastRenderSig.handKey = '';
    dom.handTray.innerHTML = '<span class="center-play-label">手牌已全部出完！</span>';
    return;
  }

  const exemptArr = opts.exemptIndices ? [...opts.exemptIndices].sort((a, b) => a - b) : [];
  const handKey = JSON.stringify({
    level: opts.level,
    cards,
    size: opts.size,
    fan: Boolean(opts.fan),
    fanDense: Boolean(opts.fanDense),
    splitRows: Boolean(opts.splitRows),
    interactive: Boolean(opts.interactive),
    hideLevelBadges: Boolean(opts.hideLevelBadges),
    exemptArr,
  });

  if (lastRenderSig.handKey !== handKey) {
    lastRenderSig.handKey = handKey;
    dom.handTray.innerHTML = renderCardRowHTML(cards, opts);
  } else {
    const selectedSet = opts.selectedIndices || new Set();
    const guidedSet = opts.guidedIndices || new Set();
    const wiggleSet = opts.wiggleIndices || new Set();
    const dimNonGuided = Boolean(opts.dimNonGuided);

    dom.handTray.querySelectorAll('.card-row').forEach((row) => {
      row.classList.toggle('is-flash-hand', Boolean(opts.flashHand));
    });

    dom.handTray.querySelectorAll('[data-card-index]').forEach((btn) => {
      const idx = Number(btn.dataset.cardIndex);
      const isSelected = selectedSet.has(idx);
      const isGuided = guidedSet.has(idx);
      const isDimmed = dimNonGuided && guidedSet.size > 0 && !isGuided && !isSelected;
      const shouldWiggle = wiggleSet.has(idx);

      btn.classList.toggle('is-selected', isSelected);
      if (isSelected) btn.classList.remove('anim-promote');
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      btn.classList.toggle('is-guided', isGuided && !isSelected);
      btn.classList.toggle('is-dimmed', isDimmed);

      if (shouldWiggle) {
        btn.classList.remove('is-wiggle');
        void btn.offsetWidth;
        btn.classList.add('is-wiggle');
      } else {
        btn.classList.remove('is-wiggle');
      }
    });
  }

  positionHandPointer(pointerIdx, pointerLabel);
}

function wrapWithPointer(btnHTML, show, label) {
  if (!show) return btnHTML;
  return `<span class="btn-pointer-wrap"><span class="float-pointer btn-pointer" aria-hidden="true"><span>${label}</span>${downPointerSvg()}</span>${btnHTML}</span>`;
}

function renderBoard() {
  const lvl = currentLevel();
  const step = currentStep();
  const isCompactViewport = window.innerWidth <= 720;
  const handCardSize = isCompactViewport ? 'md' : 'lg';
  const centerCardSize = isCompactViewport ? 'sm' : 'md';
  const blocked = isBlockingModalOpen();
  const activeSpotlight = !state.busy && !state.replayState && !blocked ? step?.spotlight || '' : '';
  const spotLabel = step?.spotlightLabel || '';
  const hideBadges = !lvl.showWildInPlaque && lvl.id <= 2;

  // 左上角牌匾（前 2 关先不提前暴露“万能”，降低认知负荷）
  if (!state.promoteAnimActive) {
    dom.plaqueRank.textContent = lvl.id === 3 ? `当前打 5（5 比 A 大）` : `当前打 ${lvl.level}`;
    if (lvl.showWildInPlaque) {
      dom.plaqueWild.hidden = false;
      dom.plaqueWild.textContent = `♥${lvl.level} 万能`;
    } else {
      dom.plaqueWild.hidden = true;
    }
  }
  dom.levelPlaque.classList.toggle('is-spotlight', activeSpotlight === 'plaque');
  dom.actBadge.textContent = lvl.act;

  // 右上角动态计数 / 回合进度
  let cornerSig = 'empty';
  let cornerHTML = '';
  if (lvl.kind === 'group') {
    const cls = state.groupHandCount <= 4 ? 'is-win' : state.groupHandCount <= 6 ? 'is-better' : '';
    const mood = state.groupHandCount <= 4 ? '稳赢！' : state.groupHandCount <= 6 ? '好转！' : '难赢';
    cornerSig = `group:${state.groupHandCount}:${activeSpotlight === 'meter'}`;
    cornerHTML = `<div class="hand-count-meter tabular ${cls}${activeSpotlight === 'meter' ? ' is-spotlight' : ''}">当前：${state.groupHandCount} 次出完（${mood}）</div>`;
  } else if ((lvl.kind === 'play' || lvl.kind === 'tribute') && lvl.steps.length > 1) {
    cornerSig = `step:${state.stepIdx}:${lvl.steps.length}`;
    cornerHTML = `<span class="act-badge tabular">步骤 ${state.stepIdx + 1} / ${lvl.steps.length}</span>`;
  }
  if (lastRenderSig.cornerRight !== cornerSig) {
    lastRenderSig.cornerRight = cornerSig;
    dom.cornerRight.innerHTML = cornerHTML;
  }

  // 冲击横幅
  if (state.impactText) {
    dom.impactBanner.hidden = false;
    dom.impactBanner.textContent = state.impactText;
  } else {
    dom.impactBanner.hidden = true;
  }

  // 步骤教练条
  const coach = computeCoachDirective();
  dom.coachBar.className = `coach-bar${coach.tone ? ` is-${coach.tone}` : ''}`;
  dom.coachBar.innerHTML = `<span class="coach-step-tag">${coach.stepTag}</span><span>${coach.text}</span>`;

  // 实时选牌预览胶囊
  const preview = computeSelectionPreview();
  if (preview) {
    dom.previewPill.hidden = false;
    dom.previewPill.textContent = preview.text;
    dom.previewPill.className = `preview-pill is-${preview.tone}`;
  } else {
    dom.previewPill.hidden = true;
  }

  if (lvl.kind === 'play') {
    renderPlayLevel(lvl, handCardSize, centerCardSize, isCompactViewport, activeSpotlight, spotLabel, coach, preview, hideBadges);
  } else if (lvl.kind === 'tribute') {
    renderTributeLevel(lvl, handCardSize, centerCardSize, isCompactViewport, activeSpotlight, spotLabel, coach, preview);
  } else if (lvl.kind === 'group') {
    renderGroupLevel(lvl, isCompactViewport, coach, preview);
  } else if (lvl.kind === 'memory') {
    renderMemoryLevel(lvl, centerCardSize);
  }

  renderWelcomeModal();
  renderBriefingModal();
  if (state.clearModalOpen) {
    renderClearModal(lvl);
  } else {
    dom.clearOverlay.hidden = true;
    dom.clearCard.innerHTML = '';
  }
}

function renderPlayLevel(lvl, handCardSize, centerCardSize, isMobile, spotlight, spotLabel, coach, preview, hideBadges) {
  const step = currentStep();
  const rp = state.replayState;
  const blocked = isBlockingModalOpen();
  const seats = step.seats;

  dom.tableMidRow.classList.remove('is-solo-center');

  renderSeat(dom.seatTop, 'seatTop', seats.top, {
    isAlly: true,
    spotlight: spotlight === 'seat-top',
    spotlightLabel: spotLabel,
    overrideBubble: rp?.partnerBubble || '',
  });
  renderSeat(dom.seatLeft, 'seatLeft', seats.left, {
    spotlight: spotlight === 'seat-left',
    spotlightLabel: spotLabel,
    overrideBubble: rp && rp.seat === 'left' ? rp.bubble : '',
  });
  renderSeat(dom.seatRight, 'seatRight', seats.right, {
    spotlight: spotlight === 'seat-right',
    spotlightLabel: spotLabel,
    overrideBubble: rp && rp.seat === 'right' ? rp.bubble : '',
  });

  const centerData = rp
    ? { label: rp.label, cards: rp.cards || [], from: rp.seat }
    : state.centerPlayOverride || step.center;

  const centerSig = JSON.stringify({
    kind: 'play',
    lvl: lvl.id,
    step: state.stepIdx,
    isMobile,
    centerCardSize,
    hideBadges,
    centerData,
  });

  setCenterHTMLIfChanged(
    centerSig,
    `<span class="center-play-label">${centerData.label}</span>
    ${
      centerData.cards && centerData.cards.length
        ? renderCardRowHTML(centerData.cards, {
            level: lvl.level,
            size: centerCardSize,
            hideLevelBadges: hideBadges,
            compact: isMobile && centerData.cards.length >= 5,
            flyFrom: centerData.from || '',
            morphMap: centerData.morphMap || {},
          })
        : ''
    }`,
  );

  const guided = new Set(step.guidedIndices || []);
  if (state.rescueActive && Array.isArray(step.expectedSolution)) {
    getTargetIndices(step.hand, step.expectedSolution).forEach((i) => guided.add(i));
  }

  const visibleHand = state.playedIndices.size > 0
    ? step.hand.filter((_, idx) => !state.playedIndices.has(idx))
    : step.hand;

  const showCardPointer = !blocked && !state.busy && !rp && state.playedIndices.size === 0 ? coach.pointerCardIndex : -1;

  renderHandTray(
    visibleHand,
    {
      level: lvl.level,
      size: handCardSize,
      hideLevelBadges: hideBadges,
      fan: visibleHand.length >= 7 || (isMobile && visibleHand.length >= 6),
      fanDense: visibleHand.length >= 10,
      interactive: !rp,
      selectedIndices: rp ? new Set() : state.selected,
      guidedIndices: rp || state.playedIndices.size > 0 ? new Set() : guided,
      dimNonGuided: !rp && state.playedIndices.size === 0 && ((step.guidedIndices && step.guidedIndices.length > 0) || step.guidePass),
      wiggleIndices: state.wiggle,
      flashHand: state.flashHand,
    },
    showCardPointer,
    coach.pointerCardLabel || '点我选中',
  );

  if (rp) {
    dom.actionBar.innerHTML = `<button type="button" class="g-btn g-btn-retry" data-action="retry-step">↺ 换一招试试</button>`;
    return;
  }

  const hasCards = state.selected.size > 0;
  const readyPulse = !state.busy && hasCards && (preview?.tone === 'ready' || coach.pointerButton === 'play');
  const passBtnHTML = step.allowPass
    ? wrapWithPointer(
        `<button type="button" class="g-btn g-btn-secondary${step.guidePass || coach.pointerButton === 'pass' ? ' is-guided' : ''}" data-action="pass" ${state.busy ? 'disabled' : ''}>跳过（不出）</button>`,
        !blocked && !state.busy && coach.pointerButton === 'pass',
        coach.pointerBtnLabel || '点这里跳过',
      )
    : '';

  const playBtnHTML = wrapWithPointer(
    `<button type="button" class="g-btn g-btn-primary${!hasCards ? ' is-soft-muted' : ''}${readyPulse ? ' is-ready-pulse' : ''}" data-action="play" ${state.busy ? 'disabled' : ''}>出牌</button>`,
    !blocked && !state.busy && coach.pointerButton === 'play',
    coach.pointerBtnLabel || '点这里出牌！',
  );

  dom.actionBar.innerHTML = `
    <button type="button" class="g-btn g-btn-rescue" data-action="rescue" ${state.busy ? 'disabled' : ''}>教我点哪</button>
    ${passBtnHTML}
    <button type="button" class="g-btn g-btn-secondary" data-action="clear" ${state.busy || !hasCards ? 'disabled' : ''}>取消重选</button>
    ${playBtnHTML}
  `;
}

function renderTributeLevel(lvl, handCardSize, centerCardSize, isMobile, spotlight, spotLabel, coach, preview) {
  const step = currentStep();
  const rp = state.replayState;
  const blocked = isBlockingModalOpen();

  dom.tableMidRow.classList.remove('is-solo-center');

  renderSeat(dom.seatTop, 'seatTop', step.seats.top, { isAlly: true });
  renderSeat(dom.seatLeft, 'seatLeft', step.seats.left, {
    spotlight: spotlight === 'seat-left',
    spotlightLabel: spotLabel,
    overrideBubble: rp && rp.seat === 'left' ? rp.bubble : '',
  });
  renderSeat(dom.seatRight, 'seatRight', step.seats.right, {});

  const hand = state.tributeHandOverride || step.hand;

  if (step.mode === 'anti') {
    const showAntiPtr = !blocked && !state.busy && coach.pointerButton === 'anti-tribute';
    const antiSig = JSON.stringify({
      kind: 'tribute-anti',
      lvl: lvl.id,
      step: state.stepIdx,
      busy: state.busy,
      showAntiPtr,
      centerPlayOverride: state.centerPlayOverride,
      centerCardSize,
    });
    const antiBtn = wrapWithPointer(
      `<button type="button" class="anti-tribute-btn" data-action="anti-tribute" ${state.busy ? 'disabled' : ''}>双大王免交！</button>`,
      showAntiPtr,
      coach.pointerBtnLabel || '点这里免交！',
    );
    setCenterHTMLIfChanged(
      antiSig,
      state.centerPlayOverride
        ? `<span class="center-play-label">${state.centerPlayOverride.label}</span>${renderCardRowHTML(state.centerPlayOverride.cards, { level: lvl.level, size: centerCardSize, flyFrom: 'bottom' })}`
        : antiBtn,
    );
  } else {
    const defaultLabel = step.mode === 'pay' ? '挑出除万能 ♥6 外的最大单牌交给对手' : '挑 1 张 ≤10 的小牌还回去（避开 5 和 10）';
    const centerData = rp
      ? { label: rp.label, cards: rp.cards || [], from: rp.seat }
      : state.centerPlayOverride || { label: defaultLabel, cards: [] };
    const centerSig = JSON.stringify({
      kind: 'tribute',
      lvl: lvl.id,
      step: state.stepIdx,
      isMobile,
      centerCardSize,
      centerData,
    });
    setCenterHTMLIfChanged(
      centerSig,
      `<span class="center-play-label">${centerData.label}</span>
      ${
        centerData.cards.length
          ? renderCardRowHTML(centerData.cards, {
              level: lvl.level,
              size: centerCardSize,
              compact: isMobile && centerData.cards.length >= 5,
              flyFrom: centerData.from || 'bottom',
            })
          : ''
      }`,
    );
  }

  const exemptSet = new Set();
  if (step.mode === 'pay') {
    hand.forEach((c, idx) => {
      if (c === `H${lvl.level}`) exemptSet.add(idx);
    });
  }

  const guided = new Set(step.guidedIndices || []);
  if (state.rescueActive && Array.isArray(step.expectedSolution)) {
    getTargetIndices(hand, step.expectedSolution).forEach((i) => guided.add(i));
  }

  renderHandTray(
    hand,
    {
      level: lvl.level,
      size: handCardSize,
      fan: isMobile && hand.length >= 6,
      interactive: !rp && (step.mode === 'pay' || step.mode === 'return'),
      selectedIndices: rp ? new Set() : state.selected,
      guidedIndices: rp ? new Set() : guided,
      exemptIndices: exemptSet,
      wiggleIndices: state.wiggle,
      flashHand: state.flashHand,
    },
    !blocked && !state.busy && !rp ? coach.pointerCardIndex : -1,
    coach.pointerCardLabel || '点我选中',
  );

  if (rp) {
    dom.actionBar.innerHTML = `<button type="button" class="g-btn g-btn-retry" data-action="retry-step">↺ 换一招试试</button>`;
    return;
  }

  if (step.mode === 'anti') {
    dom.actionBar.innerHTML = `<button type="button" class="g-btn g-btn-primary is-ready-pulse" data-action="anti-tribute" ${state.busy ? 'disabled' : ''}>拍下双大王免交！</button>`;
  } else {
    const label = step.mode === 'pay' ? '确认交牌' : '确认还牌';
    const hasCards = state.selected.size > 0;
    const playBtn = wrapWithPointer(
      `<button type="button" class="g-btn g-btn-primary${!hasCards ? ' is-soft-muted' : ''}${hasCards && preview?.tone === 'ready' ? ' is-ready-pulse' : ''}" data-action="play" ${state.busy ? 'disabled' : ''}>${label}</button>`,
      !blocked && !state.busy && coach.pointerButton === 'play',
      coach.pointerBtnLabel || `点这里${label}！`,
    );
    dom.actionBar.innerHTML = `
      <button type="button" class="g-btn g-btn-rescue" data-action="rescue" ${state.busy ? 'disabled' : ''}>教我点哪</button>
      ${playBtn}
    `;
  }
}

function renderGroupLevel(lvl, isMobile, coach, preview) {
  const step = currentStep();
  const blocked = isBlockingModalOpen();

  dom.tableMidRow.classList.add('is-solo-center');

  renderSeat(
    dom.seatTop,
    'seatTop',
    { name: '理牌助手', count: state.groupRemaining.length, badge: `已合 ${state.groupCollected.length}/3 组`, badgeTone: 'gold', bubble: '把散牌合拢，出牌次数越少越稳赢！' },
    { isAlly: true },
  );
  renderSeat(dom.seatLeft, 'seatLeft', null);
  renderSeat(dom.seatRight, 'seatRight', null);

  const centerSig = JSON.stringify({ kind: 'group', collected: state.groupCollected });
  const slotsHTML = state.groupCollected.length
    ? `<div class="grouped-slots">${state.groupCollected
        .map(
          (g) => `<div class="grouped-slot-card">
            <span class="grouped-slot-title">${g.label}</span>
            ${renderCardRowHTML(g.cards, { level: lvl.level, size: 'xs', tightGap: true, morphMap: g.morphMap || {} })}
          </div>`,
        )
        .join('')}</div>`
    : `<span class="center-play-label">把下面发金光的牌合成一组，看右上角出牌次数跳变！</span>`;

  setCenterHTMLIfChanged(centerSig, slotsHTML);

  const guided = new Set(getTargetIndices(state.groupRemaining, step.targetCodes));
  const useSplitRows = isMobile && state.groupRemaining.length >= 12;

  renderHandTray(
    state.groupRemaining,
    {
      level: lvl.level,
      size: state.groupRemaining.length >= 12 ? 'sm' : 'md',
      fan: !useSplitRows,
      fanDense: !useSplitRows && state.groupRemaining.length >= 10,
      splitRows: useSplitRows,
      interactive: true,
      selectedIndices: state.selected,
      guidedIndices: guided,
      dimNonGuided: true,
      wiggleIndices: state.wiggle,
      flashHand: state.flashHand,
    },
    !blocked && !state.busy ? coach.pointerCardIndex : -1,
    coach.pointerCardLabel || '点我选中',
  );

  const hasCards = state.selected.size > 0;
  const mergeBtn = wrapWithPointer(
    `<button type="button" class="g-btn g-btn-primary${!hasCards ? ' is-soft-muted' : ''}${hasCards && preview?.tone === 'ready' ? ' is-ready-pulse' : ''}" data-action="group-merge" ${state.busy ? 'disabled' : ''}>合拢一手</button>`,
    !blocked && !state.busy && coach.pointerButton === 'group-merge',
    coach.pointerBtnLabel || '点这里合拢！',
  );

  dom.actionBar.innerHTML = `
    <button type="button" class="g-btn g-btn-secondary" data-action="auto-pick-group" ${state.busy ? 'disabled' : ''}>一键选中本组</button>
    ${mergeBtn}
  `;
}

function renderMemoryLevel(lvl, centerCardSize) {
  const isQuiz = state.memPhase === 'quiz';
  dom.tableMidRow.classList.toggle('is-solo-center', isQuiz);

  renderSeat(dom.seatTop, 'seatTop', { name: '队友', bubble: isQuiz ? '凭印象点选答案！' : '只数大王和红桃 6！' }, { isAlly: true });
  renderSeat(dom.seatLeft, 'seatLeft', isQuiz ? null : { name: '左边对手' });
  renderSeat(dom.seatRight, 'seatRight', isQuiz ? null : { name: '右边对手' });

  lastRenderSig.handKey = '';

  if (!isQuiz) {
    const r = lvl.rounds[state.memRoundIdx];
    const centerSig = JSON.stringify({ kind: 'mem-play', round: state.memRoundIdx, centerCardSize });
    setCenterHTMLIfChanged(
      centerSig,
      `<span class="center-play-label">${r.label}</span>
      ${renderCardRowHTML(r.cards, {
        level: lvl.level,
        size: centerCardSize,
        flyFrom: r.actor,
        morphMap: r.morphMap || {},
      })}`,
    );
    dom.handTray.innerHTML = `<span class="center-play-label">紧盯飞过的大王与红桃 6… 播完立刻作答</span>`;
    dom.actionBar.innerHTML = `<button type="button" class="g-btn g-btn-secondary" data-action="mem-skip">记好了，直接答题</button>`;
  } else {
    const centerSig = JSON.stringify({ kind: 'mem-quiz', answers: state.memAnswers });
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

    setCenterHTMLIfChanged(centerSig, `<div class="memory-quiz-row">${qHTML}</div>`);
    dom.handTray.innerHTML = '';
    dom.actionBar.innerHTML = `<button type="button" class="g-btn g-btn-secondary" data-action="mem-replay">重放 3 轮</button>`;
  }
}

/* ========== 过关“刚才发生了什么？” + 行话解锁 + 毕业证 ========== */
function triggerConfetti() {
  const colors = ['#e5b754', '#2a8f68', '#c43a2b', '#f7f4ed', '#8be0b8'];
  dom.confettiLayer.innerHTML = Array.from({ length: 30 }, (_, i) => {
    const left = Math.round((i / 30) * 100 + (i % 3) * 1.2);
    const delay = (i % 7) * 60;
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

  const jargonHTML = Array.isArray(lvl.jargonUnlock) && lvl.jargonUnlock.length
    ? `<div class="jargon-unlock-box">
        <div class="jargon-unlock-head">顺便记个牌桌行话（刚才你已经亲手玩懂啦）</div>
        <div class="jargon-unlock-list">
          ${lvl.jargonUnlock.map((j) => `<div><strong>${j.term}</strong> ＝ ${j.def}</div>`).join('')}
        </div>
      </div>`
    : '';

  if (lvl.isBoss) {
    const totalDone = save.completed.length;
    const totalMistakes = Object.values(save.mistakes).reduce((a, b) => a + b, 0);
    const title = totalMistakes <= 3 ? '掼蛋过 A 大师' : totalMistakes <= 8 ? '课题组大牌手' : '牌桌实战主力';
    dom.clearCard.innerHTML = `
      <div class="clear-stars" aria-label="通关星级">${stars}</div>
      <h2 class="clear-title">科研掼蛋毕业证</h2>
      <div class="clear-summary-strip">${lvl.clearSummary}</div>
      <div class="clear-tagline">${lvl.clearTakeaway}</div>
      ${jargonHTML}
      <div class="diploma-stats tabular">
        <div class="diploma-stat"><span class="diploma-stat-val">${totalDone} / ${CAMPAIGN_LEVELS.length}</span><span class="diploma-stat-key">关卡全通</span></div>
        <div class="diploma-stat"><span class="diploma-stat-val">${totalMistakes} 次</span><span class="diploma-stat-key">累计失误</span></div>
        <div class="diploma-stat"><span class="diploma-stat-val">${title}</span><span class="diploma-stat-key">授予段位</span></div>
      </div>
      <div class="diploma-badges">
        <span class="diploma-badge">✓ 核心规则</span>
        <span class="diploma-badge">✓ 炸弹与进还贡</span>
        <span class="diploma-badge">✓ 助攻与牌语配合</span>
        <span class="diploma-badge">✓ 过 A 决胜</span>
      </div>
      <div class="clear-actions">
        <button type="button" class="modal-btn-secondary" data-modal-action="replay-all">重刷全关</button>
        <button type="button" class="modal-btn-primary" data-modal-action="open-sandbox">打开自由试牌</button>
      </div>
    `;
    return;
  }

  const upgradeNotes = {
    double: '你和队友拿第 1、2 名（双下）→ 连升 3 级',
    single: '拿第 1、3 名（单下）→ 稳升 2 级',
    hold: '拿第 1、4 名（保级）→ 只升 1 级',
  };
  const upgradeWidgetHTML = lvl.clearUpgradeToggle
    ? `<div class="mini-upgrade-pills">
        <button type="button" class="mini-up-btn${state.clearUpgradeTab === 'double' ? ' is-active' : ''}" data-up-tab="double">1+2名 (+3级)</button>
        <button type="button" class="mini-up-btn${state.clearUpgradeTab === 'single' ? ' is-active' : ''}" data-up-tab="single">1+3名 (+2级)</button>
        <button type="button" class="mini-up-btn${state.clearUpgradeTab === 'hold' ? ' is-active' : ''}" data-up-tab="hold">1+4名 (+1级)</button>
      </div>
      <div class="mini-up-note">${upgradeNotes[state.clearUpgradeTab]}</div>`
    : '';

  const nextLvl = CAMPAIGN_LEVELS[state.levelIdx + 1];
  const nextLabel = nextLvl ? `下一关：第 ${nextLvl.id} 关 · ${nextLvl.title} →` : '下一关 →';

  dom.clearCard.innerHTML = `
    <div class="clear-stars" aria-label="过关星级">${stars}</div>
    <h2 class="clear-title">第 ${lvl.id} 关通过！</h2>
    <div class="clear-summary-strip">${lvl.clearSummary}</div>
    <div class="clear-tagline">${lvl.clearTakeaway}</div>
    ${jargonHTML}
    ${upgradeWidgetHTML}
    <div class="clear-actions">
      <button type="button" class="modal-btn-secondary" data-modal-action="replay-level">再练一次</button>
      <button type="button" class="modal-btn-primary" data-modal-action="next-level">${nextLabel}</button>
    </div>
  `;
}

/* ========== 玩家出牌 / 空选温柔引导 / 战术后果回放 ========== */
function triggerEmptySelectionGuide() {
  sound.playSelect();
  state.flashHand = true;
  state.promptOverride = { text: '先点下面你想打的扑克牌（点中后会往上抬起），再点「出牌」！', tone: 'error' };
  renderBoard();
  after(800, () => {
    state.flashHand = false;
    renderBoard();
  });
}

function triggerWrong(msg, failReplay = null) {
  state.levelMistakes += 1;
  sound.playError();

  if (failReplay) {
    state.selected.clear();
    state.wiggle.clear();
    state.replayState = failReplay;
    pulseBoard();
    renderBoard();
    return;
  }

  state.wiggle = new Set(state.selected);
  state.promptOverride = { text: msg, tone: 'error' };
  renderBoard();
  after(420, () => {
    state.wiggle.clear();
    renderBoard();
  });
}

function handlePlayAction(actionType = 'play') {
  if (state.busy || isBlockingModalOpen()) return;
  const lvl = currentLevel();
  const step = currentStep();

  if (actionType === 'retry-step') {
    state.replayState = null;
    state.promptOverride = null;
    state.selected.clear();
    sound.playSelect();
    renderBoard();
    return;
  }

  if (state.replayState) return;

  if (lvl.kind === 'tribute' && actionType === 'anti-tribute') {
    state.busy = true;
    state.centerPlayOverride = { label: '双大王亮牌免交！本局由上局第 1 名先出！', cards: ['J2', 'J2'], from: 'bottom' };
    state.impactText = '双大王免交成功！直接抗贡！';
    sound.playImpact();
    pulseBoard();
    renderBoard();
    after(1050, () => openClearModal());
    return;
  }

  if (lvl.kind === 'group') {
    if (actionType === 'auto-pick-group') {
      state.selected = new Set(getTargetIndices(state.groupRemaining, step.targetCodes));
      state.promptOverride = null;
      sound.playSelect();
      renderBoard();
      return;
    }

    if (state.selected.size === 0) {
      triggerEmptySelectionGuide();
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

    after(920, () => {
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

  if (lvl.kind === 'tribute' && (step.mode === 'pay' || step.mode === 'return')) {
    if (state.selected.size === 0) {
      triggerEmptySelectionGuide();
      return;
    }
    const pickedCodes = [...state.selected].sort((a, b) => a - b).map((i) => step.hand[i]);
    const pickedCards = parseCards(pickedCodes);
    const verdict = step.validate(pickedCards);
    if (!verdict.ok) {
      triggerWrong(verdict.msg, verdict.failReplay || null);
      return;
    }

    state.busy = true;
    sound.playSnap();
    if (step.mode === 'pay') {
      state.centerPlayOverride = { label: '大王飞给上局第 1 名…', cards: pickedCodes, from: 'bottom' };
      state.promptOverride = { text: verdict.callout, tone: 'good' };
      renderBoard();
      after(620, () => {
        sound.playSuccess();
        state.centerPlayOverride = { label: '对手还回 ♦4（≤10）· 这局由你先出！', cards: [step.returnCard], from: 'left' };
        state.tributeHandOverride = [...step.hand.filter((c) => c !== 'J2'), step.returnCard];
        state.selected.clear();
        renderBoard();
      });
      after(1550, () => {
        state.busy = false;
        state.tributeHandOverride = null;
        state.centerPlayOverride = null;
        state.promptOverride = null;
        state.rescueActive = false;
        state.stepIdx += 1;
        renderBoard();
      });
    } else {
      state.centerPlayOverride = { label: '安全还回 ♦4 · 对手凑不成顺子！', cards: pickedCodes, from: 'bottom' };
      state.promptOverride = { text: verdict.callout, tone: 'good' };
      state.selected.clear();
      sound.playSuccess();
      renderBoard();
      after(1050, () => {
        state.busy = false;
        state.centerPlayOverride = null;
        state.promptOverride = null;
        state.rescueActive = false;
        state.stepIdx += 1;
        renderBoard();
      });
    }
    return;
  }

  // 常规出牌关
  if (actionType !== 'pass' && state.selected.size === 0) {
    triggerEmptySelectionGuide();
    return;
  }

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
    triggerWrong(verdict.msg, verdict.failReplay || null);
    return;
  }

  state.busy = true;
  state.playedIndices = actionType === 'pass' ? new Set() : new Set(state.selected);
  state.selected.clear();
  state.rescueActive = false;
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

  const holdMs = verdict.impact ? 1100 : 840;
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

function activateRescue() {
  if (state.busy || state.replayState || isBlockingModalOpen()) return;
  state.rescueActive = true;
  state.promptOverride = null;
  sound.playSelect();
  renderBoard();
}

function bindEvents(drawers) {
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

  document.addEventListener('click', (e) => {
    const jump = e.target.closest('[data-jump-level]');
    if (!jump) return;
    dom.levelDropdown.hidden = true;
    dom.levelMenuBtn.setAttribute('aria-expanded', 'false');
    state.welcomeOpen = false;
    sound.playSelect();
    loadLevel(Number(jump.dataset.jumpLevel), { showBriefing: true });
  });

  dom.btnWelcome.addEventListener('click', () => {
    state.welcomeOpenedManually = true;
    state.welcomeOpen = true;
    sound.playSelect();
    renderBoard();
  });

  dom.btnReopenBriefing.addEventListener('click', () => {
    if (state.clearModalOpen) return;
    state.briefingOpen = true;
    sound.playSelect();
    renderBoard();
  });

  dom.welcomeCard.addEventListener('click', (e) => {
    if (e.target.closest('#btn-welcome-start')) {
      save.welcomed = true;
      persistSave(save);
      const wasManual = state.welcomeOpenedManually;
      state.welcomeOpenedManually = false;
      state.welcomeOpen = false;
      if (!wasManual && !state.clearModalOpen) {
        state.briefingOpen = true;
      }
      sound.playSuccess();
      renderBoard();
    }
  });

  dom.briefingCard.addEventListener('click', (e) => {
    if (e.target.closest('#btn-briefing-go')) {
      state.briefingOpen = false;
      sound.playSelect();
      renderBoard();
      startLevelRuntime();
    }
  });

  dom.btnSound.addEventListener('click', () => {
    sound.toggle();
    renderHUD();
  });

  dom.handTray.addEventListener('click', (e) => {
    const cardBtn = e.target.closest('[data-card-index]');
    if (!cardBtn || state.busy || state.replayState || isBlockingModalOpen()) return;
    const idx = Number(cardBtn.dataset.cardIndex);
    const lvl = currentLevel();
    const step = currentStep();

    if (lvl.kind === 'tribute' && (step.mode === 'pay' || step.mode === 'return')) {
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

  dom.centerContent.addEventListener('click', (e) => {
    const antiBtn = e.target.closest('[data-action="anti-tribute"]');
    if (antiBtn) {
      handlePlayAction('anti-tribute');
      return;
    }

    const memBtn = e.target.closest('[data-mem-q]');
    if (memBtn && !state.busy && !isBlockingModalOpen()) {
      const lvl = currentLevel();
      const qId = memBtn.dataset.memQ;
      const optIdx = Number(memBtn.dataset.memOpt);
      const q = lvl.questions.find((x) => x.id === qId);
      if (!q) return;
      state.memAnswers[qId] = optIdx;
      if (optIdx === q.answerIndex) {
        sound.playSuccess();
        state.promptOverride = { text: '数准啦！继续选另一题', tone: 'good' };
      } else {
        state.levelMistakes += 1;
        sound.playError();
        state.promptOverride = { text: '差一点！点「重放 3 轮」再看一眼大牌', tone: 'error' };
      }
      renderBoard();

      const allRight = lvl.questions.every((item) => state.memAnswers[item.id] === item.answerIndex);
      if (allRight) {
        state.busy = true;
        state.promptOverride = { text: '两题全中！重点记大牌轻松拿捏！', tone: 'good' };
        renderBoard();
        after(620, () => {
          state.busy = false;
          openClearModal();
        });
      }
    }
  });

  dom.actionBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;

    if (action === 'play') handlePlayAction('play');
    else if (action === 'pass') handlePlayAction('pass');
    else if (action === 'retry-step') handlePlayAction('retry-step');
    else if (action === 'anti-tribute') handlePlayAction('anti-tribute');
    else if (action === 'group-merge') handlePlayAction('group-merge');
    else if (action === 'auto-pick-group') handlePlayAction('auto-pick-group');
    else if (action === 'clear') {
      state.selected.clear();
      state.promptOverride = null;
      sound.playDeselect();
      renderBoard();
    } else if (action === 'rescue') {
      activateRescue();
    } else if (action === 'mem-skip') {
      clearTimers();
      state.memPhase = 'quiz';
      sound.playSelect();
      renderBoard();
    } else if (action === 'mem-replay') {
      startMemoryPlayback();
    }
  });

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
      loadLevel(state.levelIdx + 1, { showBriefing: true });
    } else if (act === 'replay-level') {
      sound.playSelect();
      loadLevel(state.levelIdx, { showBriefing: false });
    } else if (act === 'replay-all') {
      sound.playSelect();
      loadLevel(0, { showBriefing: true });
    } else if (act === 'open-sandbox') {
      state.clearModalOpen = false;
      dom.clearOverlay.hidden = true;
      drawers.openDrawer('sandbox');
    }
  });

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
      if (state.welcomeOpen) {
        e.preventDefault();
        dom.welcomeCard.querySelector('#btn-welcome-start')?.click();
        return;
      }
      if (state.briefingOpen) {
        e.preventDefault();
        dom.briefingCard.querySelector('#btn-briefing-go')?.click();
        return;
      }
      if (state.replayState) {
        e.preventDefault();
        handlePlayAction('retry-step');
        return;
      }
      if (state.clearModalOpen) {
        e.preventDefault();
        dom.clearCard.querySelector('[data-modal-action="next-level"]')?.click();
        return;
      }
      if (e.key === 'Enter' && state.selected.size > 0 && !state.busy) {
        e.preventDefault();
        const lvl = currentLevel();
        handlePlayAction(lvl.kind === 'group' ? 'group-merge' : 'play');
      }
    }
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderBoard(), 80);
  });

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(max-width: 720px)');
    const onMqChange = () => renderBoard();
    if (mq.addEventListener) mq.addEventListener('change', onMqChange);
    else if (mq.addListener) mq.addListener(onMqChange);
  }

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => {
      if (pointerState.idx >= 0 && pointerState.label) {
        positionHandPointer(pointerState.idx, pointerState.label);
      }
    });
    ro.observe(dom.handTray);
  }
}

function bootstrap() {
  const drawers = initDrawers();
  bindEvents(drawers);
  loadLevel(state.levelIdx, { showBriefing: !state.welcomeOpen });
}

bootstrap();
