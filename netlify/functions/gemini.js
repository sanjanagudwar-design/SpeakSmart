/**
 * SpeakSmart - Netlify Serverless Function for Google Gemini API
 * Keeps the Gemini API key securely on the server and exposes a clean interface.
 * Uses currently supported Gemini Flash models (default: gemini-2.5-flash).
 */

export async function handler(event, context) {
  // CORS Headers (configurable via ALLOWED_ORIGIN in production)
  const headers = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Headers': 'Content-Type, x-gemini-api-key',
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
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        hasServerKey: Boolean(process.env.GEMINI_API_KEY),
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
    const apiKey = process.env.GEMINI_API_KEY || event.headers['x-gemini-api-key'];

    if (!apiKey) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({
          error: 'GEMINI_API_KEY is not configured on the server.',
          code: 'MISSING_API_KEY'
        })
      };
    }

    const body = JSON.parse(event.body || '{}');
    const { contents, systemInstruction, generationConfig } = body;
    const isTtsRequest = Boolean(generationConfig?.responseModalities?.includes('AUDIO'));
    const configuredModel = process.env.GEMINI_MODEL && process.env.GEMINI_MODEL !== 'gemini-2.5-flash'
      ? process.env.GEMINI_MODEL
      : 'gemini-3.5-flash-lite';
    const model = isTtsRequest ? 'gemini-3.8-flash-lite-tts' : configuredModel;

    if (!contents) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing "contents" payload.' })
      };
    }

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const requestPayload = {
      contents,
      generationConfig: isTtsRequest
        ? { ...(generationConfig || {}) }
        : {
            temperature: 0.7,
            maxOutputTokens: 4096,
            ...(generationConfig || {})
          }
    };

    if (systemInstruction) {
      requestPayload.systemInstruction = {
        parts: [{ text: systemInstruction }]
      };
    }

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestPayload)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API Error:', data);
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          error: data.error?.message || 'Error communicating with Gemini API',
          details: data
        })
      };
    }

    // Extract text or audio inlineData from Gemini response structure
    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const replyText = parts.find(p => typeof p.text === 'string')?.text || '';
    const inlineData = parts.find(p => p.inlineData?.data)?.inlineData || null;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        text: replyText,
        inlineData,
        model,
        usage: data.usageMetadata || null
      })
    };
  } catch (error) {
    console.error('Handler exception:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: error.message || 'Internal server error while processing AI request.'
      })
    };
  }
}
