/**
 * SpeakSmart - Post-Login Home Studio
 * 1. SpeakSmart Introduction & Platform Overview
 * 2. Divided Speaking Workspaces (Features)
 * 3. 5-Skill English Readiness Radar
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { auth } from '../auth.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';
import { escapeHtml, renderSkillRadarSvg } from '../micro-ux.js';

export function renderHome(router) {
  const container = document.createElement('div');
  container.className = 'home-shell view-enter';

  const data = storage.get();
  const user = auth.getCurrentUser();
  const stats = data.stats;
  const profile = data.profile;
  const skills = data.skills || { fluency: 54, vocabulary: 56, grammar: 52, pronunciation: 55, confidence: 58 };
  const avgWpm = storage.getAverageWpm();
  const overallScore = Math.round((skills.fluency + skills.vocabulary + skills.grammar + skills.pronunciation + skills.confidence) / 5);
  const completedCount = (stats.completedScenarios || []).length;
  const totalScenarios = APP_CONFIG.dailyScenarios.length;
  const firstName = user?.name ? user.name.split(' ')[0] : '';

  const features = [
    {
      id: 'speak',
      badge: 'Hero Feature',
      badgeClass: 'badge-green',
      icon: ICONS.mic,
      iconClass: 'icon-pill-green',
      title: 'AI Speaking Coach',
      desc: 'Practice natural 1-on-1 English conversations with instant phrasing upgrades, WPM pace, and saved vocabulary.',
      cta: 'Start Conversation',
      route: 'speak',
      params: {}
    },
    {
      id: 'interview',
      badge: 'Career & HR',
      badgeClass: 'badge-amber',
      icon: ICONS.briefcase,
      iconClass: 'icon-pill-amber',
      title: 'Live Mock Interview AI',
      desc: 'Realistic minimal-speaking interviewer that asks brief 1-line HR & role questions hands-free, then scores strengths and fixes.',
      cta: 'Enter Mock Interview',
      route: 'interview',
      params: {}
    },
    {
      id: 'sound-lab',
      badge: 'Clarity Gym',
      badgeClass: 'badge-navy',
      icon: ICONS.target,
      iconClass: 'icon-pill-navy',
      title: 'Pronunciation & Sound Lab',
      desc: 'Train tricky consonant pairs, syllable stress, and Echo Dialogues — plus replay your own recorded voice side-by-side.',
      cta: 'Open Sound Lab',
      route: 'sound-lab',
      params: {}
    },
    {
      id: 'wordbook',
      badge: 'Vocabulary',
      badgeClass: 'badge-green',
      icon: ICONS.book,
      iconClass: 'icon-pill-green',
      title: 'Wordbook & Phrasing Vault',
      desc: 'Review spoken audio flashcards and browse your personal notebook of natural sentence upgrades.',
      cta: 'Open Wordbook',
      route: 'wordbook',
      params: {}
    },
    {
      id: 'doubt',
      badge: 'Grammar Q&A',
      badgeClass: 'badge-navy',
      icon: ICONS.lightbulb,
      iconClass: 'icon-pill-navy',
      title: 'English Doubt Solver',
      desc: 'Ask any grammar, preposition, or workplace phrasing question and get simple English-to-English examples.',
      cta: 'Ask a Doubt',
      route: 'journey',
      params: { section: 'doubt' }
    },
    {
      id: 'tracker',
      badge: 'Habits & Level',
      badgeClass: 'badge-amber',
      icon: ICONS.tracker,
      iconClass: 'icon-pill-amber',
      title: 'Daily Rhythm & Level Check',
      desc: 'Track your 7-day speaking streak, custom daily goals, 5-question level test, and coach voice settings.',
      cta: 'Open Tracker',
      route: 'journey',
      params: { section: 'habit' }
    }
  ];

  container.innerHTML = `
    <!-- 1. SpeakSmart Introduction & Platform Overview -->
    <section class="home-hero-card">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: var(--space-4); margin-bottom: var(--space-4);">
        <div>
          <span class="badge" style="background: rgba(18, 160, 107, 0.22); color: #8af0c8; border: 1px solid rgba(18, 160, 107, 0.45); margin-bottom: 10px;">
            ${ICONS.sparkle} SpeakSmart Studio Introduction
          </span>
          <h1 class="serif-heading" style="color: #ffffff; margin-bottom: 8px;">
            ${firstName ? `Welcome, ${escapeHtml(firstName)} &mdash; Your AI English Studio` : 'SpeakSmart &mdash; Your AI English Coach'}
          </h1>
          <p style="color: #d6e3f0; font-size: var(--text-sm); margin-bottom: 0; max-width: 640px; line-height: 1.65;">
            ${APP_CONFIG.description} Everything here runs English-to-English so you build natural speaking flow faster — with 85%+ user talk time in Live Mock Interviews, side-by-side self-voice playback, and live WPM pace feedback.
          </p>
        </div>

        <button type="button" id="home-hear-intro-btn" class="btn btn-sm" style="background: rgba(255,255,255,0.14); color: #ffffff; min-height: 38px;">
          ${ICONS.speaker}
          <span>Hear Studio Intro</span>
        </button>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 8px; padding-top: var(--space-3); border-top: 1px solid rgba(255, 255, 255, 0.14);">
        <span class="badge" style="background: rgba(244, 182, 63, 0.2); color: var(--color-amber); border: 1px solid rgba(244, 182, 63, 0.4);">
          ${ICONS.flame} ${stats.streak || 1}d streak
        </span>
        <span class="badge" style="background: rgba(255, 255, 255, 0.14); color: #ffffff;">
          ${ICONS.clock} ${stats.todayMinutes || 0} / 5 min today
        </span>
        <span class="badge" style="background: rgba(18, 160, 107, 0.25); color: #b9f6dc;">
          ${ICONS.award} Level: ${escapeHtml(profile.level || 'Basic')}
        </span>
      </div>
    </section>

    <!-- Quick Platform Guide (How SpeakSmart Works) -->
    <section class="card" style="padding: var(--space-5);">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: var(--space-3);">
        <div>
          <span class="badge badge-navy">How SpeakSmart Works</span>
          <h3 style="margin-top: 6px; margin-bottom: 0;">Three simple steps inside your studio</h3>
        </div>
      </div>

      <div class="home-intro-steps">
        <div class="home-step-item">
          <span class="home-step-num">1</span>
          <div>
            <strong style="color: var(--color-navy); display: block; font-size: var(--text-sm);">Pick Your Space</strong>
            <span style="font-size: var(--text-xs); color: var(--color-text-muted);">Choose daily Speak AI, Live Mock Interview, or Sound Lab clarity drills below.</span>
          </div>
        </div>
        <div class="home-step-item">
          <span class="home-step-num">2</span>
          <div>
            <strong style="color: var(--color-navy); display: block; font-size: var(--text-sm);">Speak Live &amp; Hear Yourself</strong>
            <span style="font-size: var(--text-xs); color: var(--color-text-muted);">Tap the mic (or Spacebar), record naturally, and replay your own voice cleanly.</span>
          </div>
        </div>
        <div class="home-step-item">
          <span class="home-step-num">3</span>
          <div>
            <strong style="color: var(--color-navy); display: block; font-size: var(--text-sm);">Grow Your 5-Skill Radar</strong>
            <span style="font-size: var(--text-xs); color: var(--color-text-muted);">Every spoken turn updates your Fluency, Clarity, Vocabulary, Grammar &amp; WPM pace.</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Divided Features Grid -->
    <section>
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: var(--space-3);">
        <div>
          <h2 class="serif-heading" style="font-size: var(--text-xl); margin: 0;">Explore All Divided Features</h2>
          <span style="font-size: var(--text-xs); color: var(--color-text-muted);">Open any dedicated workspace to begin</span>
        </div>
        <span class="badge badge-green">6 Workspaces</span>
      </div>

      <div class="home-feature-grid">
        ${features.map(f => `
          <div class="card home-feature-card">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: var(--space-3);">
              <div class="icon-pill ${f.iconClass}">${f.icon}</div>
              <span class="badge ${f.badgeClass}">${f.badge}</span>
            </div>
            <h3 style="margin-bottom: 6px;">${escapeHtml(f.title)}</h3>
            <p style="font-size: var(--text-sm); flex: 1; margin-bottom: var(--space-4);">${escapeHtml(f.desc)}</p>
            <button type="button" class="btn btn-outline btn-sm home-launch-btn" data-route="${f.route}" data-sec="${f.params.section || ''}" style="width: 100%; justify-content: space-between;">
              <span>${escapeHtml(f.cta)}</span>
              <span>${ICONS.arrowRight}</span>
            </button>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- 3. 5-Skill English Readiness Radar Card -->
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: var(--space-3);">
        <div>
          <span class="badge badge-navy">${ICONS.award} Daily &amp; Interview Readiness</span>
          <h3 style="margin-top: 6px; margin-bottom: 2px;">Your English Speaking Profile &mdash; <span style="color: var(--color-green);">${escapeHtml(profile.level || 'Basic')} (${overallScore}%)</span></h3>
          <span style="font-size: var(--text-xs); color: var(--color-text-muted);">
            ${avgWpm ? `Average pace: <strong>${avgWpm} WPM</strong> &bull; ` : ''}Tracks completed: ${completedCount} / ${totalScenarios}
          </span>
        </div>
        <button type="button" id="home-open-tracker-btn" class="btn btn-outline btn-sm">View Full Tracker</button>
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
  `;

  container.querySelector('#home-hear-intro-btn')?.addEventListener('click', () => {
    speech.speak('Welcome to SpeakSmart. Pick AI Speaking Coach for daily English, or Mock Interview for realistic minimal-question practice.', {
      lang: 'en-IN',
      rate: 0.94
    });
  });

  container.querySelectorAll('.home-launch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const route = btn.dataset.route;
      const sec = btn.dataset.sec;
      router.navigate(route, true, sec ? { section: sec } : {});
    });
  });

  container.querySelector('#home-open-tracker-btn')?.addEventListener('click', () => {
    router.navigate('journey', true, { section: 'habit' });
  });

  return container;
}
