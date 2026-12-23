import {
  RANKS,
  SUITS,
  SUIT_INFO,
  parseCards,
  evaluateHand,
  canBeat,
  compareMatchup,
  calculateUpgrade,
  resolveTribute,
  getLegalReturnCards,
  formatCard,
  formatCardCode,
  isWild,
} from './engine.js';
import { renderCardHTML, renderCardRowHTML } from './cards.js';
import {
  HERO_TEASER_MODES,
  TEAM_OUTCOMES,
  WILD_DEMOS,
  BOMB_PYRAMID,
  MINI_LOOP_TURNS,
  HAND_CATALOG,
  SANDBOX_PRESETS,
  PITFALL_CARDS,
  TRIBUTE_SCENARIOS,
  HAND_STRUCTURING_DEMO,
  STRATEGY_DRILLS,
  MEMORY_TRAINER_DATA,
  ARENA_LEVELS,
  VARIANT_DIFFS,
} from './data.js';

const STORAGE_KEY = 'guandan_guide_progress_v1';

const ALL_MILESTONES = [
  'stage1_team',
  'stage1_wild',
  'stage1_miniloop',
  'stage2_sandbox',
  'stage2_ladder',
  'stage2_tribute',
  'stage3_structure',
  'stage3_role',
  'stage3_position',
  'stage3_memory',
  'stage3_tribute',
  ...ARENA_LEVELS.map((l) => l.id),
];

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((k) => ALL_MILESTONES.includes(k)));
  } catch {
    return new Set();
  }
}

function saveProgress(set) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // 无痕或禁用存储时静默降级
  }
}

const progress = loadProgress();

function markMilestone(id) {
  if (!ALL_MILESTONES.includes(id)) return;
  if (!progress.has(id)) {
    progress.add(id);
    saveProgress(progress);
    updateProgressUI();
  }
}

function updateProgressUI() {
  const doneCount = progress.size;
  const total = ALL_MILESTONES.length;
  const pct = Math.round((doneCount / total) * 100);

  const textEl = document.getElementById('global-progress-text');
  const fillEl = document.getElementById('global-progress-fill');
  if (textEl) textEl.textContent = `已掌握 ${doneCount} / ${total}`;
  if (fillEl) fillEl.style.width = `${pct}%`;

  const stageChecks = [
    { el: 'status-stage-1', ids: ['stage1_team', 'stage1_wild', 'stage1_miniloop'], prefix: '已完成' },
    { el: 'status-stage-2', ids: ['stage2_sandbox', 'stage2_ladder', 'stage2_tribute'], prefix: '已完成' },
    { el: 'status-stage-3', ids: ['stage3_structure', 'stage3_role', 'stage3_position', 'stage3_memory', 'stage3_tribute'], prefix: '已完成' },
    { el: 'status-stage-4', ids: ARENA_LEVELS.map((l) => l.id), prefix: '已通关' },
  ];

  for (const s of stageChecks) {
    const el = document.getElementById(s.el);
    if (!el) continue;
    const hit = s.ids.filter((k) => progress.has(k)).length;
    el.textContent = hit === s.ids.length ? `${s.prefix} ${hit} / ${s.ids.length}` : `${hit === 0 ? '待完成' : s.prefix} ${hit} / ${s.ids.length}`;
    el.classList.toggle('is-done', hit === s.ids.length);
  }

  updateArenaSidebarProgress();
}

/* ========== 首屏 Hero 即时牌桌体验 ========== */
function initHeroTeaser() {
  let activeId = HERO_TEASER_MODES[0].id;
  const cardsEl = document.getElementById('hero-teaser-cards');
  const captionEl = document.getElementById('hero-teaser-caption');
  const levelEl = document.getElementById('hero-teaser-level');
  const controlsEl = document.getElementById('hero-teaser-controls');

  function render() {
    const mode = HERO_TEASER_MODES.find((m) => m.id === activeId) || HERO_TEASER_MODES[0];
    levelEl.textContent = `当前打 ${mode.level} · ♥${mode.level} 为逢人配`;
    cardsEl.innerHTML = renderCardRowHTML(mode.cards, {
      level: mode.level,
      size: 'md',
      morphMap: mode.morphMap,
    });
    captionEl.textContent = mode.caption;
    controlsEl.innerHTML = HERO_TEASER_MODES.map(
      (m) => `<button type="button" class="btn btn-sm ${m.id === activeId ? 'btn-table-primary' : 'btn-table'}" data-hero-mode="${m.id}">${m.label}</button>`,
    ).join('');
  }

  controlsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-hero-mode]');
    if (!btn) return;
    activeId = btn.dataset.heroMode;
    render();
  });

  render();
}

/* ========== 第一关 1.1：团队接力赛 ========== */
function initTeamOutcomeWidget() {
  let activeKey = 'double';
  const tabsEl = document.getElementById('team-outcome-tabs');
  const diagramEl = document.getElementById('team-table-diagram');
  const explainEl = document.getElementById('team-outcome-explain');

  const keys = ['double', 'single', 'hold'];

  function render() {
    const data = TEAM_OUTCOMES[activeKey];
    tabsEl.innerHTML = keys
      .map(
        (k) => `<button type="button" role="tab" aria-selected="${k === activeKey}" class="seg-btn${k === activeKey ? ' is-active' : ''}" data-outcome="${k}">${TEAM_OUTCOMES[k].label}</button>`,
      )
      .join('');

    const seatOrder = [
      { pos: 'top', cls: 'seat-top' },
      { pos: 'left', cls: 'seat-left' },
      { pos: 'right', cls: 'seat-right' },
      { pos: 'bottom', cls: 'seat-bottom' },
    ];

    diagramEl.innerHTML = `
      ${seatOrder
        .map(({ pos, cls }) => {
          const s = data.seats[pos];
          return `<div class="seat-node ${cls}${s.ally ? ' is-ally' : ''}">
            <span class="seat-role">${s.role}</span>
            <span class="seat-medal ${s.medalClass}">${s.medal}</span>
          </div>`;
        })
        .join('')}
      <div class="seat-center-badge tabular">
        <span class="seat-center-delta">${data.deltaText}</span>
        <span class="seat-center-name">${data.badgeName}</span>
      </div>
    `;

    explainEl.textContent = data.explanation;
  }

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-outcome]');
    if (!btn) return;
    activeKey = btn.dataset.outcome;
    markMilestone('stage1_team');
    render();
  });

  render();
}

/* ========== 第一关 1.2：级牌动态排位 & 逢人配变身 ========== */
function initLevelAndWildWidget() {
  let currentLevel = '5';
  let activeDemo = 'sf';

  const pickerEl = document.getElementById('stage1-level-picker');
  const stripEl = document.getElementById('stage1-rank-strip');
  const demoTabsEl = document.getElementById('wild-demo-tabs');
  const demoStageEl = document.getElementById('wild-demo-stage');
  const demoNoteEl = document.getElementById('wild-demo-note');

  function renderLevel() {
    pickerEl.innerHTML = RANKS.map(
      (r) => `<button type="button" class="level-btn${r === currentLevel ? ' is-active' : ''}" data-lv="${r}">打${r}</button>`,
    ).join('');

    const others = [...RANKS].filter((r) => r !== currentLevel).reverse();
    const ordered = [
      { label: '大王', sub: '2张', cls: 'is-joker' },
      { label: '小王', sub: '2张', cls: 'is-joker' },
      { label: `级${currentLevel}`, sub: '♥配×2', cls: 'is-level' },
      ...others.map((r) => ({ label: r, sub: '', cls: '' })),
    ];

    stripEl.innerHTML = ordered
      .map(
        (item) => `<span class="rank-chip ${item.cls}"><span>${item.label}</span>${item.sub ? `<span class="rank-chip-sub">${item.sub}</span>` : ''}</span>`,
      )
      .join('');
  }

  function renderWildDemo() {
    const demo = WILD_DEMOS[activeDemo];
    const wildCode = `H${currentLevel}`;
    const afterCards = demo.afterCards.map((c) => (c === 'H5' ? wildCode : c));

    demoTabsEl.innerHTML = Object.entries(WILD_DEMOS)
      .map(
        ([k, d]) => `<button type="button" role="tab" aria-selected="${k === activeDemo}" class="seg-btn${k === activeDemo ? ' is-active' : ''}" data-wild-demo="${k}">${d.label}</button>`,
      )
      .join('');

    demoStageEl.innerHTML = `
      <div>
        <div style="font-size: 12px; color: var(--ink-muted); margin-bottom: 6px;">加入 ♥${currentLevel} 逢人配后直接成型：</div>
        ${renderCardRowHTML(afterCards, { level: currentLevel, size: 'sm', morphMap: demo.morphMap })}
      </div>
      <span class="tag tag-gold">♥${currentLevel} 可百搭除大小王外任意牌</span>
    `;
    demoNoteEl.textContent = demo.note.replace(/红桃 5/g, `红桃 ${currentLevel}`);
  }

  pickerEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lv]');
    if (!btn) return;
    currentLevel = btn.dataset.lv;
    markMilestone('stage1_wild');
    renderLevel();
    renderWildDemo();
  });

  demoTabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-wild-demo]');
    if (!btn) return;
    activeDemo = btn.dataset.wildDemo;
    markMilestone('stage1_wild');
    renderWildDemo();
  });

  renderLevel();
  renderWildDemo();
}

/* ========== 第一关 1.3：炸弹金字塔 ========== */
function initBombPyramid() {
  let activeId = 'sf';
  const gridEl = document.getElementById('bomb-pyramid');
  const detailEl = document.getElementById('bomb-pyramid-detail');

  function render() {
    gridEl.innerHTML = BOMB_PYRAMID.map(
      (item) => `<button type="button" class="pyramid-step${item.id === activeId ? ' is-active' : ''}" data-pyr="${item.id}">
        <span class="pyramid-rank-num">${item.rankNum}</span>
        <span class="pyramid-name">${item.name}</span>
        <span class="pyramid-hint">${item.hint}</span>
      </button>`,
    ).join('');

    const cur = BOMB_PYRAMID.find((x) => x.id === activeId) || BOMB_PYRAMID[0];
    detailEl.innerHTML = `
      <div style="max-width: 520px;">
        <div style="font-weight: 600; font-size: 16px; margin-bottom: 6px;">${cur.name}（${cur.hint}）</div>
        <p style="font-size: 14px; color: var(--ink-secondary);">${cur.desc}</p>
      </div>
      ${renderCardRowHTML(cur.cards, { level: cur.level, size: 'sm' })}
    `;
  }

  gridEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pyr]');
    if (!btn) return;
    activeId = btn.dataset.pyr;
    render();
  });

  render();
}

/* ========== 第一关 1.4：三手微型实战闭环 ========== */
function initMiniLoop() {
  let turnIdx = 0;
  let selected = new Set();
  let completed = false;
  let feedbackMsg = '';
  let feedbackTone = '';

  const stepsEl = document.getElementById('mini-turn-steps');
  const partnerEl = document.getElementById('mini-partner-box');
  const centerEl = document.getElementById('mini-center-play');
  const handEl = document.getElementById('mini-hand-cards');
  const feedbackEl = document.getElementById('mini-feedback');
  const clearBtn = document.getElementById('mini-clear-btn');
  const playBtn = document.getElementById('mini-play-btn');
  const restartBtn = document.getElementById('mini-restart-btn');

  function render() {
    const turn = MINI_LOOP_TURNS[Math.min(turnIdx, MINI_LOOP_TURNS.length - 1)];

    stepsEl.innerHTML = MINI_LOOP_TURNS.map((t, i) => {
      const cls = completed || i < turnIdx ? 'is-done' : i === turnIdx ? 'is-current' : '';
      return `<span class="mini-turn-chip ${cls}">${i + 1}. ${t.title.split(' · ')[1]}</span>`;
    }).join('');

    partnerEl.innerHTML = completed
      ? `<span style="font-weight: 600; color: #f6d57a;">对家（头游）已跑完！你接风甩牌锁定二游 → 双下连升 3 级（打 5 → 打 8）</span>`
      : `<span><strong>对家（队友）</strong> · 剩 <strong class="tabular" style="color: #f6d57a;">${turn.partnerCards}</strong> 张</span><span style="color: var(--table-text-muted);">${turn.partnerNote}</span>`;

    if (completed) {
      centerEl.innerHTML = `
        <span class="tag tag-gold">双下大胜 · +3 级</span>
        <div style="font-size: 16px; font-weight: 600; color: #ffffff;">恭喜打通第一局完整闭环！</div>
        <div style="font-size: 13.5px; color: var(--table-text-muted);">你已经亲手完成同型管牌、逢人配同花顺掀桌与送对家双下。继续进入第二关解锁全部 11 种牌型与规则实验室。</div>
      `;
      handEl.innerHTML = `<div style="font-size: 14px; color: #c7ecd9;">手牌已全部出完。点击「重打本局」可随时再体验一遍。</div>`;
      playBtn.disabled = true;
      clearBtn.disabled = true;
    } else {
      centerEl.innerHTML = `
        <span class="table-prompt-label">${turn.leftPlayLabel}</span>
        ${turn.targetCards ? renderCardRowHTML(turn.targetCards, { level: turn.level, size: 'sm' }) : '<span class="tag tag-gold">自由出牌权</span>'}
        <div style="font-size: 13.5px; color: #f4f1e7; max-width: 560px;">${turn.prompt}</div>
      `;

      handEl.innerHTML = renderCardRowHTML(turn.hand, {
        level: turn.level,
        size: 'md',
        interactive: true,
        selectedIndices: selected,
      });
      playBtn.disabled = selected.size === 0;
      clearBtn.disabled = selected.size === 0;
    }

    feedbackEl.className = `hand-feedback-dark${feedbackTone ? ` is-${feedbackTone}` : ''}`;
    feedbackEl.textContent = feedbackMsg || '点击下方手牌选中要打出的牌，然后点击「打出选中牌」。';
  }

  handEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-card-index]');
    if (!btn || completed) return;
    const idx = Number(btn.dataset.cardIndex);
    if (selected.has(idx)) selected.delete(idx);
    else selected.add(idx);
    render();
  });

  clearBtn.addEventListener('click', () => {
    selected.clear();
    render();
  });

  playBtn.addEventListener('click', () => {
    if (completed || selected.size === 0) return;
    const turn = MINI_LOOP_TURNS[turnIdx];
    const pickedCodes = [...selected].sort((a, b) => a - b).map((i) => turn.hand[i]);
    const pickedCards = parseCards(pickedCodes);

    const engineRes = turn.targetCards
      ? canBeat(pickedCards, turn.targetCards, turn.level)
      : evaluateHand(pickedCards, turn.level);

    const verdict = turn.validate(pickedCards, engineRes);
    if (verdict.ok) {
      feedbackMsg = verdict.msg;
      feedbackTone = 'good';
      selected.clear();
      if (turnIdx === MINI_LOOP_TURNS.length - 1) {
        completed = true;
        markMilestone('stage1_miniloop');
      } else {
        turnIdx += 1;
      }
    } else {
      feedbackMsg = verdict.msg;
      feedbackTone = 'warn';
    }
    render();
  });

  restartBtn.addEventListener('click', () => {
    turnIdx = 0;
    selected.clear();
    completed = false;
    feedbackMsg = '';
    feedbackTone = '';
    render();
  });

  render();
}

/* ========== 第二关 2.1：十一种合法牌型图鉴 ========== */
function initHandCatalog() {
  let filter = 'all';
  const tabsEl = document.getElementById('catalog-filter-tabs');
  const gridEl = document.getElementById('hand-catalog-grid');

  function render() {
    const items = filter === 'all' ? HAND_CATALOG : HAND_CATALOG.filter((h) => h.category === filter);
    gridEl.innerHTML = items
      .map(
        (h) => `<div class="catalog-card">
          <div>
            <div class="catalog-card-top">
              <span class="catalog-name">${h.name}</span>
              <span class="tag ${h.category === 'bomb' ? 'tag-gold' : 'tag-neutral'}">${h.countTag}</span>
            </div>
            <p class="catalog-note" style="margin-top: 6px;">${h.rule}</p>
          </div>
          ${renderCardRowHTML(h.cards, { level: h.level, size: 'xs' })}
        </div>`,
      )
      .join('');
  }

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    filter = btn.dataset.filter;
    tabsEl.querySelectorAll('.seg-btn').forEach((el) => el.classList.toggle('is-active', el.dataset.filter === filter));
    render();
  });

  render();
}

/* ========== 第二关 2.2：自由比大小与配牌规则沙盒 ========== */
function initRuleSandbox() {
  let level = '5';
  let activePreset = SANDBOX_PRESETS[0].id;
  let editingSide = 'left';
  const hands = {
    left: [...SANDBOX_PRESETS[0].left],
    right: [...SANDBOX_PRESETS[0].right],
  };

  const levelSelect = document.getElementById('sandbox-level-select');
  const presetsEl = document.getElementById('sandbox-presets');
  const bayLeft = document.getElementById('sandbox-bay-left');
  const bayRight = document.getElementById('sandbox-bay-right');
  const cardsLeftEl = document.getElementById('sandbox-cards-left');
  const cardsRightEl = document.getElementById('sandbox-cards-right');
  const verdictLeftEl = document.getElementById('sandbox-verdict-left');
  const verdictRightEl = document.getElementById('sandbox-verdict-right');
  const resultBannerEl = document.getElementById('sandbox-result-banner');
  const deckTargetLabel = document.getElementById('deck-picker-target-label');
  const deckGridEl = document.getElementById('sandbox-deck-grid');

  levelSelect.innerHTML = RANKS.map((r) => `<option value="${r}"${r === level ? ' selected' : ''}>打 ${r}（♥${r} 逢人配）</option>`).join('');

  function countCardInSide(side, code) {
    return hands[side].filter((c) => c === code).length;
  }

  function formatVerdict(evalRes) {
    if (evalRes.cards.length === 0) return '尚未选牌，请从下方牌堆点选扑克牌。';
    if (!evalRes.valid) return `<span style="color: var(--vermilion); font-weight: 600;">不合法：</span>${evalRes.reason}`;
    const b = evalRes.best;
    const altNote =
      evalRes.interpretations.length > 1
        ? `（另有合法解释：${evalRes.interpretations
            .slice(1, 3)
            .map((i) => i.label)
            .join(' / ')}）`
        : '';
    return `<strong style="color: var(--jade);">${b.label}</strong>${b.detail ? ` · ${b.detail}` : ''}${altNote}`;
  }

  function renderDeck() {
    const suitRows = SUITS.map((s) => {
      const info = SUIT_INFO[s];
      const isRed = info.color === 'red';
      const btns = RANKS.map((r) => {
        const code = `${s}${r}`;
        const used = countCardInSide(editingSide, code);
        const wild = s === 'H' && r === level;
        const disabled = used >= 2 || hands[editingSide].length >= 10;
        return `<button type="button" class="deck-pick-btn${isRed ? ' is-red' : ''}${wild ? ' is-wild' : ''}" data-pick-card="${code}" ${disabled ? 'disabled' : ''} title="点击加入${editingSide === 'left' ? '左' : '右'}手牌组">${r}${wild ? '配' : ''}</button>`;
      }).join('');
      return `<div class="deck-suit-row"><span class="deck-suit-label${isRed ? ' is-red' : ''}">${info.symbol}${info.name[0]}</span>${btns}</div>`;
    }).join('');

    const jokerBtns = ['J1', 'J2']
      .map((code) => {
        const used = countCardInSide(editingSide, code);
        const disabled = used >= 2 || hands[editingSide].length >= 10;
        return `<button type="button" class="deck-pick-btn${code === 'J2' ? ' is-red' : ''}" data-pick-card="${code}" ${disabled ? 'disabled' : ''}>${code === 'J2' ? '大王' : '小王'}</button>`;
      })
      .join('');

    deckGridEl.innerHTML = `${suitRows}<div class="deck-suit-row"><span class="deck-suit-label">王牌</span>${jokerBtns}</div>`;
  }

  function render() {
    presetsEl.innerHTML = SANDBOX_PRESETS.map(
      (p) => `<button type="button" class="preset-btn${p.id === activePreset ? ' is-active' : ''}" data-preset="${p.id}">${p.label}</button>`,
    ).join('');

    bayLeft.classList.toggle('is-editing', editingSide === 'left');
    bayRight.classList.toggle('is-editing', editingSide === 'right');
    deckTargetLabel.textContent = `点击下方牌面添加到「${editingSide === 'left' ? '左手牌组' : '右手牌组'}」（点击牌组内任意扑克牌即可移出；单组上限 10 张）`;

    const cmp = compareMatchup(hands.left, hands.right, level);
    bayLeft.classList.toggle('is-winner', cmp.winner === 'left');
    bayRight.classList.toggle('is-winner', cmp.winner === 'right');

    cardsLeftEl.innerHTML = hands.left.length
      ? renderCardRowHTML(hands.left, { level, size: 'sm', interactive: true })
      : '<span style="font-size: 13px; color: var(--ink-muted);">空牌组</span>';
    cardsRightEl.innerHTML = hands.right.length
      ? renderCardRowHTML(hands.right, { level, size: 'sm', interactive: true })
      : '<span style="font-size: 13px; color: var(--ink-muted);">空牌组</span>';

    verdictLeftEl.innerHTML = formatVerdict(cmp.leftEval);
    verdictRightEl.innerHTML = formatVerdict(cmp.rightEval);

    resultBannerEl.className = `feedback-box ${
      cmp.winner === 'left' || cmp.winner === 'right'
        ? 'is-success'
        : cmp.winner === 'invalid'
          ? 'is-error'
          : 'is-gold'
    }`;
    resultBannerEl.textContent = cmp.summary;

    renderDeck();
  }

  levelSelect.addEventListener('change', () => {
    level = levelSelect.value;
    activePreset = '';
    markMilestone('stage2_sandbox');
    render();
  });

  presetsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset]');
    if (!btn) return;
    const p = SANDBOX_PRESETS.find((x) => x.id === btn.dataset.preset);
    if (!p) return;
    activePreset = p.id;
    level = p.level;
    levelSelect.value = level;
    hands.left = [...p.left];
    hands.right = [...p.right];
    markMilestone('stage2_sandbox');
    render();
  });

  document.querySelectorAll('[data-edit-side]').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingSide = btn.dataset.editSide;
      render();
    });
  });

  document.querySelectorAll('[data-clear-side]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const side = btn.dataset.clearSide;
      hands[side] = [];
      activePreset = '';
      editingSide = side;
      markMilestone('stage2_sandbox');
      render();
    });
  });

  cardsLeftEl.addEventListener('click', (e) => {
    const cardBtn = e.target.closest('[data-card-index]');
    if (!cardBtn) return;
    hands.left.splice(Number(cardBtn.dataset.cardIndex), 1);
    activePreset = '';
    editingSide = 'left';
    markMilestone('stage2_sandbox');
    render();
  });

  cardsRightEl.addEventListener('click', (e) => {
    const cardBtn = e.target.closest('[data-card-index]');
    if (!cardBtn) return;
    hands.right.splice(Number(cardBtn.dataset.cardIndex), 1);
    activePreset = '';
    editingSide = 'right';
    markMilestone('stage2_sandbox');
    render();
  });

  deckGridEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-card]');
    if (!btn || btn.disabled) return;
    hands[editingSide].push(btn.dataset.pickCard);
    activePreset = '';
    markMilestone('stage2_sandbox');
    render();
  });

  render();
}

/* ========== 第二关 2.3：六大踩坑对比卡 ========== */
function initPitfallCards() {
  const gridEl = document.getElementById('pitfalls-grid');
  gridEl.innerHTML = PITFALL_CARDS.map(
    (p) => `<div class="pitfall-card">
      <div class="pitfall-title">${p.title}</div>
      <p class="pitfall-desc">${p.desc}</p>
      <div class="pitfall-compare">
        <div class="pitfall-side is-ok">
          <span class="pitfall-side-label">✓ ${p.okLabel}</span>
          ${renderCardRowHTML(p.okCards, { level: p.level, size: 'xs' })}
        </div>
        <div class="pitfall-side is-bad">
          <span class="pitfall-side-label">✗ ${p.badLabel}</span>
          ${renderCardRowHTML(p.badCards, { level: p.level, size: 'xs' })}
        </div>
      </div>
    </div>`,
  ).join('');
}

/* ========== 第二关 2.4：升级轨道与过 A 模拟器 ========== */
function initLevelLadder() {
  let currentLevel = '2';
  let failACount = 0;
  let hasWon = false;
  let message = '当前停留在起始级别「打 2」。点击上方按钮模拟双下、单下、保级，或直接跳到「打 A 局」检验三次不过回打 2 的铁律。';
  let tone = '';

  const trackEl = document.getElementById('ladder-track');
  const feedbackEl = document.getElementById('ladder-feedback');

  function render() {
    const curIdx = RANKS.indexOf(currentLevel);
    const nodes = [
      ...RANKS.map((r, i) => {
        let cls = '';
        if (hasWon || i < curIdx) cls = 'is-passed';
        else if (i === curIdx) cls = 'is-current';
        const sub = r === 'A' && failACount > 0 ? `${failACount}/3` : '';
        return `<div class="ladder-node ${cls}"><span>${r}</span>${sub ? `<span style="font-size: 10px;">${sub}</span>` : ''}</div>`;
      }),
      `<div class="ladder-node${hasWon ? ' is-win' : ''}"><span>通关</span></div>`,
    ];
    trackEl.innerHTML = nodes.join('');
    feedbackEl.className = `feedback-box${tone ? ` is-${tone}` : ''}`;
    feedbackEl.textContent = message;
  }

  document.querySelectorAll('[data-ladder-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (hasWon) {
        currentLevel = '2';
        failACount = 0;
        hasWon = false;
      }
      const partnerRank = Number(btn.dataset.ladderAction);
      const res = calculateUpgrade({ currentLevel, partnerRank, failACount });
      currentLevel = res.nextLevel;
      failACount = res.nextFailACount;
      hasWon = res.passedA;
      message = res.summary;
      tone = res.passedA ? 'success' : res.resetTo2 ? 'error' : res.outcome.includes('不过') ? 'gold' : '';
      markMilestone('stage2_ladder');
      render();
    });
  });

  document.getElementById('ladder-jump-a').addEventListener('click', () => {
    currentLevel = 'A';
    failACount = 0;
    hasWon = false;
    message = '已直接进入「打 A 决胜局」！试试连点三次「模拟保级 (+1)」触发三次不过回打 2，或点击双下 / 单下成功过 A。';
    tone = 'gold';
    markMilestone('stage2_ladder');
    render();
  });

  document.getElementById('ladder-reset').addEventListener('click', () => {
    currentLevel = '2';
    failACount = 0;
    hasWon = false;
    message = '已重置回起始级别「打 2」。';
    tone = '';
    render();
  });

  render();
}

/* ========== 第二关 2.5：进贡 / 还贡 / 抗贡交互桌台 ========== */
function initTributeSimulator() {
  let activeKey = 'double_down';
  let chosenReturnCode = null;

  const tabsEl = document.getElementById('tribute-mode-tabs');
  const stageEl = document.getElementById('tribute-stage');

  function render() {
    const sc = TRIBUTE_SCENARIOS[activeKey];
    const resolved = resolveTribute({ mode: sc.mode, level: sc.level, losers: sc.losers });
    const winner0 = sc.winners[0];
    const legalReturns = getLegalReturnCards(winner0.hand, sc.level).map(formatCardCode);

    tabsEl.classList.add('is-on-felt');
    tabsEl.innerHTML = Object.values(TRIBUTE_SCENARIOS)
      .map(
        (s) => `<button type="button" class="seg-btn${s.key === activeKey ? ' is-active' : ''}" data-tribute-mode="${s.key}">${s.label}</button>`,
      )
      .join('');

    const losersHTML = sc.losers
      .map((l) => {
        const transfer = resolved.transfers.find((t) => t.from === l.player);
        const tributeCode = transfer ? formatCardCode(transfer.card) : null;
        return `<div class="tribute-box">
          <div class="tribute-box-head">
            <span>${l.player}</span>
            <span class="tag ${resolved.antiTribute ? 'tag-gold' : 'tag-red'}">${
              resolved.antiTribute ? '持大王抗贡' : `须进贡 ${formatCard(transfer.card)} → ${transfer.to}`
            }</span>
          </div>
          ${renderCardRowHTML(l.hand, {
            level: sc.level,
            size: 'xs',
            selectedIndices: tributeCode ? new Set([l.hand.indexOf(tributeCode)]) : new Set(),
          })}
        </div>`;
      })
      .join('');

    const returnFeedback = resolved.antiTribute
      ? '抗贡成立，无需进贡与还贡。'
      : chosenReturnCode
        ? legalReturns.includes(chosenReturnCode)
          ? `还贡合规！头游把 ${formatCard(parseCards([chosenReturnCode])[0])} 回还给进贡方（符合 ≤10 且非级牌），随后由「${resolved.firstLead}」率先出牌。`
          : `不合规！还贡牌必须点数 ≤10 且不能是级牌 ${sc.level}（当前选中的牌不可还贡，请改点 ≤10 的非级牌）。`
        : `点击下方「${winner0.player}」手牌中任意一张牌测试是否可以作为还贡牌：`;

    stageEl.innerHTML = `
      <div class="tribute-grid">${losersHTML}</div>
      ${
        resolved.antiTribute
          ? ''
          : `<div class="tribute-box" style="margin-bottom: 14px;">
              <div class="tribute-box-head">
                <span>${winner0.player} 选一张还贡牌（点牌检验合规性）</span>
                <span class="tag tag-gold">本局先出权：${resolved.firstLead}</span>
              </div>
              <div id="tribute-winner-hand">${renderCardRowHTML(winner0.hand, {
                level: sc.level,
                size: 'sm',
                interactive: true,
                selectedIndices: chosenReturnCode ? new Set([winner0.hand.indexOf(chosenReturnCode)]) : new Set(),
              })}</div>
            </div>`
      }
      <div class="hand-feedback-dark ${
        resolved.antiTribute ? 'is-good' : chosenReturnCode ? (legalReturns.includes(chosenReturnCode) ? 'is-good' : 'is-warn') : ''
      }">
        <div style="font-weight: 600; margin-bottom: 4px;">${resolved.summary}</div>
        <div style="font-size: 13px; color: var(--table-text-muted);">${returnFeedback}</div>
        <div style="font-size: 13px; color: #f3dca4; margin-top: 6px;">${sc.tip}</div>
      </div>
    `;

    const winnerHandEl = document.getElementById('tribute-winner-hand');
    if (winnerHandEl) {
      winnerHandEl.addEventListener('click', (e) => {
        const cardBtn = e.target.closest('[data-card-index]');
        if (!cardBtn) return;
        chosenReturnCode = winner0.hand[Number(cardBtn.dataset.cardIndex)];
        markMilestone('stage2_tribute');
        render();
      });
    }
  }

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tribute-mode]');
    if (!btn) return;
    activeKey = btn.dataset.tributeMode;
    chosenReturnCode = null;
    markMilestone('stage2_tribute');
    render();
  });

  render();
}

/* ========== 第三关 3.1：理牌对比器 ========== */
function initHandStructuringDemo() {
  let view = 'rookie';
  const toggleEl = document.getElementById('structuring-toggle');
  const boardEl = document.getElementById('structuring-board');
  const summaryEl = document.getElementById('structuring-summary');

  function render() {
    const data = HAND_STRUCTURING_DEMO[view];
    toggleEl.querySelectorAll('.seg-btn').forEach((btn) => {
      const active = btn.dataset.view === view;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    boardEl.innerHTML = data.groups
      .map(
        (g) => `<div class="hand-group-cluster">
          <span class="hand-group-label">${g.label}</span>
          ${renderCardRowHTML(g.cards, { level: HAND_STRUCTURING_DEMO.level, size: 'xs', morphMap: g.morphMap || {} })}
        </div>`,
      )
      .join('');

    summaryEl.textContent = `当前共拆成 ${data.count} 手：${data.summary}`;
  }

  toggleEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-view]');
    if (!btn) return;
    view = btn.dataset.view;
    if (view === 'pro') markMilestone('stage3_structure');
    render();
  });

  render();
}

/* ========== 第三关通用微型决策练习 ========== */
function initMicroDrill(containerId, drill, milestoneId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  let picked = null;

  function render() {
    el.innerHTML = `
      <div class="micro-drill-q">如果你在这桌怎么打？ ${drill.question}</div>
      <div class="drill-options">
        ${drill.options
          .map((opt, idx) => {
            let cls = '';
            if (picked !== null) {
              if (opt.correct) cls = 'is-correct';
              else if (picked === idx) cls = 'is-wrong';
            }
            return `<button type="button" class="drill-opt-btn ${cls}" data-opt="${idx}">${opt.text}</button>`;
          })
          .join('')}
      </div>
      ${picked !== null ? `<div class="drill-explain"><strong>${drill.options[picked].correct ? '判断精准：' : '复盘提示：'}</strong>${drill.explain}</div>` : ''}
    `;
  }

  el.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-opt]');
    if (!btn) return;
    picked = Number(btn.dataset.opt);
    if (drill.options[picked].correct) {
      markMilestone(milestoneId);
    }
    render();
  });

  render();
}

/* ========== 第三关 3.4：互动记牌小训练器 ========== */
function initMemoryTrainer() {
  let phase = 'idle'; // idle | replay | quiz | done
  let visibleRounds = 0;
  let showPeek = false;
  let answers = {};
  let timer = null;

  const startBtn = document.getElementById('memory-start-btn');
  const peekBtn = document.getElementById('memory-toggle-log-btn');
  const stageEl = document.getElementById('memory-trainer-stage');

  function clearTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function render() {
    peekBtn.disabled = phase !== 'quiz' && phase !== 'done';
    peekBtn.textContent = showPeek ? '收起回放' : '核对回放';

    if (phase === 'idle') {
      stageEl.innerHTML = `
        <div style="font-size: 14px; color: var(--table-text-muted);">
          本局当前 <strong style="color: #f4cc6c;">打 6</strong>（共 2 张大王、2 张小王、2 张红桃 6 逢人配、6 张普通 6）。点击「开始四轮出牌回放」，用 4-2-2 法默记关键大牌后立即作答！
        </div>
      `;
      return;
    }

    const logHTML = `<div class="memory-log-grid">
      ${MEMORY_TRAINER_DATA.rounds
        .slice(0, phase === 'replay' ? visibleRounds : MEMORY_TRAINER_DATA.rounds.length)
        .map(
          (r) => `<div class="memory-round-item">
            <div style="font-size: 12px; color: #f3dca4; margin-bottom: 6px;">第 ${r.round} 轮 · ${r.actor}</div>
            <div style="font-size: 13px; margin-bottom: 8px;">${r.desc}</div>
            ${renderCardRowHTML(r.cards, { level: MEMORY_TRAINER_DATA.level, size: 'xs' })}
          </div>`,
        )
        .join('')}
    </div>`;

    if (phase === 'replay') {
      stageEl.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px;">
          <span style="font-size: 14px; font-weight: 600;">正在回放第 ${visibleRounds} / ${MEMORY_TRAINER_DATA.rounds.length} 轮（重点只记王、逢人配与级牌 6）</span>
          <button type="button" class="btn btn-table-primary btn-sm" id="memory-skip-to-quiz">记好了，直接答题</button>
        </div>
        ${logHTML}
      `;
      document.getElementById('memory-skip-to-quiz').addEventListener('click', () => {
        clearTimer();
        phase = 'quiz';
        showPeek = false;
        render();
      });
      return;
    }

    const totalQ = MEMORY_TRAINER_DATA.questions.length;
    const answeredAll = Object.keys(answers).length === totalQ;
    const correctCount = MEMORY_TRAINER_DATA.questions.filter((q) => answers[q.id] === q.answerIndex).length;

    const quizHTML = `<div class="memory-quiz-grid">
      ${MEMORY_TRAINER_DATA.questions
        .map((q) => {
          const picked = answers[q.id];
          return `<div class="memory-quiz-item">
            <div style="font-size: 13.5px; font-weight: 600; margin-bottom: 10px;">${q.prompt}</div>
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              ${q.options
                .map((opt, idx) => {
                  const chosen = picked === idx;
                  const right = phase === 'done' && idx === q.answerIndex;
                  const wrong = phase === 'done' && chosen && idx !== q.answerIndex;
                  const style = right
                    ? 'background: #2f9b6c; border-color: #6ce0ad; color: #fff;'
                    : wrong
                      ? 'background: #c2392b; border-color: #f08a80; color: #fff;'
                      : chosen
                        ? 'background: #e5b754; border-color: #e5b754; color: #19241e;'
                        : '';
                  return `<button type="button" class="btn btn-table btn-sm" style="${style}" data-mq="${q.id}" data-mopt="${idx}">${opt}</button>`;
                })
                .join('')}
            </div>
            ${phase === 'done' ? `<div style="font-size: 12px; color: #d8ece2; margin-top: 8px;">${q.explain}</div>` : ''}
          </div>`;
        })
        .join('')}
    </div>`;

    stageEl.innerHTML = `
      ${showPeek ? logHTML : ''}
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;">
        <span style="font-size: 14px; font-weight: 600;">${
          phase === 'done'
            ? `记牌校验完成：答对 ${correctCount} / ${totalQ} 题！${correctCount === totalQ ? '关键大牌尽在掌握！' : '可点「核对回放」对照每一轮再巩固一次。'}`
            : '回放已遮罩，凭刚才的 4-2-2 记忆快速作答：'
        }</span>
        ${
          phase === 'quiz'
            ? `<button type="button" class="btn btn-table-primary btn-sm" id="memory-submit-btn" ${answeredAll ? '' : 'disabled'}>提交核对</button>`
            : ''
        }
      </div>
      ${quizHTML}
    `;

    stageEl.querySelectorAll('[data-mq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (phase === 'done') return;
        answers[btn.dataset.mq] = Number(btn.dataset.mopt);
        render();
      });
    });

    const submitBtn = document.getElementById('memory-submit-btn');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        phase = 'done';
        markMilestone('stage3_memory');
        render();
      });
    }
  }

  startBtn.addEventListener('click', () => {
    clearTimer();
    phase = 'replay';
    visibleRounds = 1;
    answers = {};
    showPeek = false;
    render();
    timer = setInterval(() => {
      if (visibleRounds < MEMORY_TRAINER_DATA.rounds.length) {
        visibleRounds += 1;
        render();
      } else {
        clearTimer();
      }
    }, 1300);
  });

  peekBtn.addEventListener('click', () => {
    showPeek = !showPeek;
    render();
  });

  render();
}

/* ========== 第三关 3.6：差异对照表 ========== */
function initVariantDiffTable() {
  const tableEl = document.getElementById('variant-diff-table');
  tableEl.innerHTML = `
    <thead>
      <tr><th>规则项</th><th>官方竞技规则</th><th>常见休闲局约定</th></tr>
    </thead>
    <tbody>
      ${VARIANT_DIFFS.map((r) => `<tr><td><strong>${r.item}</strong></td><td>${r.official}</td><td>${r.casual}</td></tr>`).join('')}
    </tbody>
  `;
}

/* ========== 第四关：全真实战闯关演练场 ========== */
let activeArenaIndex = 0;

function updateArenaSidebarProgress() {
  const passed = ARENA_LEVELS.filter((l) => progress.has(l.id)).length;
  const titleEl = document.getElementById('arena-rank-title');
  const subEl = document.getElementById('arena-rank-sub');
  if (titleEl && subEl) {
    const rank =
      passed >= 7
        ? '掼蛋过 A 大师'
        : passed >= 5
          ? '课题组大牌手'
          : passed >= 2
            ? '实验桌主力'
            : '牌桌见习生';
    titleEl.textContent = rank;
    subEl.textContent = `已通过 ${passed} / ${ARENA_LEVELS.length} 关实战考验`;
  }

  const listEl = document.getElementById('arena-level-list');
  if (!listEl) return;
  listEl.innerHTML = ARENA_LEVELS.map((lvl, idx) => {
    const isPassed = progress.has(lvl.id);
    const isActive = idx === activeArenaIndex;
    return `<button type="button" class="arena-level-btn${isActive ? ' is-active' : ''}${isPassed ? ' is-passed' : ''}" data-arena-idx="${idx}">
      <span>第 ${lvl.num} 关 · ${lvl.title}</span>
      <span class="arena-level-dot">${isPassed ? '✓' : lvl.num}</span>
    </button>`;
  }).join('');
}

function initChallengeArena() {
  const listEl = document.getElementById('arena-level-list');
  const stageEl = document.getElementById('arena-stage');

  let selectedCards = new Set();
  let selectedChoice = null;
  let review = null;

  function renderStage() {
    updateArenaSidebarProgress();
    const lvl = ARENA_LEVELS[activeArenaIndex];

    const nextBtnHTML =
      activeArenaIndex < ARENA_LEVELS.length - 1
        ? `<button type="button" class="btn btn-table-primary btn-sm" id="arena-next-btn">进入下一关</button>`
        : `<span class="tag tag-gold">全部七关演练已完成</span>`;

    if (lvl.mode === 'cards') {
      stageEl.innerHTML = `
        <div class="felt-head">
          <span class="felt-title" style="font-size: 18px;">第 ${lvl.num} 关 · ${lvl.title}</span>
          <span class="felt-pill tabular">当前打 ${lvl.level} · ♥${lvl.level} 为逢人配</span>
        </div>
        <p style="font-size: 14.5px; color: #f4f1e7; margin-bottom: 14px;">${lvl.situation}</p>
        <div class="table-center-play" style="margin-bottom: 16px;">
          <span class="table-prompt-label">${lvl.targetLabel}</span>
          ${lvl.targetCards ? renderCardRowHTML(lvl.targetCards, { level: lvl.level, size: 'sm' }) : ''}
        </div>
        <div class="player-hand-dock">
          <div class="hand-dock-top">
            <span style="font-size: 14px; font-weight: 600;">点击手牌做出决策</span>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-table btn-sm" id="arena-clear-btn" ${selectedCards.size === 0 ? 'disabled' : ''}>清空选牌</button>
              <button type="button" class="btn btn-table-primary btn-sm" id="arena-submit-cards" ${selectedCards.size === 0 ? 'disabled' : ''}>确认出牌</button>
            </div>
          </div>
          <div id="arena-hand-row">${renderCardRowHTML(lvl.hand, {
            level: lvl.level,
            size: 'md',
            interactive: true,
            selectedIndices: selectedCards,
          })}</div>
          <div class="hand-feedback-dark${review ? (review.ok ? ' is-good' : ' is-warn') : ''}" aria-live="polite">
            ${
              review
                ? `<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;">
                    <span><strong>${review.ok ? '高手复盘（通关）：' : '再琢磨一下：'}</strong>${review.text}</span>
                    ${review.ok ? nextBtnHTML : ''}
                  </div>`
                : '从手牌中点击选中组合，再点「确认出牌」由规则引擎即时核验。'
            }
          </div>
        </div>
      `;

      document.getElementById('arena-hand-row').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-card-index]');
        if (!btn) return;
        const idx = Number(btn.dataset.cardIndex);
        if (selectedCards.has(idx)) selectedCards.delete(idx);
        else selectedCards.add(idx);
        renderStage();
      });

      document.getElementById('arena-clear-btn').addEventListener('click', () => {
        selectedCards.clear();
        renderStage();
      });

      document.getElementById('arena-submit-cards').addEventListener('click', () => {
        const codes = [...selectedCards].sort((a, b) => a - b).map((i) => lvl.hand[i]);
        const cards = parseCards(codes);
        const beatRes = lvl.targetCards
          ? canBeat(cards, lvl.targetCards, lvl.level)
          : evaluateHand(cards, lvl.level);
        const res = lvl.verify(cards, beatRes);
        review = { ok: res.ok, text: res.review };
        if (res.ok) markMilestone(lvl.id);
        renderStage();
      });
    } else {
      stageEl.innerHTML = `
        <div class="felt-head">
          <span class="felt-title" style="font-size: 18px;">第 ${lvl.num} 关 · ${lvl.title}</span>
          <span class="felt-pill tabular">当前打 ${lvl.level} · ♥${lvl.level} 为逢人配</span>
        </div>
        <p style="font-size: 14.5px; color: #f4f1e7; margin-bottom: 14px;">${lvl.situation}</p>
        <div class="table-center-play" style="margin-bottom: 16px;">
          <span class="table-prompt-label">当前桌面 / 关键手牌参照</span>
          ${renderCardRowHTML(lvl.tableCards, { level: lvl.level, size: 'sm' })}
        </div>
        <div class="drill-options" id="arena-choice-list">
          ${lvl.options
            .map((opt, idx) => {
              let cls = '';
              if (selectedChoice !== null) {
                if (opt.correct) cls = 'is-correct';
                else if (selectedChoice === idx) cls = 'is-wrong';
              }
              return `<button type="button" class="drill-opt-btn ${cls}" data-arena-opt="${idx}">${opt.text}</button>`;
            })
            .join('')}
        </div>
        <div class="hand-feedback-dark${review ? (review.ok ? ' is-good' : ' is-warn') : ''}" style="margin-top: 14px;" aria-live="polite">
          ${
            review
              ? `<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;">
                  <span><strong>${review.ok ? '高手复盘（通关）：' : '高手复盘（偏差纠正）：'}</strong>${review.text}</span>
                  ${review.ok ? nextBtnHTML : ''}
                </div>`
              : '选出你在真实牌桌上的最佳决策，立即查看高手复盘。'
          }
        </div>
      `;

      document.getElementById('arena-choice-list').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-arena-opt]');
        if (!btn) return;
        selectedChoice = Number(btn.dataset.arenaOpt);
        const ok = lvl.options[selectedChoice].correct;
        review = { ok, text: lvl.review };
        if (ok) markMilestone(lvl.id);
        renderStage();
      });
    }

    const nextBtn = document.getElementById('arena-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        activeArenaIndex = Math.min(activeArenaIndex + 1, ARENA_LEVELS.length - 1);
        selectedCards.clear();
        selectedChoice = null;
        review = null;
        renderStage();
      });
    }
  }

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-arena-idx]');
    if (!btn) return;
    activeArenaIndex = Number(btn.dataset.arenaIdx);
    selectedCards.clear();
    selectedChoice = null;
    review = null;
    renderStage();
  });

  renderStage();
}

/* ========== 滚动联动导航 & 进度重置 ========== */
function initScrollSpyAndReset() {
  const sections = ['stage-1', 'stage-2', 'stage-3', 'stage-4', 'cheat-sheet']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const navLinks = document.querySelectorAll('[data-nav-target]');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.dataset.navTarget === id);
            });
          }
        }
      },
      { rootMargin: '-28% 0px -58% 0px', threshold: 0 },
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  const resetBtn = document.getElementById('reset-progress-btn');
  let armed = false;
  let armTimer = null;
  resetBtn.addEventListener('click', () => {
    if (!armed) {
      armed = true;
      resetBtn.textContent = '再点一次确认清空进度';
      armTimer = setTimeout(() => {
        armed = false;
        resetBtn.textContent = '重置学习进度';
      }, 4000);
      return;
    }
    clearTimeout(armTimer);
    armed = false;
    resetBtn.textContent = '重置学习进度';
    progress.clear();
    saveProgress(progress);
    updateProgressUI();
  });
}

/* ========== 初始化入口 ========== */
function bootstrap() {
  initHeroTeaser();
  initTeamOutcomeWidget();
  initLevelAndWildWidget();
  initBombPyramid();
  initMiniLoop();
  initHandCatalog();
  initRuleSandbox();
  initPitfallCards();
  initLevelLadder();
  initTributeSimulator();
  initHandStructuringDemo();
  initMicroDrill('drill-structuring', STRATEGY_DRILLS.structuring, 'stage3_structure');
  initMicroDrill('drill-role', STRATEGY_DRILLS.role, 'stage3_role');
  initMicroDrill('drill-position', STRATEGY_DRILLS.position, 'stage3_position');
  initMicroDrill('drill-tribute', STRATEGY_DRILLS.tribute, 'stage3_tribute');
  initMemoryTrainer();
  initVariantDiffTable();
  initChallengeArena();
  initScrollSpyAndReset();
  updateProgressUI();
}

bootstrap();
