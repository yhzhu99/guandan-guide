import { parseCard, isJoker, isWild, isLevelCard, SUIT_INFO, formatCard } from './engine.js';

function jokerCrownSvg(isBig) {
  const accent = isBig ? '#C2392B' : '#1F332C';
  const gem = isBig ? '#D4A038' : '#78968B';
  return `<svg class="card-joker-icon" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M4 20 L6.5 9 L11.5 14 L14 6.5 L16.5 14 L21.5 9 L24 20 Z" fill="${accent}"/>
    <rect x="4" y="21.5" width="20" height="2.6" rx="1.2" fill="${accent}"/>
    <circle cx="14" cy="5" r="2" fill="${gem}"/>
    <circle cx="6" cy="7.5" r="1.5" fill="${gem}"/>
    <circle cx="22" cy="7.5" r="1.5" fill="${gem}"/>
  </svg>`;
}

export function downPointerSvg() {
  return `<svg class="pointer-arrow-svg" viewBox="0 0 12 10" width="10" height="9" aria-hidden="true"><path d="M6 9.5L0.8 1.5h10.4z" fill="currentColor"/></svg>`;
}

/**
 * 渲染单张实体扑克牌 HTML（支持新手跳动指针、引导发光、飞牌动画、逢人配翻转注记、轻摇提示）
 */
export function renderCardHTML(rawCard, opts = {}) {
  const {
    level = '2',
    size = 'md',
    interactive = false,
    selected = false,
    guided = false,
    dimmed = false,
    wiggle = false,
    exemptBadge = false,
    hideLevelBadges = false,
    pointerLabel = '',
    morphLabel = '',
    flyFrom = '',
    dataIndex = '',
    animDelayMs = 0,
  } = opts;

  const card = parseCard(rawCard);
  const joker = isJoker(card);
  const wild = !hideLevelBadges && isWild(card, level);
  const lv = !hideLevelBadges && isLevelCard(card, level);
  const isRed = !joker && (card.suit === 'H' || card.suit === 'D');

  const classes = ['playing-card', `size-${size}`];
  if (isRed) classes.push('is-red');
  if (card.rank === 'J2') classes.push('is-joker-big');
  if (card.rank === 'J1') classes.push('is-joker-small');
  if (wild) classes.push('is-wild');
  else if (lv) classes.push('is-level');
  if (selected) classes.push('is-selected');
  if (guided && !selected) classes.push('is-guided');
  if (dimmed) classes.push('is-dimmed');
  if (wiggle) classes.push('is-wiggle');
  if (morphLabel) classes.push('has-morph');
  if (pointerLabel) classes.push('has-pointer');
  if (flyFrom) classes.push(`fly-from-${flyFrom}`);

  const tag = interactive ? 'button' : 'div';
  const ariaLabel = `${formatCard(card)}${wild ? '（万能百搭）' : lv ? '（本局大牌）' : ''}`;
  const styleAttr = animDelayMs > 0 ? ` style="animation-delay:${animDelayMs}ms"` : '';
  const attrs = interactive
    ? `type="button" class="${classes.join(' ')}" data-card-index="${dataIndex}" aria-pressed="${selected ? 'true' : 'false'}" aria-label="${ariaLabel}"${styleAttr}`
    : `class="${classes.join(' ')}" aria-label="${ariaLabel}"${styleAttr}`;

  const badgeHTML = exemptBadge
    ? '<span class="card-badge is-exempt">免交</span>'
    : wild
      ? '<span class="card-badge is-wild">万能</span>'
      : lv
        ? '<span class="card-badge is-level">大</span>'
        : '';

  const pointerHTML = pointerLabel
    ? `<span class="float-pointer card-pointer" aria-hidden="true"><span>${pointerLabel}</span>${downPointerSvg()}</span>`
    : '';

  const morphHTML = morphLabel ? `<span class="card-morph-pill">${morphLabel}</span>` : '';

  if (joker) {
    const isBig = card.rank === 'J2';
    return `<${tag} ${attrs}>
      ${pointerHTML}
      ${badgeHTML}
      <span class="card-joker-label">${isBig ? '大王' : '小王'}</span>
      <span class="card-center">${jokerCrownSvg(isBig)}</span>
      ${morphHTML}
    </${tag}>`;
  }

  const symbol = SUIT_INFO[card.suit].symbol;
  return `<${tag} ${attrs}>
    ${pointerHTML}
    ${badgeHTML}
    <span class="card-corner">
      <span class="card-rank">${card.rank}</span>
      <span class="card-suit-sm">${symbol}</span>
    </span>
    <span class="card-center">
      <span class="card-center-suit">${symbol}</span>
    </span>
    <span class="card-corner card-corner-bottom" aria-hidden="true">
      <span class="card-rank">${card.rank}</span>
      <span class="card-suit-sm">${symbol}</span>
    </span>
    ${morphHTML}
  </${tag}>`;
}

export function renderCardRowHTML(cards, opts = {}) {
  const {
    fan = false,
    fanDense = false,
    compact = false,
    tightGap = false,
    morphMap = {},
    pointerIndex = -1,
    pointerLabel = '点我选中',
    selectedIndices = new Set(),
    guidedIndices = new Set(),
    dimNonGuided = false,
    wiggleIndices = new Set(),
    exemptIndices = new Set(),
    flashHand = false,
    staggerMs = 0,
  } = opts;

  const items = cards
    .map((c, idx) => {
      const isGuided = guidedIndices.has(idx);
      const isSelected = selectedIndices.has(idx);
      const dimmed = dimNonGuided && guidedIndices.size > 0 && !isGuided && !isSelected;
      return renderCardHTML(c, {
        ...opts,
        dataIndex: idx,
        selected: isSelected,
        guided: isGuided,
        dimmed,
        wiggle: wiggleIndices.has(idx),
        exemptBadge: exemptIndices.has(idx),
        pointerLabel: idx === pointerIndex ? pointerLabel : '',
        morphLabel: morphMap[idx] || '',
        animDelayMs: staggerMs ? idx * staggerMs : 0,
      });
    })
    .join('');

  const cls = ['card-row'];
  if (fan) cls.push('is-fan');
  if (fanDense) cls.push('is-fan-dense');
  if (compact) cls.push('is-compact');
  if (tightGap) cls.push('is-tight-gap');
  if (flashHand) cls.push('is-flash-hand');
  return `<div class="${cls.join(' ')}">${items}</div>`;
}
