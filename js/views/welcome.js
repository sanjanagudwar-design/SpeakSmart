/**
 * SpeakSmart - Public Introduction, Platform Overview, Login CTA & Footer
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { auth } from '../auth.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';
import { renderFooter } from '../micro-ux.js';

export function renderWelcome(router) {
  const container = document.createElement('div');
  container.className = 'landing-shell view-enter';
  const currentUser = auth.getCurrentUser();

  container.innerHTML = `
    <!-- Public Landing Navbar -->
    <header class="landing-topbar">
      <div class="landing-topbar-inner">
        <div class="brand-header" id="land-logo-btn" style="cursor: pointer;">
          ${APP_CONFIG.logoSvg}
          <div class="brand-text-group">
            <div class="brand-wordmark">
              <span class="wordmark-speak">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart">${APP_CONFIG.nameWordmark.second}</span>
            </div>
            <span class="brand-tagline">${APP_CONFIG.tagline}</span>
          </div>
        </div>

        <nav class="landing-nav-links" aria-label="Introduction sections">
          <button type="button" class="landing-anchor-btn" data-scroll="about-platform">About Platform</button>
          <button type="button" class="landing-anchor-btn" data-scroll="divided-features">Features</button>
          <button type="button" class="landing-anchor-btn" data-scroll="how-it-works">How It Works</button>
        </nav>

        <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
          ${currentUser ? `
            <button type="button" id="land-open-app-btn" class="btn btn-primary btn-sm">Open App</button>
          ` : `
            <button type="button" id="land-login-btn" class="btn btn-outline btn-sm">Log In</button>
            <button type="button" id="land-signup-btn" class="btn btn-primary btn-sm">Create Account</button>
          `}
        </div>
      </div>
    </header>

    <main class="landing-main">
      <!-- Hero Introduction -->
      <section class="landing-hero">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-bottom: var(--space-4);">
          <span class="badge" style="background: rgba(18, 160, 107, 0.22); color: #8af0c8; border: 1px solid rgba(18, 160, 107, 0.45);">
            ${ICONS.mic} English-to-English AI Voice Studio
          </span>
          <button type="button" id="welcome-hear-btn" class="btn btn-sm" style="background: rgba(255,255,255,0.12); color: #ffffff; min-height: 36px;">
            ${ICONS.speaker}
            <span>Hear Coach Voice</span>
          </button>
        </div>

        <h1 class="serif-heading" style="color: #ffffff; font-size: clamp(1.9rem, 4vw, 2.75rem); margin-bottom: var(--space-3); max-width: 700px;">
          Speak clear, confident English in daily life &amp; job interviews.
        </h1>
        <p style="color: #d6e3f0; font-size: 1.05rem; line-height: 1.65; max-width: 640px; margin-bottom: var(--space-6);">
          ${APP_CONFIG.description} Practice directly in plain English with zero translation lag — built for everyday conversations, crisp pronunciation, and realistic mock interviews.
        </p>

        <div style="display: flex; align-items: center; flex-wrap: wrap; gap: var(--space-3);">
          <button type="button" id="hero-signup-btn" class="btn btn-primary btn-lg">
            <span>${currentUser ? 'Go to Dashboard' : 'Create Free Account'}</span>
            <span>${ICONS.arrowRight}</span>
          </button>
          ${!currentUser ? `
            <button type="button" id="hero-login-btn" class="btn btn-amber btn-lg">
              <span>Log In</span>
            </button>
            <button type="button" id="hero-guest-btn" class="btn btn-sm" style="background: transparent; color: #d6e3f0; text-decoration: underline;">
              Try as Guest
            </button>
          ` : ''}
        </div>
      </section>

      <!-- Platform Information -->
      <section id="about-platform" class="landing-section">
        <div class="landing-section-head">
          <span class="badge badge-green">About The Platform</span>
          <h2 class="serif-heading">Why SpeakSmart focuses on English-to-English speaking</h2>
          <p style="max-width: 680px; margin-inline: auto;">
            Translating word-by-word in your head slows down real conversations and interviews. SpeakSmart trains you directly in clear, natural English — combining real-time voice listening, Speaking Pace (WPM) metrics, and silent post-call feedback.
          </p>
        </div>

        <div class="landing-info-grid">
          <div class="card">
            <div class="icon-pill icon-pill-green" style="margin-bottom: var(--space-3);">${ICONS.mic}</div>
            <h3>Speak 85%+ of Every Session</h3>
            <p style="font-size: var(--text-sm); margin: 0;">In Live Mock Interview mode, the AI asks crisp, minimal 1-line questions just like a real HR interviewer — keeping the spotlight on your voice.</p>
          </div>
          <div class="card">
            <div class="icon-pill icon-pill-amber" style="margin-bottom: var(--space-3);">${ICONS.target}</div>
            <h3>Hear Yourself Side-by-Side</h3>
            <p style="font-size: var(--text-sm); margin: 0;">Compare your own recorded voice (Play My Voice) against natural English phrasing, syllable stress guides, and instant clarity scores.</p>
          </div>
          <div class="card">
            <div class="icon-pill icon-pill-navy" style="margin-bottom: var(--space-3);">${ICONS.tracker}</div>
            <h3>Track 5 Speaking Dimensions</h3>
            <p style="font-size: var(--text-sm); margin: 0;">Watch your Fluency, Vocabulary, Pronunciation Clarity, Grammar Accuracy, and Speaking Confidence grow on a 5-Axis Readiness Radar.</p>
          </div>
        </div>
      </section>

      <!-- Inside Features Breakdown -->
      <section id="divided-features" class="landing-section">
        <div class="landing-section-head">
          <span class="badge badge-navy">Inside Your Studio</span>
          <h2 class="serif-heading">Everything cleanly organized in dedicated workspaces</h2>
        </div>

        <div class="landing-features-grid">
          <div class="card">
            <span class="badge badge-green" style="margin-bottom: 8px;">1. Home &amp; Readiness</span>
            <h3>5-Skill Radar &amp; Hub</h3>
            <p style="font-size: var(--text-sm); margin: 0;">Your central overview showing your Readiness Radar, WPM pace, daily streak, and direct launch cards for every tool.</p>
          </div>
          <div class="card">
            <span class="badge badge-navy" style="margin-bottom: 8px;">2. Speak AI</span>
            <h3>1-on-1 Speaking Coach</h3>
            <p style="font-size: var(--text-sm); margin: 0;">Daily English conversations with Tap-Any-Word definitions, reply starters, visual grammar diffs, and saved vocabulary.</p>
          </div>
          <div class="card">
            <span class="badge badge-amber" style="margin-bottom: 8px;">3. Mock Interview</span>
            <h3>Live Minimal-Speech AI</h3>
            <p style="font-size: var(--text-sm); margin: 0;">Role-based HR, IT, BPO, Banking &amp; Teaching interviews with short 1-sentence prompts, hands-free mic, and post-call report.</p>
          </div>
          <div class="card">
            <span class="badge badge-green" style="margin-bottom: 8px;">4. Sound Lab</span>
            <h3>Pronunciation &amp; Clarity</h3>
            <p style="font-size: var(--text-sm); margin: 0;">Focused contrast drills (V/W, TH, SH/S), Echo Dialogues, clickable syllable stress pills, and a custom sentence tester.</p>
          </div>
          <div class="card">
            <span class="badge badge-navy" style="margin-bottom: 8px;">5. Wordbook</span>
            <h3>Flashcards &amp; Upgrades</h3>
            <p style="font-size: var(--text-sm); margin: 0;">Spoken audio vocabulary flashcards paired with a ruled-paper Phrasing Upgrades notebook built from your own sessions.</p>
          </div>
          <div class="card">
            <span class="badge badge-amber" style="margin-bottom: 8px;">6. Journey &amp; Doubts</span>
            <h3>Doubt Solver &amp; Tasks</h3>
            <p style="font-size: var(--text-sm); margin: 0;">Ask English grammar/phrasing doubts, take the 5-question Level Check, and build your daily speaking habit.</p>
          </div>
        </div>
      </section>

      <!-- How It Works -->
      <section id="how-it-works" class="landing-section">
        <div class="card" style="background: #FFFFFF; padding: var(--space-8) var(--space-6);">
          <div style="text-align: center; margin-bottom: var(--space-6);">
            <span class="badge badge-green">Simple Daily Flow</span>
            <h2 class="serif-heading" style="margin-top: 6px; margin-bottom: 0;">How SpeakSmart works in 3 steps</h2>
          </div>

          <div class="landing-info-grid">
            <div style="text-align: center;">
              <div class="step-num-circle">1</div>
              <h4>Create Your Account</h4>
              <p style="font-size: var(--text-sm); margin: 0;">Sign up in seconds to save your speaking streak, vocabulary deck, and 5-skill profile.</p>
            </div>
            <div style="text-align: center;">
              <div class="step-num-circle">2</div>
              <h4>Pick Conversation or Interview</h4>
              <p style="font-size: var(--text-sm); margin: 0;">Tap Speak AI for warm coaching or Mock Interview for realistic minimal-question practice.</p>
            </div>
            <div style="text-align: center;">
              <div class="step-num-circle">3</div>
              <h4>Speak &amp; Level Up</h4>
              <p style="font-size: var(--text-sm); margin: 0;">Review your cleaner English sentences, WPM pace, and pronunciation score after every turn.</p>
            </div>
          </div>

          <div style="text-align: center; margin-top: var(--space-6);">
            <button type="button" id="bottom-auth-btn" class="btn btn-primary btn-lg">
              <span>${currentUser ? 'Enter Your Studio' : 'Create Account or Log In'}</span>
              <span>${ICONS.arrowRight}</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  `;

  container.appendChild(renderFooter(router, { isAuthenticated: !!currentUser }));

  container.querySelector('#welcome-hear-btn')?.addEventListener('click', () => {
    speech.speak('Hello! Welcome to SpeakSmart. Let us build clear, fluent English together through daily speaking and realistic mock interviews.', {
      lang: 'en-IN',
      rate: 0.94
    });
  });

  container.querySelectorAll('[data-scroll]').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelector(`#${btn.dataset.scroll}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  container.querySelector('#land-login-btn')?.addEventListener('click', () => router.navigate('auth', true, { tab: 'login' }));
  container.querySelector('#land-signup-btn')?.addEventListener('click', () => router.navigate('auth', true, { tab: 'signup' }));
  container.querySelector('#land-open-app-btn')?.addEventListener('click', () => router.navigate('home'));
  container.querySelector('#hero-login-btn')?.addEventListener('click', () => router.navigate('auth', true, { tab: 'login' }));
  container.querySelector('#hero-signup-btn')?.addEventListener('click', () => {
    if (currentUser) router.navigate('home');
    else router.navigate('auth', true, { tab: 'signup' });
  });
  container.querySelector('#hero-guest-btn')?.addEventListener('click', () => {
    storage.update(d => { d.profile.hasOnboarded = true; });
    router.navigate('home');
  });
  container.querySelector('#bottom-auth-btn')?.addEventListener('click', () => {
    if (currentUser) router.navigate('home');
    else router.navigate('auth', true, { tab: 'signup' });
  });

  return container;
}
