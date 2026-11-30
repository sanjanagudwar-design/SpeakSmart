/**
 * SpeakSmart - Doubt Solver View
 * Chat for grammar and vocabulary questions in the native language or Hinglish.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';

const SAMPLE_DOUBTS = [
  "When to use 'since' vs 'for'?",
  "Difference between 'say' and 'tell'?",
  "Is 'Myself Rahul' grammatically correct in an interview?",
  "When should I use 'have been' instead of 'was'?",
  "How to use 'would have' and 'could have'?"
];

export function renderDoubtSolver(router) {
  const container = document.createElement('div');
  container.className = 'doubt-view';

  let doubtHistory = [];
  let isLoading = false;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);

  function renderDom() {
    container.innerHTML = `
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4);">
        <button id="back-home-btn" class="btn btn-outline btn-sm">← ${i18n.t('nav.home', 'Home')}</button>
        <span class="badge badge-navy">Hinglish & Native Supported</span>
      </div>

      <div style="margin-bottom: var(--space-6);">
        <h1 class="serif-heading">${i18n.t('doubt.title', 'Grammar & Doubt Solver')}</h1>
        <p>${i18n.t('doubt.subtitle', 'Ask anything! You can type in your native language, English, or mixed Hinglish.')}</p>
      </div>

      <!-- Sample Doubts -->
      <div style="margin-bottom: var(--space-4);">
        <div style="font-size: var(--text-xs); font-weight: 700; color: var(--color-text-muted); text-transform: uppercase;">
          ${i18n.t('doubt.sampleQuestions', 'Try asking:')}
        </div>
        <div class="sample-doubts-wrap">
          ${SAMPLE_DOUBTS.map(sample => `
            <button class="doubt-chip" data-q="${sample}">${sample}</button>
          `).join('')}
        </div>
      </div>

      <!-- Input Box -->
      <div class="card" style="padding: var(--space-4); margin-bottom: var(--space-6);">
        <div style="display: flex; gap: var(--space-2);">
          <input 
            type="text" 
            id="doubt-input" 
            class="chat-text-input" 
            style="background: var(--color-bg); padding: var(--space-3); border-radius: var(--radius-md);"
            placeholder="${i18n.t('doubt.placeholder', 'e.g., When should I use since vs for?')}"
          />
          <button id="ask-btn" class="btn btn-primary" ${isLoading ? 'disabled' : ''}>
            ${isLoading ? 'Thinking...' : 'Ask AI'}
          </button>
        </div>
      </div>

      <!-- Live Answers List -->
      <div id="doubts-answers-list" style="display: flex; flex-direction: column; gap: var(--space-6);">
        ${doubtHistory.map(item => `
          <div class="card" style="border-inline-start: 4px solid var(--color-green);">
            <div style="font-weight: 700; font-size: 1.125rem; color: var(--color-navy); margin-bottom: var(--space-3);">
              ❓ "${item.question}"
            </div>

            <div style="font-size: var(--text-base); color: var(--color-navy); line-height: 1.6; margin-bottom: var(--space-4);">
              ${item.answer.directAnswer}
            </div>

            <!-- English Examples -->
            ${item.answer.englishExamples ? `
              <div style="background: var(--color-bg); padding: var(--space-3); border-radius: var(--radius-md); margin-bottom: var(--space-3);">
                <div style="font-weight: 700; font-size: var(--text-xs); color: var(--color-green); text-transform: uppercase; margin-bottom: var(--space-2);">
                  ✨ English Examples
                </div>
                ${item.answer.englishExamples.map(ex => `
                  <div style="margin-bottom: var(--space-2); display: flex; align-items: center; justify-content: space-between;">
                    <div>
                      <strong style="color: var(--color-navy);">"${ex.sentence}"</strong>
                      <div style="font-size: var(--text-xs); color: var(--color-text-muted);">${ex.meaning}</div>
                    </div>
                    <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(ex.sentence)}" title="Listen">
                      🔊
                    </button>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <!-- Common Mistake -->
            ${item.answer.commonMistake ? `
              <div style="font-size: var(--text-sm); color: #991b1b; background: #fee2e2; padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); margin-bottom: var(--space-2);">
                ⚠️ <strong>Common Mistake:</strong> ${item.answer.commonMistake}
              </div>
            ` : ''}

            <!-- Pro Tip -->
            ${item.answer.proTip ? `
              <div style="font-size: var(--text-sm); color: #925303; background: var(--color-amber-light); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm);">
                💡 <strong>Pro Tip:</strong> ${item.answer.proTip}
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
        const text = decodeURIComponent(btn.dataset.text);
        speech.speak(text, { lang: 'en-IN' });
      });
    });
  }

  async function handleAsk(question) {
    if (isLoading) return;
    isLoading = true;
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
      doubtHistory.unshift({
        question,
        answer: {
          directAnswer: "AI is currently unavailable to answer this doubt. Please verify your connection and try again.",
          englishExamples: [],
          commonMistake: null,
          proTip: null
        }
      });
    } finally {
      isLoading = false;
      renderDom();
    }
  }

  renderDom();
  return container;
}
