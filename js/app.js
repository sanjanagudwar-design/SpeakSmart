/**
 * SpeakSmart - Application Orchestrator & Studio Router (English-to-English)
 * Entry: Splash -> Introduction & Platform Info -> Login / Sign Up
 * Inside Studio: Home Hub, Speak AI, Mock Interview, Sound Lab, Wordbook, Journey + Footer.
 */

import { APP_CONFIG } from './config.js';
import { storage } from './storage.js';
import { auth } from './auth.js';
import { i18n } from './i18n.js';
import { ICONS } from './icons.js';
import { speech } from './speech.js';
import { micMeter } from './audio-meter.js';
import { ai, isPortfolioDemoActive } from './ai.js';
import { escapeHtml, renderFooter } from './micro-ux.js';

import { renderSplash } from './views/splash.js';
import { renderAuth } from './views/auth.js';
import { renderWelcome } from './views/welcome.js';
import { renderHome } from './views/home.js';
import { renderSpeakRoom } from './views/speak-room.js';
import { renderInterview } from './views/interview.js';
import { renderSoundLab } from './views/sound-lab.js';
import { renderWordbook } from './views/wordbook.js';
import { renderJourney } from './views/journey.js';

class AppRouter {
  constructor() {
    this.currentRoute = 'splash';
    this.routeParams = {};
    this.aiHealth = { ready: false, source: 'checking' };
    this._outsideClickHandler = null;
    this._escapeKeyHandler = null;
    this._ignoreNextHash = null;
    this.appRoot = document.getElementById('app');
    this.routes = {
      'splash': renderSplash,
      'welcome': renderWelcome,
      'auth': renderAuth,
      'login': (router, params) => renderAuth(router, { ...params, tab: 'login' }),
      'signup': (router, params) => renderAuth(router, { ...params, tab: 'signup' }),
      'home': renderHome,
      'speak': renderSpeakRoom,
      'interview': renderInterview,
      'sound-lab': renderSoundLab,
      'wordbook': renderWordbook,
      'journey': renderJourney
    };

    window.addEventListener('hashchange', () => {
      const rawHash = window.location.hash;
      if (this._ignoreNextHash && rawHash === this._ignoreNextHash) {
        this._ignoreNextHash = null;
        return;
      }
      this._ignoreNextHash = null;
      const hashRoute = rawHash.replace('#/', '').trim();
      if (hashRoute && this.routes[hashRoute]) {
        this.navigate(hashRoute, false);
      }
    });

    i18n.subscribe(() => {
      this.render();
    });
  }

  navigate(route, updateHash = true, params = {}) {
    if (!this.routes[route]) {
      route = 'home';
    }
    micMeter.stop();
    speech.stopListening();
    speech.stopSpeaking();

    this.currentRoute = route;
    this.routeParams = params || {};
    if (updateHash) {
      const targetHash = `#/${route}`;
      if (window.location.hash !== targetHash) {
        this._ignoreNextHash = targetHash;
        window.location.hash = targetHash;
      }
    }
    this.render();
    window.scrollTo(0, 0);
  }

  isChromeHidden() {
    return ['splash', 'welcome', 'auth', 'login', 'signup'].includes(this.currentRoute);
  }

  render() {
    if (this._outsideClickHandler) {
      document.removeEventListener('click', this._outsideClickHandler);
      this._outsideClickHandler = null;
    }
    if (this._escapeKeyHandler) {
      document.removeEventListener('keydown', this._escapeKeyHandler);
      this._escapeKeyHandler = null;
    }
    this.appRoot.innerHTML = '';

    if (this.isChromeHidden()) {
      const viewDom = this.routes[this.currentRoute](this, this.routeParams);
      this.appRoot.appendChild(viewDom);
      return;
    }

    const layout = document.createElement('div');
    layout.className = 'app-layout';
    const currentUser = auth.getCurrentUser();

    const navItems = [
      { id: 'home', label: 'Home', mobileLabel: 'Home', icon: ICONS.home },
      { id: 'speak', label: 'Speak AI', mobileLabel: 'Speak', icon: ICONS.mic },
      { id: 'interview', label: 'Interview', mobileLabel: 'Interview', icon: ICONS.briefcase },
      { id: 'sound-lab', label: 'Sound Lab', mobileLabel: 'Sounds', icon: ICONS.target },
      { id: 'wordbook', label: 'Wordbook', mobileLabel: 'Words', icon: ICONS.book },
      { id: 'journey', label: 'Journey', mobileLabel: 'Journey', icon: ICONS.tracker }
    ];

    layout.innerHTML = `
      <!-- Top Studio Header (Desktop + Mobile) -->
      <header class="studio-topbar">
        <div class="studio-topbar-inner">
          <div class="brand-header" id="topbar-logo-btn" title="Go to Home Hub">
            ${APP_CONFIG.logoSvg}
            <div class="brand-text-group">
              <div class="brand-wordmark">
                <span class="wordmark-speak">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart">${APP_CONFIG.nameWordmark.second}</span>
              </div>
              <span class="brand-tagline">${APP_CONFIG.tagline}</span>
            </div>
          </div>

          <nav class="desktop-top-nav" aria-label="Main navigation">
            ${navItems.map(item => `
              <button type="button" class="top-nav-pill ${this.currentRoute === item.id ? 'active' : ''}" data-route="${item.id}">
                ${item.icon}
                <span>${item.label}</span>
              </button>
            `).join('')}
          </nav>

          <div class="topbar-controls">
            <button type="button" class="bridge-pill-btn" id="topbar-ai-status" title="AI connection status" style="border-color: ${this.aiHealth.ready ? 'var(--color-green-soft)' : '#f7dfa6'}; background: ${this.aiHealth.ready ? 'var(--color-green-light)' : 'var(--color-amber-light)'}; color: ${this.aiHealth.ready ? 'var(--color-green-hover)' : '#8f5c04'};">
              <span style="width: 8px; height: 8px; border-radius: 50%; background: ${this.aiHealth.ready ? 'var(--color-green)' : 'var(--color-amber)'};"></span>
              <span class="ai-pill-label">${this.aiHealth.ready ? 'AI Ready' : (isPortfolioDemoActive() ? 'Demo Mode' : 'AI Key')}</span>
            </button>

            <div class="topbar-dropdown-wrap" id="topbar-account-wrap">
              ${currentUser ? `
                <button type="button" class="bridge-pill-btn account-pill-signed" id="topbar-account-btn" title="${escapeHtml(currentUser.email)}" aria-expanded="false" aria-haspopup="true">
                  <span class="account-avatar-dot">${escapeHtml(auth.getInitials(currentUser.name))}</span>
                  <span class="account-short-name">${escapeHtml(currentUser.name.split(' ')[0])}</span>
                </button>
                <div class="topbar-popover topbar-account-popover" id="topbar-account-popover" hidden>
                  <div style="padding-bottom: 8px; margin-bottom: 8px; border-bottom: 1px solid var(--color-card-border);">
                    <div style="font-weight: 700; color: var(--color-navy); font-size: var(--text-sm);">${escapeHtml(currentUser.name)}</div>
                    <div style="font-size: var(--text-xs); color: var(--color-text-muted); word-break: break-all;">${escapeHtml(currentUser.email)}</div>
                  </div>
                  <button type="button" class="topbar-menu-item" id="acc-menu-home">Home Dashboard</button>
                  <button type="button" class="topbar-menu-item" id="acc-menu-settings">Profile &amp; Settings</button>
                  <button type="button" class="topbar-menu-item" id="acc-menu-intro">About SpeakSmart</button>
                  <button type="button" class="topbar-menu-item" id="acc-menu-switch">Switch / Create Account</button>
                  <button type="button" class="topbar-menu-item danger" id="acc-menu-logout">Log Out</button>
                </div>
              ` : `
                <button type="button" class="bridge-pill-btn account-pill-guest" id="topbar-account-btn" title="Log In or Create New Account">
                  ${ICONS.profile}
                  <span>Log In</span>
                </button>
              `}
            </div>
          </div>
        </div>
      </header>

      <!-- Main Stage + Footer -->
      <div class="main-wrapper">
        ${isPortfolioDemoActive() ? `
          <div class="demo-banner" role="region" aria-label="Interactive Portfolio Demo Notice">
            <div class="demo-banner-copy">
              <span class="demo-banner-pill">LIVE DEMO</span>
              <span><strong>Interactive Portfolio Demo</strong> &mdash; Explore SpeakSmart with realistic progress data and simulated coaching previews.</span>
            </div>
            <button type="button" id="exit-demo-btn" class="btn btn-amber btn-sm">
              <span>Exit Demo</span>
            </button>
          </div>
        ` : ''}
        <main class="main-content" id="view-content-mount"></main>
      </div>

      <!-- Mobile Bottom Navigation -->
      <nav class="mobile-bottom-nav" aria-label="Mobile navigation">
        ${navItems.map(item => `
          <button type="button" class="nav-bottom-item ${this.currentRoute === item.id ? 'active' : ''}" data-route="${item.id}">
            <span class="bottom-nav-icon">${item.icon}</span>
            <span class="bottom-nav-label">${item.mobileLabel}</span>
          </button>
        `).join('')}
      </nav>
    `;

    const mount = layout.querySelector('#view-content-mount');
    const viewDom = this.routes[this.currentRoute](this, this.routeParams);
    mount.appendChild(viewDom);
    layout.querySelector('.main-wrapper').appendChild(renderFooter(this, { isAuthenticated: !!currentUser }));

    layout.querySelectorAll('.top-nav-pill[data-route], .nav-bottom-item[data-route]').forEach(el => {
      el.addEventListener('click', () => {
        this.navigate(el.dataset.route);
      });
    });

    layout.querySelector('#topbar-logo-btn')?.addEventListener('click', () => this.navigate('home'));
    layout.querySelector('#topbar-ai-status')?.addEventListener('click', () => {
      this.navigate('journey', true, { section: 'settings' });
    });
    layout.querySelector('#exit-demo-btn')?.addEventListener('click', () => {
      storage.exitDemoScope();
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', `${window.location.pathname}#/welcome`);
      }
      this.navigate('welcome', false);
    });

    const accBtn = layout.querySelector('#topbar-account-btn');
    const accPop = layout.querySelector('#topbar-account-popover');
    const closePopovers = () => {
      if (accPop) accPop.hidden = true;
      accBtn?.setAttribute('aria-expanded', 'false');
    };

    accBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!currentUser) {
        this.navigate('auth', true, { tab: 'login' });
        return;
      }
      const willOpen = accPop?.hidden;
      closePopovers();
      if (accPop && willOpen) {
        accPop.hidden = false;
        accBtn.setAttribute('aria-expanded', 'true');
      }
    });

    layout.querySelector('#acc-menu-home')?.addEventListener('click', () => {
      closePopovers();
      this.navigate('home');
    });

    layout.querySelector('#acc-menu-settings')?.addEventListener('click', () => {
      closePopovers();
      this.navigate('journey', true, { section: 'settings' });
    });

    layout.querySelector('#acc-menu-intro')?.addEventListener('click', () => {
      closePopovers();
      this.navigate('welcome');
    });

    layout.querySelector('#acc-menu-switch')?.addEventListener('click', () => {
      closePopovers();
      this.navigate('auth', true, { tab: 'login' });
    });

    layout.querySelector('#acc-menu-logout')?.addEventListener('click', async () => {
      closePopovers();
      await auth.logout();
      this.navigate('welcome');
    });

    this._outsideClickHandler = (e) => {
      if (!layout.querySelector('#topbar-account-wrap')?.contains(e.target)) {
        closePopovers();
      }
    };
    this._escapeKeyHandler = (e) => {
      if (e.key === 'Escape') closePopovers();
    };
    document.addEventListener('click', this._outsideClickHandler);
    document.addEventListener('keydown', this._escapeKeyHandler);

    this.appRoot.appendChild(layout);
  }
}

async function bootstrap() {
  const urlParams = new URLSearchParams(window.location.search || '');
  const demoRequested = urlParams.get('demo') === '1' || isPortfolioDemoActive();
  if (demoRequested) {
    storage.enableDemoScope();
  }

  await i18n.init();
  const savedVoice = storage.get().settings.preferredVoiceURI;
  if (savedVoice) speech.setPreferredVoiceURI(savedVoice);
  const router = new AppRouter();
  speech.checkTtsHealth().catch(() => {});
  ai.checkHealth().then(health => {
    router.aiHealth = health;
    if (!router.isChromeHidden()) {
      const btn = document.getElementById('topbar-ai-status');
      if (btn) {
        btn.style.borderColor = health.ready ? 'var(--color-green-soft)' : '#f7dfa6';
        btn.style.background = health.ready ? 'var(--color-green-light)' : 'var(--color-amber-light)';
        btn.style.color = health.ready ? 'var(--color-green-hover)' : '#8f5c04';
        btn.innerHTML = `<span style="width: 8px; height: 8px; border-radius: 50%; background: ${health.ready ? 'var(--color-green)' : 'var(--color-amber)'};"></span><span class="ai-pill-label">${health.ready ? 'AI Ready' : (isPortfolioDemoActive() ? 'Demo Mode' : 'AI Key')}</span>`;
      }
    }
  });

  const initialHash = window.location.hash.replace('#/', '').trim();
  if (initialHash && router.routes[initialHash]) {
    router.navigate(initialHash, false);
  } else if (demoRequested) {
    router.navigate('home', false);
  } else {
    router.navigate('splash', false);
  }
}

bootstrap().catch(err => {
  console.error('Failed to initialize SpeakSmart:', err);
});
