/**
 * SpeakSmart - Micro-UX Craftsmanship Helpers
 * 1. Word-level LCS Inline Visual Grammar Diff
 * 2. Tap-Any-Word Interactive Tokenization & Inspector Popover
 * 3. Session Receipt Ritual Renderer
 */

import { APP_CONFIG } from './config.js';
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
  sessionStrengths = [],
  sessionFixes = [],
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

    ${(sessionStrengths.length || sessionFixes.length) ? `
      <div class="receipt-section" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--space-4);">
        ${sessionStrengths.length ? `
          <div>
            <div style="font-size: var(--text-xs); font-weight: 700; color: var(--color-green-hover); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">
              What Went Well
            </div>
            <ul style="margin: 0; padding-inline-start: 18px; font-size: var(--text-sm); color: var(--color-navy); display: grid; gap: 4px;">
              ${sessionStrengths.slice(-4).map(s => `<li>${escapeHtml(s)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        ${sessionFixes.length ? `
          <div>
            <div style="font-size: var(--text-xs); font-weight: 700; color: #9c6504; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">
              Key Interview Fixes
            </div>
            <ul style="margin: 0; padding-inline-start: 18px; font-size: var(--text-sm); color: var(--color-navy); display: grid; gap: 4px;">
              ${sessionFixes.slice(-4).map(f => `<li>${escapeHtml(f)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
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

/**
 * Computes spoken Words Per Minute (WPM) and returns a friendly pace label.
 */
export function computeWpmStats(text, durationSeconds) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
  if (words < 3 || !durationSeconds || durationSeconds < 1.2) {
    return { wpm: null, label: null, words };
  }
  const wpm = Math.round((words / durationSeconds) * 60);
  if (wpm < 25 || wpm > 240) {
    return { wpm: null, label: null, words };
  }
  let label = 'Natural Pace';
  if (wpm < 85) label = 'Calm & Careful';
  else if (wpm > 155) label = 'Quick Pace';
  return { wpm, label, words };
}

/**
 * Generates a crisp 5-axis SVG Skill Radar Chart in SpeakSmart's Navy/Green/Amber palette.
 */
export function renderSkillRadarSvg(skills = {}) {
  const axes = [
    { key: 'fluency', label: 'Fluency', val: skills.fluency ?? 54 },
    { key: 'vocabulary', label: 'Vocabulary', val: skills.vocabulary ?? 56 },
    { key: 'confidence', label: 'Confidence', val: skills.confidence ?? 58 },
    { key: 'pronunciation', label: 'Clarity', val: skills.pronunciation ?? 55 },
    { key: 'grammar', label: 'Grammar', val: skills.grammar ?? 52 }
  ];

  const cx = 130;
  const cy = 122;
  const maxR = 78;
  const count = axes.length;

  const pointAt = (idx, ratio) => {
    const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / count;
    return [
      +(cx + maxR * ratio * Math.cos(angle)).toFixed(1),
      +(cy + maxR * ratio * Math.sin(angle)).toFixed(1)
    ];
  };

  const rings = [0.33, 0.66, 1.0].map(r => {
    const pts = axes.map((_, i) => pointAt(i, r).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="#DCE6E2" stroke-width="1" />`;
  }).join('');

  const spokes = axes.map((_, i) => {
    const [x, y] = pointAt(i, 1.0);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#DCE6E2" stroke-width="1" />`;
  }).join('');

  const dataPoints = axes.map((a, i) => pointAt(i, Math.max(0.15, Math.min(1, a.val / 100))));
  const dataPoly = dataPoints.map(p => p.join(',')).join(' ');

  const dots = dataPoints.map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="4.5" fill="#F4B63F" stroke="#0B2545" stroke-width="1.5" />`
  ).join('');

  const labels = axes.map((a, i) => {
    const [lx, ly] = pointAt(i, 1.24);
    return `<text x="${lx}" y="${ly}" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" font-weight="700" fill="#0B2545" text-anchor="middle" dominant-baseline="middle">${escapeHtml(a.label)}</text>`;
  }).join('');

  return `
    <svg viewBox="0 0 260 245" width="240" height="226" role="img" aria-label="5-Skill English Speaking Radar">
      ${rings}
      ${spokes}
      <polygon points="${dataPoly}" fill="rgba(18, 160, 107, 0.22)" stroke="#12A06B" stroke-width="2.5" stroke-linejoin="round" />
      ${dots}
      ${labels}
    </svg>
  `;
}

/**
 * Shared branded SpeakSmart Footer rendered on Landing, Auth, and inside workspaces.
 */
export function renderFooter(router, { isAuthenticated = false } = {}) {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="site-footer-inner">
      <div class="footer-brand-col">
        <div class="brand-header" style="margin-bottom: 10px;">
          ${APP_CONFIG.logoSvg}
          <div class="brand-text-group">
            <div class="brand-wordmark" style="color: #ffffff;">
              <span class="wordmark-speak" style="color: #ffffff;">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart" style="color: var(--color-amber);">${APP_CONFIG.nameWordmark.second}</span>
            </div>
            <span class="brand-tagline" style="color: #b7cadf;">${APP_CONFIG.tagline}</span>
          </div>
        </div>
        <p style="font-size: var(--text-xs); color: #b7cadf; line-height: 1.6; max-width: 300px; margin: 0;">
          Pure English-to-English AI voice coaching for daily confidence, clean pronunciation, and realistic job interviews.
        </p>
      </div>

      <div class="footer-links-col">
        <div class="footer-col-title">Platform</div>
        <button type="button" class="footer-link-btn" data-froute="welcome">About SpeakSmart</button>
        <button type="button" class="footer-link-btn" data-froute="home">Home Hub</button>
        <button type="button" class="footer-link-btn" data-froute="speak">AI Speaking Coach</button>
        <button type="button" class="footer-link-btn" data-froute="interview">Live Mock Interview</button>
      </div>

      <div class="footer-links-col">
        <div class="footer-col-title">Practice Tools</div>
        <button type="button" class="footer-link-btn" data-froute="sound-lab">Sound Lab</button>
        <button type="button" class="footer-link-btn" data-froute="wordbook">Wordbook &amp; Upgrades</button>
        <button type="button" class="footer-link-btn" data-froute="journey">Doubts &amp; Daily Tracker</button>
      </div>

      <div class="footer-links-col">
        <div class="footer-col-title">Account</div>
        ${isAuthenticated ? `
          <button type="button" class="footer-link-btn" data-froute="journey" data-fsec="settings">Account &amp; Voice Settings</button>
          <button type="button" class="footer-link-btn" data-froute="auth" data-ftab="login">Switch Account</button>
        ` : `
          <button type="button" class="footer-link-btn" data-froute="auth" data-ftab="login">Log In</button>
          <button type="button" class="footer-link-btn" data-froute="auth" data-ftab="signup">Create New Account</button>
        `}
      </div>
    </div>

    <div class="site-footer-bottom">
      <span>&copy; ${new Date().getFullYear()} ${APP_CONFIG.name}. English-to-English Voice Practice Platform.</span>
      <span>Built for daily fluency, clarity &amp; interviews.</span>
    </div>
  `;

  footer.querySelectorAll('[data-froute]').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = btn.dataset.froute;
      const params = {};
      if (btn.dataset.ftab) params.tab = btn.dataset.ftab;
      if (btn.dataset.fsec) params.section = btn.dataset.fsec;
      router?.navigate(r, true, params);
    });
  });

  return footer;
}
