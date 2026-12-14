/**
 * SpeakSmart - Netlify Serverless Function for ElevenLabs Human Voice TTS
 * Keeps ELEVENLABS_API_KEY securely on the server and returns audio/mpeg base64.
 * Defaults to eleven_flash_v2_5 for ultra-low-latency natural conversational speech.
 */

const DEFAULT_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // Sarah (Warm Conversational Coach)
const DEFAULT_MODEL_ID = 'eleven_flash_v2_5';

export async function handler(event, context) {
  const headers = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Headers': 'Content-Type, x-elevenlabs-api-key',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers
    };
  }

  if (event.httpMethod === 'GET') {
    const defaultVoiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID;
    const model = process.env.ELEVENLABS_MODEL || DEFAULT_MODEL_ID;
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        hasServerKey: Boolean(process.env.ELEVENLABS_API_KEY),
        defaultVoiceId,
        model
      })
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed. Use GET or POST.' })
    };
  }

  try {
    const apiKey = process.env.ELEVENLABS_API_KEY || event.headers['x-elevenlabs-api-key'];
    if (!apiKey) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({
          error: 'ELEVENLABS_API_KEY is not configured on the server.',
          code: 'MISSING_ELEVENLABS_KEY'
        })
      };
    }

    const body = JSON.parse(event.body || '{}');
    const cleanText = String(body.text || '').trim().slice(0, 1800);
    if (!cleanText) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing "text" payload for synthesis.' })
      };
    }

    const voiceId = String(body.voiceId || process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID).trim();
    const modelId = String(body.modelId || process.env.ELEVENLABS_MODEL || DEFAULT_MODEL_ID).trim();
    const apiUrl = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': apiKey
      },
      body: JSON.stringify({
        text: cleanText,
        model_id: modelId,
        voice_settings: {
          stability: typeof body.stability === 'number' ? body.stability : 0.48,
          similarity_boost: typeof body.similarityBoost === 'number' ? body.similarityBoost : 0.78,
          style: typeof body.style === 'number' ? body.style : 0.32,
          use_speaker_boost: true
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      let errMessage = `ElevenLabs API returned ${response.status}.`;
      try {
        const parsed = JSON.parse(errText);
        errMessage = parsed?.detail?.message || parsed?.error || errMessage;
      } catch (e) { /* keep generic message */ }
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({ error: errMessage })
      };
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        audioBase64: buffer.toString('base64'),
        mimeType: 'audio/mpeg',
        voiceId,
        modelId
      })
    };
  } catch (err) {
    console.error('ElevenLabs TTS Proxy Error:', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message || 'Internal TTS server error' })
    };
  }
}
