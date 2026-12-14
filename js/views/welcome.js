/**
 * SpeakSmart - Welcoming Page (First stop before Login / Create Account)
 */

import { APP_CONFIG } from '../config.js';
import { auth } from '../auth.js';
import { storage } from '../storage.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';

export function renderWelcome(router) {
  const container = document.createElement('div');
  container.className = 'welcome-studio view-enter';
  const currentUser = auth.getCurrentUser();

  container.innerHTML = `
    <div class="welcome-card">
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-6);">
        <div class="brand-header">
          ${APP_CONFIG.logoSvg}
          <div class="brand-text-group">
            <div class="brand-wordmark" style="font-size: 1.55rem;">
              <span class="wordmark-speak">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart">${APP_CONFIG.nameWordmark.second}</span>
            </div>
            <span class="brand-tagline">${APP_CONFIG.tagline}</span>
          </div>
        </div>

        <button type="button" id="welcome-hear-btn" class="btn btn-outline btn-sm">
          ${ICONS.speaker}
          <span>Hear Coach Voice</span>
        </button>
      </div>

      <span class="badge badge-green" style="margin-bottom: var(--space-3);">
        ${ICONS.mic} English-to-English Voice Studio
      </span>

      <h1 class="serif-heading" style="margin-bottom: var(--space-3); font-size: clamp(1.85rem, 4.5vw, 2.5rem);">
        Welcome to SpeakSmart.
      </h1>

      <p style="font-size: 1.05rem; color: var(--color-text-muted); max-width: 600px; line-height: 1.65; margin-bottom: var(--space-6);">
        Build fluent daily English, clean pronunciation, and confident mock interview answers through calm, voice-first AI practice.
      </p>

      <div class="welcome-highlights-row">
        <div class="welcome-mini-pill">${ICONS.mic} 1-on-1 Speaking Coach</div>
        <div class="welcome-mini-pill">${ICONS.briefcase} Live Mock Interviews</div>
        <div class="welcome-mini-pill">${ICONS.target} Pronunciation &amp; Pace</div>
      </div>

      <div style="display: flex; align-items: center; flex-wrap: wrap; gap: var(--space-3); margin-top: var(--space-6); padding-top: var(--space-5); border-top: 1px solid var(--color-card-border);">
        ${currentUser ? `
          <button type="button" id="wel-enter-home-btn" class="btn btn-primary btn-lg">
            <span>Continue as ${currentUser.name.split(' ')[0]}</span>
            <span>${ICONS.arrowRight}</span>
          </button>
          <button type="button" id="wel-switch-auth-btn" class="btn btn-outline btn-lg">
            <span>Switch Account / Log In</span>
          </button>
          <button type="button" id="wel-demo-btn" class="btn btn-outline btn-lg">
            <span>Live Demo</span>
          </button>
        ` : `
          <button type="button" id="wel-signup-btn" class="btn btn-primary btn-lg">
            <span>Get Started &mdash; Create Account</span>
            <span>${ICONS.arrowRight}</span>
          </button>
          <button type="button" id="wel-login-btn" class="btn btn-amber btn-lg">
            <span>Log In</span>
          </button>
          <button type="button" id="wel-demo-btn" class="btn btn-outline btn-lg">
            <span>Live Demo</span>
          </button>
        `}
      </div>
    </div>
  `;

  container.querySelector('#welcome-hear-btn')?.addEventListener('click', () => {
    speech.speak('Welcome to SpeakSmart! Sign in or create your account to begin your daily English speaking and mock interview practice.', {
      lang: 'en-IN',
      rate: 0.94
    });
  });

  container.querySelector('#wel-signup-btn')?.addEventListener('click', () => router.navigate('auth', true, { tab: 'signup' }));
  container.querySelector('#wel-login-btn')?.addEventListener('click', () => router.navigate('auth', true, { tab: 'login' }));
  container.querySelector('#wel-enter-home-btn')?.addEventListener('click', () => router.navigate('home'));
  container.querySelector('#wel-switch-auth-btn')?.addEventListener('click', () => router.navigate('auth', true, { tab: 'login' }));
  container.querySelector('#wel-demo-btn')?.addEventListener('click', () => {
    storage.enableDemoScope();
    if (window.history?.replaceState) {
      window.history.replaceState(null, '', `${window.location.pathname}?demo=1#/home`);
    }
    router.navigate('home', false);
  });

  return container;
}
