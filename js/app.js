/**
 * SpeakSmart v2 - Application Orchestrator & Studio Router
 * 4 focused spaces: Speak (Hero Voice Room), Sound Lab, Wordbook, Journey.
 */

import { APP_CONFIG } from './config.js';
import { storage } from './storage.js';
import { auth } from './auth.js';
import { i18n } from './i18n.js';
import { ICONS } from './icons.js';
import { speech } from './speech.js';
import { micMeter } from './audio-meter.js';
import { ai } from './ai.js';
import { escapeHtml } from './micro-ux.js';

import { renderSplash } from './views/splash.js';
import { renderAuth } from './views/auth.js';
import { renderWelcome } from './views/welcome.js';
import { renderSpeakRoom } from './views/speak-room.js';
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
    this.appRoot = document.getElementById('app');
    this.routes = {
      'splash': renderSplash,
      'auth': renderAuth,
      'welcome': renderWelcome,
      'speak': renderSpeakRoom,
      'sound-lab': renderSoundLab,
      'wordbook': renderWordbook,
      'journey': renderJourney
    };

    window.addEventListener('hashchange', () => {
      const hashRoute = window.location.hash.replace('#/', '').trim();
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
      route = 'speak';
    }
    micMeter.stop();
    speech.stopListening();
    speech.stopSpeaking();

    this.currentRoute = route;
    this.routeParams = params || {};
    if (updateHash) {
      window.location.hash = `#/${route}`;
    }
    this.render();
    window.scrollTo(0, 0);
  }

  isChromeHidden() {
    return ['splash', 'welcome', 'auth'].includes(this.currentRoute);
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

    const nativeMeta = i18n.getLanguageMeta();
    const uiInEn = i18n.isUiInEnglish();
    const currentUser = auth.getCurrentUser();
    const allLanguages = [
      ...APP_CONFIG.languages,
      { id: 'en', name: 'English Only', nativeName: 'English', glyph: 'A', greeting: 'Hello!', dir: 'ltr' }
    ];

    const navItems = [
      { id: 'speak', label: uiInEn ? 'Speak' : i18n.t('nav.speak', 'Speak'), icon: ICONS.mic },
      { id: 'sound-lab', label: uiInEn ? 'Sound Lab' : i18n.t('nav.soundLab', 'Sound Lab'), icon: ICONS.target },
      { id: 'wordbook', label: uiInEn ? 'Wordbook' : i18n.t('nav.wordbook', 'Wordbook'), icon: ICONS.book },
      { id: 'journey', label: uiInEn ? 'Journey' : i18n.t('nav.journey', 'Journey'), icon: ICONS.tracker }
    ];

    layout.innerHTML = `
      <!-- Top Studio Header (Desktop + Mobile) -->
      <header class="studio-topbar">
        <div class="studio-topbar-inner">
          <div class="brand-header" id="topbar-logo-btn">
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
              <span class="ai-pill-label">${this.aiHealth.ready ? 'AI Ready' : 'AI Key'}</span>
            </button>

            <div class="topbar-dropdown-wrap" id="topbar-lang-wrap">
              <button type="button" class="bridge-pill-btn" id="topbar-lang-btn" title="Choose native language or UI language" aria-expanded="false" aria-haspopup="true">
                ${ICONS.globe}
                <span>${escapeHtml(nativeMeta.id === 'en' ? 'English' : nativeMeta.nativeName)}</span>
                <span aria-hidden="true" style="font-size: 0.65rem; opacity: 0.7;">&#9662;</span>
              </button>

              <div class="topbar-popover" id="topbar-lang-popover" hidden>
                <div class="topbar-popover-title">Helper Language (All 8)</div>
                <div class="topbar-lang-list">
                  ${allLanguages.map(l => {
                    const active = l.id === nativeMeta.id;
                    return `
                      <button type="button" class="topbar-lang-option ${active ? 'active' : ''}" data-lang-id="${l.id}">
                        <span style="font-weight: 700; color: var(--color-navy);">${escapeHtml(l.nativeName)}</span>
                        <span style="font-size: var(--text-xs); color: var(--color-text-muted);">${escapeHtml(l.name)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                ${nativeMeta.id !== 'en' ? `
                  <div class="topbar-popover-footer">
                    <span style="font-size: 0.72rem; font-weight: 700; color: var(--color-text-muted);">Menus UI:</span>
                    <div style="display: flex; gap: 4px;">
                      <button type="button" id="pop-ui-en" class="btn btn-sm ${uiInEn ? 'btn-navy' : 'btn-outline'}" style="min-height: 30px; padding: 2px 8px; font-size: 0.72rem;">English</button>
                      <button type="button" id="pop-ui-nat" class="btn btn-sm ${!uiInEn ? 'btn-navy' : 'btn-outline'}" style="min-height: 30px; padding: 2px 8px; font-size: 0.72rem;">${escapeHtml(nativeMeta.nativeName)}</button>
                    </div>
                  </div>
                ` : ''}
              </div>
            </div>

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
                  <button type="button" class="topbar-menu-item" id="acc-menu-settings">Profile &amp; Settings</button>
                  <button type="button" class="topbar-menu-item" id="acc-menu-switch">Switch / Create Account</button>
                  <button type="button" class="topbar-menu-item danger" id="acc-menu-logout">Log Out</button>
                </div>
              ` : `
                <button type="button" class="bridge-pill-btn account-pill-guest" id="topbar-account-btn" title="Log In or Create New Account">
                  ${ICONS.profile}
                  <span>Sign In</span>
                </button>
              `}
            </div>
          </div>
        </div>
      </header>

      <!-- Main Stage -->
      <div class="main-wrapper">
        <main class="main-content" id="view-content-mount"></main>
      </div>

      <!-- Mobile Bottom Navigation -->
      <nav class="mobile-bottom-nav" aria-label="Mobile navigation">
        ${navItems.map(item => `
          <button type="button" class="nav-bottom-item ${this.currentRoute === item.id ? 'active' : ''}" data-route="${item.id}">
            <span class="bottom-nav-icon">${item.icon}</span>
            <span class="bottom-nav-label">${item.label}</span>
          </button>
        `).join('')}
      </nav>
    `;

    const mount = layout.querySelector('#view-content-mount');
    const viewDom = this.routes[this.currentRoute](this, this.routeParams);
    mount.appendChild(viewDom);

    layout.querySelectorAll('[data-route]').forEach(el => {
      el.addEventListener('click', () => {
        this.navigate(el.dataset.route);
      });
    });

    layout.querySelector('#topbar-logo-btn')?.addEventListener('click', () => this.navigate('speak'));
    layout.querySelector('#topbar-ai-status')?.addEventListener('click', () => {
      this.navigate('journey', true, { section: 'settings' });
    });

    const langBtn = layout.querySelector('#topbar-lang-btn');
    const langPop = layout.querySelector('#topbar-lang-popover');
    const accBtn = layout.querySelector('#topbar-account-btn');
    const accPop = layout.querySelector('#topbar-account-popover');

    const closePopovers = () => {
      if (langPop) langPop.hidden = true;
      if (accPop) accPop.hidden = true;
      langBtn?.setAttribute('aria-expanded', 'false');
      accBtn?.setAttribute('aria-expanded', 'false');
    };

    langBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = langPop?.hidden;
      closePopovers();
      if (langPop && willOpen) {
        langPop.hidden = false;
        langBtn.setAttribute('aria-expanded', 'true');
      }
    });

    layout.querySelectorAll('[data-lang-id]').forEach(opt => {
      opt.addEventListener('click', async () => {
        closePopovers();
        await i18n.setLanguage(opt.dataset.langId);
      });
    });

    layout.querySelector('#pop-ui-en')?.addEventListener('click', async () => {
      closePopovers();
      await i18n.setUiInEnglish(true);
    });

    layout.querySelector('#pop-ui-nat')?.addEventListener('click', async () => {
      closePopovers();
      await i18n.setUiInEnglish(false);
    });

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

    layout.querySelector('#acc-menu-settings')?.addEventListener('click', () => {
      closePopovers();
      this.navigate('journey', true, { section: 'settings' });
    });

    layout.querySelector('#acc-menu-switch')?.addEventListener('click', () => {
      closePopovers();
      this.navigate('auth', true, { tab: 'login' });
    });

    layout.querySelector('#acc-menu-logout')?.addEventListener('click', async () => {
      closePopovers();
      await auth.logout();
      this.navigate('auth', true, { tab: 'login' });
    });

    this._outsideClickHandler = (e) => {
      if (!layout.querySelector('#topbar-lang-wrap')?.contains(e.target) &&
          !layout.querySelector('#topbar-account-wrap')?.contains(e.target)) {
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
  await i18n.init();
  const savedVoice = storage.get().settings.preferredVoiceURI;
  if (savedVoice) speech.setPreferredVoiceURI(savedVoice);
  const router = new AppRouter();
  ai.checkHealth().then(health => {
    router.aiHealth = health;
    if (!router.isChromeHidden()) {
      const btn = document.getElementById('topbar-ai-status');
      if (btn) {
        btn.style.borderColor = health.ready ? 'var(--color-green-soft)' : '#f7dfa6';
        btn.style.background = health.ready ? 'var(--color-green-light)' : 'var(--color-amber-light)';
        btn.style.color = health.ready ? 'var(--color-green-hover)' : '#8f5c04';
        btn.innerHTML = `<span style="width: 8px; height: 8px; border-radius: 50%; background: ${health.ready ? 'var(--color-green)' : 'var(--color-amber)'};"></span><span class="ai-pill-label">${health.ready ? 'AI Ready' : 'AI Key'}</span>`;
      }
    }
  });

  const initialHash = window.location.hash.replace('#/', '').trim();
  if (initialHash && router.routes[initialHash]) {
    router.navigate(initialHash, false);
  } else {
    router.navigate('splash', false);
  }
}

bootstrap().catch(err => {
  console.error('Failed to initialize SpeakSmart:', err);
});
