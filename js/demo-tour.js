/**
 * SpeakSmart - Interactive Guided Platform Tour (?demo=1)
 * Activated ONLY when opened via the Live Demo link (?demo=1) from Resume,
 * Portfolio, or GitHub About — keeps normal user screens uncluttered.
 */

export const TOUR_STEPS = [
  {
    route: 'home',
    badge: 'Stop 1 of 6',
    title: 'Studio Hub & 5-Skill Readiness Radar',
    description: 'Central dashboard tracking daily streak, spoken minutes, WPM speaking pace, and a 5-axis SVG Readiness Radar (Fluency, Vocabulary, Grammar, Clarity, Confidence).',
    tryHint: 'Scroll down to inspect the 5-Skill Radar or click Next Stop to enter the Speaking Room.'
  },
  {
    route: 'speak',
    badge: 'Stop 2 of 6',
    title: 'Voice-First AI Speaking Coach',
    description: '1-on-1 spoken practice across 6 daily & workplace tracks with live recording physics, WPM pace badges, inline grammar diffs, and ElevenLabs human voice support.',
    tryHint: 'Type any English sentence below and press Send to preview live Coach Notes.'
  },
  {
    route: 'interview',
    badge: 'Stop 3 of 6',
    title: 'Minimal-Speaking Mock Interview AI',
    description: 'Realistic HR & IT interviewer mode: asks crisp 1-sentence follow-ups so you speak 85%+ of the time, then builds a Strengths & Fixes Session Receipt on Finish Call.',
    tryHint: 'Send a quick interview answer, then click Finish Call to preview the report.'
  },
  {
    route: 'sound-lab',
    badge: 'Stop 4 of 6',
    title: 'Sound Lab & Syllable Stress Drills',
    description: 'Targeted clarity drills (V vs W, TH sounds, SH vs S, workplace cadence) with clickable syllable stress breakdowns and 0.72x slow vs natural comparison.',
    tryHint: 'Click Listen (Natural) or 0.72x Slow, or tap a syllable stress pill.'
  },
  {
    route: 'wordbook',
    badge: 'Stop 5 of 6',
    title: 'Wordbook & Phrasing Upgrades Vault',
    description: 'Stores vocabulary collected during sessions alongside custom words, audio flashcards, CSV export, and a ruled-paper Phrasing Upgrades notebook.',
    tryHint: 'Try filtering words, adding a custom word, or flipping the flashcards.'
  },
  {
    route: 'journey',
    badge: 'Stop 6 of 6',
    title: 'Weekly Rhythm, Doubt Solver & Voice Studio',
    description: 'Combines a 7-day habit tracker, English-to-English Doubt Solver, 5-question level calibration, and ElevenLabs Human Voice + Gemini key settings.',
    tryHint: 'Try Ask a Doubt or switch to Settings to inspect the ElevenLabs Human Voice personas.'
  }
];

function isTourHidden() {
  try {
    return sessionStorage.getItem('SPEAKSMART_DEMO_TOUR_HIDDEN') === '1';
  } catch (e) {
    return false;
  }
}

function setTourHidden(hidden) {
  try {
    if (hidden) sessionStorage.setItem('SPEAKSMART_DEMO_TOUR_HIDDEN', '1');
    else sessionStorage.removeItem('SPEAKSMART_DEMO_TOUR_HIDDEN');
  } catch (e) { /* ignore */ }
}

export function renderDemoTourBanner(router, { onExitDemo } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'demo-tour-shell';

  const currentIdx = Math.max(0, TOUR_STEPS.findIndex(s => s.route === router.currentRoute));
  const step = TOUR_STEPS[currentIdx] || TOUR_STEPS[0];
  const hidden = isTourHidden();

  wrap.innerHTML = `
    <div class="demo-banner" role="region" aria-label="Interactive Live Demo Tour">
      <div class="demo-banner-copy">
        <span class="demo-banner-pill">LIVE DEMO TOUR</span>
        <span><strong>Interactive Platform Walkthrough</strong> &mdash; Step ${currentIdx + 1} of ${TOUR_STEPS.length}: <strong>${step.title}</strong></span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <button type="button" id="toggle-tour-card-btn" class="btn btn-sm" style="background: rgba(255,255,255,0.14); color: #ffffff; border: 1px solid rgba(255,255,255,0.28);">
          <span>${hidden ? 'Show Tour Guide' : 'Hide Tour Card'}</span>
        </button>
        <button type="button" id="exit-demo-btn" class="btn btn-amber btn-sm">
          <span>Exit Demo</span>
        </button>
      </div>
    </div>

    ${!hidden ? `
      <div class="tour-guide-card" role="region" aria-label="Platform Tour Guide">
        <div class="tour-guide-head">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span class="badge badge-green">${step.badge}</span>
            <h3 style="margin: 0; font-size: var(--text-base); color: var(--color-navy);">${step.title}</h3>
          </div>
          <div class="tour-dots" aria-label="Tour progress">
            ${TOUR_STEPS.map((s, idx) => `
              <button type="button" class="tour-dot-btn ${idx === currentIdx ? 'active' : (idx < currentIdx ? 'visited' : '')}" data-route="${s.route}" title="${s.title}" aria-label="Go to ${s.title}"></button>
            `).join('')}
          </div>
        </div>
        <p class="tour-guide-desc">${step.description}</p>
        <div class="tour-guide-foot">
          <div class="tour-try-hint"><strong>Try here:</strong> ${step.tryHint}</div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            ${currentIdx > 0 ? `<button type="button" id="tour-prev-btn" class="btn btn-outline btn-sm">&larr; Back</button>` : ''}
            ${currentIdx < TOUR_STEPS.length - 1
              ? `<button type="button" id="tour-next-btn" class="btn btn-primary btn-sm">Next Stop: ${TOUR_STEPS[currentIdx + 1].title.replace(/^\d+\.\s*/, '').split('&')[0].trim()} &rarr;</button>`
              : `<button type="button" id="tour-restart-btn" class="btn btn-navy btn-sm">Restart Tour</button>`}
          </div>
        </div>
      </div>
    ` : ''}
  `;

  wrap.querySelector('#toggle-tour-card-btn')?.addEventListener('click', () => {
    setTourHidden(!hidden);
    router.render();
  });

  wrap.querySelector('#exit-demo-btn')?.addEventListener('click', () => {
    setTourHidden(false);
    onExitDemo?.();
  });

  wrap.querySelector('#tour-prev-btn')?.addEventListener('click', () => {
    if (currentIdx > 0) router.navigate(TOUR_STEPS[currentIdx - 1].route);
  });

  wrap.querySelector('#tour-next-btn')?.addEventListener('click', () => {
    if (currentIdx < TOUR_STEPS.length - 1) router.navigate(TOUR_STEPS[currentIdx + 1].route);
  });

  wrap.querySelector('#tour-restart-btn')?.addEventListener('click', () => {
    router.navigate('home');
  });

  wrap.querySelectorAll('.tour-dot-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      router.navigate(btn.dataset.route);
    });
  });

  return wrap;
}
