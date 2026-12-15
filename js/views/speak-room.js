/**
 * SpeakSmart v2 - The Live Speaking Room (Hero Space)
 * Voice-first 1-on-1 regular English conversation with AI Coach:
 * - Scenario selector + English-Only / Bilingual mode switch
 * - 60fps Web Audio mic physics + gentle speaking orb
 * - Tap-Any-Word meaning & audio popover
 * - Live reply scaffolds ("Need help replying?")
 * - Inline visual grammar diff + 4-part coach feedback
 * - Session Receipt wrap-up ritual
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai, isOfflinePracticeEnabled } from '../ai.js';
import { ICONS } from '../icons.js';
import { micMeter } from '../audio-meter.js';
import {
  escapeHtml,
  renderInlineDiff,
  renderInteractiveWords,
  attachWordInspector,
  renderSessionReceipt,
  computeWpmStats
} from '../micro-ux.js';

export function renderSpeakRoom(router, params = {}) {
  const container = document.createElement('div');
  container.className = 'speaking-room view-enter';

  const isInterviewSpace = Boolean(params?.interviewOnly);
  let coachMode = isInterviewSpace
    ? 'minimal'
    : (params?.mode === 'minimal' ? 'minimal' : 'english');
  const scenarioPool = isInterviewSpace
    ? APP_CONFIG.dailyScenarios.filter(s => s.track !== 'Daily English')
    : APP_CONFIG.dailyScenarios;
  let activeScenario = scenarioPool.find(s => s.id === params?.scenarioId) || scenarioPool[0];
  const INTERVIEW_ROLES = ['General HR', 'IT / Software', 'BPO / Support', 'Banking & Sales', 'Teaching'];
  let interviewRole = 'General HR';

  let isListening = false;
  let isAiSpeaking = false;
  let isProcessing = false;
  let showScaffolds = false;
  let isSessionEnded = false;

  let conversationHistory = [];
  let currentFeedback = null;
  let currentScaffolds = [
    { english: 'Actually, my day has been...', nativeHint: 'Start by sharing your day' },
    { english: 'One thing I want to improve is...', nativeHint: 'Share a speaking goal' }
  ];
  let lastUserEnglishRef = '';
  let lastError = null;
  let lastFailedMessage = null;
  let turnStartTime = 0;
  let recTimerInterval = null;
  let lastTurnWpm = null;
  let activeAudioPlayer = null;

  const sessionStartedAt = Date.now();
  const sessionSavedWords = [];
  const sessionStrengths = [];
  const sessionFixes = [];
  let bestUpgrade = null;

  const data = storage.get();
  const nativeMeta = i18n.getLanguageMeta();
  let voiceRate = data.settings.speechRate || 0.95;
  let gentleMode = Boolean(data.settings.gentleMode);
  let handsFreeMode = isInterviewSpace ? true : Boolean(data.settings.handsFreeMode);
  let autoListenTimer = null;

  const personalFocus = storage.getPersonalFocus();
  const customFocusScenario = params?.focusTopic ? {
    id: 'personal-focus',
    label: params.focusLabel || 'Personal Focus',
    opening: `Let us gently practice ${params.focusLabel || 'your speaking goal'}. Whenever you are ready, go ahead and say your first 2 sentences!`,
    promptHint: params.focusTopic
  } : null;

  if (customFocusScenario) {
    activeScenario = customFocusScenario;
  }

  // Daily Word of the Day strip
  const dayIndex = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const wotd = APP_CONFIG.wordsOfTheDay[dayIndex % APP_CONFIG.wordsOfTheDay.length];

  function getMinimalOpening(scenario) {
    const map = {
      'interview-intro': `Hello! Tell me briefly about yourself and the ${interviewRole} role you want.`,
      'interview-strengths': 'Tell me about a real challenge you solved and what you learned.',
      'work-update': 'Give me a quick 20-second update on your current task.',
      'real-world': 'Go ahead — explain what you need help with today.',
      'storytelling': 'Tell me briefly about a memorable experience from recently.',
      'daily-talk': 'Hi! How has your day been going so far?'
    };
    return map[scenario.id] || `Tell me about ${scenario.label} in your own words.`;
  }

  function startScenario(scenario, shouldSpeak = true) {
    activeScenario = scenario;
    const openingText = coachMode === 'minimal' ? getMinimalOpening(scenario) : scenario.opening;
    conversationHistory = [{ sender: 'ai', text: openingText }];
    currentFeedback = null;
    lastError = null;
    lastFailedMessage = null;
    lastUserEnglishRef = '';
    if (shouldSpeak) {
      setTimeout(() => speakAiResponse(openingText, coachMode === 'minimal'), 250);
    }
    renderDom();
  }

  function init() {
    startScenario(activeScenario, true);
    attachWordInspector(container, nativeMeta);

    const onSpaceKey = (e) => {
      if (!container.isConnected) {
        document.removeEventListener('keydown', onSpaceKey);
        return;
      }
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'BUTTON'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        toggleListening();
      }
    };
    document.addEventListener('keydown', onSpaceKey);
  }

  function renderDom() {
    if (isSessionEnded) {
      container.innerHTML = '';
      const receipt = renderSessionReceipt({
        title: `${activeScenario.label} (${coachMode === 'minimal' ? `Live ${interviewRole} Mock Call` : 'English Coach'})`,
        durationSeconds: Math.round((Date.now() - sessionStartedAt) / 1000),
        turnsCount: conversationHistory.filter(m => m.sender === 'user').length,
        savedWords: sessionSavedWords,
        bestUpgrade,
        streak: storage.get().stats.streak || 1,
        sessionStrengths,
        sessionFixes,
        onDone: () => {
          isSessionEnded = false;
          startScenario(activeScenario, false);
        },
        onPracticeAgain: () => {
          isSessionEnded = false;
          startScenario(activeScenario, true);
        }
      });
      container.appendChild(receipt);
      return;
    }

    const latestStats = storage.get().stats;
    const latestVocab = storage.get().vocabulary;
    const isWotdSaved = latestVocab.some(v => v.word.toLowerCase() === wotd.word.toLowerCase());
    const isSlow = voiceRate <= 0.84;
    const hasUserSpoken = conversationHistory.some(m => m.sender === 'user');
    const speechWarning = !speech.isSupported() ? `
      <div class="alert-banner alert-warning">
        <span style="flex-shrink: 0; margin-top: 2px;">${ICONS.alert}</span>
        <div><strong>Speech Notice:</strong> Use Google Chrome or Microsoft Edge for voice input. Typed conversation works in all browsers.</div>
      </div>
    ` : '';

    const isOfflineMode = isOfflinePracticeEnabled() && !storage.get().settings.localApiKey;
    const offlineBanner = isOfflineMode ? `
      <div class="alert-banner alert-warning" style="justify-content: space-between; align-items: center;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="flex-shrink: 0;">${ICONS.alert}</span>
          <div style="font-size: var(--text-xs);">
            <strong>Offline Practice Mode:</strong> Simulated local English coach (not live Gemini AI). Add a Gemini key anytime for live AI.
          </div>
        </div>
        <div style="display: flex; gap: 6px; flex-shrink: 0;">
          <button type="button" id="offline-setup-key-btn" class="btn btn-navy btn-sm">Setup Key</button>
          <button type="button" id="exit-offline-btn" class="btn btn-outline btn-sm">Exit Offline</button>
        </div>
      </div>
    ` : '';

    container.innerHTML = `
      ${speechWarning}
      ${offlineBanner}

      <!-- Calm Daily Rhythm Strip -->
      <div class="daily-rhythm-bar">
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <span class="badge badge-amber">${ICONS.flame} ${latestStats.streak}d streak</span>
          <span class="badge badge-navy">${ICONS.clock} ${latestStats.todayMinutes || 0} / 5 min today</span>
          <span class="badge badge-green">${ICONS.award} ${storage.get().profile.level || 'Basic'}</span>
        </div>

        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 600;">
            ${i18n.t('speakRoom.wordOfDay', 'Word of the day:')} <strong style="color: var(--color-navy);">${escapeHtml(wotd.word)}</strong>
          </span>
          <button type="button" id="wotd-hear-mini" class="chat-audio-btn" style="width: 30px; height: 30px; min-width: 30px; min-height: 30px;" title="Hear word of the day">
            ${ICONS.speaker}
          </button>
          ${!isWotdSaved ? `
            <button type="button" id="wotd-save-mini" class="btn btn-outline btn-sm" style="min-height: 30px; padding: 2px 10px; font-size: var(--text-xs);">+ Save</button>
          ` : `<span style="font-size: var(--text-xs); color: var(--color-green-hover); font-weight: 700;">Saved</span>`}
        </div>
      </div>

      <!-- Hero Voice Studio Stage -->
      <section class="voice-stage-card" aria-label="Live AI Voice Coach">
        <!-- Top Row: Mode Switch + Controls -->
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: var(--space-4);">
          ${isInterviewSpace ? `
            <span class="badge" style="background: rgba(244, 182, 63, 0.22); color: var(--color-amber); border: 1px solid rgba(244, 182, 63, 0.45); font-size: var(--text-xs); padding: 6px 12px;">
              ${ICONS.briefcase} Live Mock Interview AI &bull; ${escapeHtml(interviewRole)}
            </span>
          ` : `
            <div class="mode-switch-bar" role="tablist" aria-label="Coach Mode">
              <button type="button" class="mode-switch-btn ${coachMode === 'english' ? 'active' : ''}" id="mode-eng-btn">
                English Coach
              </button>
              <button type="button" class="mode-switch-btn ${coachMode === 'minimal' ? 'active' : ''}" id="mode-min-btn" title="AI speaks minimum — asks brief 1-line questions">
                Minimal AI Mode
              </button>
            </div>
          `}

          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <button type="button" id="toggle-handsfree-btn" class="btn btn-sm" style="background: ${handsFreeMode ? 'var(--color-green)' : 'rgba(255,255,255,0.12)'}; color: #ffffff; min-height: 36px; padding: 0.25rem 0.7rem; font-size: var(--text-xs);" title="Auto-open mic after coach speaks">
              ${handsFreeMode ? i18n.t('speakRoom.handsFreeOn', 'Hands-Free: ON') : i18n.t('speakRoom.handsFreeOff', 'Hands-Free')}
            </button>
            <button type="button" id="toggle-gentle-btn" class="btn btn-sm" style="background: ${gentleMode ? 'rgba(244, 182, 63, 0.28)' : 'rgba(255,255,255,0.12)'}; color: ${gentleMode ? 'var(--color-amber)' : '#ffffff'}; min-height: 36px; padding: 0.25rem 0.7rem; font-size: var(--text-xs);" title="Slower voice & no red error marks">
              ${gentleMode ? i18n.t('speakRoom.gentleOn', 'Gentle: ON') : i18n.t('speakRoom.gentleOff', 'Gentle')}
            </button>
            <button type="button" id="toggle-speed-btn" class="btn btn-sm" style="background: rgba(255,255,255,0.12); color: #ffffff; min-height: 36px; padding: 0.25rem 0.7rem; font-size: var(--text-xs);">
              ${isSlow ? '0.80x Gentle' : '0.95x Natural'}
            </button>
            <button type="button" id="toggle-mute-btn" class="btn btn-sm" style="background: rgba(255,255,255,0.12); color: #ffffff; min-height: 36px; min-width: 36px; padding: 0 8px;" title="Toggle voice output">
              ${speech.isMuted ? ICONS.speakerMute : ICONS.speaker}
            </button>
            ${hasUserSpoken ? `
              <button type="button" id="end-session-btn" class="btn btn-sm" style="background: rgba(244, 182, 63, 0.22); color: var(--color-amber); border: 1px solid rgba(244, 182, 63, 0.45); min-height: 36px; padding: 0.25rem 0.8rem; font-size: var(--text-xs);">
                ${i18n.t('speakRoom.finishCall', 'Finish Call')}
              </button>
            ` : ''}
          </div>
        </div>

        <!-- Scenario Selector Pills (Divided by Space) -->
        <div class="scenario-strip" style="margin-bottom: ${coachMode === 'minimal' ? 'var(--space-3)' : 'var(--space-5)'};">
          ${!isInterviewSpace ? `
            <button type="button" class="scenario-pill ${activeScenario.id === 'personal-focus' ? 'active' : ''}" id="personal-focus-pill" title="${escapeHtml(personalFocus.summary)}">
              ${ICONS.sparkle} Focus: ${escapeHtml(personalFocus.tag)}
            </button>
          ` : ''}
          ${scenarioPool.map(sc => {
            const done = (latestStats.completedScenarios || []).includes(sc.id);
            return `
              <button type="button" class="scenario-pill ${sc.id === activeScenario.id ? 'active' : ''}" data-sc="${sc.id}" title="${escapeHtml(sc.track || '')}: ${escapeHtml(sc.promptHint)}">
                ${done ? ICONS.check : ''}
                <span>${escapeHtml(sc.label)}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${coachMode === 'minimal' ? `
          <div style="display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap; margin-bottom: var(--space-4);">
            <span style="font-size: 0.72rem; font-weight: 700; color: var(--color-amber); text-transform: uppercase; letter-spacing: 0.04em;">
              Interviewer Role:
            </span>
            ${INTERVIEW_ROLES.map(role => `
              <button type="button" class="scenario-pill interview-role-btn ${role === interviewRole ? 'active' : ''}" data-role="${escapeHtml(role)}" style="min-height: 30px; padding: 2px 10px; font-size: 0.72rem;">
                ${escapeHtml(role)}
              </button>
            `).join('')}
          </div>
        ` : ''}

        <!-- Centerpiece Living Voice Orb -->
        <div style="text-align: center; padding-block: var(--space-2);">
          <div class="voice-stage-aura ${isListening ? 'listening' : (isAiSpeaking ? 'speaking' : '')}" id="mic-halo-wrap">
            <div class="aura-ring"></div>
            <div class="aura-ring aura-ring-outer"></div>
            <button type="button" id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}" ${isProcessing ? 'disabled' : ''} title="Tap to Speak">
              ${isListening ? ICONS.stop : ICONS.micLarge}
            </button>
          </div>

          <div class="audio-waveform ${isAiSpeaking || isProcessing ? 'active' : ''}" id="live-waveform" style="margin-top: var(--space-3);">
            <div class="wave-bar"></div>
            <div class="wave-bar"></div>
            <div class="wave-bar"></div>
            <div class="wave-bar"></div>
            <div class="wave-bar"></div>
          </div>

          <div id="mic-status-label" aria-live="polite" style="font-weight: 600; font-size: var(--text-sm); color: #e2edf8; margin-top: 6px;">
            ${isProcessing
              ? i18n.t('speakRoom.thinking', 'Coach is preparing your response...')
              : (isListening
                  ? i18n.t('speakRoom.listening', 'Listening... speak naturally')
                  : (isAiSpeaking
                      ? i18n.t('speakRoom.speaking', 'Coach is speaking...')
                      : i18n.t('speakRoom.tapToSpeak', 'Tap the mic and speak in English')))}
          </div>

          <div id="rec-timer-pill" class="recording-timer-pill" style="display: ${isListening ? 'inline-flex' : 'none'};">
            <span class="rec-dot"></span>
            <span id="rec-timer-text">00:00</span>
          </div>

          <div style="display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; margin-top: var(--space-3);">
            <button type="button" id="toggle-scaffolds-btn" class="btn btn-sm" style="background: rgba(255,255,255,0.12); color: #ffffff; min-height: 36px; font-size: var(--text-xs); padding: 0.25rem 0.8rem;">
              ${ICONS.lightbulb}
              <span>${showScaffolds ? i18n.t('speakRoom.hideHints', 'Hide Hints') : i18n.t('speakRoom.needHelp', 'Need help replying?')}</span>
            </button>
          </div>
        </div>
      </section>

      ${lastError ? (() => {
        const isMicErr = /microphone|mic |speech|permission|device/i.test(lastError);
        return `
          <div class="alert-banner ${isMicErr ? 'alert-warning' : 'alert-danger'}" style="justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: flex-start; gap: 8px;">
              <span style="flex-shrink: 0; margin-top: 2px;">${ICONS.alert}</span>
              <div>
                <strong>${isMicErr ? 'Microphone Notice' : 'AI is unavailable, try again.'}</strong>
                <div style="font-size: var(--text-xs); margin-top: 2px;">${escapeHtml(lastError)}</div>
              </div>
            </div>
            <div style="display: flex; gap: 6px; flex-wrap: wrap; flex-shrink: 0;">
              ${lastFailedMessage && !isMicErr ? `<button type="button" id="retry-ai-btn" class="btn btn-outline btn-sm">${ICONS.refresh} Retry</button>` : ''}
              ${!isMicErr && !isOfflineMode ? `<button type="button" id="enable-offline-btn" class="btn btn-amber btn-sm">Practice Offline</button>` : ''}
              ${isMicErr
                ? `<button type="button" id="dismiss-err-btn" class="btn btn-outline btn-sm">Dismiss</button>`
                : `<button type="button" id="open-settings-btn" class="btn btn-navy btn-sm">Setup Key</button>`}
            </div>
          </div>
        `;
      })() : ''}

      ${showScaffolds && currentScaffolds.length ? `
        <div class="scaffolds-box">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <span style="font-size: var(--text-xs); font-weight: 700; color: var(--color-navy); text-transform: uppercase; letter-spacing: 0.04em;">
              Gentle Reply Starters (Tap to hear &amp; fill)
            </span>
            <button type="button" id="close-scaffolds-btn" class="btn btn-ghost btn-sm" style="min-height: 30px; min-width: 30px; padding: 0 8px;">&times;</button>
          </div>
          <div class="scaffolds-grid">
            ${currentScaffolds.map(s => `
              <button type="button" class="scaffold-pill" data-en="${escapeHtml(s.english)}">
                <span class="scaffold-pill-en">"${escapeHtml(s.english)}"</span>
                <span class="scaffold-pill-hint">${escapeHtml(s.nativeHint || '')}</span>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Live Captions & Dialogue Stream -->
      <div class="dialogue-stream" id="messages-stream">
        ${conversationHistory.map(msg => `
          <div class="chat-bubble ${msg.sender === 'ai' ? 'chat-bubble-ai' : 'chat-bubble-user'}">
            <div>
              <span>${msg.sender === 'ai' ? renderInteractiveWords(msg.text) : escapeHtml(msg.text)}</span>
              ${msg.sender === 'ai' ? `
                <button type="button" class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.text)}" title="Listen again" style="margin-inline-start: 6px;">
                  ${ICONS.speaker}
                </button>
              ` : ''}
            </div>

            ${msg.audioUrl ? `
              <div>
                <button type="button" class="self-replay-pill replay-user-audio-btn" data-url="${escapeHtml(msg.audioUrl)}" title="Hear your own recording">
                  ${ICONS.speaker}
                  <span>Play My Voice</span>
                </button>
              </div>
            ` : ''}

            ${msg.userTranslation ? `
              <div class="native-trans-chip">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                  <div>
                    <strong style="font-size: var(--text-xs); text-transform: uppercase; letter-spacing: 0.04em;">Natural English:</strong>
                    <div style="font-weight: 600;">"${renderInteractiveWords(msg.userTranslation)}"</div>
                  </div>
                  <button type="button" class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.userTranslation)}" title="Hear English" style="background: rgba(255,255,255,0.9); color: var(--color-navy);">
                    ${ICONS.speaker}
                  </button>
                </div>
              </div>
            ` : ''}

            ${msg.nativeExplanation ? `
              <div style="font-size: var(--text-sm); color: var(--color-navy); margin-top: var(--space-2); padding-top: var(--space-2); border-top: 1px dashed var(--color-card-border);">
                <strong style="color: var(--color-green-hover);">${escapeHtml(nativeMeta.nativeName)} Note:</strong> ${escapeHtml(msg.nativeExplanation)}
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>

      <!-- Typed Fallback Bar -->
      <div class="chat-input-bar">
        <input
          type="text"
          id="chat-text-input"
          class="chat-text-input"
          placeholder="Or type in English (tap any word above for meaning &amp; slow audio)..."
          ${isProcessing ? 'disabled' : ''}
        />
        <button type="button" id="send-text-btn" class="btn btn-primary btn-sm" ${isProcessing ? 'disabled' : ''}>
          ${ICONS.send}
          <span>${i18n.t('speakRoom.send', 'Send')}</span>
        </button>
      </div>

      <!-- Coach Whisper Feedback (4-Part Craft Card, held silently until Finish Call in Live Interview Mode) -->
      ${coachMode === 'minimal' ? `
        <div class="card" style="padding: var(--space-3) var(--space-4); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; background: #FAFDFC;">
          <div style="display: flex; align-items: center; gap: 8px; font-size: var(--text-xs); color: var(--color-text-muted);">
            <span style="color: var(--color-green); flex-shrink: 0;">${ICONS.briefcase}</span>
            <span><strong>Live Minimal AI:</strong> Asks brief 1-line questions hands-free so you talk 85%+ of the time. Full notes appear on <strong>Finish Call</strong>.</span>
          </div>
          ${lastTurnWpm?.wpm ? `<span class="badge badge-navy">${lastTurnWpm.wpm} WPM &bull; ${escapeHtml(lastTurnWpm.label)}</span>` : ''}
        </div>
      ` : (currentFeedback ? `
        <div class="feedback-box">
          <div class="feedback-header">
            <span style="font-weight: 700; font-size: var(--text-sm); color: var(--color-navy); display: inline-flex; align-items: center; gap: 6px;">
              ${ICONS.lightbulb}
              <span>Coach Notes (English-to-English)</span>
            </span>
            <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
              ${currentFeedback.isOfflineSimulated ? `<span class="badge badge-amber">Offline Coach</span>` : ''}
              ${lastTurnWpm?.wpm ? `<span class="badge badge-navy">${lastTurnWpm.wpm} WPM &bull; ${escapeHtml(lastTurnWpm.label)}</span>` : ''}
              <span class="badge badge-green">After Your Turn</span>
            </div>
          </div>

          ${Array.isArray(currentFeedback.nicelyDone) && currentFeedback.nicelyDone.length ? `
            <div class="nicely-done-box">
              <div style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-green-hover);">
                Nicely Done
              </div>
              ${currentFeedback.nicelyDone.map(praise => `
                <div class="nicely-done-item">${ICONS.check} <span>${escapeHtml(praise)}</span></div>
              `).join('')}
            </div>
          ` : ''}

          ${currentFeedback.betterSentence && lastUserEnglishRef ? `
            <div style="background: #FAFDFC; border: 1px solid var(--color-card-border); border-radius: var(--radius-md); padding: var(--space-3) var(--space-4);">
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
                <span style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-green-hover);">
                  ${gentleMode ? i18n.t('speakRoom.anotherWay', 'Another Natural Way to Say It') : i18n.t('speakRoom.cleanerPhrasing', 'Cleaner Phrasing (Visual Diff)')}
                </span>
                <button type="button" class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(currentFeedback.betterSentence)}" title="Listen">
                  ${ICONS.speaker}
                </button>
              </div>
              <div style="font-size: var(--text-base); line-height: 1.65; color: var(--color-navy);">
                ${gentleMode ? `"${escapeHtml(currentFeedback.betterSentence)}"` : renderInlineDiff(lastUserEnglishRef, currentFeedback.betterSentence)}
              </div>
            </div>
          ` : ''}

          <div class="feedback-grid">
            <div class="feedback-item">
              <div class="feedback-icon-box ${gentleMode ? 'icon-better' : 'icon-correction'}">${gentleMode ? ICONS.sparkle : ICONS.target}</div>
              <div class="feedback-body">
                <div class="feedback-label" style="color: ${gentleMode ? 'var(--color-green-hover)' : '#b91c1c'};">${gentleMode ? i18n.t('speakRoom.friendlyNote', 'Friendly Coach Note') : i18n.t('speakRoom.correction', 'Correction')}</div>
                <div class="feedback-content">${escapeHtml(currentFeedback.correction)}</div>
              </div>
            </div>

            <div class="feedback-item">
              <div class="feedback-icon-box icon-pronunciation">${ICONS.speaker}</div>
              <div class="feedback-body">
                <div class="feedback-label" style="color: #0369a1;">${i18n.t('speakRoom.pronunciationTip', 'Pronunciation Tip')}</div>
                <div class="feedback-content">${escapeHtml(currentFeedback.pronunciationTip)}</div>
              </div>
            </div>

            ${currentFeedback.vocabWord ? `
              <div class="feedback-item" style="grid-column: 1 / -1;">
                <div class="feedback-icon-box icon-vocab">${ICONS.book}</div>
                <div class="feedback-body">
                  <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px;">
                    <div class="feedback-label" style="color: #9c6504;">${i18n.t('speakRoom.savedToWordbook', 'Saved to Wordbook')}</div>
                    <button type="button" class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(currentFeedback.vocabWord.word)}" title="Listen">
                      ${ICONS.speaker}
                    </button>
                  </div>
                  <div style="display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; margin-block: 3px;">
                    <span class="vocab-chip">${escapeHtml(currentFeedback.vocabWord.word)}</span>
                    <span style="font-size: var(--text-sm); font-weight: 600; color: var(--color-green-hover);">
                      ${escapeHtml(currentFeedback.vocabWord.nativeMeaning)}
                    </span>
                  </div>
                  <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
                    ${escapeHtml(currentFeedback.vocabWord.meaning)} &bull; <em>"${escapeHtml(currentFeedback.vocabWord.example)}"</em>
                  </div>
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      ` : '')}
    `;

    attachEvents();
    scrollStream();
  }

  function attachEvents() {
    container.querySelector('#wotd-hear-mini')?.addEventListener('click', () => {
      speech.speak(`${wotd.word}. ${wotd.example}`, { lang: 'en-IN', rate: 0.88 });
    });

    container.querySelector('#wotd-save-mini')?.addEventListener('click', () => {
      storage.addVocabularyWord({
        word: wotd.word,
        meaning: wotd.meaning,
        nativeMeaning: 'Word of the day',
        example: wotd.example
      });
      renderDom();
    });

    container.querySelector('#mode-eng-btn')?.addEventListener('click', () => {
      coachMode = 'english';
      renderDom();
    });

    container.querySelector('#mode-min-btn')?.addEventListener('click', () => {
      coachMode = 'minimal';
      handsFreeMode = true;
      storage.update(d => { d.settings.handsFreeMode = true; });
      if (!conversationHistory.some(m => m.sender === 'user')) {
        const interviewPreferred = activeScenario.id === 'daily-talk'
          ? (APP_CONFIG.dailyScenarios.find(s => s.id === 'interview-intro') || activeScenario)
          : activeScenario;
        cleanupAudio();
        startScenario(interviewPreferred, true);
      } else {
        renderDom();
      }
    });

    container.querySelectorAll('.interview-role-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        interviewRole = btn.dataset.role;
        if (!conversationHistory.some(m => m.sender === 'user')) {
          cleanupAudio();
          startScenario(activeScenario, true);
        } else {
          renderDom();
        }
      });
    });

    container.querySelector('#toggle-handsfree-btn')?.addEventListener('click', () => {
      handsFreeMode = !handsFreeMode;
      storage.update(d => { d.settings.handsFreeMode = handsFreeMode; });
      renderDom();
    });

    container.querySelector('#toggle-gentle-btn')?.addEventListener('click', () => {
      gentleMode = !gentleMode;
      if (gentleMode) voiceRate = 0.8;
      storage.update(d => {
        d.settings.gentleMode = gentleMode;
        d.settings.speechRate = voiceRate;
      });
      renderDom();
    });

    container.querySelector('#personal-focus-pill')?.addEventListener('click', () => {
      cleanupAudio();
      startScenario({
        id: 'personal-focus',
        label: personalFocus.tag,
        opening: `Let us work on your personal focus today: ${personalFocus.tag}. ${personalFocus.summary} Whenever you are ready, speak 2 sentences to start!`,
        promptHint: personalFocus.topic
      }, true);
    });

    container.querySelector('#toggle-speed-btn')?.addEventListener('click', () => {
      voiceRate = voiceRate <= 0.84 ? 0.95 : 0.8;
      storage.update(d => { d.settings.speechRate = voiceRate; });
      renderDom();
    });

    container.querySelector('#toggle-mute-btn')?.addEventListener('click', () => {
      speech.setMuted(!speech.isMuted);
      renderDom();
    });

    container.querySelector('#end-session-btn')?.addEventListener('click', () => {
      cleanupAudio();
      isSessionEnded = true;
      renderDom();
    });

    container.querySelectorAll('.scenario-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const sc = APP_CONFIG.dailyScenarios.find(s => s.id === btn.dataset.sc);
        if (sc) {
          cleanupAudio();
          startScenario(sc, true);
        }
      });
    });

    container.querySelector('#toggle-scaffolds-btn')?.addEventListener('click', () => {
      showScaffolds = !showScaffolds;
      renderDom();
    });

    container.querySelector('#close-scaffolds-btn')?.addEventListener('click', () => {
      showScaffolds = false;
      renderDom();
    });

    container.querySelectorAll('.scaffold-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const input = container.querySelector('#chat-text-input');
        if (input) {
          input.value = `${pill.dataset.en.replace(/\.\.\.$/, '')} `;
          input.focus();
          speech.speak(pill.dataset.en.replace(/\.\.\./g, ''), { lang: 'en-IN', rate: 0.9 });
        }
      });
    });

    container.querySelector('#retry-ai-btn')?.addEventListener('click', () => {
      if (lastFailedMessage) {
        const msg = lastFailedMessage;
        const msgObj = conversationHistory.find(m => m.sender === 'user' && m.text === msg);
        lastError = null;
        lastFailedMessage = null;
        requestAiReply(msg, msgObj);
      }
    });

    container.querySelector('#enable-offline-btn')?.addEventListener('click', () => {
      storage.update(d => { d.settings.offlineMode = true; });
      const topPill = document.getElementById('topbar-ai-status');
      if (topPill) {
        topPill.innerHTML = `<span style="width: 8px; height: 8px; border-radius: 50%; background: var(--color-amber);"></span><span class="ai-pill-label">Offline Mode</span>`;
      }
      if (lastFailedMessage) {
        const msg = lastFailedMessage;
        const msgObj = conversationHistory.find(m => m.sender === 'user' && m.text === msg);
        lastError = null;
        lastFailedMessage = null;
        requestAiReply(msg, msgObj);
      } else {
        lastError = null;
        renderDom();
      }
    });

    container.querySelector('#exit-offline-btn')?.addEventListener('click', () => {
      storage.update(d => { d.settings.offlineMode = false; });
      const topPill = document.getElementById('topbar-ai-status');
      const liveReady = Boolean(storage.get().settings.localApiKey || ai.serverReady);
      if (topPill) {
        topPill.style.borderColor = liveReady ? 'var(--color-green-soft)' : '#f7dfa6';
        topPill.style.background = liveReady ? 'var(--color-green-light)' : 'var(--color-amber-light)';
        topPill.style.color = liveReady ? 'var(--color-green-hover)' : '#8f5c04';
        topPill.innerHTML = `<span style="width: 8px; height: 8px; border-radius: 50%; background: ${liveReady ? 'var(--color-green)' : 'var(--color-amber)'};"></span><span class="ai-pill-label">${liveReady ? 'AI Ready' : 'AI Key'}</span>`;
      }
      renderDom();
    });

    container.querySelector('#offline-setup-key-btn')?.addEventListener('click', () => {
      cleanupAudio();
      router.navigate('journey', true, { section: 'settings' });
    });

    container.querySelector('#open-settings-btn')?.addEventListener('click', () => {
      cleanupAudio();
      router.navigate('journey', true, { section: 'settings' });
    });

    container.querySelector('#dismiss-err-btn')?.addEventListener('click', () => {
      lastError = null;
      renderDom();
    });

    container.querySelectorAll('.replay-speech-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        speakAiResponse(decodeURIComponent(btn.dataset.text));
      });
    });

    container.querySelectorAll('.replay-user-audio-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (activeAudioPlayer) {
          activeAudioPlayer.pause();
          activeAudioPlayer = null;
        }
        speech.stopSpeaking();
        activeAudioPlayer = new Audio(btn.dataset.url);
        activeAudioPlayer.play().catch(() => {});
      });
    });

    container.querySelector('#mic-toggle-btn')?.addEventListener('click', toggleListening);

    const input = container.querySelector('#chat-text-input');
    container.querySelector('#send-text-btn')?.addEventListener('click', () => {
      const val = input.value.trim();
      if (val) {
        handleUserMessage(val);
        input.value = '';
      }
    });

    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = input.value.trim();
        if (val) {
          handleUserMessage(val);
          input.value = '';
        }
      }
    });
  }

  function startAcousticMeter(existingStream = null) {
    micMeter.start((level, bands) => {
      const waveform = container.querySelector('#live-waveform');
      const halo = container.querySelector('#mic-halo-wrap');
      if (waveform) {
        waveform.querySelectorAll('.wave-bar').forEach((bar, i) => {
          bar.style.height = `${Math.round(6 + (bands[i] || level) * 20)}px`;
          bar.style.backgroundColor = 'var(--color-amber)';
        });
      }
      if (halo) {
        halo.style.transform = `scale(${1 + level * 0.14})`;
      }
    }, existingStream);
  }

  function startRecTimer() {
    stopRecTimer();
    const pill = container.querySelector('#rec-timer-pill');
    const txt = container.querySelector('#rec-timer-text');
    if (pill) pill.style.display = 'inline-flex';
    const started = Date.now();
    const update = () => {
      const secs = Math.floor((Date.now() - started) / 1000);
      const mm = String(Math.floor(secs / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      if (txt) txt.textContent = `${mm}:${ss}`;
    };
    update();
    recTimerInterval = setInterval(update, 500);
  }

  function stopRecTimer() {
    if (recTimerInterval) {
      clearInterval(recTimerInterval);
      recTimerInterval = null;
    }
    const pill = container.querySelector('#rec-timer-pill');
    if (pill) pill.style.display = 'none';
  }

  function applyListeningUiState(active, statusText) {
    const micBtn = container.querySelector('#mic-toggle-btn');
    const halo = container.querySelector('#mic-halo-wrap');
    const waveform = container.querySelector('#live-waveform');
    const status = container.querySelector('#mic-status-label');
    if (micBtn) {
      micBtn.classList.toggle('listening', active);
      micBtn.innerHTML = active ? ICONS.stop : ICONS.micLarge;
      micBtn.title = active ? 'Tap to Stop' : 'Tap to Speak';
    }
    if (halo) {
      halo.classList.toggle('listening', active);
      halo.classList.remove('speaking');
      if (!active) halo.style.transform = '';
    }
    if (waveform) {
      waveform.classList.toggle('active', active);
      if (!active) {
        waveform.querySelectorAll('.wave-bar').forEach(b => {
          b.style.height = '';
          b.style.backgroundColor = '';
        });
      }
    }
    if (status && statusText) {
      status.innerText = statusText;
    }
    if (active) startRecTimer();
    else stopRecTimer();
  }

  function toggleListening() {
    if (isListening || speech.isListening) {
      speech.stopListening(false);
      isListening = false;
      applyListeningUiState(false, 'Finishing...');
      return;
    }

    speech.stopSpeaking();
    lastError = null;
    turnStartTime = Date.now();
    let handledTurn = false;

    const speechLang = 'en-IN';

    speech.startListening({
      lang: speechLang,
      onStart: (mode) => {
        isListening = true;
        applyListeningUiState(true, mode === 'recorder' ? 'Recording voice... tap Stop when done' : 'Listening... speak naturally');
        if (mode === 'recorder' && speech.mediaStream) {
          startAcousticMeter(speech.mediaStream);
        }
      },
      onInterim: (interim) => {
        const status = container.querySelector('#mic-status-label');
        if (status) status.innerText = `"${interim}"`;
      },
      onResult: async (finalText) => {
        if (handledTurn) return;
        handledTurn = true;
        isListening = false;
        stopRecTimer();
        const elapsedSecs = turnStartTime ? Math.max(1, (Date.now() - turnStartTime) / 1000) : 0;
        if (elapsedSecs > 0) {
          storage.addSpokenSeconds(elapsedSecs);
        }
        lastTurnWpm = computeWpmStats(finalText, elapsedSecs);
        const audioUrl = await micMeter.stopAndGetAudioUrl();
        handleUserMessage(finalText, audioUrl);
      },
      onRecordedAudio: async (blob, mimeType, url) => {
        if (handledTurn) return;
        handledTurn = true;
        micMeter.stop();
        stopRecTimer();
        isListening = false;
        isProcessing = true;
        const elapsedSecs = turnStartTime ? Math.max(1, (Date.now() - turnStartTime) / 1000) : 0;
        renderDom();

        const canTranscribe = await ai.hasLiveAiConfigured();
        if (!canTranscribe) {
          isProcessing = false;
          if (elapsedSecs > 0) storage.addSpokenSeconds(elapsedSecs);
          conversationHistory.push({
            sender: 'user',
            text: '(Voice recording saved — tap Play My Voice below, or type your words to get AI Coach feedback)',
            userTranslation: null,
            audioUrl: url || null
          });
          lastError = 'Microphone recorded your audio cleanly, but your browser blocked built-in live speech-to-text. Use Chrome/Edge or type what you said below (or add a Gemini API key in Settings for voice transcription).';
          renderDom();
          return;
        }

        const status = container.querySelector('#mic-status-label');
        if (status) status.innerText = 'Transcribing your voice...';

        try {
          const transcript = await ai.transcribeAudio(blob, mimeType, 'English (India)');
          if (!transcript) {
            isProcessing = false;
            lastError = 'No clear speech was detected in the recording. Please try again or type below.';
            renderDom();
            return;
          }
          if (elapsedSecs > 0) {
            storage.addSpokenSeconds(elapsedSecs);
          }
          lastTurnWpm = computeWpmStats(transcript, elapsedSecs);
          await handleUserMessage(transcript, url || null);
        } catch (err) {
          isProcessing = false;
          lastError = err.message || 'Could not transcribe voice recording. Check your Gemini API key in Journey > Settings.';
          renderDom();
        }
      },
      onError: (err) => {
        micMeter.stop();
        stopRecTimer();
        isListening = false;
        lastError = err.message || 'Microphone access issue.';
        renderDom();
      },
      onEnd: () => {
        if (!handledTurn && !isProcessing) {
          micMeter.stop();
          stopRecTimer();
          isListening = false;
          applyListeningUiState(false, 'Tap the mic and speak in English');
        }
      }
    });
  }

  async function handleUserMessage(message, audioUrl = null) {
    lastError = null;
    lastFailedMessage = null;
    showScaffolds = false;
    if (!audioUrl) lastTurnWpm = null;
    const userMsgObj = { sender: 'user', text: message, userTranslation: null, audioUrl };
    conversationHistory.push(userMsgObj);
    await requestAiReply(message, userMsgObj);
  }

  async function requestAiReply(message, userMsgObj) {
    isProcessing = true;
    renderDom();

    const userLevel = storage.get().profile.level || 'Basic';
    const scenarioContext = `[Scenario: ${activeScenario.label} — ${activeScenario.promptHint}] `;

    try {
      const aiResponse = coachMode === 'minimal'
        ? await ai.coachMinimalTurn({
            userMessage: `${scenarioContext}${message}`,
            history: conversationHistory,
            level: userLevel,
            role: `${interviewRole} Interviewer`,
            scenarioLabel: activeScenario.label
          })
        : await ai.coachEnglishTurn({
            userMessage: `${scenarioContext}${message}`,
            history: conversationHistory,
            level: userLevel
          });

      if (!aiResponse || !aiResponse.reply) {
        throw new Error('AI returned an unexpected response.');
      }

      if (aiResponse.userTranslation && userMsgObj) {
        userMsgObj.userTranslation = aiResponse.userTranslation;
      }

      lastUserEnglishRef = aiResponse.userTranslation || message;

      conversationHistory.push({
        sender: 'ai',
        text: aiResponse.reply,
        nativeExplanation: aiResponse.nativeExplanation || null
      });

      if (Array.isArray(aiResponse.replyScaffolds) && aiResponse.replyScaffolds.length) {
        currentScaffolds = aiResponse.replyScaffolds;
      }

      currentFeedback = aiResponse.feedback
        ? { ...aiResponse.feedback, isOfflineSimulated: Boolean(aiResponse.isOfflineSimulated) }
        : null;

      if (Array.isArray(currentFeedback?.nicelyDone)) {
        currentFeedback.nicelyDone.forEach(item => {
          if (item && !sessionStrengths.includes(item)) sessionStrengths.push(item);
        });
      }
      if (currentFeedback?.correction && !sessionFixes.includes(currentFeedback.correction)) {
        sessionFixes.push(currentFeedback.correction);
      }

      if (currentFeedback?.betterSentence) {
        bestUpgrade = { original: lastUserEnglishRef, better: currentFeedback.betterSentence };
      }

      if (currentFeedback?.vocabWord?.word) {
        const wordItem = {
          word: currentFeedback.vocabWord.word,
          meaning: currentFeedback.vocabWord.meaning,
          nativeMeaning: currentFeedback.vocabWord.nativeMeaning,
          example: currentFeedback.vocabWord.example
        };
        storage.addVocabularyWord(wordItem);
        sessionSavedWords.push(wordItem);
      }

      if (currentFeedback?.correction && currentFeedback.betterSentence) {
        storage.logMistake({
          original: lastUserEnglishRef,
          corrected: currentFeedback.betterSentence,
          explanation: currentFeedback.correction
        });
      }

      storage.recordTurnMetrics({
        wpm: lastTurnWpm?.wpm || null,
        wordCount: (lastUserEnglishRef || '').trim().split(/\s+/).filter(Boolean).length,
        grammarScore: typeof currentFeedback?.grammarScore === 'number' ? currentFeedback.grammarScore : null,
        scenarioId: activeScenario.id !== 'personal-focus' ? activeScenario.id : null
      });

      isProcessing = false;
      renderDom();

      speakAiResponse(aiResponse.reply, true);
    } catch (err) {
      console.error('Speaking Room AI Error:', err);
      isProcessing = false;
      lastError = err.message || 'AI is unavailable, try again.';
      lastFailedMessage = message;
      renderDom();
    }
  }

  function speakAiResponse(text, autoListenAfter = false) {
    if (autoListenTimer) {
      clearTimeout(autoListenTimer);
      autoListenTimer = null;
    }
    isAiSpeaking = true;
    const effectiveRate = gentleMode ? Math.min(voiceRate, 0.84) : voiceRate;
    speech.speak(text, {
      lang: 'en-IN',
      rate: effectiveRate,
      onStart: () => {
        isAiSpeaking = true;
        const statusLabel = container.querySelector('#mic-status-label');
        if (statusLabel) statusLabel.innerText = 'Coach is speaking...';
      },
      onEnd: () => {
        isAiSpeaking = false;
        const statusLabel = container.querySelector('#mic-status-label');
        if (statusLabel) {
          statusLabel.innerText = 'Tap the mic and speak in English';
        }
        if (autoListenAfter && handsFreeMode && !speech.isMuted && !isSessionEnded && container.isConnected) {
          autoListenTimer = setTimeout(() => {
            if (handsFreeMode && !isListening && !isProcessing && container.isConnected) {
              toggleListening();
            }
          }, 480);
        }
      },
      onError: () => {
        isAiSpeaking = false;
      }
    });
  }

  function scrollStream() {
    const stream = container.querySelector('#messages-stream');
    if (stream) stream.scrollTop = stream.scrollHeight;
  }

  function cleanupAudio() {
    stopRecTimer();
    if (autoListenTimer) {
      clearTimeout(autoListenTimer);
      autoListenTimer = null;
    }
    if (activeAudioPlayer) {
      activeAudioPlayer.pause();
      activeAudioPlayer = null;
    }
    micMeter.stop();
    speech.stopSpeaking();
    speech.stopListening(true);
  }

  init();
  return container;
}
