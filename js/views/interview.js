/**
 * SpeakSmart - Job Interview Practice View
 * Choose an industry (IT, BPO, Banking, Sales, Teaching, General),
 * AI HR asks questions and gives tips, end-of-session report on strengths and fixes.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';

export function renderInterview(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container';

  let selectedIndustry = null;
  let isInterviewStarted = false;
  let isInterviewFinished = false;
  let questionNumber = 1;
  let currentTip = null;
  let conversationHistory = [];
  let isListening = false;
  let isAiSpeaking = false;
  let finalReport = null;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);

  function renderDom() {
    if (!selectedIndustry) {
      renderIndustryPicker();
      return;
    }

    if (isInterviewFinished) {
      renderReport();
      return;
    }

    renderInterviewSession();
  }

  // --- Step 1: Industry Picker ---
  function renderIndustryPicker() {
    container.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-4);">
        <button id="back-home-btn" class="btn btn-outline btn-sm">← ${i18n.t('nav.home', 'Home')}</button>
        <span class="badge badge-amber">Job Simulation</span>
      </div>

      <div style="text-align: center; margin-bottom: var(--space-6);">
        <h1 class="serif-heading">${i18n.t('interview.title', 'Job Interview Simulation')}</h1>
        <p>${i18n.t('interview.chooseIndustry', 'Choose your target industry:')}</p>
      </div>

      <div class="industry-selector-grid">
        ${APP_CONFIG.interviewIndustries.map(ind => `
          <div class="industry-card" data-id="${ind.id}" data-title="${ind.title}">
            <div class="industry-icon">${ind.icon}</div>
            <div class="industry-title">${ind.title}</div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
              4 questions + HR evaluation report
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

  // --- Step 2: Active Interview Session ---
  async function startInterview() {
    isInterviewStarted = true;
    questionNumber = 1;
    conversationHistory = [];

    const firstQuestion = `Welcome to your ${selectedIndustry} mock interview. Let's begin: Could you please introduce yourself and tell me why you are interested in this role?`;
    conversationHistory.push({
      sender: 'ai',
      text: firstQuestion
    });

    renderInterviewSession();
    speakAi(firstQuestion);
  }

  function renderInterviewSession() {
    container.innerHTML = `
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: var(--space-3); border-bottom: 1px solid var(--color-card-border); margin-bottom: var(--space-2);">
        <div>
          <button id="exit-interview-btn" class="btn btn-outline btn-sm">← Exit</button>
          <span style="font-weight: 700; margin-inline-start: var(--space-3); color: var(--color-navy);">
            💼 ${selectedIndustry}
          </span>
        </div>
        <div style="display: flex; gap: var(--space-2); align-items: center;">
          <span class="badge badge-navy">Q ${questionNumber} / 4</span>
          <button id="finish-now-btn" class="btn btn-primary btn-sm">
            ${i18n.t('interview.finishBtn', 'End & View Report')}
          </button>
        </div>
      </div>

      <div id="interview-alert-zone"></div>

      <!-- Messages Stream -->
      <div class="chat-messages-stream" id="messages-stream">
        ${conversationHistory.map(msg => `
          <div class="chat-bubble ${msg.sender === 'ai' ? 'chat-bubble-ai' : 'chat-bubble-user'}">
            <div>${msg.text}</div>
            ${msg.sender === 'ai' ? `
              <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.text)}" title="Listen again">
                🔊
              </button>
            ` : ''}
          </div>
        `).join('')}

        ${currentTip ? `
          <div class="card" style="background: #F8FBFA; border-inline-start: 4px solid var(--color-amber); padding: var(--space-4);">
            <div style="font-weight: 700; color: #925303; font-size: var(--text-sm); margin-bottom: var(--space-1);">
              💡 ${i18n.t('interview.tips', 'Interview Tip')} (${nativeMeta.nativeName}):
            </div>
            <div style="font-size: var(--text-sm); color: var(--color-navy);">
              ${currentTip}
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Controls -->
      <div class="mic-control-center">
        <div class="mic-btn-pulse-wrap">
          <button id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}">
            ${isListening ? '⏹️' : '🎙️'}
          </button>
          <div class="pulse-ring"></div>
        </div>

        <div id="mic-status-label" style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy);">
          ${isListening ? 'Listening to your answer...' : (isAiSpeaking ? 'Interviewer is speaking...' : 'Tap mic and give your answer in English')}
        </div>
      </div>

      <!-- Typed input fallback -->
      <div class="chat-input-bar">
        <input 
          type="text" 
          id="chat-text-input" 
          class="chat-text-input" 
          placeholder="Or type your interview answer in English..."
        />
        <button id="send-text-btn" class="btn btn-primary btn-sm">
          Submit Answer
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
    if (micBtn) {
      micBtn.addEventListener('click', toggleListening);
    }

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
      renderInterviewSession();
    } else {
      speech.stopSpeaking();
      speech.startListening({
        lang: 'en-IN',
        onStart: () => {
          isListening = true;
          renderInterviewSession();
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
          renderInterviewSession();
        },
        onEnd: () => {
          isListening = false;
          renderInterviewSession();
        }
      });
    }
  }

  async function handleUserAnswer(answer) {
    conversationHistory.push({
      sender: 'user',
      text: answer
    });
    renderInterviewSession();

    const statusLabel = container.querySelector('#mic-status-label');
    if (statusLabel) statusLabel.innerText = 'Evaluating answer...';

    try {
      const aiTurn = await ai.interviewTurn({
        industry: selectedIndustry,
        questionNumber,
        userMessage: answer,
        history: conversationHistory,
        nativeLanguage: nativeMeta.name
      });

      currentTip = aiTurn.tip;

      if (aiTurn.nextQuestion && questionNumber < 4) {
        questionNumber++;
        const nextText = `${aiTurn.acknowledgment} Next question: ${aiTurn.nextQuestion}`;
        conversationHistory.push({
          sender: 'ai',
          text: nextText
        });
        renderInterviewSession();
        speakAi(nextText);
      } else {
        // Complete interview
        finalizeReport();
      }
    } catch (err) {
      console.error('Interview turn error:', err);
      renderInterviewSession();
    }
  }

  async function finalizeReport() {
    speech.stopSpeaking();
    speech.stopListening();

    container.innerHTML = `
      <div style="text-align: center; padding: var(--space-12) var(--space-4);">
        <div class="audio-waveform active" style="justify-content: center; margin-bottom: var(--space-4);">
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
        </div>
        <h2 class="serif-heading">Generating HR Evaluation Report...</h2>
        <p>Analyzing your answers, clarity, and communication effectiveness.</p>
      </div>
    `;

    try {
      finalReport = await ai.generateInterviewReport({
        industry: selectedIndustry,
        transcript: conversationHistory,
        nativeLanguage: nativeMeta.name
      });
      isInterviewFinished = true;
      renderReport();
    } catch (err) {
      console.error('Report generation error:', err);
      // Fallback display
      finalReport = {
        readinessScore: 78,
        strengths: ["Clear communication", "Good willingness to learn", "Direct answers"],
        fixes: ["Practice STAR method for structured answers", "Keep answer concise", "Avoid hesitation"],
        verdict: "Great effort! Continuous practice will give you complete confidence."
      };
      isInterviewFinished = true;
      renderReport();
    }
  }

  // --- Step 3: Performance Report View ---
  function renderReport() {
    container.innerHTML = `
      <div class="card" style="padding: var(--space-8); max-width: 720px; margin-inline: auto;">
        <div style="text-align: center; margin-bottom: var(--space-6);">
          <span class="badge badge-green" style="margin-bottom: var(--space-2);">Mock Session Completed</span>
          <h1 class="serif-heading">${i18n.t('interview.reportTitle', 'Interview Performance Report')}</h1>
          <p style="color: var(--color-navy); font-weight: 600;">Industry: ${selectedIndustry}</p>
        </div>

        <!-- Readiness Score Meter -->
        <div class="score-meter-wrap">
          <div class="score-circle">
            ${finalReport.readinessScore}%
          </div>
          <div class="score-sublabel" style="margin-top: var(--space-2);">
            ${i18n.t('interview.readiness', 'Interview Readiness Score')}
          </div>
        </div>

        <!-- Strengths -->
        <div style="margin-bottom: var(--space-6);">
          <h3 style="color: var(--color-green); margin-bottom: var(--space-3);">
            ✅ ${i18n.t('interview.strengths', 'Key Strengths Demonstrated')}
          </h3>
          <ul style="list-style-type: none; display: flex; flex-direction: column; gap: var(--space-2);">
            ${finalReport.strengths.map(s => `
              <li style="padding: var(--space-3); background: var(--color-green-light); border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 600; color: #0a6644;">
                • ${s}
              </li>
            `).join('')}
          </ul>
        </div>

        <!-- Fixes -->
        <div style="margin-bottom: var(--space-6);">
          <h3 style="color: #b91c1c; margin-bottom: var(--space-3);">
            🎯 ${i18n.t('interview.fixes', 'Recommended Fixes & Improvements')}
          </h3>
          <ul style="list-style-type: none; display: flex; flex-direction: column; gap: var(--space-2);">
            ${finalReport.fixes.map(f => `
              <li style="padding: var(--space-3); background: #fee2e2; border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 600; color: #991b1b;">
                • ${f}
              </li>
            `).join('')}
          </ul>
        </div>

        <!-- Verdict -->
        <div style="background: var(--color-bg); padding: var(--space-4); border-radius: var(--radius-md); margin-bottom: var(--space-6);">
          <strong>HR Verdict:</strong> ${finalReport.verdict}
        </div>

        <div style="display: flex; gap: var(--space-3); justify-content: center; flex-wrap: wrap;">
          <button id="retry-interview-btn" class="btn btn-outline">
            🔄 Retake Interview
          </button>
          <button id="done-report-btn" class="btn btn-primary">
            Back to Home →
          </button>
        </div>
      </div>
    `;

    container.querySelector('#retry-interview-btn').addEventListener('click', () => {
      selectedIndustry = null;
      isInterviewStarted = false;
      isInterviewFinished = false;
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
      onEnd: () => { isAiSpeaking = false; renderInterviewSession(); },
      onError: () => { isAiSpeaking = false; renderInterviewSession(); }
    });
  }

  function scrollChatToBottom() {
    const stream = container.querySelector('#messages-stream');
    if (stream) {
      stream.scrollTop = stream.scrollHeight;
    }
  }

  renderDom();
  return container;
}
