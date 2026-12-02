/**
 * SpeakSmart - Main Application Orchestrator & Client Router
 * Pure ES Modules, zero external framework dependencies.
 */

import { APP_CONFIG } from './config.js';
import { storage } from './storage.js';
import { i18n } from './i18n.js';
import { ICONS } from './icons.js';

// View modules
import { renderSplash } from './views/splash.js';
import { renderIntro } from './views/intro.js';
import { renderLangPicker } from './views/lang-picker.js';
import { renderLevelTest } from './views/level-test.js';
import { renderHome } from './views/home.js';
import { renderCoachEnglish } from './views/coach-english.js';
import { renderCoachBilingual } from './views/coach-bilingual.js';
import { renderInterview } from './views/interview.js';
import { renderPronunciationView } from './views/pronunciation-view.js';
import { renderDoubtSolver } from './views/doubt-solver.js';
import { renderTracker } from './views/tracker.js';
import { renderProfile } from './views/profile.js';

class AppRouter {
  constructor() {
    this.currentRoute = 'splash';
    this.routeParams = {};
    this.appRoot = document.getElementById('app');
    this.routes = {
      'splash': renderSplash,
      'intro': renderIntro,
      'lang-picker': renderLangPicker,
      'level-test': renderLevelTest,
      'home': renderHome,
      'coach-english': renderCoachEnglish,
      'coach-bilingual': renderCoachBilingual,
      'interview': renderInterview,
      'pronunciation': renderPronunciationView,
      'doubt-solver': renderDoubtSolver,
      'tracker': renderTracker,
      'profile': renderProfile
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
      console.warn(`Route ${route} not found, falling back to home.`);
      route = 'home';
    }
    this.currentRoute = route;
    this.routeParams = params || {};
    if (updateHash) {
      window.location.hash = `#/${route}`;
    }
    this.render();
    window.scrollTo(0, 0);
  }

  isChromeHidden() {
    return ['splash', 'intro', 'lang-picker', 'level-test'].includes(this.currentRoute);
  }

  render() {
    this.appRoot.innerHTML = '';

    if (this.isChromeHidden()) {
      const viewDom = this.routes[this.currentRoute](this, this.routeParams);
      this.appRoot.appendChild(viewDom);
      return;
    }

    const layout = document.createElement('div');
    layout.className = 'app-layout';

    const data = storage.get();
    const nativeMeta = i18n.getLanguageMeta();
    const uiInEn = i18n.isUiInEnglish();
    const isPracticeActive = ['coach-english', 'coach-bilingual', 'interview', 'pronunciation', 'doubt-solver'].includes(this.currentRoute);

    const uiToggleHtml = nativeMeta.id !== 'en' ? `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 4px; background: var(--color-bg); border: 1px solid var(--color-card-border); border-radius: var(--radius-md);">
        <button type="button" class="btn btn-sm ui-mode-btn ${!uiInEn ? 'btn-primary' : 'btn-ghost'}" data-ui="native" style="flex: 1; min-height: 36px; padding: 0.25rem 0.5rem; font-size: var(--text-xs);">
          ${nativeMeta.nativeName}
        </button>
        <button type="button" class="btn btn-sm ui-mode-btn ${uiInEn ? 'btn-primary' : 'btn-ghost'}" data-ui="en" style="flex: 1; min-height: 36px; padding: 0.25rem 0.5rem; font-size: var(--text-xs);">
          English
        </button>
      </div>
    ` : '';

    layout.innerHTML = `
      <!-- Desktop Sidebar -->
      <aside class="desktop-sidebar">
        <div class="brand-header" id="sidebar-logo-btn">
          ${APP_CONFIG.logoSvg}
          <div class="brand-text-group">
            <div class="brand-wordmark">
              <span class="wordmark-speak">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart" style="color: var(--color-amber-text);">${APP_CONFIG.nameWordmark.second}</span>
            </div>
            <span class="brand-tagline">${APP_CONFIG.tagline}</span>
          </div>
        </div>

        <nav class="sidebar-nav" aria-label="Main navigation">
          <button class="sidebar-link ${this.currentRoute === 'home' ? 'active' : ''}" data-route="home">
            <span class="nav-icon">${ICONS.home}</span>
            <span>${i18n.t('nav.home', 'Home')}</span>
          </button>
          <button class="sidebar-link ${isPracticeActive ? 'active' : ''}" data-route="coach-english">
            <span class="nav-icon">${ICONS.mic}</span>
            <span>${i18n.t('nav.practice', 'Practice')}</span>
          </button>
          <button class="sidebar-link ${this.currentRoute === 'tracker' ? 'active' : ''}" data-route="tracker">
            <span class="nav-icon">${ICONS.tracker}</span>
            <span>${i18n.t('nav.tracker', 'Tracker')}</span>
          </button>
          <button class="sidebar-link ${this.currentRoute === 'profile' ? 'active' : ''}" data-route="profile">
            <span class="nav-icon">${ICONS.profile}</span>
            <span>${i18n.t('nav.profile', 'Profile')}</span>
          </button>
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-level-pill">
            <span style="display: inline-flex; align-items: center; gap: 6px;">${ICONS.award} ${i18n.t('home.levelBadge', 'Level')}</span>
            <span>${data.profile.level || 'Basic'}</span>
          </div>
          ${uiToggleHtml}
          <button class="lang-badge-btn" id="sidebar-lang-btn">
            <span style="display: inline-flex; align-items: center; gap: 6px;">
              ${ICONS.globe}
              <span>${nativeMeta.nativeName}</span>
            </span>
            <span style="font-size: var(--text-xs); color: var(--color-green);">${i18n.t('profile.changeLang', 'Switch')}</span>
          </button>
        </div>
      </aside>

      <!-- Main Content Container -->
      <div class="main-wrapper">
        <!-- Mobile Top Bar -->
        <header class="mobile-top-bar">
          <div class="brand-header" id="mobile-logo-btn">
            ${APP_CONFIG.logoSvg}
            <div class="brand-text-group">
              <div class="brand-wordmark" style="font-size: 1.25rem;">
                <span class="wordmark-speak">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart" style="color: var(--color-amber-text);">${APP_CONFIG.nameWordmark.second}</span>
              </div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            ${nativeMeta.id !== 'en' ? `
              <button class="btn btn-outline btn-sm" id="mobile-ui-toggle-btn" style="min-height: 44px; padding: 0.35rem 0.65rem; font-size: var(--text-xs);" title="Toggle UI between English and Native">
                ${uiInEn ? 'UI: EN' : `UI: ${nativeMeta.id.toUpperCase()}`}
              </button>
            ` : ''}
            <button class="btn btn-outline btn-sm" id="mobile-lang-btn" style="min-height: 44px; padding: 0.35rem 0.75rem;">
              ${ICONS.globe}
              <span>${nativeMeta.nativeName}</span>
            </button>
          </div>
        </header>

        <!-- View Content Mount Point -->
        <main class="main-content" id="view-content-mount"></main>

        <!-- Mobile Bottom Nav -->
        <nav class="mobile-bottom-nav" aria-label="Mobile navigation">
          <button class="nav-bottom-item ${this.currentRoute === 'home' ? 'active' : ''}" data-route="home">
            <span class="bottom-nav-icon">${ICONS.home}</span>
            <span class="bottom-nav-label">${i18n.t('nav.home', 'Home')}</span>
          </button>
          <button class="nav-bottom-item ${isPracticeActive ? 'active' : ''}" data-route="coach-english">
            <span class="bottom-nav-icon">${ICONS.mic}</span>
            <span class="bottom-nav-label">${i18n.t('nav.practice', 'Practice')}</span>
          </button>
          <button class="nav-bottom-item ${this.currentRoute === 'tracker' ? 'active' : ''}" data-route="tracker">
            <span class="bottom-nav-icon">${ICONS.tracker}</span>
            <span class="bottom-nav-label">${i18n.t('nav.tracker', 'Tracker')}</span>
          </button>
          <button class="nav-bottom-item ${this.currentRoute === 'profile' ? 'active' : ''}" data-route="profile">
            <span class="bottom-nav-icon">${ICONS.profile}</span>
            <span class="bottom-nav-label">${i18n.t('nav.profile', 'Profile')}</span>
          </button>
        </nav>
      </div>
    `;

    const mount = layout.querySelector('#view-content-mount');
    const viewDom = this.routes[this.currentRoute](this, this.routeParams);
    mount.appendChild(viewDom);

    layout.querySelectorAll('[data-route]').forEach(el => {
      el.addEventListener('click', () => {
        this.navigate(el.dataset.route);
      });
    });

    const sidebarLogo = layout.querySelector('#sidebar-logo-btn');
    if (sidebarLogo) sidebarLogo.addEventListener('click', () => this.navigate('home'));

    const mobileLogo = layout.querySelector('#mobile-logo-btn');
    if (mobileLogo) mobileLogo.addEventListener('click', () => this.navigate('home'));

    const sidebarLang = layout.querySelector('#sidebar-lang-btn');
    if (sidebarLang) sidebarLang.addEventListener('click', () => this.navigate('lang-picker'));

    const mobileLang = layout.querySelector('#mobile-lang-btn');
    if (mobileLang) mobileLang.addEventListener('click', () => this.navigate('lang-picker'));

    layout.querySelectorAll('.ui-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        i18n.setUiInEnglish(btn.dataset.ui === 'en');
      });
    });

    const mobileUiToggle = layout.querySelector('#mobile-ui-toggle-btn');
    if (mobileUiToggle) {
      mobileUiToggle.addEventListener('click', () => {
        i18n.setUiInEnglish(!i18n.isUiInEnglish());
      });
    }

    this.appRoot.appendChild(layout);
  }
}

async function bootstrap() {
  await i18n.init();
  const router = new AppRouter();

  const initialHash = window.location.hash.replace('#/', '').trim();
  if (initialHash && router.routes[initialHash]) {
    router.navigate(initialHash, false);
  } else {
    router.navigate('splash', false);
  }
}

bootstrap().catch(err => {
  console.error('Failed to initialize SpeakSmart app:', err);
});
