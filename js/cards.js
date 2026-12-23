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

/**
 * 渲染单张实体质感扑克牌的 HTML 字符串
 * @param {string|object} rawCard 牌码或牌对象
 * @param {object} [opts]
 * @param {string} [opts.level='2'] 当前级牌
 * @param {'xs'|'sm'|'md'|'lg'} [opts.size='md'] 牌面尺寸
 * @param {boolean} [opts.interactive=false] 是否渲染为可点击 button
 * @param {boolean} [opts.selected=false] 是否处于选中状态
 * @param {boolean} [opts.dimmed=false] 是否置灰
 * @param {string} [opts.morphLabel=''] 逢人配变身注记（例如 "变♠10"）
 * @param {string|number} [opts.dataIndex=''] 交互索引
 */
export function renderCardHTML(rawCard, opts = {}) {
  const {
    level = '2',
    size = 'md',
    interactive = false,
    selected = false,
    dimmed = false,
    morphLabel = '',
    dataIndex = '',
  } = opts;

  const card = parseCard(rawCard);
  const joker = isJoker(card);
  const wild = isWild(card, level);
  const lv = isLevelCard(card, level);
  const isRed = !joker && (card.suit === 'H' || card.suit === 'D');

  const classes = ['playing-card', `size-${size}`];
  if (isRed) classes.push('is-red');
  if (card.rank === 'J2') classes.push('is-joker-big');
  if (card.rank === 'J1') classes.push('is-joker-small');
  if (wild) classes.push('is-wild');
  else if (lv) classes.push('is-level');
  if (selected) classes.push('is-selected');
  if (dimmed) classes.push('is-dimmed');
  if (morphLabel) classes.push('has-morph');

  const tag = interactive ? 'button' : 'div';
  const ariaLabel = `${formatCard(card)}${wild ? '（逢人配）' : lv ? '（级牌）' : ''}`;
  const attrs = interactive
    ? `type="button" class="${classes.join(' ')}" data-card-index="${dataIndex}" aria-pressed="${selected ? 'true' : 'false'}" aria-label="${ariaLabel}"`
    : `class="${classes.join(' ')}" aria-label="${ariaLabel}"`;

  const badgeHTML = wild
    ? '<span class="card-badge is-wild">配</span>'
    : lv
      ? '<span class="card-badge is-level">级</span>'
      : '';

  const morphHTML = morphLabel ? `<span class="card-morph-pill">${morphLabel}</span>` : '';

  if (joker) {
    const isBig = card.rank === 'J2';
    const text = isBig ? '大王' : '小王';
    return `<${tag} ${attrs}>
      <span class="card-joker-label">${text}</span>
      <span class="card-center">${jokerCrownSvg(isBig)}</span>
      ${morphHTML}
    </${tag}>`;
  }

  const symbol = SUIT_INFO[card.suit].symbol;
  return `<${tag} ${attrs}>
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

/**
 * 渲染一组扑克牌
 */
export function renderCardRowHTML(cards, opts = {}) {
  const { fan = false, morphMap = {}, selectedIndices = new Set() } = opts;
  const items = cards
    .map((c, idx) =>
      renderCardHTML(c, {
        ...opts,
        dataIndex: idx,
        selected: selectedIndices.has(idx),
        morphLabel: morphMap[idx] || '',
      }),
    )
    .join('');
  return `<div class="card-row${fan ? ' is-fan' : ''}">${items}</div>`;
}
