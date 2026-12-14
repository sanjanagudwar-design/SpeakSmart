/**
 * SpeakSmart v2 - Journey Hub
 * 1. 7-Day Weekly Speaking Rhythm + Daily Habit Tasks
 * 2. Quick Grammar & Translation Doubt Helper (Native / Hinglish)
 * 3. Optional 5-Question Level Calibration Check
 * 4. Native Helper Language, UI Display Language, Speech Rate, & Local AI Key
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { auth } from '../auth.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai, isPortfolioDemoActive } from '../ai.js';
import { ICONS } from '../icons.js';
import { escapeHtml, renderSkillRadarSvg } from '../micro-ux.js';

const LEVEL_QUESTIONS = [
  {
    q: 'Choose the most natural way to introduce yourself in a meeting:',
    opts: ['Myself Amit, coming from Pune.', 'Hello, I am Amit and I am from Pune.', 'I am Amit and I belongs to Pune.', 'Hello, my self Amit.'],
    ans: 1,
    why: 'Start professionally with "Hello, I am..." rather than "Myself...".'
  },
  {
    q: 'Select the right preposition: "She has been working here ___ 2021."',
    opts: ['for', 'since', 'from', 'until'],
    ans: 1,
    why: 'Use "since" for a specific starting point (2021) and "for" for a duration (3 years).'
  },
  {
    q: 'Choose the right verb: "Neither of the candidates ___ available today."',
    opts: ['is', 'are', 'were', 'have been'],
    ans: 0,
    why: '"Neither of..." always takes a singular verb ("is" / "was").'
  },
  {
    q: 'What does "Articulate" mean in communication?',
    opts: ['Speaking very fast', 'Expressing ideas clearly and effectively', 'Using tough words', 'Speaking loudly'],
    ans: 1,
    why: 'Articulate means expressing your thoughts clearly and smoothly.'
  },
  {
    q: 'Complete: "If I had seen your message earlier, I ___ replied."',
    opts: ['will have', 'would have', 'would had', 'should'],
    ans: 1,
    why: 'In past hypothetical conditionals (If + had + V3), use "would have + V3".'
  }
];

export function renderJourney(router, params = {}) {
  const container = document.createElement('div');
  container.className = 'journey-shell view-enter';

  let activeSection = params?.section || 'habit'; // 'habit', 'doubt', 'level', 'settings'
  let doubtHistory = [];
  let doubtLoading = false;
  let doubtError = null;
  let keySavedNotice = false;

  // Optional level quiz state
  let quizStep = 0;
  let quizScore = 0;
  let quizSelected = null;
  let quizAnswered = false;
  let quizDone = false;

  function getLast7Days() {
    const days = [];
    const activeSet = new Set(storage.get().stats.activeDates || []);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      days.push({
        label: dayNames[d.getDay()],
        dateNum: d.getDate(),
        done: activeSet.has(iso),
        isToday: i === 0
      });
    }
    return days;
  }

  function renderDom() {
    const data = storage.get();
    const stats = data.stats;
    const tasks = data.tasks;
    const profile = data.profile;
    const settings = data.settings;
    const nativeMeta = i18n.getLanguageMeta();
    const weekDays = getLast7Days();
    const personalFocus = storage.getPersonalFocus();
    const skills = data.skills || { fluency: 54, vocabulary: 56, grammar: 52, pronunciation: 55, confidence: 58 };
    const avgWpm = storage.getAverageWpm();
    const overallScore = Math.round((skills.fluency + skills.vocabulary + skills.grammar + skills.pronunciation + skills.confidence) / 5);
    const completedCount = (stats.completedScenarios || []).length;
    const totalScenarios = APP_CONFIG.dailyScenarios.length;

    container.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: var(--space-3);">
        <div>
          <span class="badge badge-green" style="margin-bottom: 6px;">${ICONS.tracker} ${i18n.t('journey.badge', 'Your Journey')}</span>
          <h1 class="serif-heading" style="margin-bottom: 4px;">${i18n.t('journey.title', 'Daily Rhythm & Coach Help')}</h1>
          <p style="font-size: var(--text-sm); margin-bottom: 0;">
            Build a steady speaking habit, ask English grammar or phrasing doubts, or tune your coach voice.
          </p>
        </div>

        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <button type="button" class="btn btn-sm ${activeSection === 'habit' ? 'btn-navy' : 'btn-outline'}" data-sec="habit">${i18n.t('journey.tabs.habit', 'Habit & Tasks')}</button>
          <button type="button" class="btn btn-sm ${activeSection === 'doubt' ? 'btn-navy' : 'btn-outline'}" data-sec="doubt">${i18n.t('journey.tabs.doubt', 'Ask a Doubt')}</button>
          <button type="button" class="btn btn-sm ${activeSection === 'level' ? 'btn-navy' : 'btn-outline'}" data-sec="level">${i18n.t('journey.tabs.level', 'Level Check')}</button>
          <button type="button" class="btn btn-sm ${activeSection === 'settings' ? 'btn-navy' : 'btn-outline'}" data-sec="settings">${i18n.t('journey.tabs.settings', 'Settings')}</button>
        </div>
      </div>

      ${activeSection === 'habit' ? `
        <!-- SmallTalk2Me-inspired 5-Skill English Readiness Radar Card -->
        <div class="card">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: var(--space-3);">
            <div>
              <span class="badge badge-navy">${ICONS.award} Daily &amp; Interview Readiness</span>
              <h3 style="margin-top: 6px; margin-bottom: 2px;">Your English Speaking Profile &mdash; <span style="color: var(--color-green);">${escapeHtml(profile.level || 'Basic')} (${overallScore}%)</span></h3>
              <span style="font-size: var(--text-xs); color: var(--color-text-muted);">
                ${avgWpm ? `Average pace: <strong>${avgWpm} WPM</strong> &bull; ` : ''}Tracks completed: ${completedCount} / ${totalScenarios}
              </span>
            </div>
          </div>

          <div class="radar-wrap">
            <div style="flex-shrink: 0;">
              ${renderSkillRadarSvg(skills)}
            </div>
            <div style="flex: 1; min-width: 230px;">
              ${[
                { label: 'Fluency & Flow', val: skills.fluency },
                { label: 'Vocabulary Range', val: skills.vocabulary },
                { label: 'Pronunciation Clarity', val: skills.pronunciation },
                { label: 'Grammar Accuracy', val: skills.grammar },
                { label: 'Speaking Confidence', val: skills.confidence }
              ].map(s => `
                <div class="skill-bar-row">
                  <span style="width: 145px; font-weight: 600; color: var(--color-navy); font-size: var(--text-xs);">${s.label}</span>
                  <div class="skill-bar-track">
                    <div class="skill-bar-fill" style="width: ${s.val}%;"></div>
                  </div>
                  <span style="width: 34px; text-align: end; font-weight: 700; color: var(--color-green-hover); font-size: var(--text-xs);">${s.val}%</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Smart Personal Focus Recommendation -->
        <div class="card" style="background: linear-gradient(135deg, #FFFFFF 0%, #f1faf6 100%); border-color: var(--color-green-soft);">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-3);">
            <div style="flex: 1; min-width: 240px;">
              <span class="badge badge-green" style="margin-bottom: 6px;">${ICONS.sparkle} Recommended Focus for Today</span>
              <h3 style="margin-bottom: 4px;">${escapeHtml(personalFocus.tag)}</h3>
              <p style="font-size: var(--text-sm); margin-bottom: 0;">${escapeHtml(personalFocus.summary)}</p>
            </div>
            <button type="button" id="launch-focus-btn" class="btn btn-primary">
              ${ICONS.mic}
              <span>Practice This Now</span>
            </button>
          </div>
        </div>

        <!-- 7-Day Rhythm Card -->
        <div class="card">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: var(--space-4);">
            <div>
              <h3 style="margin-bottom: 2px;">This Week's Speaking Rhythm</h3>
              <span style="font-size: var(--text-xs); color: var(--color-text-muted);">
                ${stats.streak} day streak &bull; ${stats.minutesSpoken} total mins spoken &bull; ${data.vocabulary.length} words saved
              </span>
            </div>
            <span class="badge badge-amber">${ICONS.flame} ${stats.streak}d Streak</span>
          </div>

          <div class="week-rhythm-grid">
            ${weekDays.map(wd => `
              <div class="day-dot-card ${wd.done ? 'done' : ''} ${wd.isToday ? 'today' : ''}">
                <div>${wd.label}</div>
                <div style="font-size: 1rem; font-weight: 800; margin-block: 3px;">${wd.dateNum}</div>
                <div style="display: inline-flex; justify-content: center;">
                  ${wd.done ? ICONS.check : '&bull;'}
                </div>
              </div>
            `).join('')}
          </div>

          <div style="margin-top: var(--space-4); padding-top: var(--space-3); border-top: 1px solid var(--color-card-border);">
            <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); font-weight: 700; color: var(--color-text-muted); margin-bottom: 6px;">
              <span>Today's Speaking Goal</span>
              <span>${stats.todayMinutes || 0} / 5.0 min</span>
            </div>
            <div style="height: 8px; border-radius: var(--radius-full); background: var(--color-bg-subtle); overflow: hidden;">
              <div style="height: 100%; width: ${Math.min(100, Math.round(((stats.todayMinutes || 0) / 5) * 100))}%; background: var(--color-green); transition: width 0.3s ease;"></div>
            </div>
          </div>
        </div>

        <!-- Daily Rituals Checklist -->
        <div class="card">
          <h3 style="margin-bottom: var(--space-3);">Today's Speaking Checklist</h3>
          ${tasks.map(t => `
            <div class="task-item ${t.completed ? 'completed' : ''}">
              <label style="display: flex; align-items: center; gap: var(--space-3); cursor: pointer; flex: 1;">
                <input type="checkbox" class="task-checkbox" data-id="${escapeHtml(t.id)}" ${t.completed ? 'checked' : ''} style="width: 20px; height: 20px; accent-color: var(--color-green);" />
                <div>
                  <span class="task-title-text" style="font-weight: 600; color: var(--color-navy);">${escapeHtml(t.title)}</span>
                  ${t.target > 1 ? `<div style="font-size: var(--text-xs); color: var(--color-text-muted);">Progress: ${t.current} / ${t.target}</div>` : ''}
                </div>
              </label>
              ${t.isCustom ? `
                <button type="button" class="btn btn-ghost btn-sm delete-task-btn" data-id="${escapeHtml(t.id)}" style="color: var(--color-danger);">
                  ${ICONS.trash}
                </button>
              ` : ''}
            </div>
          `).join('')}

          <form id="custom-task-form" style="display: flex; gap: 8px; margin-top: var(--space-4);">
            <input type="text" id="new-task-title" class="chat-text-input" style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-2) var(--space-3); border-radius: var(--radius-md);" placeholder="Add personal daily goal (e.g. Speak 3 mins before dinner)..." required />
            <button type="submit" class="btn btn-primary btn-sm">+ Add</button>
          </form>
        </div>
      ` : ''}

      ${activeSection === 'doubt' ? `
        <div class="card">
          <h3 style="margin-bottom: 4px;">Quick Grammar &amp; Phrasing Helper</h3>
          <p style="font-size: var(--text-sm); margin-bottom: var(--space-3);">
            Ask any grammar, vocabulary, or workplace phrasing question in simple English.
          </p>

          <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: var(--space-4);">
            ${["How do I politely say I need more time?", "When to use 'since' vs 'for'?", "Difference between 'say' and 'tell'?"].map(q => `
              <button type="button" class="stress-pill sample-doubt-btn" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>
            `).join('')}
          </div>

          <div class="chat-input-bar">
            <input type="text" id="doubt-input" class="chat-text-input" placeholder="Ask e.g. 'How to ask for leave politely in English?'" ${doubtLoading ? 'disabled' : ''} />
            <button type="button" id="ask-doubt-btn" class="btn btn-primary btn-sm" ${doubtLoading ? 'disabled' : ''}>
              ${ICONS.send}
              <span>${doubtLoading ? 'Thinking...' : 'Ask'}</span>
            </button>
          </div>
        </div>

        ${doubtError ? `
          <div class="alert-banner alert-danger">
            <span>${ICONS.alert}</span>
            <div><strong>AI is unavailable, try again.</strong> ${escapeHtml(doubtError)}</div>
          </div>
        ` : ''}

        ${doubtHistory.map(item => `
          <div class="card" style="border-inline-start: 4px solid var(--color-green);">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 8px;">
              <div style="font-weight: 700; color: var(--color-navy);">"${escapeHtml(item.q)}"</div>
              ${item.a?.isDemoSimulated ? `<span class="badge badge-amber">Demo Preview</span>` : ''}
            </div>
            <p style="color: var(--color-navy); margin-bottom: var(--space-3);">${escapeHtml(item.a.directAnswer)}</p>
            ${(item.a.englishExamples || []).map(ex => `
              <div style="display: flex; justify-content: space-between; align-items: center; background: var(--color-bg); padding: 8px 12px; border-radius: var(--radius-sm); margin-bottom: 6px;">
                <div>
                  <strong style="color: var(--color-navy);">"${escapeHtml(ex.sentence)}"</strong>
                  <div style="font-size: var(--text-xs); color: var(--color-text-muted);">${escapeHtml(ex.meaning)}</div>
                </div>
                <button type="button" class="chat-audio-btn doubt-hear-btn" data-text="${encodeURIComponent(ex.sentence)}">${ICONS.speaker}</button>
              </div>
            `).join('')}
            ${item.a.proTip ? `
              <div style="font-size: var(--text-xs); color: #825403; background: var(--color-amber-light); padding: 8px 12px; border-radius: var(--radius-sm); margin-top: 8px;">
                <strong>Tip:</strong> ${escapeHtml(item.a.proTip)}
              </div>
            ` : ''}
          </div>
        `).join('')}
      ` : ''}

      ${activeSection === 'level' ? `
        <div class="card">
          ${quizDone ? `
            <div style="text-align: center; padding: var(--space-4);">
              <div class="icon-pill icon-pill-green" style="width: 56px; height: 56px; margin-inline: auto; margin-bottom: 12px;">${ICONS.award}</div>
              <h2 class="serif-heading">Calibrated Level: <span style="color: var(--color-green);">${escapeHtml(profile.level)}</span></h2>
              <p>You scored ${quizScore} out of ${LEVEL_QUESTIONS.length}. Your Speaking Room coach adapts automatically to this level.</p>
              <button type="button" id="retake-quiz-btn" class="btn btn-outline btn-sm">${ICONS.refresh} Retake Check</button>
            </div>
          ` : `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-3);">
              <span class="badge badge-navy">Optional Level Calibration</span>
              <span style="font-size: var(--text-xs); font-weight: 700; color: var(--color-green);">Question ${quizStep + 1} / ${LEVEL_QUESTIONS.length}</span>
            </div>
            <h3 style="margin-bottom: var(--space-4);">${escapeHtml(LEVEL_QUESTIONS[quizStep].q)}</h3>
            ${LEVEL_QUESTIONS[quizStep].opts.map((opt, idx) => {
              const cls = quizAnswered
                ? (idx === LEVEL_QUESTIONS[quizStep].ans ? 'correct' : (idx === quizSelected ? 'wrong' : ''))
                : '';
              return `
                <button type="button" class="test-option-btn ${cls}" data-idx="${idx}" ${quizAnswered ? 'disabled' : ''}>
                  <span>${escapeHtml(opt)}</span>
                </button>
              `;
            }).join('')}
            ${quizAnswered ? `
              <div style="background: var(--color-bg); border-inline-start: 4px solid var(--color-green); padding: var(--space-3); border-radius: var(--radius-sm); margin-top: 12px; font-size: var(--text-sm);">
                ${escapeHtml(LEVEL_QUESTIONS[quizStep].why)}
              </div>
              <div style="text-align: end; margin-top: var(--space-4);">
                <button type="button" id="next-quiz-btn" class="btn btn-primary btn-sm">
                  ${quizStep < LEVEL_QUESTIONS.length - 1 ? 'Next Question' : 'Save My Level'}
                </button>
              </div>
            ` : ''}
          `}
        </div>
      ` : ''}

      ${activeSection === 'settings' ? `
        <div class="card" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          ${(() => {
            const u = auth.getCurrentUser();
            if (u) {
              return `
                <div style="display: flex; align-items: center; gap: 12px;">
                  <span class="account-avatar-dot" style="width: 40px; height: 40px; font-size: 0.9rem;">${escapeHtml(auth.getInitials(u.name))}</span>
                  <div>
                    <strong style="color: var(--color-navy); display: block;">${escapeHtml(u.name)}</strong>
                    <span style="font-size: var(--text-xs); color: var(--color-text-muted);">${escapeHtml(u.email)} &bull; Signed In</span>
                  </div>
                </div>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                  <button type="button" id="settings-switch-acc-btn" class="btn btn-outline btn-sm">Switch / Create Account</button>
                  <button type="button" id="settings-logout-btn" class="btn btn-navy btn-sm">Log Out</button>
                </div>
              `;
            }
            return `
              <div>
                <strong style="color: var(--color-navy);">Guest Session (This Browser Only)</strong>
                <div style="font-size: var(--text-xs); color: var(--color-text-muted);">Create a free SpeakSmart account or log in to keep your own personal progress &amp; streak.</div>
              </div>
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                <button type="button" id="settings-login-btn" class="btn btn-outline btn-sm">Log In</button>
                <button type="button" id="settings-signup-btn" class="btn btn-primary btn-sm">Create New Account</button>
              </div>
            `;
          })()}
        </div>

        <div class="card">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: var(--space-4);">
            <h3 style="margin: 0;">Human Coach Voice (ElevenLabs + Neural Fallback)</h3>
            <span class="badge ${speech.isElevenLabsActive() ? 'badge-green' : 'badge-navy'}">
              ${speech.isElevenLabsActive() ? 'ElevenLabs Human Voice Active' : 'Browser Neural Active'}
            </span>
          </div>

          <div style="margin-bottom: var(--space-4); padding-bottom: var(--space-4); border-bottom: 1px solid var(--color-card-border);">
            <label style="display: block; font-size: var(--text-sm); font-weight: 600; margin-bottom: 6px;">
              Voice Engine Mode
            </label>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-sm set-voice-provider-btn ${settings.voiceProvider !== 'browser' ? 'btn-navy' : 'btn-outline'}" data-provider="auto">
                Auto (ElevenLabs Human Voice when connected)
              </button>
              <button type="button" class="btn btn-sm set-voice-provider-btn ${settings.voiceProvider === 'browser' ? 'btn-navy' : 'btn-outline'}" data-provider="browser">
                Browser Neural Voice Only (Free)
              </button>
            </div>
          </div>

          <div style="margin-bottom: var(--space-4); padding-bottom: var(--space-4); border-bottom: 1px solid var(--color-card-border);">
            <label for="elevenlabs-voice-select" style="display: block; font-size: var(--text-sm); font-weight: 600; margin-bottom: 6px;">
              ElevenLabs Human Persona (Warm &amp; Natural)
            </label>
            <select id="elevenlabs-voice-select" class="chat-text-input" style="width: 100%; background: var(--color-bg); border: 1px solid var(--color-card-border); padding: 8px 12px; border-radius: var(--radius-md); min-height: 44px; margin-bottom: 10px;">
              ${(APP_CONFIG.elevenLabsVoices || []).map(v => `
                <option value="${escapeHtml(v.id)}" ${(settings.elevenLabsVoiceId || 'EXAVITQu4vr4xnSDxMaL') === v.id ? 'selected' : ''}>
                  ${escapeHtml(v.name)} &mdash; ${escapeHtml(v.role)} (${escapeHtml(v.tone)})
                </option>
              `).join('')}
            </select>
            <p style="font-size: var(--text-xs); color: var(--color-text-muted); margin-bottom: 8px;">
              Add your ElevenLabs API key below (or set <code>ELEVENLABS_API_KEY</code> on Netlify) so the coach speaks with an ultra-natural human voice instead of robotic browser TTS.
            </p>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <input type="password" id="elevenlabs-key-input" class="chat-text-input" style="flex: 1; min-width: 220px; background: var(--color-bg); border: 1px solid var(--color-card-border); padding: 8px 12px; border-radius: var(--radius-md);" placeholder="Optional ElevenLabs API Key (xi-api-key)" value="${escapeHtml(settings.localElevenLabsKey || '')}" />
              <button type="button" id="save-11labs-btn" class="btn btn-navy btn-sm">Save Voice Key</button>
              ${settings.localElevenLabsKey ? `<button type="button" id="clear-11labs-btn" class="btn btn-outline btn-sm" style="color: var(--color-danger);">Clear</button>` : ''}
            </div>
          </div>

          <div style="margin-bottom: var(--space-4); padding-bottom: var(--space-4); border-bottom: 1px solid var(--color-card-border);">
            <label style="display: block; font-size: var(--text-sm); font-weight: 600; margin-bottom: 4px;">
              Coach Speaking Speed (<span id="rate-label">${settings.speechRate || 0.95}</span>x)
            </label>
            <input type="range" id="speech-rate-slider" min="0.7" max="1.2" step="0.05" value="${settings.speechRate || 0.95}" style="width: 100%; accent-color: var(--color-green);" />
          </div>

          <div>
            <label for="coach-voice-select" style="display: block; font-size: var(--text-sm); font-weight: 600; margin-bottom: 6px;">
              Fallback Browser Voice (Ranked Best Neural First)
            </label>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
              <select id="coach-voice-select" class="chat-text-input" style="flex: 1; min-width: 220px; background: var(--color-bg); border: 1px solid var(--color-card-border); padding: 8px 12px; border-radius: var(--radius-md); min-height: 44px;">
                <option value="">Auto (Best Natural / Neural Voice)</option>
                ${speech.getEnglishVoices().map(v => `
                  <option value="${escapeHtml(v.voiceURI)}" ${settings.preferredVoiceURI === v.voiceURI ? 'selected' : ''}>
                    ${escapeHtml(v.name)} (${escapeHtml(v.lang)})
                  </option>
                `).join('')}
              </select>
              <button type="button" id="preview-voice-btn" class="btn btn-outline btn-sm">
                ${ICONS.speaker}
                <span>Preview Coach Voice</span>
              </button>
            </div>
          </div>
        </div>

        <div class="card" style="border: 1px dashed var(--color-card-border);">
          <h3 style="margin-bottom: 4px;">AI Connection &amp; Live Demo</h3>
          <p style="font-size: var(--text-sm); margin-bottom: var(--space-3);">
            On Netlify or local Node with <code>.env</code>, your key stays on the server. On static hosting (like GitHub Pages), enter your own Gemini API key below (stored only in your browser) to connect live, or launch Interactive Live Demo.
          </p>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <input type="password" id="local-key-input" class="chat-text-input" style="flex: 1; min-width: 220px; background: var(--color-bg); border: 1px solid var(--color-card-border); padding: 8px 12px; border-radius: var(--radius-md);" placeholder="Optional Gemini API Key" value="${escapeHtml(settings.localApiKey || '')}" />
            <button type="button" id="save-key-btn" class="btn btn-navy btn-sm">Save Key</button>
            ${settings.localApiKey ? `<button type="button" id="clear-key-btn" class="btn btn-outline btn-sm" style="color: var(--color-danger);">Clear</button>` : ''}
            ${!isPortfolioDemoActive() ? `<button type="button" id="settings-demo-btn" class="btn btn-amber btn-sm">Launch Live Demo</button>` : ''}
          </div>
          ${keySavedNotice ? `<div style="margin-top: 8px; font-size: var(--text-xs); color: var(--color-green-hover); font-weight: 700;">Saved in browser storage.</div>` : ''}
        </div>

        <div class="card" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div>
            <strong style="color: var(--color-navy);">Backup &amp; Fresh Start</strong>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted);">Export your progress safely (API key excluded) or reset back to Welcome</div>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" id="export-backup-btn" class="btn btn-outline btn-sm">
              Export Backup (JSON)
            </button>
            <button type="button" id="reset-progress-btn" class="btn btn-outline btn-sm" style="color: var(--color-danger); border-color: #f3c4c4;">
              ${ICONS.trash}
              <span>${i18n.t('journey.resetData', 'Reset All Progress')}</span>
            </button>
          </div>
        </div>
      ` : ''}
    `;

    attachEvents();
  }

  function attachEvents() {
    container.querySelector('#launch-focus-btn')?.addEventListener('click', () => {
      const pf = storage.getPersonalFocus();
      router.navigate('speak', true, { focusLabel: pf.tag, focusTopic: pf.topic });
    });

    container.querySelectorAll('[data-sec]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSection = btn.dataset.sec;
        if (router?.routeParams) {
          router.routeParams.section = activeSection;
        }
        renderDom();
      });
    });

    container.querySelectorAll('.task-checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        storage.toggleTask(cb.dataset.id);
        renderDom();
      });
    });

    container.querySelectorAll('.delete-task-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        storage.deleteTask(btn.dataset.id);
        renderDom();
      });
    });

    container.querySelector('#custom-task-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = container.querySelector('#new-task-title').value.trim();
      if (val) {
        storage.addCustomTask(val, 1);
        renderDom();
      }
    });

    // Doubt solver
    const askDoubt = async (q) => {
      if (!q || doubtLoading) return;
      doubtLoading = true;
      doubtError = null;
      renderDom();
      try {
        const res = await ai.solveDoubt({ question: q, nativeLanguage: i18n.getLanguageMeta().name });
        doubtHistory.unshift({ q, a: res });
      } catch (err) {
        doubtError = err.message || 'AI is unavailable, try again.';
      } finally {
        doubtLoading = false;
        renderDom();
      }
    };

    container.querySelector('#ask-doubt-btn')?.addEventListener('click', () => {
      askDoubt(container.querySelector('#doubt-input').value.trim());
    });
    container.querySelector('#doubt-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') askDoubt(e.target.value.trim());
    });
    container.querySelectorAll('.sample-doubt-btn').forEach(b => {
      b.addEventListener('click', () => askDoubt(b.dataset.q));
    });
    container.querySelectorAll('.doubt-hear-btn').forEach(b => {
      b.addEventListener('click', () => speech.speak(decodeURIComponent(b.dataset.text), { lang: 'en-IN' }));
    });

    // Level check
    container.querySelectorAll('.test-option-btn').forEach(b => {
      b.addEventListener('click', () => {
        if (quizAnswered) return;
        quizSelected = parseInt(b.dataset.idx, 10);
        quizAnswered = true;
        if (quizSelected === LEVEL_QUESTIONS[quizStep].ans) quizScore++;
        renderDom();
      });
    });

    container.querySelector('#next-quiz-btn')?.addEventListener('click', () => {
      if (quizStep < LEVEL_QUESTIONS.length - 1) {
        quizStep++;
        quizSelected = null;
        quizAnswered = false;
      } else {
        const lvl = quizScore >= 4 ? 'Intermediate' : (quizScore >= 2 ? 'Basic' : 'Beginner');
        storage.update(d => {
          d.profile.level = lvl;
          d.profile.levelTestScore = quizScore;
          d.profile.levelTestCompleted = true;
        });
        quizDone = true;
      }
      renderDom();
    });

    container.querySelector('#retake-quiz-btn')?.addEventListener('click', () => {
      quizStep = 0;
      quizScore = 0;
      quizSelected = null;
      quizAnswered = false;
      quizDone = false;
      renderDom();
    });

    // Settings
    container.querySelector('#settings-demo-btn')?.addEventListener('click', () => {
      storage.enableDemoScope();
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', `${window.location.pathname}?demo=1#/home`);
      }
      router.navigate('home', false);
    });
    container.querySelector('#settings-login-btn')?.addEventListener('click', () => {
      router.navigate('auth', true, { tab: 'login' });
    });
    container.querySelector('#settings-signup-btn')?.addEventListener('click', () => {
      router.navigate('auth', true, { tab: 'signup' });
    });
    container.querySelector('#settings-switch-acc-btn')?.addEventListener('click', () => {
      router.navigate('auth', true, { tab: 'login' });
    });
    container.querySelector('#settings-logout-btn')?.addEventListener('click', async () => {
      await auth.logout();
      router.navigate('auth', true, { tab: 'login' });
    });
    container.querySelectorAll('.set-native-btn').forEach(b => {
      b.addEventListener('click', async () => {
        await i18n.setLanguage(b.dataset.id);
        renderDom();
      });
    });
    container.querySelector('#set-ui-en')?.addEventListener('click', async () => {
      await i18n.setUiInEnglish(true);
      renderDom();
    });
    container.querySelector('#set-ui-nat')?.addEventListener('click', async () => {
      await i18n.setUiInEnglish(false);
      renderDom();
    });
    container.querySelectorAll('.set-voice-provider-btn').forEach(b => {
      b.addEventListener('click', () => {
        storage.update(d => { d.settings.voiceProvider = b.dataset.provider; });
        renderDom();
      });
    });
    container.querySelector('#elevenlabs-voice-select')?.addEventListener('change', (e) => {
      storage.update(d => { d.settings.elevenLabsVoiceId = e.target.value; });
    });
    container.querySelector('#save-11labs-btn')?.addEventListener('click', () => {
      const val = container.querySelector('#elevenlabs-key-input')?.value.trim() || '';
      storage.update(d => { d.settings.localElevenLabsKey = val; });
      keySavedNotice = true;
      renderDom();
    });
    container.querySelector('#clear-11labs-btn')?.addEventListener('click', () => {
      storage.update(d => { d.settings.localElevenLabsKey = ''; });
      renderDom();
    });
    container.querySelector('#speech-rate-slider')?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      const lbl = container.querySelector('#rate-label');
      if (lbl) lbl.textContent = val;
      storage.update(d => { d.settings.speechRate = val; });
    });
    container.querySelector('#coach-voice-select')?.addEventListener('change', (e) => {
      const uri = e.target.value;
      speech.setPreferredVoiceURI(uri);
      storage.update(d => { d.settings.preferredVoiceURI = uri; });
    });
    container.querySelector('#preview-voice-btn')?.addEventListener('click', () => {
      speech.speak('Hello! I am your SpeakSmart English coach. Let us practice speaking clearly today.', {
        lang: 'en-IN',
        rate: storage.get().settings.speechRate || 0.95
      });
    });
    container.querySelector('#save-key-btn')?.addEventListener('click', () => {
      const val = container.querySelector('#local-key-input').value.trim();
      storage.update(d => { d.settings.localApiKey = val; });
      keySavedNotice = true;
      renderDom();
    });
    container.querySelector('#clear-key-btn')?.addEventListener('click', () => {
      storage.update(d => { d.settings.localApiKey = ''; });
      keySavedNotice = false;
      renderDom();
    });
    container.querySelector('#export-backup-btn')?.addEventListener('click', () => {
      const snapshot = JSON.parse(JSON.stringify(storage.get()));
      if (snapshot.settings) {
        delete snapshot.settings.localApiKey;
        delete snapshot.settings.localElevenLabsKey;
      }
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `speaksmart-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    container.querySelector('#reset-progress-btn')?.addEventListener('click', async () => {
      storage.resetAll();
      await i18n.setUiInEnglish(true);
      router.navigate('welcome');
    });
  }

  renderDom();
  return container;
}
