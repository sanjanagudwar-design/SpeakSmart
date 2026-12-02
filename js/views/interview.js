/**
 * SpeakSmart - Job Interview Practice View
 * 6 Industries (IT, BPO, Banking, Sales, Teaching, General),
 * AI HR questions & native tips, plus end-of-session performance report.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';
import { ICONS } from '../icons.js';

export function renderInterview(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container view-enter';

  let selectedIndustry = null;
  let isInterviewFinished = false;
  let questionNumber = 1;
  let currentTip = null;
  let conversationHistory = [];
  let isListening = false;
  let isAiSpeaking = false;
  let isProcessing = false;
  let lastError = null;
  let finalReport = null;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);

  function renderDom() {
    if (!selectedIndustry) {
      container.classList.remove('coach-studio-height');
      renderIndustryPicker();
      return;
    }
    if (isInterviewFinished) {
      container.classList.remove('coach-studio-height');
      renderReport();
      return;
    }
    container.classList.add('coach-studio-height');
    renderInterviewSession();
  }

  function renderIndustryPicker() {
    container.innerHTML = `
      <div class="coach-header-bar" style="border-bottom: none; margin-bottom: var(--space-2);">
        <button id="back-home-btn" class="btn btn-outline btn-sm">
          <span class="flip-rtl">${ICONS.arrowLeft}</span>
          <span>${i18n.t('nav.home', 'Home')}</span>
        </button>
        <span class="badge badge-amber">${ICONS.briefcase} Mock HR Simulation</span>
      </div>

      <div style="text-align: center; margin-bottom: var(--space-4);">
        <h1 class="serif-heading">${i18n.t('interview.title', 'Job Interview Simulation')}</h1>
        <p>${i18n.t('interview.chooseIndustry', 'Choose your target industry:')}</p>
      </div>

      <div class="industry-selector-grid">
        ${APP_CONFIG.interviewIndustries.map(ind => `
          <div class="industry-card" data-id="${ind.id}" data-title="${ind.title}">
            <div class="icon-pill icon-pill-green" style="margin-bottom: var(--space-2);">
              ${ICONS[ind.iconKey] || ICONS.briefcase}
            </div>
            <div class="industry-title">${ind.title}</div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); line-height: 1.4;">
              ${ind.focus}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    container.querySelector('#back-home-btn').addEventListener('click', () => router.navigate('home'));
    container.querySelectorAll('.industry-card').forEach(card => {
      card.addEventListener('click', () => {
        selectedIndustry = card.dataset.title;
        startInterview();
      });
    });
  }

  function startInterview() {
    questionNumber = 1;
    currentTip = null;
    lastError = null;
    conversationHistory = [];

    const firstQuestion = `Welcome to your ${selectedIndustry} mock interview. Let us begin: Could you please introduce yourself and tell me why you are interested in this role?`;
    conversationHistory.push({
      sender: 'ai',
      text: firstQuestion
    });

    renderDom();
    speakAi(firstQuestion);
  }

  function renderInterviewSession() {
    container.innerHTML = `
      <div class="coach-header-bar">
        <div style="display: flex; align-items: center; gap: var(--space-2);">
          <button id="exit-interview-btn" class="btn btn-outline btn-sm">
            <span class="flip-rtl">${ICONS.arrowLeft}</span>
            <span>Exit</span>
          </button>
          <span style="font-weight: 700; color: var(--color-navy); display: inline-flex; align-items: center; gap: 6px;">
            <span style="color: var(--color-amber-text);">${ICONS.briefcase}</span>
            <span>${selectedIndustry}</span>
          </span>
        </div>
        <div style="display: flex; gap: 6px; align-items: center;">
          <span class="badge badge-navy">Q ${questionNumber} / 4</span>
          <button id="finish-now-btn" class="btn btn-primary btn-sm">
            ${i18n.t('interview.finishBtn', 'End & Report')}
          </button>
        </div>
      </div>

      ${lastError ? `
        <div class="alert-banner alert-danger">
          <span style="flex-shrink: 0;">${ICONS.alert}</span>
          <div><strong>AI is unavailable, try again.</strong> ${lastError}</div>
        </div>
      ` : ''}

      <div class="chat-messages-stream" id="messages-stream">
        ${conversationHistory.map(msg => `
          <div class="chat-bubble ${msg.sender === 'ai' ? 'chat-bubble-ai' : 'chat-bubble-user'}">
            <span>${msg.text}</span>
            ${msg.sender === 'ai' ? `
              <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.text)}" title="Listen again">
                ${ICONS.speaker}
              </button>
            ` : ''}
          </div>
        `).join('')}

        ${currentTip ? `
          <div class="card" style="background: #fffcf4; border-inline-start: 4px solid var(--color-amber); padding: var(--space-4);">
            <div style="display: flex; align-items: center; gap: 6px; font-weight: 700; color: #8c5a03; font-size: var(--text-sm); margin-bottom: 4px;">
              ${ICONS.lightbulb}
              <span>${i18n.t('interview.tips', 'Interview Tip')} (${nativeMeta.nativeName}):</span>
            </div>
            <div style="font-size: var(--text-sm); color: var(--color-navy);">
              ${currentTip}
            </div>
          </div>
        ` : ''}
      </div>

      <div class="mic-control-center">
        <div class="audio-waveform ${isListening || isAiSpeaking || isProcessing ? 'active' : ''}">
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
        </div>

        <div class="mic-btn-pulse-wrap">
          <button id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}" ${isProcessing ? 'disabled' : ''}>
            ${isListening ? ICONS.stop : ICONS.micLarge}
          </button>
          <div class="pulse-ring"></div>
        </div>

        <div id="mic-status-label" style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy);">
          ${isProcessing
            ? 'Reviewing your answer...'
            : (isListening ? 'Listening to your answer...' : (isAiSpeaking ? 'Interviewer is speaking...' : 'Tap mic and give your answer in English'))}
        </div>
      </div>

      <div class="chat-input-bar">
        <input
          type="text"
          id="chat-text-input"
          class="chat-text-input"
          placeholder="Or type your interview answer in English..."
          ${isProcessing ? 'disabled' : ''}
        />
        <button id="send-text-btn" class="btn btn-primary btn-sm" ${isProcessing ? 'disabled' : ''}>
          ${ICONS.send}
          <span>Submit</span>
        </button>
      </div>
    `;

    attachSessionEvents();
    scrollChatToBottom();
  }

  function attachSessionEvents() {
    container.querySelector('#exit-interview-btn').addEventListener('click', () => {
      speech.stopSpeaking();
      speech.stopListening();
      router.navigate('home');
    });

    container.querySelector('#finish-now-btn').addEventListener('click', finalizeReport);

    container.querySelectorAll('.replay-speech-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        speakAi(decodeURIComponent(btn.dataset.text));
      });
    });

    const micBtn = container.querySelector('#mic-toggle-btn');
    if (micBtn) micBtn.addEventListener('click', toggleListening);

    const input = container.querySelector('#chat-text-input');
    const sendBtn = container.querySelector('#send-text-btn');

    sendBtn.addEventListener('click', () => {
      const val = input.value.trim();
      if (val) {
        handleUserAnswer(val);
        input.value = '';
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = input.value.trim();
        if (val) {
          handleUserAnswer(val);
          input.value = '';
        }
      }
    });
  }

  function toggleListening() {
    if (isListening) {
      speech.stopListening();
      isListening = false;
      renderDom();
    } else {
      speech.stopSpeaking();
      lastError = null;
      speech.startListening({
        lang: 'en-IN',
        onStart: () => {
          isListening = true;
          renderDom();
        },
        onInterim: (interim) => {
          const status = container.querySelector('#mic-status-label');
          if (status) status.innerText = `"${interim}..."`;
        },
        onResult: (finalText) => {
          isListening = false;
          handleUserAnswer(finalText);
        },
        onError: (err) => {
          isListening = false;
          lastError = err.message || 'Microphone permission error.';
          renderDom();
        },
        onEnd: () => {
          isListening = false;
          renderDom();
        }
      });
    }
  }

  async function handleUserAnswer(answer) {
    lastError = null;
    conversationHistory.push({
      sender: 'user',
      text: answer
    });
    isProcessing = true;
    renderDom();

    try {
      const aiTurn = await ai.interviewTurn({
        industry: selectedIndustry,
        questionNumber,
        userMessage: answer,
        history: conversationHistory,
        nativeLanguage: nativeMeta.name
      });

      currentTip = aiTurn.tip;
      isProcessing = false;

      if (aiTurn.nextQuestion && questionNumber < 4) {
        questionNumber++;
        const nextText = `${aiTurn.acknowledgment} Next question: ${aiTurn.nextQuestion}`;
        conversationHistory.push({
          sender: 'ai',
          text: nextText
        });
        renderDom();
        speakAi(nextText);
      } else {
        finalizeReport();
      }
    } catch (err) {
      console.error('Interview turn error:', err);
      isProcessing = false;
      lastError = err.message || i18n.t('errors.aiUnavailable', 'AI is unavailable, try again.');
      renderDom();
    }
  }

  async function finalizeReport() {
    speech.stopSpeaking();
    speech.stopListening();

    container.innerHTML = `
      <div class="card" style="text-align: center; padding: var(--space-12) var(--space-6); margin-top: var(--space-6);">
        <div class="audio-waveform active" style="justify-content: center; margin-bottom: var(--space-4);">
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
        </div>
        <h2 class="serif-heading">Generating HR Evaluation Report...</h2>
        <p>Reviewing your responses, clarity, and workplace communication.</p>
      </div>
    `;

    try {
      finalReport = await ai.generateInterviewReport({
        industry: selectedIndustry,
        transcript: conversationHistory,
        nativeLanguage: nativeMeta.name
      });
      isInterviewFinished = true;
      renderDom();
    } catch (err) {
      console.error('Report generation error:', err);
      finalReport = null;
      lastError = err.message || i18n.t('errors.aiUnavailable', 'AI is unavailable, try again.');
      isInterviewFinished = true;
      renderDom();
    }
  }

  function renderReport() {
    if (!finalReport) {
      container.innerHTML = `
        <div class="card" style="padding: var(--space-8); max-width: 680px; margin-inline: auto; text-align: center;">
          <div class="icon-pill icon-pill-amber" style="margin-inline: auto; margin-bottom: var(--space-3);">${ICONS.alert}</div>
          <h2 class="serif-heading" style="margin-bottom: var(--space-2);">Report Could Not Be Generated</h2>
          <p>${lastError || i18n.t('errors.aiUnavailable', 'AI is unavailable, try again.')}</p>
          <div style="display: flex; gap: var(--space-3); justify-content: center; margin-top: var(--space-4);">
            <button id="retry-report-btn" class="btn btn-primary">${ICONS.refresh} Try Again</button>
            <button id="done-report-btn" class="btn btn-outline">Back to Home</button>
          </div>
        </div>
      `;
      container.querySelector('#retry-report-btn').addEventListener('click', () => {
        isInterviewFinished = false;
        finalizeReport();
      });
      container.querySelector('#done-report-btn').addEventListener('click', () => router.navigate('home'));
      return;
    }

    container.innerHTML = `
      <div class="card" style="padding: var(--space-8); max-width: 720px; margin-inline: auto;">
        <div style="text-align: center; margin-bottom: var(--space-6);">
          <span class="badge badge-green" style="margin-bottom: var(--space-2);">Mock Session Completed</span>
          <h1 class="serif-heading">${i18n.t('interview.reportTitle', 'Interview Performance Report')}</h1>
          <p style="color: var(--color-navy); font-weight: 600;">${selectedIndustry}</p>
        </div>

        <div class="score-meter-wrap">
          <div class="score-circle">${finalReport.readinessScore}%</div>
          <div class="score-sublabel" style="margin-top: var(--space-2); font-weight: 700;">
            ${i18n.t('interview.readiness', 'Interview Readiness Score')}
          </div>
        </div>

        <div style="margin-bottom: var(--space-6);">
          <h3 style="color: var(--color-green-hover); margin-bottom: var(--space-3); display: flex; align-items: center; gap: 8px;">
            ${ICONS.check} ${i18n.t('interview.strengths', 'Key Strengths Demonstrated')}
          </h3>
          <ul style="list-style-type: none; display: flex; flex-direction: column; gap: var(--space-2);">
            ${(finalReport.strengths || []).map(s => `
              <li style="padding: var(--space-3); background: var(--color-green-light); border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 600; color: #0a6644;">
                ${s}
              </li>
            `).join('')}
          </ul>
        </div>

        <div style="margin-bottom: var(--space-6);">
          <h3 style="color: #b91c1c; margin-bottom: var(--space-3); display: flex; align-items: center; gap: 8px;">
            ${ICONS.target} ${i18n.t('interview.fixes', 'Recommended Fixes & Improvements')}
          </h3>
          <ul style="list-style-type: none; display: flex; flex-direction: column; gap: var(--space-2);">
            ${(finalReport.fixes || []).map(f => `
              <li style="padding: var(--space-3); background: var(--color-danger-light); border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 600; color: #991b1b;">
                ${f}
              </li>
            `).join('')}
          </ul>
        </div>

        <div style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-4); border-radius: var(--radius-md); margin-bottom: var(--space-6);">
          <strong>HR Summary:</strong> ${finalReport.verdict}
        </div>

        <div style="display: flex; gap: var(--space-3); justify-content: center; flex-wrap: wrap;">
          <button id="retry-interview-btn" class="btn btn-outline">
            ${ICONS.refresh}
            <span>Practice Another Sector</span>
          </button>
          <button id="done-report-btn" class="btn btn-primary">
            <span>Back to Home</span>
            <span class="flip-rtl">${ICONS.arrowRight}</span>
          </button>
        </div>
      </div>
    `;

    container.querySelector('#retry-interview-btn').addEventListener('click', () => {
      selectedIndustry = null;
      isInterviewFinished = false;
      finalReport = null;
      renderDom();
    });

    container.querySelector('#done-report-btn').addEventListener('click', () => {
      router.navigate('home');
    });
  }

  function speakAi(text) {
    isAiSpeaking = true;
    speech.speak(text, {
      lang: 'en-IN',
      onEnd: () => { isAiSpeaking = false; renderDom(); },
      onError: () => { isAiSpeaking = false; renderDom(); }
    });
  }

  function scrollChatToBottom() {
    const stream = container.querySelector('#messages-stream');
    if (stream) stream.scrollTop = stream.scrollHeight;
  }

  renderDom();
  return container;
}
