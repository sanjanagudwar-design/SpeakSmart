/**
 * SpeakSmart - Micro-UX Craftsmanship Helpers
 * 1. Word-level LCS Inline Visual Grammar Diff
 * 2. Tap-Any-Word Interactive Tokenization & Inspector Popover
 * 3. Session Receipt Ritual Renderer
 */

import { ICONS } from './icons.js';
import { speech } from './speech.js';
import { storage } from './storage.js';
import { ai } from './ai.js';

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Computes a clean word-level diff between the learner's sentence and the polished sentence.
 */
export function renderInlineDiff(originalText, betterText) {
  const origWords = (originalText || '').trim().split(/\s+/).filter(Boolean);
  const betterWords = (betterText || '').trim().split(/\s+/).filter(Boolean);

  if (!origWords.length || !betterWords.length) {
    return `<span class="diff-added">${escapeHtml(betterText)}</span>`;
  }

  const norm = w => w.toLowerCase().replace(/[^\w']/g, '');
  const m = origWords.length;
  const n = betterWords.length;

  // LCS DP table
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (norm(origWords[i - 1]) === norm(betterWords[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack diff tokens
  const tokens = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && norm(origWords[i - 1]) === norm(betterWords[j - 1])) {
      tokens.unshift({ type: 'same', text: betterWords[j - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      tokens.unshift({ type: 'add', text: betterWords[j - 1] });
      j--;
    } else {
      tokens.unshift({ type: 'del', text: origWords[i - 1] });
      i--;
    }
  }

  return tokens.map(t => {
    const safe = escapeHtml(t.text);
    if (t.type === 'del') return `<del class="diff-removed">${safe}</del>`;
    if (t.type === 'add') return `<ins class="diff-added">${safe}</ins>`;
    return `<span>${safe}</span>`;
  }).join(' ');
}

/**
 * Turns words inside AI coach messages into subtly tappable spans.
 */
export function renderInteractiveWords(text) {
  const parts = String(text || '').split(/(\s+)/);
  return parts.map(part => {
    if (/^\s+$/.test(part)) return part;
    const cleanWord = part.replace(/^[^\w']+|[^\w']+$/g, '');
    if (cleanWord.length < 2) return escapeHtml(part);
    return `<span class="tappable-word" role="button" tabindex="0" data-word="${escapeHtml(cleanWord)}">${escapeHtml(part)}</span>`;
  }).join('');
}

/**
 * Attaches Tap-Any-Word Popover behavior inside a container element.
 */
export function attachWordInspector(container, nativeMeta) {
  let activePopover = null;

  function closePopover() {
    if (activePopover) {
      activePopover.remove();
      activePopover = null;
    }
  }

  container.addEventListener('click', async (e) => {
    const wordEl = e.target.closest('.tappable-word');
    if (!wordEl) {
      if (activePopover && !e.target.closest('.word-inspector-popover')) {
        closePopover();
      }
      return;
    }

    e.stopPropagation();
    const word = wordEl.dataset.word;
    if (!word) return;

    closePopover();

    // Speak word slowly right on tap for immediate phonetic reinforcement
    speech.speak(word, { lang: 'en-IN', rate: 0.78 });

    const popover = document.createElement('div');
    popover.className = 'word-inspector-popover';
    const isAlreadySaved = storage.get().vocabulary.some(v => v.word.toLowerCase() === word.toLowerCase());

    popover.innerHTML = `
      <div class="word-popover-head">
        <div>
          <strong style="font-family: var(--font-serif); font-size: 1.15rem; color: var(--color-navy);">${escapeHtml(word)}</strong>
          <span style="font-size: var(--text-xs); color: var(--color-text-muted); margin-inline-start: 6px;">0.78x slow audio</span>
        </div>
        <div style="display: flex; gap: 4px; align-items: center;">
          <button type="button" class="chat-audio-btn pop-hear-btn" title="Hear slowly">${ICONS.speaker}</button>
          <button type="button" class="btn btn-ghost btn-sm pop-close-btn" style="min-width: 34px; min-height: 34px; padding: 0 8px;">&times;</button>
        </div>
      </div>
      <div class="word-popover-body" id="pop-meaning-area">
        <span style="font-size: var(--text-xs); color: var(--color-text-muted);">Looking up ${escapeHtml(nativeMeta.nativeName)} meaning...</span>
      </div>
      <div class="word-popover-foot">
        <button type="button" class="btn ${isAlreadySaved ? 'btn-ghost' : 'btn-primary'} btn-sm pop-save-btn" ${isAlreadySaved ? 'disabled' : ''}>
          ${isAlreadySaved ? `${ICONS.check} Saved in Vault` : `+ Save to Vocabulary`}
        </button>
      </div>
    `;

    // Position cleanly near tapped word or anchored in container
    container.appendChild(popover);
    activePopover = popover;

    const rect = wordEl.getBoundingClientRect();
    const parentRect = container.getBoundingClientRect();
    const popHeight = popover.offsetHeight || 165;
    const spaceBelow = parentRect.bottom - rect.bottom;
    const topOffset = spaceBelow < popHeight + 24
      ? Math.max(12, rect.top - parentRect.top - popHeight - 8)
      : Math.max(12, rect.bottom - parentRect.top + 8);
    const leftOffset = Math.min(
      Math.max(12, rect.left - parentRect.left - 20),
      Math.max(12, parentRect.width - 304)
    );
    popover.style.top = `${topOffset}px`;
    popover.style.left = `${leftOffset}px`;

    popover.querySelector('.pop-close-btn').addEventListener('click', closePopover);
    popover.querySelector('.pop-hear-btn').addEventListener('click', () => {
      speech.speak(word, { lang: 'en-IN', rate: 0.75 });
    });

    let lookedUp = {
      word,
      meaning: `English vocabulary word from conversation`,
      nativeMeaning: `${nativeMeta.name} lookup`,
      example: ''
    };

    const saveBtn = popover.querySelector('.pop-save-btn');
    saveBtn.addEventListener('click', () => {
      storage.addVocabularyWord(lookedUp);
      saveBtn.innerHTML = `${ICONS.check} Saved in Vault`;
      saveBtn.disabled = true;
      saveBtn.className = 'btn btn-ghost btn-sm pop-save-btn';
    });

    // Fetch crisp meaning via Gemini if connected
    try {
      const res = await ai.lookupWord({ word, nativeLanguage: nativeMeta.name });
      if (!activePopover || activePopover !== popover) return;
      if (res && res.meaning) {
        lookedUp = {
          word,
          meaning: res.meaning,
          nativeMeaning: res.nativeMeaning || nativeMeta.name,
          example: res.example || ''
        };
        popover.querySelector('#pop-meaning-area').innerHTML = `
          <div style="font-size: var(--text-sm); color: var(--color-navy); font-weight: 500;">${escapeHtml(res.meaning)}</div>
          <div style="font-size: var(--text-sm); color: var(--color-green-hover); font-weight: 700; margin-top: 2px;">${escapeHtml(res.nativeMeaning || '')}</div>
          ${res.example ? `<div style="font-size: var(--text-xs); color: var(--color-text-muted); font-style: italic; margin-top: 4px;">"${escapeHtml(res.example)}"</div>` : ''}
        `;
      }
    } catch (err) {
      if (!activePopover || activePopover !== popover) return;
      popover.querySelector('#pop-meaning-area').innerHTML = `
        <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
          Tap the speaker icon to hear pronunciation. Connect AI to fetch live ${escapeHtml(nativeMeta.nativeName)} definitions.
        </div>
      `;
    }
  });
}

/**
 * Renders the thoughtful "Session Receipt" end-of-call summary card.
 */
export function renderSessionReceipt({
  title,
  durationSeconds,
  turnsCount,
  savedWords,
  bestUpgrade,
  streak,
  onDone,
  onPracticeAgain
}) {
  const mins = Math.max(0.1, +(durationSeconds / 60).toFixed(1));
  const wrapper = document.createElement('div');
  wrapper.className = 'session-receipt-card view-enter';

  wrapper.innerHTML = `
    <div style="text-align: center; margin-bottom: var(--space-6);">
      <div class="icon-pill icon-pill-green" style="width: 60px; height: 60px; margin-inline: auto; margin-bottom: var(--space-3);">
        ${ICONS.award}
      </div>
      <span class="badge badge-amber" style="margin-bottom: var(--space-2);">Session Complete</span>
      <h1 class="serif-heading" style="margin-bottom: 4px;">Well Done Today!</h1>
      <p style="font-size: var(--text-sm); margin-bottom: 0;">${escapeHtml(title)}</p>
    </div>

    <div class="receipt-metrics-row">
      <div class="receipt-metric">
        <div class="receipt-metric-val">${mins}m</div>
        <div class="receipt-metric-label">Spoken Time</div>
      </div>
      <div class="receipt-metric">
        <div class="receipt-metric-val">${turnsCount}</div>
        <div class="receipt-metric-label">Voice Turns</div>
      </div>
      <div class="receipt-metric">
        <div class="receipt-metric-val">${savedWords.length}</div>
        <div class="receipt-metric-label">Words Saved</div>
      </div>
      <div class="receipt-metric">
        <div class="receipt-metric-val">${streak}d</div>
        <div class="receipt-metric-label">Daily Streak</div>
      </div>
    </div>

    ${bestUpgrade ? `
      <div class="receipt-section">
        <div style="font-size: var(--text-xs); font-weight: 700; color: var(--color-green-hover); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">
          Top Phrasing Upgrade
        </div>
        <div style="font-size: var(--text-base); line-height: 1.6; color: var(--color-navy);">
          ${renderInlineDiff(bestUpgrade.original, bestUpgrade.better)}
        </div>
      </div>
    ` : ''}

    ${savedWords.length > 0 ? `
      <div class="receipt-section">
        <div style="font-size: var(--text-xs); font-weight: 700; color: #9c6504; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px;">
          New Vocabulary Collected
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${savedWords.map(w => `
            <button type="button" class="vocab-chip receipt-word-btn" data-word="${escapeHtml(w.word)}" style="cursor: pointer;">
              <span>${escapeHtml(w.word)}</span>
              <span style="font-weight: 500; opacity: 0.85;">(${escapeHtml(w.nativeMeaning || '')})</span>
              ${ICONS.speaker}
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div style="display: flex; gap: var(--space-3); justify-content: center; flex-wrap: wrap; margin-top: var(--space-6);">
      <button type="button" id="receipt-again-btn" class="btn btn-outline">
        ${ICONS.refresh}
        <span>Practice Again</span>
      </button>
      <button type="button" id="receipt-home-btn" class="btn btn-primary btn-lg">
        <span>Back to Dashboard</span>
        <span class="flip-rtl">${ICONS.arrowRight}</span>
      </button>
    </div>
  `;

  wrapper.querySelectorAll('.receipt-word-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      speech.speak(btn.dataset.word, { lang: 'en-IN', rate: 0.82 });
    });
  });

  wrapper.querySelector('#receipt-home-btn').addEventListener('click', () => onDone?.());
  wrapper.querySelector('#receipt-again-btn').addEventListener('click', () => onPracticeAgain?.());

  return wrapper;
}
