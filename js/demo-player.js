/**
 * SpeakSmart - Working Automated Video Walkthrough & Platform Tour (demo.html)
 * Runs a playable multi-chapter animated product video with narration audio toggle
 * and launches isolated interactive tours into any workspace via ?demo=1.
 */

import { speech } from './speech.js';

export const DEMO_CHAPTERS = [
  {
    id: 'onboarding',
    timeLabel: '0:00',
    durationSec: 9,
    route: 'home',
    title: 'Welcome, Auth & Divided Studio Hub',
    narration: 'Welcome to SpeakSmart, a voice-first English speaking studio. Learners sign into isolated local profiles and unlock six dedicated training rooms.',
    caption: 'Chapter 1: Splash -> Welcome -> Local SHA-256 Account -> Studio Hub with 6 workspaces.',
    renderScene: () => `
      <div class="scene-window">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 14px;">
          <div>
            <span class="badge badge-green">Studio Hub</span>
            <h3 style="margin: 6px 0 2px; color: #0B2545;">Good evening &mdash; Your English Studio</h3>
            <p style="margin: 0; font-size: 0.85rem; color: #4A5D73;">English-to-English fluency, mock interviews, pronunciation clarity &amp; readiness tracking.</p>
          </div>
          <div style="display: flex; gap: 8px;">
            <span class="badge badge-amber">5d Streak</span>
            <span class="badge badge-navy">24.5 mins spoken</span>
          </div>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">
          <div style="background: #ffffff; border: 1px solid #d7e4df; border-radius: 12px; padding: 12px;">
            <strong style="color: #0B2545; font-size: 0.86rem;">1. Speak AI</strong>
            <div style="font-size: 0.76rem; color: #4A5D73; margin-top: 4px;">1-on-1 voice dialogue &amp; instant coaching</div>
          </div>
          <div style="background: #ffffff; border: 1px solid #d7e4df; border-radius: 12px; padding: 12px;">
            <strong style="color: #0B2545; font-size: 0.86rem;">2. Mock Interview</strong>
            <div style="font-size: 0.76rem; color: #4A5D73; margin-top: 4px;">Minimal 1-line HR questions &amp; report</div>
          </div>
          <div style="background: #ffffff; border: 1px solid #d7e4df; border-radius: 12px; padding: 12px;">
            <strong style="color: #0B2545; font-size: 0.86rem;">3. Sound Lab</strong>
            <div style="font-size: 0.76rem; color: #4A5D73; margin-top: 4px;">V vs W, TH clarity &amp; syllable stress</div>
          </div>
          <div style="background: #ffffff; border: 1px solid #d7e4df; border-radius: 12px; padding: 12px;">
            <strong style="color: #0B2545; font-size: 0.86rem;">4. Wordbook &amp; Radar</strong>
            <div style="font-size: 0.76rem; color: #4A5D73; margin-top: 4px;">Flashcards &amp; 5-Skill Mastery chart</div>
          </div>
        </div>
      </div>
    `
  },
  {
    id: 'speak-ai',
    timeLabel: '0:09',
    durationSec: 9,
    route: 'speak',
    title: 'Voice-First AI Speaking Coach',
    narration: 'In Speak AI, you speak naturally. SpeakSmart captures pace in words per minute, saves power vocabulary, and displays inline visual grammar diffs.',
    caption: 'Chapter 2: Spoken turn -> WPM Pace Badge -> Nicely Done + Inline Grammar Diff + Vocab save.',
    renderScene: () => `
      <div class="scene-window">
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <div style="align-self: flex-end; background: #0B2545; color: #ffffff; padding: 10px 14px; border-radius: 12px 12px 2px 12px; max-width: 82%; font-size: 0.88rem;">
            "Yesterday I didn't went to office because I was preparing my presentation."
          </div>
          <div style="align-self: flex-start; background: #ffffff; border: 1px solid #d7e4df; color: #0B2545; padding: 10px 14px; border-radius: 12px 12px 12px 2px; max-width: 86%; font-size: 0.88rem;">
            "Nice flow! Tell me which slide of your presentation took the most effort."
          </div>
          <div style="background: #ffffff; border: 1px solid #cce3d9; border-radius: 12px; padding: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <strong style="font-size: 0.82rem; color: #12A06B;">Coach Notes &bull; After Your Turn</strong>
              <span class="badge badge-navy">121 WPM &bull; Natural Pace</span>
            </div>
            <div style="font-size: 0.82rem; margin-bottom: 4px;">
              <strong>Grammar Upgrade:</strong>
              <span style="text-decoration: line-through; color: #b91c1c;">didn't went</span> &rarr;
              <span style="color: #0e7c52; font-weight: 700;">didn't go</span>
            </div>
            <div style="font-size: 0.8rem; color: #4A5D73;">
              <strong>Saved Word:</strong> <em>Articulate</em> &mdash; Expressing thoughts clearly and fluently.
            </div>
          </div>
        </div>
      </div>
    `
  },
  {
    id: 'interview',
    timeLabel: '0:18',
    durationSec: 9,
    route: 'interview',
    title: 'Minimal-Speaking Mock Interview AI',
    narration: 'Mock Interview puts the candidate first. The HR interviewer asks crisp one-sentence follow-ups so you speak over eighty-five percent of the session.',
    caption: 'Chapter 3: Concise HR prompts (<= 16 words) -> Silent note collection -> Post-call Session Receipt.',
    renderScene: () => `
      <div class="scene-window">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
          <span class="badge badge-amber">Mock Interview &bull; IT / Software</span>
          <span class="badge badge-green">Hands-Free: ON</span>
        </div>
        <div style="background: #0B2545; color: #ffffff; border-radius: 12px; padding: 12px 14px; margin-bottom: 12px; font-size: 0.88rem;">
          <strong>HR Interviewer:</strong> "Got it. How did you validate edge cases before releasing that service?"
        </div>
        <div style="background: #ffffff; border: 1px solid #d7e4df; border-radius: 12px; padding: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <strong style="color: #0B2545;">End-of-Call Session Receipt</strong>
            <span class="badge badge-green">Readiness: 84 / 100</span>
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; font-size: 0.8rem;">
            <div><strong style="color: #0e7c52;">Strengths:</strong> Clear ownership &amp; direct metrics</div>
            <div><strong style="color: #b45309;">Next Fix:</strong> Open with one crisp STAR result line</div>
          </div>
        </div>
      </div>
    `
  },
  {
    id: 'sound-lab',
    timeLabel: '0:27',
    durationSec: 9,
    route: 'sound-lab',
    title: 'Sound Lab & Pronunciation Clarity',
    narration: 'Sound Lab pairs targeted pronunciation drills with syllable stress pills and side-by-side playback against your own voice recording.',
    caption: 'Chapter 4: V vs W & TH drills -> Clickable Syllable Stress -> Play My Voice vs 0.72x Slow.',
    renderScene: () => `
      <div class="scene-window">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
          <div>
            <span class="badge badge-navy">Pronunciation &bull; V vs W Contrast</span>
            <h3 style="margin: 6px 0 0; color: #0B2545;">"We will visit the water valley next Wednesday."</h3>
          </div>
          <div style="background: #12A06B; color: #ffffff; width: 58px; height: 58px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800;">
            88%
          </div>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <span class="stress-pill">WENZ-day</span>
          <span class="stress-pill">VIZ-it</span>
          <span class="stress-pill">VAL-ee</span>
          <span class="badge badge-green">Play My Voice Ready</span>
        </div>
      </div>
    `
  },
  {
    id: 'wordbook',
    timeLabel: '0:36',
    durationSec: 9,
    route: 'wordbook',
    title: 'Wordbook & Phrasing Upgrades Vault',
    narration: 'Every power word and grammar improvement saves to your Wordbook for spaced audio flashcards and ruled-paper phrasing review.',
    caption: 'Chapter 5: + Add Custom Word -> Audio Flashcards -> Ruled-Paper Phrasing Upgrades Notebook.',
    renderScene: () => `
      <div class="scene-window">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;">
          <div style="background: #ffffff; border: 1px solid #d7e4df; border-radius: 12px; padding: 14px;">
            <span class="badge badge-amber">Audio Flashcard</span>
            <h3 style="margin: 8px 0 4px; color: #0B2545;">Streamline</h3>
            <p style="margin: 0; font-size: 0.8rem; color: #4A5D73;">To simplify a workflow so it runs faster and more smoothly.</p>
          </div>
          <div class="notebook-paper" style="padding: 14px;">
            <strong style="font-size: 0.82rem; color: #0B2545;">Phrasing Upgrade Note</strong>
            <div style="font-size: 0.8rem; margin-top: 6px;">
              <span style="text-decoration: line-through; color: #b91c1c;">Myself working in backend team</span><br>
              <strong style="color: #0e7c52;">I have been working on the backend team</strong>
            </div>
          </div>
        </div>
      </div>
    `
  },
  {
    id: 'radar',
    timeLabel: '0:45',
    durationSec: 9,
    route: 'journey',
    title: '5-Skill Readiness Radar & Journey Analytics',
    narration: 'Finally, SpeakSmart tracks your 7-day speaking rhythm and computes a live five-axis readiness radar across Fluency, Vocabulary, Grammar, Clarity, and Confidence.',
    caption: 'Chapter 6: 5-Axis SVG Readiness Radar + Weekly Streak + English Doubt Solver.',
    renderScene: () => `
      <div class="scene-window">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
          <div>
            <span class="badge badge-green">Overall Readiness &bull; 76%</span>
            <h3 style="margin: 6px 0 8px; color: #0B2545;">5-Skill Mastery Breakdown</h3>
            <div style="display: grid; grid-template-columns: repeat(2, minmax(120px, 1fr)); gap: 6px; font-size: 0.8rem;">
              <div>Fluency: <strong>76%</strong></div>
              <div>Vocabulary: <strong>74%</strong></div>
              <div>Grammar: <strong>72%</strong></div>
              <div>Clarity: <strong>78%</strong></div>
              <div>Confidence: <strong>80%</strong></div>
              <div>Avg Pace: <strong>119 WPM</strong></div>
            </div>
          </div>
          <svg viewBox="0 0 120 120" style="width: 112px; height: 112px;">
            <polygon points="60,12 105,44 88,98 32,98 15,44" fill="none" stroke="#cbd8e2" stroke-width="1.5"/>
            <polygon points="60,26 92,50 80,88 40,88 28,50" fill="rgba(18,160,107,0.24)" stroke="#12A06B" stroke-width="2.5"/>
          </svg>
        </div>
      </div>
    `
  }
];

function formatSeconds(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `0:${String(s).padStart(2, '0')}`;
}

export function initDemoPlayer(mountEl) {
  if (!mountEl) return;

  const totalSec = DEMO_CHAPTERS.reduce((sum, ch) => sum + ch.durationSec, 0);
  let activeIdx = 0;
  let elapsedInChapter = 0;
  let isPlaying = true;
  let voiceOverEnabled = false;
  let timerId = null;

  function currentElapsedTotal() {
    let prior = 0;
    for (let i = 0; i < activeIdx; i++) prior += DEMO_CHAPTERS[i].durationSec;
    return prior + elapsedInChapter;
  }

  function speakCurrentChapter() {
    if (!voiceOverEnabled) return;
    const ch = DEMO_CHAPTERS[activeIdx];
    speech.speak(ch.narration, { lang: 'en-IN', rate: 0.96, pitch: 1.02 });
  }

  function selectChapter(idx, restartTick = true) {
    activeIdx = Math.max(0, Math.min(DEMO_CHAPTERS.length - 1, idx));
    elapsedInChapter = 0;
    renderPlayer();
    if (voiceOverEnabled) speakCurrentChapter();
    if (restartTick && isPlaying) startTimer();
  }

  function startTimer() {
    stopTimer();
    timerId = setInterval(() => {
      if (!isPlaying) return;
      elapsedInChapter += 0.5;
      const ch = DEMO_CHAPTERS[activeIdx];
      if (elapsedInChapter >= ch.durationSec) {
        activeIdx = (activeIdx + 1) % DEMO_CHAPTERS.length;
        elapsedInChapter = 0;
        renderPlayer();
        if (voiceOverEnabled) speakCurrentChapter();
      } else {
        const fill = mountEl.querySelector('#video-progress-fill');
        const timeEl = mountEl.querySelector('#video-time-label');
        const pct = Math.min(100, (currentElapsedTotal() / totalSec) * 100);
        if (fill) fill.style.width = `${pct.toFixed(1)}%`;
        if (timeEl) timeEl.textContent = `${formatSeconds(currentElapsedTotal())} / ${formatSeconds(totalSec)}`;
      }
    }, 500);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function renderPlayer() {
    const ch = DEMO_CHAPTERS[activeIdx];
    const pct = Math.min(100, (currentElapsedTotal() / totalSec) * 100);

    mountEl.innerHTML = `
      <div class="demo-hero-head">
        <div>
          <span class="badge badge-green" style="margin-bottom: 8px;">Interactive Portfolio Demo &amp; Tour</span>
          <h1 style="margin: 0 0 6px; font-size: clamp(1.6rem, 3vw, 2.2rem); color: #0B2545;">SpeakSmart Live Walkthrough</h1>
          <p style="margin: 0; color: #4A5D73;">Watch the automated platform tour below or jump straight into any interactive module.</p>
        </div>
        <a href="./index.html?demo=1#/home" class="btn btn-primary btn-md">Open Interactive Sandbox &rarr;</a>
      </div>

      <section class="video-cinema-card" aria-label="SpeakSmart Video Walkthrough Player">
        <div class="video-stage-viewport">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
            <span class="badge badge-amber">Chapter ${activeIdx + 1} of ${DEMO_CHAPTERS.length} &bull; ${ch.title}</span>
            <span style="font-size: 0.78rem; color: #cfe2f5;">Automated Walkthrough Preview</span>
          </div>

          ${ch.renderScene()}

          <div class="video-caption-bar">
            <span style="font-size: 0.84rem; color: #eef6ff;">${ch.caption}</span>
            <a href="./index.html?demo=1#/${ch.route}" class="btn btn-amber btn-sm">Try This Screen Live &rarr;</a>
          </div>
        </div>

        <div class="video-controls-bar">
          <div class="video-scrubber-row">
            <button type="button" id="player-play-btn" class="btn btn-primary btn-sm">
              ${isPlaying ? 'Pause' : 'Play Video'}
            </button>
            <div class="video-progress-track" id="video-progress-track" title="Click to jump chapters">
              <div class="video-progress-fill" id="video-progress-fill" style="width: ${pct.toFixed(1)}%;"></div>
            </div>
            <span id="video-time-label" style="font-size: 0.78rem; color: #cfe2f5; font-variant-numeric: tabular-nums; min-width: 78px; text-align: right;">
              ${formatSeconds(currentElapsedTotal())} / ${formatSeconds(totalSec)}
            </span>
            <button type="button" id="player-voice-btn" class="btn btn-sm" style="background: ${voiceOverEnabled ? '#12A06B' : 'rgba(255,255,255,0.12)'}; color: #ffffff;">
              ${voiceOverEnabled ? 'Voiceover: ON' : 'Hear Voiceover'}
            </button>
          </div>

          <div class="video-chapters-strip">
            ${DEMO_CHAPTERS.map((item, idx) => `
              <button type="button" class="chapter-chip ${idx === activeIdx ? 'active' : ''}" data-idx="${idx}">
                ${item.timeLabel} &bull; ${item.title.split('&')[0].trim()}
              </button>
            `).join('')}
          </div>
        </div>
      </section>

      <section aria-label="Full Feature Tour Directory">
        <h2 style="margin-bottom: 4px; color: #0B2545;">Complete 6-Module Platform Tour</h2>
        <p style="color: #4A5D73; margin-bottom: 12px;">Explore each workspace inside SpeakSmart without creating an account:</p>
        <div class="tour-cards-grid">
          ${DEMO_CHAPTERS.map((item, idx) => `
            <article class="tour-stop-card">
              <div>
                <span class="badge ${idx === activeIdx ? 'badge-green' : 'badge-navy'}" style="margin-bottom: 8px;">Stop ${idx + 1}</span>
                <h3 style="margin: 0 0 6px; font-size: 1.05rem; color: #0B2545;">${item.title}</h3>
                <p style="margin: 0; font-size: 0.88rem; color: #4A5D73; line-height: 1.55;">${item.narration}</p>
              </div>
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                <button type="button" class="btn btn-outline btn-sm watch-chapter-btn" data-idx="${idx}">Play Clip (${item.timeLabel})</button>
                <a href="./index.html?demo=1#/${item.route}" class="btn btn-navy btn-sm">Launch Workspace &rarr;</a>
              </div>
            </article>
          `).join('')}
        </div>
      </section>
    `;

    mountEl.querySelector('#player-play-btn')?.addEventListener('click', () => {
      isPlaying = !isPlaying;
      if (isPlaying) startTimer();
      else {
        stopTimer();
        speech.stopSpeaking();
      }
      renderPlayer();
    });

    mountEl.querySelector('#player-voice-btn')?.addEventListener('click', () => {
      voiceOverEnabled = !voiceOverEnabled;
      if (voiceOverEnabled) speakCurrentChapter();
      else speech.stopSpeaking();
      renderPlayer();
    });

    mountEl.querySelector('#video-progress-track')?.addEventListener('click', (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const targetIdx = Math.min(DEMO_CHAPTERS.length - 1, Math.floor(ratio * DEMO_CHAPTERS.length));
      selectChapter(targetIdx);
    });

    mountEl.querySelectorAll('.chapter-chip, .watch-chapter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        isPlaying = true;
        selectChapter(parseInt(btn.dataset.idx, 10));
      });
    });
  }

  renderPlayer();
  startTimer();
}

if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
  const mount = document.getElementById('demo-player-mount');
  if (mount) initDemoPlayer(mount);
}
