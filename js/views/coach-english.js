/**
 * SpeakSmart - AI Coach (English Only) View
 * Hero Feature: 1-on-1 spoken conversation in English with real-time feedback.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';

export function renderCoachEnglish(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container';

  let isListening = false;
  let isAiSpeaking = false;
  let conversationHistory = [];
  let currentFeedback = null;
  let sessionStartTime = Date.now();
  let speechDurationSeconds = 0;
  let turnStartTime = 0;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);
  const userLevel = data.profile.level || 'Basic';

  // Initial welcome message from AI
  const initialGreeting = `Hello! I am your SpeakSmart AI English coach. How was your day today, and what would you like to talk about?`;

  function init() {
    conversationHistory.push({
      sender: 'ai',
      text: initialGreeting
    });
    // Auto speak initial greeting if enabled
    setTimeout(() => {
      speakAiResponse(initialGreeting);
    }, 400);
    renderDom();
  }

  function renderDom() {
    container.innerHTML = `
      <!-- Top Session Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: var(--space-3); border-bottom: 1px solid var(--color-card-border); margin-bottom: var(--space-2);">
        <div>
          <button id="back-home-btn" class="btn btn-outline btn-sm">← ${i18n.t('nav.home', 'Home')}</button>
          <span style="font-weight: 700; margin-inline-start: var(--space-3); color: var(--color-navy);">
            🎙️ ${i18n.t('coach.englishTitle', '1-on-1 AI Voice Coach (English)')}
          </span>
        </div>
        <div style="display: flex; gap: var(--space-2); align-items: center;">
          <span class="badge badge-green">Level: ${userLevel}</span>
          <button id="end-call-btn" class="btn btn-outline btn-sm" style="color: var(--color-danger); border-color: #fca5a5;">
            ${i18n.t('coach.endCall', 'End Session')}
          </button>
        </div>
      </div>

      <!-- Live Error / Notice Banner -->
      <div id="coach-alert-zone"></div>

      <!-- Messages Stream -->
      <div class="chat-messages-stream" id="messages-stream">
        ${conversationHistory.map(msg => `
          <div class="chat-bubble ${msg.sender === 'ai' ? 'chat-bubble-ai' : 'chat-bubble-user'}">
            <span>${msg.text}</span>
            ${msg.sender === 'ai' ? `
              <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.text)}" title="Listen again">
                🔊
              </button>
            ` : ''}
          </div>
        `).join('')}

        <!-- Latest Coach Feedback Box -->
        ${currentFeedback ? `
          <div class="feedback-box">
            <div class="feedback-header">
              <span style="font-weight: 700; font-size: var(--text-sm); color: var(--color-navy);">
                💡 ${i18n.t('coach.feedbackTitle', 'Coach Feedback & Corrections')}
              </span>
              <span class="badge badge-green">Instant Tip</span>
            </div>

            <!-- 1. Grammar Correction -->
            <div class="feedback-item">
              <div class="feedback-icon-box icon-correction">🎯</div>
              <div class="feedback-body">
                <div class="feedback-label" style="color: #b91c1c;">${i18n.t('coach.correction', 'Grammar Correction')}</div>
                <div class="feedback-content">${currentFeedback.correction}</div>
              </div>
            </div>

            <!-- 2. Pronunciation Tip -->
            <div class="feedback-item">
              <div class="feedback-icon-box icon-pronunciation">🗣️</div>
              <div class="feedback-body">
                <div class="feedback-label" style="color: #0369a1;">${i18n.t('coach.pronunciation', 'Pronunciation Tip')}</div>
                <div class="feedback-content">${currentFeedback.pronunciationTip}</div>
              </div>
            </div>

            <!-- 3. Better Sentence -->
            <div class="feedback-item">
              <div class="feedback-icon-box icon-better">✨</div>
              <div class="feedback-body">
                <div class="feedback-label" style="color: #15803d;">${i18n.t('coach.betterSentence', 'Better Way to Say This')}</div>
                <div class="feedback-content" style="font-style: italic;">"${currentFeedback.betterSentence}"</div>
              </div>
            </div>

            <!-- 4. Word Saved to Vocab -->
            ${currentFeedback.vocabWord ? `
              <div class="feedback-item">
                <div class="feedback-icon-box icon-vocab">📚</div>
                <div class="feedback-body">
                  <div class="feedback-label" style="color: #b45309;">${i18n.t('coach.savedWord', 'New Word Saved')}</div>
                  <div style="display: flex; align-items: center; gap: var(--space-2); margin-block: 2px;">
                    <span class="vocab-chip">${currentFeedback.vocabWord.word}</span>
                    <span style="font-size: var(--text-sm); font-weight: 600; color: var(--color-green);">
                      (${currentFeedback.vocabWord.nativeMeaning})
                    </span>
                  </div>
                  <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
                    ${currentFeedback.vocabWord.meaning} - <em>"${currentFeedback.vocabWord.example}"</em>
                  </div>
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>

      <!-- Voice Interaction Control Center -->
      <div class="mic-control-center">
        <div class="audio-waveform ${isListening || isAiSpeaking ? 'active' : ''}">
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
        </div>

        <div class="mic-btn-pulse-wrap">
          <button id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}" title="Tap to Speak">
            ${isListening ? '⏹️' : '🎙️'}
          </button>
          <div class="pulse-ring"></div>
        </div>

        <div id="mic-status-label" style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy); text-align: center;">
          ${isListening 
            ? i18n.t('coach.statusListening', 'Listening... Speak clearly into your mic') 
            : (isAiSpeaking ? i18n.t('coach.statusSpeaking', 'AI Coach is speaking...') : i18n.t('coach.statusIdle', 'Tap the mic and speak in English...'))}
        </div>
      </div>

      <!-- Typed Input Fallback -->
      <div class="chat-input-bar">
        <input 
          type="text" 
          id="chat-text-input" 
          class="chat-text-input" 
          placeholder="${i18n.t('coach.typePlaceholder', 'Or type your message here in English...')}"
        />
        <button id="send-text-btn" class="btn btn-primary btn-sm">
          ${i18n.t('coach.send', 'Send')}
        </button>
      </div>
    `;

    attachEvents();
    scrollChatToBottom();
  }

  function attachEvents() {
    container.querySelector('#back-home-btn').addEventListener('click', endSession);
    container.querySelector('#end-call-btn').addEventListener('click', endSession);

    // Audio replay buttons
    container.querySelectorAll('.replay-speech-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const text = decodeURIComponent(btn.dataset.text);
        speakAiResponse(text);
      });
    });

    // Mic toggle
    const micBtn = container.querySelector('#mic-toggle-btn');
    if (micBtn) {
      micBtn.addEventListener('click', toggleListening);
    }

    // Typed input
    const input = container.querySelector('#chat-text-input');
    const sendBtn = container.querySelector('#send-text-btn');

    sendBtn.addEventListener('click', () => {
      const val = input.value.trim();
      if (val) {
        handleUserMessage(val);
        input.value = '';
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = input.value.trim();
        if (val) {
          handleUserMessage(val);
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
      turnStartTime = Date.now();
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
          if (turnStartTime) {
            const spokenSecs = (Date.now() - turnStartTime) / 1000;
            storage.addSpokenSeconds(spokenSecs);
          }
          handleUserMessage(finalText);
        },
        onError: (err) => {
          isListening = false;
          showAlert(err.message || i18n.t('errors.micDenied', 'Microphone access issue.'));
          renderDom();
        },
        onEnd: () => {
          isListening = false;
          renderDom();
        }
      });
    }
  }

  async function handleUserMessage(message) {
    conversationHistory.push({
      sender: 'user',
      text: message
    });
    renderDom();

    // Show processing indicator
    const statusLabel = container.querySelector('#mic-status-label');
    if (statusLabel) {
      statusLabel.innerText = i18n.t('coach.statusProcessing', 'AI Coach is thinking...');
    }

    try {
      const aiResponse = await ai.coachEnglishTurn({
        userMessage: message,
        history: conversationHistory,
        nativeLanguage: nativeMeta.name,
        level: userLevel
      });

      if (!aiResponse || !aiResponse.reply) {
        throw new Error('AI returned an invalid response.');
      }

      conversationHistory.push({
        sender: 'ai',
        text: aiResponse.reply
      });

      currentFeedback = aiResponse.feedback;

      // Automatically save the vocabulary word to storage
      if (currentFeedback?.vocabWord?.word) {
        storage.addVocabularyWord({
          word: currentFeedback.vocabWord.word,
          meaning: currentFeedback.vocabWord.meaning,
          nativeMeaning: currentFeedback.vocabWord.nativeMeaning,
          example: currentFeedback.vocabWord.example
        });
      }

      // Log correction to mistakes log if correction was given
      if (currentFeedback?.correction && currentFeedback.betterSentence) {
        storage.logMistake({
          original: message,
          corrected: currentFeedback.betterSentence,
          explanation: currentFeedback.correction
        });
      }

      renderDom();
      speakAiResponse(aiResponse.reply);
    } catch (err) {
      console.error('AI Turn error:', err);
      showAlert(err.message || i18n.t('errors.aiUnavailable', 'AI service is currently unavailable. Please try again.'));
      renderDom();
    }
  }

  function speakAiResponse(text) {
    isAiSpeaking = true;
    speech.speak(text, {
      lang: 'en-IN',
      rate: 0.95,
      onStart: () => {
        isAiSpeaking = true;
        const statusLabel = container.querySelector('#mic-status-label');
        if (statusLabel) statusLabel.innerText = i18n.t('coach.statusSpeaking', 'AI Coach is speaking...');
      },
      onEnd: () => {
        isAiSpeaking = false;
        const statusLabel = container.querySelector('#mic-status-label');
        if (statusLabel) statusLabel.innerText = i18n.t('coach.statusIdle', 'Tap the mic and speak in English...');
      },
      onError: () => {
        isAiSpeaking = false;
      }
    });
  }

  function showAlert(msg) {
    const alertZone = container.querySelector('#coach-alert-zone');
    if (alertZone) {
      alertZone.innerHTML = `
        <div class="alert-banner alert-danger">
          <span>⚠️</span>
          <div>${msg}</div>
        </div>
      `;
    }
  }

  function scrollChatToBottom() {
    const stream = container.querySelector('#messages-stream');
    if (stream) {
      stream.scrollTop = stream.scrollHeight;
    }
  }

  function endSession() {
    speech.stopSpeaking();
    speech.stopListening();
    router.navigate('home');
  }

  init();
  return container;
}
