/**
 * SpeakSmart v2 - Wordbook (Audio Flashcards, Vocabulary Vault, & Phrasing Notebook)
 * Turns words collected from daily conversations into an interactive flashcard deck.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';
import { escapeHtml, renderInlineDiff } from '../micro-ux.js';

export function renderWordbook() {
  const container = document.createElement('div');
  container.className = 'wordbook-shell view-enter';

  let activeTab = 'deck'; // 'deck', 'flashcards', 'upgrades'
  let searchQuery = '';
  let cardIdx = 0;
  let isFlipped = false;
  let customWordNotice = '';

  function filterVocabulary(vocab) {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return vocab;
    return vocab.filter(v =>
      v.word.toLowerCase().includes(q) ||
      (v.meaning || '').toLowerCase().includes(q) ||
      (v.nativeMeaning || '').toLowerCase().includes(q) ||
      (v.example || '').toLowerCase().includes(q)
    );
  }

  function renderVaultGridHtml(filteredVocab) {
    if (filteredVocab.length === 0) {
      return `<p style="text-align: center; padding: var(--space-6); margin: 0;">No matching words found yet.</p>`;
    }
    return `
      <div class="vocab-grid">
        ${filteredVocab.map(v => `
          <div class="vocab-card">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 4px;">
              <div class="vocab-word">${escapeHtml(v.word)}</div>
              <div style="display: flex; gap: 4px;">
                <button type="button" class="chat-audio-btn wb-hear-btn" data-text="${encodeURIComponent(v.word)}" title="Listen">
                  ${ICONS.speaker}
                </button>
                <button type="button" class="chat-audio-btn wb-del-btn" data-id="${escapeHtml(v.id)}" title="Remove" style="color: var(--color-text-light);">
                  ${ICONS.trash}
                </button>
              </div>
            </div>
            <div style="font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: 8px;">
              ${escapeHtml(v.meaning)}
            </div>
            <div class="vocab-native">${escapeHtml(v.nativeMeaning || '')}</div>
            ${v.example ? `
              <div style="font-size: var(--text-xs); color: var(--color-navy); margin-top: 8px; font-style: italic;">
                "${escapeHtml(v.example)}"
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  function bindVaultCardActions() {
    container.querySelectorAll('#wb-vault-results .wb-hear-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        speech.speak(decodeURIComponent(btn.dataset.text), { lang: 'en-IN', rate: 0.88 });
      });
    });
    container.querySelectorAll('#wb-vault-results .wb-del-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        storage.removeVocabularyWord(btn.dataset.id);
        renderDom();
      });
    });
  }

  function renderDom() {
    const data = storage.get();
    const vocab = data.vocabulary || [];
    const mistakes = data.mistakes || [];
    const filteredVocab = filterVocabulary(vocab);

    const safeCardIdx = vocab.length ? (cardIdx % vocab.length) : 0;
    const activeCard = vocab[safeCardIdx];

    container.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: var(--space-3);">
        <div>
          <span class="badge badge-amber" style="margin-bottom: 6px;">${ICONS.book} ${i18n.t('wordbook.badge', 'Wordbook')}</span>
          <h1 class="serif-heading" style="margin-bottom: 4px;">${i18n.t('wordbook.title', 'Your Living Vocabulary & Phrasing')}</h1>
          <p style="font-size: var(--text-sm); margin-bottom: 0;">
            ${i18n.t('wordbook.subtitle', 'Every new word and phrasing upgrade from your AI conversations is collected here.')}
          </p>
        </div>

        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <button type="button" id="wb-tab-deck" class="btn btn-sm ${activeTab === 'deck' ? 'btn-navy' : 'btn-outline'}">
            ${i18n.t('wordbook.vaultTab', 'Vault')} (${vocab.length})
          </button>
          <button type="button" id="wb-tab-flash" class="btn btn-sm ${activeTab === 'flashcards' ? 'btn-navy' : 'btn-outline'}">
            ${i18n.t('wordbook.flashcardsTab', 'Flashcards')}
          </button>
          <button type="button" id="wb-tab-upgrades" class="btn btn-sm ${activeTab === 'upgrades' ? 'btn-navy' : 'btn-outline'}">
            ${i18n.t('wordbook.upgradesTab', 'Phrasing Notebook')} (${mistakes.length})
          </button>
        </div>
      </div>

      ${activeTab === 'flashcards' ? `
        ${vocab.length === 0 ? `
          <div class="card" style="text-align: center; padding: var(--space-10);">
            <p style="margin-bottom: 0;">Save words in the Speaking Room or add Power Words below to practice flashcards!</p>
          </div>
        ` : `
          <div class="flashcard-stage" id="flashcard-stage">
            <span class="badge badge-dark" style="margin-bottom: var(--space-3);">
              Card ${safeCardIdx + 1} of ${vocab.length} &bull; Tap card to flip
            </span>

            ${!isFlipped ? `
              <h2 class="serif-heading" style="color: #FFFFFF; font-size: 2.2rem; margin-bottom: var(--space-2);">
                ${escapeHtml(activeCard.word)}
              </h2>
              <button type="button" id="flash-hear-btn" class="btn btn-sm" style="background: rgba(255,255,255,0.14); color: #ffffff;">
                ${ICONS.speaker}
                <span>${i18n.t('wordbook.hearBtn', 'Hear Pronunciation')}</span>
              </button>
            ` : `
              <div style="font-size: var(--text-lg); font-weight: 700; color: var(--color-amber); margin-bottom: 6px;">
                ${escapeHtml(activeCard.nativeMeaning || '')}
              </div>
              <p style="color: #e3eef8; max-width: 500px; margin-bottom: var(--space-2);">
                ${escapeHtml(activeCard.meaning || '')}
              </p>
              ${activeCard.example ? `
                <div style="font-size: var(--text-sm); color: #b7cde3; font-style: italic;">
                  "${escapeHtml(activeCard.example)}"
                </div>
              ` : ''}
            `}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center;">
            <button type="button" id="flash-prev-btn" class="btn btn-outline btn-sm">
              <span class="flip-rtl">${ICONS.arrowLeft}</span> ${i18n.t('wordbook.prevBtn', 'Previous')}
            </button>
            <button type="button" id="flash-flip-btn" class="btn btn-outline btn-sm">
              ${ICONS.refresh} ${i18n.t('wordbook.flipBtn', 'Flip Card')}
            </button>
            <button type="button" id="flash-next-btn" class="btn btn-primary btn-sm">
              ${i18n.t('wordbook.nextBtn', 'Next Card')} <span class="flip-rtl">${ICONS.arrowRight}</span>
            </button>
          </div>
          <div style="text-align: center; font-size: var(--text-xs); color: var(--color-text-light);">
            Shortcuts: &larr; / &rarr; Navigate &bull; Space Flip &bull; H Hear
          </div>
        `}
      ` : ''}

      ${activeTab === 'deck' ? `
        <div class="card">
          <h3 style="margin-bottom: 4px;">+ Add Your Own Word</h3>
          <p style="font-size: var(--text-xs); margin-bottom: var(--space-3);">
            Save any English word you hear in meetings, calls, or daily reading straight into your flashcard deck.
          </p>
          <form id="wb-custom-form" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 8px; align-items: end;">
            <div>
              <label for="wb-add-word" class="auth-label">Word</label>
              <input type="text" id="wb-add-word" class="auth-input" style="min-height: 40px; padding: 8px 10px;" placeholder="e.g. Clarify" required />
            </div>
            <div>
              <label for="wb-add-meaning" class="auth-label">Plain English Meaning</label>
              <input type="text" id="wb-add-meaning" class="auth-input" style="min-height: 40px; padding: 8px 10px;" placeholder="e.g. Make something easier to understand" required />
            </div>
            <div>
              <label for="wb-add-example" class="auth-label">Example Sentence (Optional)</label>
              <input type="text" id="wb-add-example" class="auth-input" style="min-height: 40px; padding: 8px 10px;" placeholder="e.g. Could you clarify the deadline?" />
            </div>
            <div>
              <button type="submit" id="wb-add-custom-btn" class="btn btn-primary btn-sm" style="width: 100%; min-height: 40px;">+ Save Word</button>
            </div>
          </form>
          ${customWordNotice ? `<div id="wb-custom-notice" style="margin-top: 8px; font-size: var(--text-xs); font-weight: 700; color: var(--color-green-hover);">${escapeHtml(customWordNotice)}</div>` : ''}
        </div>

        <div class="card">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-4);">
            <h3 style="margin: 0;">${i18n.t('wordbook.savedTitle', 'Saved Vocabulary')}</h3>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
              <input
                type="text"
                id="wb-search-input"
                class="chat-text-input"
                style="max-width: 240px; background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-2) var(--space-3); border-radius: var(--radius-md);"
                placeholder="Search words or meanings..."
                value="${escapeHtml(searchQuery)}"
              />
              ${vocab.length ? `<button type="button" id="wb-export-csv-btn" class="btn btn-outline btn-sm">Export CSV</button>` : ''}
            </div>
          </div>

          <div id="wb-vault-results">
            ${renderVaultGridHtml(filteredVocab)}
          </div>
        </div>

        <!-- Curated Power Words Bank -->
        <div class="card">
          <h3 style="margin-bottom: 6px;">${i18n.t('wordbook.powerWordsTitle', 'Everyday Power Words')}</h3>
          <p style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
            High-impact words for everyday speaking &amp; workplace confidence. Tap to hear or add to your deck.
          </p>
          <div class="vocab-grid">
            ${APP_CONFIG.wordsOfTheDay.map(pw => {
              const saved = vocab.some(v => v.word.toLowerCase() === pw.word.toLowerCase());
              return `
                <div class="vocab-card" style="background: #FAFDFC;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <div class="vocab-word">${escapeHtml(pw.word)}</div>
                    <button type="button" class="chat-audio-btn wb-hear-btn" data-text="${encodeURIComponent(`${pw.word}. ${pw.example}`)}">
                      ${ICONS.speaker}
                    </button>
                  </div>
                  <div style="font-size: var(--text-xs); color: var(--color-text-light); margin-bottom: 4px;">
                    ${escapeHtml(pw.partOfSpeech)} &bull; ${escapeHtml(pw.phonetic)}
                  </div>
                  <div style="font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-3);">
                    ${escapeHtml(pw.meaning)}
                  </div>
                  <button type="button" class="btn ${saved ? 'btn-ghost' : 'btn-outline'} btn-sm wb-add-pw-btn" data-word="${escapeHtml(pw.word)}" ${saved ? 'disabled' : ''} style="width: 100%; min-height: 38px;">
                    ${saved ? `${ICONS.check} In Vault` : '+ Add to Vault'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${activeTab === 'upgrades' ? `
        <div class="card">
          <h3 style="margin-bottom: 6px;">${i18n.t('wordbook.upgradesTitle', 'Phrasing Upgrades Notebook')}</h3>
          <p style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
            Side-by-side improvements from your live AI conversations so you don't repeat small grammar slips.
          </p>

          ${mistakes.length === 0 ? `
            <p style="text-align: center; padding: var(--space-6); margin: 0;">
              No phrasing upgrades logged yet. Have a quick conversation in the Speaking Room!
            </p>
          ` : `
            <div style="display: flex; flex-direction: column; gap: var(--space-3);">
              ${mistakes.map(m => `
                <div class="notebook-paper" style="border-inline-start: 4px solid var(--color-green);">
                  <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
                    <div style="font-size: var(--text-base); color: var(--color-navy); font-weight: 600; line-height: 1.75;">
                      ${renderInlineDiff(m.original, m.corrected)}
                    </div>
                    <button type="button" class="chat-audio-btn wb-hear-btn" data-text="${encodeURIComponent(m.corrected)}" title="Hear upgraded phrasing">
                      ${ICONS.speaker}
                    </button>
                  </div>
                  <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
                    ${escapeHtml(m.explanation)}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      ` : ''}
    `;

    attachEvents(vocab);
  }

  function attachEvents(vocab) {
    container.querySelector('#wb-tab-deck').addEventListener('click', () => { activeTab = 'deck'; renderDom(); });
    container.querySelector('#wb-tab-flash').addEventListener('click', () => { activeTab = 'flashcards'; isFlipped = false; renderDom(); });
    container.querySelector('#wb-tab-upgrades').addEventListener('click', () => { activeTab = 'upgrades'; renderDom(); });

    const stage = container.querySelector('#flashcard-stage');
    if (stage) {
      stage.addEventListener('click', (e) => {
        if (e.target.closest('#flash-hear-btn')) return;
        isFlipped = !isFlipped;
        renderDom();
      });
    }

    container.querySelector('#flash-hear-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = vocab[cardIdx % vocab.length];
      if (card) speech.speak(card.word, { lang: 'en-IN', rate: 0.82 });
    });

    container.querySelector('#flash-flip-btn')?.addEventListener('click', () => {
      isFlipped = !isFlipped;
      renderDom();
    });

    container.querySelector('#flash-next-btn')?.addEventListener('click', () => {
      cardIdx = (cardIdx + 1) % Math.max(1, vocab.length);
      isFlipped = false;
      renderDom();
    });

    container.querySelector('#flash-prev-btn')?.addEventListener('click', () => {
      cardIdx = (cardIdx - 1 + Math.max(1, vocab.length)) % Math.max(1, vocab.length);
      isFlipped = false;
      renderDom();
    });

    container.querySelector('#wb-custom-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const word = container.querySelector('#wb-add-word')?.value.trim();
      const meaning = container.querySelector('#wb-add-meaning')?.value.trim();
      const example = container.querySelector('#wb-add-example')?.value.trim();
      if (!word || !meaning) return;
      const added = storage.addVocabularyWord({
        word,
        meaning,
        nativeMeaning: 'Custom word',
        example
      });
      customWordNotice = added ? `"${word}" saved to your Vault.` : `"${word}" is already in your Vault.`;
      renderDom();
    });

    container.querySelector('#wb-search-input')?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      const resultsEl = container.querySelector('#wb-vault-results');
      if (resultsEl) {
        resultsEl.innerHTML = renderVaultGridHtml(filterVocabulary(storage.get().vocabulary || []));
        bindVaultCardActions();
      }
    });

    container.querySelector('#wb-export-csv-btn')?.addEventListener('click', () => {
      const csvCell = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
      const rows = [
        ['Word', 'Meaning', 'Native Meaning', 'Example'],
        ...vocab.map(v => [v.word, v.meaning, v.nativeMeaning, v.example])
      ].map(r => r.map(csvCell).join(',')).join('\n');
      const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'speaksmart-vocabulary.csv';
      a.click();
      URL.revokeObjectURL(url);
    });

    container.querySelectorAll('.wb-hear-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        speech.speak(decodeURIComponent(btn.dataset.text), { lang: 'en-IN', rate: 0.88 });
      });
    });

    container.querySelectorAll('.wb-del-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        storage.removeVocabularyWord(btn.dataset.id);
        renderDom();
      });
    });

    container.querySelectorAll('.wb-add-pw-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const pw = APP_CONFIG.wordsOfTheDay.find(w => w.word === btn.dataset.word);
        if (pw) {
          storage.addVocabularyWord({
            word: pw.word,
            meaning: pw.meaning,
            nativeMeaning: `${pw.partOfSpeech} • ${pw.phonetic}`,
            example: pw.example
          });
          renderDom();
        }
      });
    });
  }

  const onFlashKey = (e) => {
    if (!container.isConnected) {
      document.removeEventListener('keydown', onFlashKey);
      return;
    }
    if (activeTab !== 'flashcards' || ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    const vocab = storage.get().vocabulary || [];
    if (!vocab.length) return;
    if (e.key === 'ArrowRight') {
      cardIdx = (cardIdx + 1) % vocab.length;
      isFlipped = false;
      renderDom();
    } else if (e.key === 'ArrowLeft') {
      cardIdx = (cardIdx - 1 + vocab.length) % vocab.length;
      isFlipped = false;
      renderDom();
    } else if (e.code === 'Space') {
      e.preventDefault();
      isFlipped = !isFlipped;
      renderDom();
    } else if (e.key.toLowerCase() === 'h') {
      const card = vocab[cardIdx % vocab.length];
      if (card) speech.speak(card.word, { lang: 'en-IN', rate: 0.82 });
    }
  };
  document.addEventListener('keydown', onFlashKey);

  renderDom();
  return container;
}
