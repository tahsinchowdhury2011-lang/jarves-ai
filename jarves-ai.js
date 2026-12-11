/**
 * Netlify Serverless Function: /.netlify/functions/jarves-ai
 * Secures API Keys in Netlify Environment Variables (GEMINI_API_KEY)
 */

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const apiKey = process.env.GEMINI_API_KEY;

  try {
    const body = JSON.parse(event.body || '{}');

    // Health check endpoint so frontend knows whether API key is configured
    if (body.action === 'health') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          configured: Boolean(apiKey),
          provider: apiKey ? 'Gemini AI (Netlify Secure)' : 'Unconfigured'
        })
      };
    }

    if (!apiKey) {
      return {
        statusCode: 503,
        headers,
        body: JSON.stringify({
          error: 'GEMINI_API_KEY is not set in Netlify Environment Variables.'
        })
      };
    }

    const { action = 'chat', message = '', imageBase64 = null, context = {} } = body;

    const systemInstruction = `You are JARVES AI, an intelligent, polite, futuristic Personal AI Assistant & Smart Study Mentor for a Bangladeshi student/user.
Respond naturally in the user's language (Bengali or English). Keep answers clear, structured, accurate, and encouraging.
User Name: ${context.userName || 'User'}
Saved Memories: ${JSON.stringify(context.memories || [])}
Study Profile: ${JSON.stringify(context.studyProfile || {})}`;

    const parts = [];

    if (action === 'syllabus_scan' && imageBase64) {
      const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z+]+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

      parts.push({
        inlineData: {
          mimeType,
          data: base64Data
        }
      });
      parts.push({
        text: 'Analyze this textbook table of contents or syllabus image. Return ONLY valid JSON in this exact format: {"chapters": ["Subject - Chapter 1", "Subject - Chapter 2"]}'
      });
    } else if (action === 'quiz') {
      parts.push({
        text: `Create 1 multiple-choice quiz question in Bengali about "${message}". Return ONLY valid JSON in this exact format: {"question": "...", "options": ["ক) ...", "খ) ...", "গ) ...", "ঘ) ..."], "correctIndex": 0, "explanation": "..."}`
      });
    } else {
      parts.push({ text: message });
    }

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 1024
        }
      })
    });

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'দুঃখিত, উত্তর তৈরি করা সম্ভব হয়নি।';

    let structured = null;
    if (action === 'syllabus_scan' || action === 'quiz') {
      try {
        const cleaned = rawText.replace(/```json|```/g, '').trim();
        structured = JSON.parse(cleaned);
      } catch (e) {
        structured = null;
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        reply: rawText,
        source: 'JARVES Cloud AI',
        structured
      })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Server error', details: err.message })
    };
  }
};
