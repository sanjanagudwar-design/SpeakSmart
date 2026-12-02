/**
 * SpeakSmart - Doubt Solver View
 * Chat for grammar and vocabulary questions in native language or Hinglish.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';
import { ICONS } from '../icons.js';

const SAMPLE_DOUBTS = [
  "When to use 'since' vs 'for'?",
  "Difference between 'say' and 'tell'?",
  "Is 'Myself Rahul' grammatically correct?",
  "When should I use 'have been' instead of 'was'?",
  "How to use 'would have' and 'could have'?"
];

export function renderDoubtSolver(router) {
  const container = document.createElement('div');
  container.className = 'doubt-view view-enter';

  let doubtHistory = [];
  let isLoading = false;
  let lastError = null;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);

  function renderDom() {
    container.innerHTML = `
      <div class="coach-header-bar" style="border-bottom: none; margin-bottom: var(--space-2);">
        <button id="back-home-btn" class="btn btn-outline btn-sm">
          <span class="flip-rtl">${ICONS.arrowLeft}</span>
          <span>${i18n.t('nav.home', 'Home')}</span>
        </button>
        <span class="badge badge-navy">${ICONS.lightbulb} ${nativeMeta.nativeName} &amp; Hinglish</span>
      </div>

      <div style="margin-bottom: var(--space-5);">
        <h1 class="serif-heading" style="margin-bottom: 4px;">${i18n.t('doubt.title', 'Grammar & Doubt Solver')}</h1>
        <p style="margin-bottom: 0;">${i18n.t('doubt.subtitle', 'Ask anything! You can type in your native language, English, or mixed Hinglish.')}</p>
      </div>

      <div style="margin-bottom: var(--space-3);">
        <div style="font-size: var(--text-xs); font-weight: 700; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.04em;">
          ${i18n.t('doubt.sampleQuestions', 'Try asking:')}
        </div>
        <div class="sample-doubts-wrap">
          ${SAMPLE_DOUBTS.map(sample => `
            <button class="doubt-chip" data-q="${sample}">${sample}</button>
          `).join('')}
        </div>
      </div>

      <div class="card" style="padding: var(--space-4); margin-bottom: var(--space-6);">
        <div class="chat-input-bar" style="border: none; box-shadow: none; padding: 0;">
          <input
            type="text"
            id="doubt-input"
            class="chat-text-input"
            style="background: var(--color-bg); padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); border: 1px solid var(--color-card-border);"
            placeholder="${i18n.t('doubt.placeholder', 'e.g., When should I use since vs for?')}"
            ${isLoading ? 'disabled' : ''}
          />
          <button id="ask-btn" class="btn btn-primary" ${isLoading ? 'disabled' : ''}>
            ${ICONS.send}
            <span>${isLoading ? 'Thinking...' : 'Ask AI'}</span>
          </button>
        </div>
      </div>

      ${lastError ? `
        <div class="alert-banner alert-danger">
          <span style="flex-shrink: 0;">${ICONS.alert}</span>
          <div><strong>AI is unavailable, try again.</strong> ${lastError}</div>
        </div>
      ` : ''}

      <div id="doubts-answers-list" style="display: flex; flex-direction: column; gap: var(--space-5); padding-bottom: var(--space-8);">
        ${doubtHistory.map(item => `
          <div class="card" style="border-inline-start: 4px solid var(--color-green);">
            <div style="font-weight: 700; font-size: 1.1rem; color: var(--color-navy); margin-bottom: var(--space-3);">
              "${item.question}"
            </div>

            <div style="font-size: var(--text-base); color: var(--color-navy); line-height: 1.65; margin-bottom: var(--space-4);">
              ${item.answer.directAnswer}
            </div>

            ${item.answer.englishExamples && item.answer.englishExamples.length ? `
              <div style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-4); border-radius: var(--radius-md); margin-bottom: var(--space-3);">
                <div style="font-weight: 700; font-size: var(--text-xs); color: var(--color-green-hover); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: var(--space-2);">
                  English Examples
                </div>
                ${item.answer.englishExamples.map(ex => `
                  <div style="margin-bottom: var(--space-2); display: flex; align-items: center; justify-content: space-between; gap: var(--space-2);">
                    <div>
                      <strong style="color: var(--color-navy);">"${ex.sentence}"</strong>
                      <div style="font-size: var(--text-xs); color: var(--color-text-muted);">${ex.meaning}</div>
                    </div>
                    <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(ex.sentence)}" title="Listen">
                      ${ICONS.speaker}
                    </button>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${item.answer.commonMistake ? `
              <div style="font-size: var(--text-sm); color: #991b1b; background: var(--color-danger-light); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); margin-bottom: var(--space-2); display: flex; align-items: flex-start; gap: 8px;">
                <span style="flex-shrink: 0; margin-top: 2px;">${ICONS.alert}</span>
                <div><strong>Common Mistake:</strong> ${item.answer.commonMistake}</div>
              </div>
            ` : ''}

            ${item.answer.proTip ? `
              <div style="font-size: var(--text-sm); color: #825403; background: var(--color-amber-light); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); display: flex; align-items: flex-start; gap: 8px;">
                <span style="flex-shrink: 0; margin-top: 2px;">${ICONS.lightbulb}</span>
                <div><strong>Pro Tip:</strong> ${item.answer.proTip}</div>
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    `;

    attachEvents();
  }

  function attachEvents() {
    container.querySelector('#back-home-btn').addEventListener('click', () => router.navigate('home'));

    const input = container.querySelector('#doubt-input');
    const askBtn = container.querySelector('#ask-btn');

    askBtn.addEventListener('click', () => {
      const q = input.value.trim();
      if (q) handleAsk(q);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const q = input.value.trim();
        if (q) handleAsk(q);
      }
    });

    container.querySelectorAll('.doubt-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        handleAsk(chip.dataset.q);
      });
    });

    container.querySelectorAll('.replay-speech-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        speech.speak(decodeURIComponent(btn.dataset.text), { lang: 'en-IN' });
      });
    });
  }

  async function handleAsk(question) {
    if (isLoading) return;
    isLoading = true;
    lastError = null;
    renderDom();

    try {
      const solution = await ai.solveDoubt({
        question,
        nativeLanguage: nativeMeta.name
      });

      doubtHistory.unshift({
        question,
        answer: solution
      });
    } catch (err) {
      console.error('Doubt error:', err);
      lastError = err.message || i18n.t('errors.aiUnavailable', 'AI is unavailable, try again.');
    } finally {
      isLoading = false;
      renderDom();
    }
  }

  renderDom();
  return container;
}
