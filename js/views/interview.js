/**
 * SpeakSmart - Dedicated Live Mock Interview Studio
 * Runs minimal-speaking 1-line HR / Role questions hands-free with an end-of-call report.
 */

import { renderSpeakRoom } from './speak-room.js';

export function renderInterview(router, params = {}) {
  return renderSpeakRoom(router, {
    ...params,
    mode: 'minimal',
    interviewOnly: true,
    scenarioId: params?.scenarioId || 'interview-intro'
  });
}
