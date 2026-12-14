/**
 * SpeakSmart - Dedicated Login & Create Account View (English-to-English)
 */

import { APP_CONFIG } from '../config.js';
import { auth } from '../auth.js';
import { storage } from '../storage.js';
import { ICONS } from '../icons.js';
import { escapeHtml, renderFooter } from '../micro-ux.js';

export function renderAuth(router, params = {}) {
  const container = document.createElement('div');
  container.className = 'landing-shell view-enter';

  const savedAccounts = auth.listSavedAccounts();
  let activeTab = params?.tab === 'login' || params?.tab === 'signup'
    ? params.tab
    : (savedAccounts.length > 0 ? 'login' : 'signup');

  let showPassword = false;
  let errorMsg = '';
  let formName = '';
  let formEmail = params?.email || (savedAccounts[0]?.email || '');
  let formPassword = '';
  let isSubmitting = false;

  function renderDom() {
    container.innerHTML = `
      <div class="welcome-studio" style="min-height: auto; flex: 1;">
        <div class="welcome-card auth-card">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-5);">
            <div class="brand-header" id="auth-logo-home" style="cursor: pointer;">
              ${APP_CONFIG.logoSvg}
              <div class="brand-text-group">
                <div class="brand-wordmark" style="font-size: 1.5rem;">
                  <span class="wordmark-speak">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart">${APP_CONFIG.nameWordmark.second}</span>
                </div>
                <span class="brand-tagline">${APP_CONFIG.tagline}</span>
              </div>
            </div>

            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button type="button" id="auth-back-intro-btn" class="btn btn-outline btn-sm">
                ${ICONS.arrowLeft}
                <span>Back to Welcome</span>
              </button>
              <button type="button" id="auth-demo-btn" class="btn btn-outline btn-sm" style="border-color: var(--color-amber); color: #8f5c04; background: var(--color-amber-light);">
                <span>Live Demo</span>
              </button>
              <button type="button" id="auth-guest-btn" class="btn btn-ghost btn-sm">
                <span>Try as Guest</span>
              </button>
            </div>
          </div>

          <h1 class="serif-heading" style="margin-bottom: 6px; font-size: var(--text-2xl);">
            ${activeTab === 'signup' ? 'Create your SpeakSmart account' : 'Log in to SpeakSmart'}
          </h1>
          <p style="font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-5);">
            ${activeTab === 'signup'
              ? 'Save your daily speaking streak, 5-skill readiness radar, mock interview notes, and personal wordbook.'
              : 'Welcome back. Sign in to open your SpeakSmart speaking coach, mock interviews, and progress tracker.'}
          </p>

          <!-- Mode Tabs -->
          <div class="auth-tabs" role="tablist" aria-label="Account tabs">
            <button type="button" id="tab-signup-btn" class="auth-tab-btn ${activeTab === 'signup' ? 'active' : ''}" role="tab" aria-selected="${activeTab === 'signup'}">
              Create New Account
            </button>
            <button type="button" id="tab-login-btn" class="auth-tab-btn ${activeTab === 'login' ? 'active' : ''}" role="tab" aria-selected="${activeTab === 'login'}">
              Log In
            </button>
          </div>

          ${errorMsg ? `
            <div class="alert-banner alert-danger" style="margin-bottom: var(--space-4);" role="alert">
              <span style="flex-shrink: 0;">${ICONS.alert}</span>
              <div>${escapeHtml(errorMsg)}</div>
            </div>
          ` : ''}

          ${activeTab === 'login' && savedAccounts.length > 0 ? `
            <div style="margin-bottom: var(--space-4);">
              <div style="font-size: var(--text-xs); font-weight: 700; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
                Saved accounts on this device:
              </div>
              <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                ${savedAccounts.map(acc => `
                  <button type="button" class="btn btn-outline btn-sm quick-fill-acc" data-email="${escapeHtml(acc.email)}" style="min-height: 36px; font-size: var(--text-xs);">
                    <span class="account-avatar-dot">${escapeHtml(auth.getInitials(acc.name))}</span>
                    <span>${escapeHtml(acc.name)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <form id="auth-form" novalidate>
            ${activeTab === 'signup' ? `
              <div class="auth-field">
                <label for="auth-name" class="auth-label">Full Name</label>
                <input type="text" id="auth-name" class="auth-input" placeholder="e.g. Aarav Sharma" value="${escapeHtml(formName)}" autocomplete="name" required />
              </div>
            ` : ''}

            <div class="auth-field">
              <label for="auth-email" class="auth-label">Email Address</label>
              <input type="email" id="auth-email" class="auth-input" placeholder="you@example.com" value="${escapeHtml(formEmail)}" autocomplete="email" required />
            </div>

            <div class="auth-field">
              <label for="auth-password" class="auth-label">Password ${activeTab === 'signup' ? '<span style="font-weight: 500; color: var(--color-text-muted);">(min 6 characters)</span>' : ''}</label>
              <div class="auth-pass-wrap">
                <input type="${showPassword ? 'text' : 'password'}" id="auth-password" class="auth-input" placeholder="Enter your password" value="${escapeHtml(formPassword)}" autocomplete="${activeTab === 'signup' ? 'new-password' : 'current-password'}" required />
                <button type="button" id="toggle-pass-btn" class="auth-pass-toggle" aria-label="${showPassword ? 'Hide password' : 'Show password'}">
                  ${showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="submit" id="auth-submit-btn" class="btn btn-primary btn-lg" style="width: 100%; margin-top: var(--space-3);" ${isSubmitting ? 'disabled' : ''}>
              <span>${activeTab === 'signup' ? 'Create Account & Enter Studio' : 'Log In to SpeakSmart'}</span>
              <span>${ICONS.arrowRight}</span>
            </button>
          </form>

          <div style="text-align: center; margin-top: var(--space-5); padding-top: var(--space-4); border-top: 1px solid var(--color-card-border); font-size: var(--text-sm); color: var(--color-text-muted);">
            ${activeTab === 'signup'
              ? `Already have an account? <button type="button" id="switch-to-login" class="auth-inline-link">Log In here</button>`
              : `New to SpeakSmart? <button type="button" id="switch-to-signup" class="auth-inline-link">Create a new account</button>`}
          </div>
        </div>
      </div>
    `;

    container.appendChild(renderFooter(router, { isAuthenticated: !!auth.getCurrentUser() }));
    attachEvents();
  }

  function syncDraftFields() {
    const n = container.querySelector('#auth-name');
    const e = container.querySelector('#auth-email');
    const p = container.querySelector('#auth-password');
    if (n) formName = n.value;
    if (e) formEmail = e.value;
    if (p) formPassword = p.value;
  }

  function attachEvents() {
    container.querySelector('#auth-logo-home')?.addEventListener('click', () => router.navigate('welcome'));
    container.querySelector('#auth-back-intro-btn')?.addEventListener('click', () => router.navigate('welcome'));
    container.querySelector('#auth-demo-btn')?.addEventListener('click', () => {
      storage.enableDemoScope();
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', `${window.location.pathname}?demo=1#/home`);
      }
      router.navigate('home', false);
    });
    container.querySelector('#auth-guest-btn')?.addEventListener('click', () => {
      storage.update(d => { d.profile.hasOnboarded = true; });
      router.navigate('home');
    });

    container.querySelector('#tab-signup-btn')?.addEventListener('click', () => {
      syncDraftFields();
      errorMsg = '';
      activeTab = 'signup';
      renderDom();
    });

    container.querySelector('#tab-login-btn')?.addEventListener('click', () => {
      syncDraftFields();
      errorMsg = '';
      activeTab = 'login';
      renderDom();
    });

    container.querySelector('#switch-to-login')?.addEventListener('click', () => {
      syncDraftFields();
      errorMsg = '';
      activeTab = 'login';
      renderDom();
    });

    container.querySelector('#switch-to-signup')?.addEventListener('click', () => {
      syncDraftFields();
      errorMsg = '';
      activeTab = 'signup';
      renderDom();
    });

    container.querySelector('#toggle-pass-btn')?.addEventListener('click', () => {
      syncDraftFields();
      showPassword = !showPassword;
      renderDom();
    });

    container.querySelectorAll('.quick-fill-acc').forEach(btn => {
      btn.addEventListener('click', () => {
        formEmail = btn.dataset.email;
        errorMsg = '';
        renderDom();
        container.querySelector('#auth-password')?.focus();
      });
    });

    container.querySelector('#auth-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      syncDraftFields();
      errorMsg = '';
      isSubmitting = true;
      renderDom();

      try {
        if (activeTab === 'signup') {
          await auth.createAccount({
            name: formName,
            email: formEmail,
            password: formPassword,
            nativeLanguage: 'en'
          });
        } else {
          await auth.login({
            email: formEmail,
            password: formPassword
          });
        }
        router.navigate('home');
      } catch (err) {
        errorMsg = err.message || 'Could not sign in. Please try again.';
        isSubmitting = false;
        renderDom();
      }
    });
  }

  renderDom();
  return container;
}
