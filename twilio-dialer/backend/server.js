const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const twilio = require('twilio');
const OpenAI = require('openai');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const {
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_PHONE_NUMBER,
  OPENAI_API_KEY,
  SERVER_BASE_URL,
} = process.env;

if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
  // eslint-disable-next-line no-console
  console.warn(
    'Twilio environment variables are not fully set. Outbound calling will fail until they are configured.'
  );
}

if (!OPENAI_API_KEY) {
  // eslint-disable-next-line no-console
  console.warn(
    'OPENAI_API_KEY is not set. AI responses will fail until it is configured.'
  );
}

if (!SERVER_BASE_URL) {
  // eslint-disable-next-line no-console
  console.warn(
    'SERVER_BASE_URL is not set. Twilio webhooks may not reach your server. For local development, expose your server using ngrok and set SERVER_BASE_URL to the public URL.'
  );
}

const twilioClient =
  TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN
    ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
    : null;

const openai = OPENAI_API_KEY ? new OpenAI({ apiKey: OPENAI_API_KEY }) : null;

const { VoiceResponse } = twilio.twiml;

// In-memory session store
const sessions = {};

/**
 * Generate an AI response for the phone conversation.
 * @param {string} dialogPrompt
 * @param {Array<{role: string, content: string}>} conversationHistory
 * @param {string} userSpeech
 * @returns {Promise<string>}
 */
async function generateAIResponse(dialogPrompt, conversationHistory, userSpeech) {
  if (!openai) {
    throw new Error('OpenAI client is not configured.');
  }

  const systemPrompt = [
    'You are an AI phone agent speaking with a person over a live phone call.',
    'Follow the dialog instructions provided by the developer exactly.',
    'Keep every response to 1–3 sentences.',
    'Use no markdown formatting of any kind.',
    'Sound natural, concise, and friendly on a phone call.',
    'Avoid over-explaining. Ask one clear question at a time when needed.',
    '',
    'Dialog instructions:',
    dialogPrompt || '(No additional instructions provided.)',
  ].join('\n');

  const messages = [
    { role: 'system', content: systemPrompt },
    ...(Array.isArray(conversationHistory) ? conversationHistory : []),
    { role: 'user', content: userSpeech },
  ];

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    temperature: 0.7,
  });

  const text = completion.choices?.[0]?.message?.content || '';
  return text.trim();
}

// Helper to normalize phone numbers
function normalizePhoneNumber(raw) {
  if (!raw) return '';
  let value = String(raw).trim();
  if (!value.startsWith('+')) {
    value = `+${value}`;
  }
  return value;
}

// Helper to update a session safely
function updateSession(sessionId, updates) {
  const session = sessions[sessionId];
  if (!session) return;
  Object.assign(session, updates, { updatedAt: new Date().toISOString() });
}

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Initiate an outbound call
app.get('/call', async (req, res) => {
  try {
    if (!twilioClient) {
      return res.status(500).json({
        success: false,
        error: 'Twilio client is not configured. Check your environment variables.',
      });
    }

    const { name, number, voice = 'alice', prompt } = req.query;

    if (!name || !number || !prompt) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, number, and prompt are required.',
      });
    }

    const to = normalizePhoneNumber(number);

    const sessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const createdAt = new Date().toISOString();

    sessions[sessionId] = {
      sessionId,
      name: String(name),
      number: to,
      voice: String(voice),
      prompt: String(prompt),
      conversationHistory: [],
      status: 'initiated',
      createdAt,
      updatedAt: createdAt,
    };

    const baseUrl = SERVER_BASE_URL || '';

    try {
      const call = await twilioClient.calls.create({
        to,
        from: TWILIO_PHONE_NUMBER,
        url: `${baseUrl}/twiml/greeting?sessionId=${encodeURIComponent(sessionId)}`,
        statusCallback: `${baseUrl}/call-status?sessionId=${encodeURIComponent(
          sessionId
        )}`,
        statusCallbackMethod: 'POST',
      });

      updateSession(sessionId, { callSid: call.sid });

      return res.json({
        success: true,
        callSid: call.sid,
        sessionId,
        message: 'Call initiated successfully.',
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error initiating Twilio call:', err);
      delete sessions[sessionId];
      return res.status(500).json({
        success: false,
        error: 'Failed to initiate call via Twilio.',
      });
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Unexpected error in /call:', err);
    return res.status(500).json({
      success: false,
      error: 'Unexpected server error while initiating call.',
    });
  }
});

// Fetch call status by sessionId
app.get('/call-status/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const session = sessions[sessionId];
  if (!session) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  return res.json(session);
});

// Twilio status callback
app.post('/call-status', (req, res) => {
  const { sessionId } = req.query;
  if (!sessionId || !sessions[sessionId]) {
    return res.status(200).send('OK');
  }

  const { CallStatus, CallDuration } = req.body || {};

  updateSession(sessionId, {
    twilioStatus: CallStatus,
    durationSeconds:
      typeof CallDuration !== 'undefined' ? Number(CallDuration) || 0 : undefined,
  });

  return res.status(200).send('OK');
});

// Voices list
app.get('/voices', (req, res) => {
  res.json([
    { id: 'alice', label: 'Alice (Female, US)', language: 'en-US' },
    { id: 'man', label: 'Man (Male, US)', language: 'en-US' },
    { id: 'woman', label: 'Woman (Female, US)', language: 'en-US' },
    { id: 'Polly.Joanna', label: 'Joanna — Neural (Female, US)', language: 'en-US' },
    { id: 'Polly.Matthew', label: 'Matthew — Neural (Male, US)', language: 'en-US' },
    { id: 'Polly.Amy', label: 'Amy — Neural (Female, UK)', language: 'en-GB' },
    { id: 'Polly.Brian', label: 'Brian — Neural (Male, UK)', language: 'en-GB' },
    { id: 'Polly.Olivia', label: 'Olivia — Neural (Female, AU)', language: 'en-AU' },
  ]);
});

// TwiML: Greeting
app.all('/twiml/greeting', (req, res) => {
  const { sessionId } = req.query;
  const twiml = new VoiceResponse();

  if (!sessionId || !sessions[sessionId]) {
    twiml.say(
      'We are unable to locate this call session. Please try again later. Goodbye.'
    );
    twiml.hangup();
    res.type('text/xml');
    return res.send(twiml.toString());
  }

  const session = sessions[sessionId];
  updateSession(sessionId, { status: 'greeting' });

  const gather = twiml.gather({
    input: 'speech',
    action: `/twiml/identify?sessionId=${encodeURIComponent(sessionId)}`,
    method: 'POST',
    speechTimeout: 'auto',
    timeout: 5,
  });

  gather.say(`Hello, may I please speak with ${session.name}?`);

  twiml.redirect(`/twiml/voicemail?sessionId=${encodeURIComponent(sessionId)}`);

  res.type('text/xml');
  return res.send(twiml.toString());
});

// TwiML: Identify
app.all('/twiml/identify', (req, res) => {
  const { sessionId } = req.query;
  const twiml = new VoiceResponse();

  if (!sessionId || !sessions[sessionId]) {
    twiml.say(
      'We are unable to locate this call session. Please try again later. Goodbye.'
    );
    twiml.hangup();
    res.type('text/xml');
    return res.send(twiml.toString());
  }

  const session = sessions[sessionId];
  const speechRaw = req.body?.SpeechResult || '';
  const speech = String(speechRaw).toLowerCase();
  const nameLower = String(session.name || '').toLowerCase();

  const confirmedPhrases = [
    'speaking',
    'this is',
    'yes',
    'yeah',
    nameLower,
    'i am',
    "it's me",
  ];

  const notAvailablePhrases = [
    'not here',
    'not available',
    'not home',
    'step out',
    'busy',
    'no',
    'cannot',
  ];

  const isConfirmed = confirmedPhrases.some(
    (phrase) => phrase && speech.includes(phrase)
  );
  const isNotAvailable = notAvailablePhrases.some(
    (phrase) => phrase && speech.includes(phrase)
  );

  if (isConfirmed) {
    updateSession(sessionId, { status: 'in-conversation' });
    twiml.redirect(`/twiml/converse?sessionId=${encodeURIComponent(sessionId)}`);
    res.type('text/xml');
    return res.send(twiml.toString());
  }

  if (isNotAvailable) {
    updateSession(sessionId, { status: 'left-message' });
    twiml.say(
      `Thank you. Could you please let ${session.name} know that we called? We will try reaching them again shortly. Have a wonderful day. Goodbye.`
    );
    twiml.hangup();
    res.type('text/xml');
    return res.send(twiml.toString());
  }

  // Ambiguous: ask again with another gather, then redirect to voicemail on timeout
  const gather = twiml.gather({
    input: 'speech',
    action: `/twiml/identify?sessionId=${encodeURIComponent(sessionId)}`,
    method: 'POST',
    speechTimeout: 'auto',
    timeout: 5,
  });

  gather.say(
    `Sorry, I didn't quite catch that. Are you ${session.name}? Please say yes if you are, or no if they are not available.`
  );

  twiml.redirect(`/twiml/voicemail?sessionId=${encodeURIComponent(sessionId)}`);

  res.type('text/xml');
  return res.send(twiml.toString());
});

// TwiML: Converse
app.all('/twiml/converse', async (req, res) => {
  const { sessionId } = req.query;
  const twiml = new VoiceResponse();

  if (!sessionId || !sessions[sessionId]) {
    twiml.say(
      'We are unable to locate this call session. Please try again later. Goodbye.'
    );
    twiml.hangup();
    res.type('text/xml');
    return res.send(twiml.toString());
  }

  const session = sessions[sessionId];

  const speechResultRaw = req.body?.SpeechResult || '';
  const speechResult = String(speechResultRaw).trim();

  let userMessage;

  if (!speechResult) {
    userMessage =
      '[Call connected. The target person is now on the line. Begin the conversation.]';
  } else {
    userMessage = speechResult;
    session.conversationHistory.push({ role: 'user', content: userMessage });
  }

  try {
    const aiResponse = await generateAIResponse(
      session.prompt,
      session.conversationHistory,
      userMessage
    );

    session.conversationHistory.push({ role: 'assistant', content: aiResponse });
    updateSession(sessionId, { conversationHistory: session.conversationHistory });

    const responseLower = aiResponse.toLowerCase();
    const assistantTurns = session.conversationHistory.filter(
      (m) => m.role === 'assistant'
    ).length;

    const shouldEnd =
      responseLower.includes('goodbye') ||
      responseLower.includes('have a great day') ||
      responseLower.includes('take care') ||
      assistantTurns > 20;

    if (shouldEnd) {
      updateSession(sessionId, { status: 'completed' });
      twiml.say({ voice: session.voice }, aiResponse);
      twiml.hangup();
      res.type('text/xml');
      return res.send(twiml.toString());
    }

    updateSession(sessionId, { status: 'in-conversation' });

    const gather = twiml.gather({
      input: 'speech',
      action: `/twiml/converse?sessionId=${encodeURIComponent(sessionId)}`,
      method: 'POST',
      speechTimeout: 'auto',
      timeout: 8,
    });

    gather.say({ voice: session.voice }, aiResponse);

    twiml.say(
      "I'm sorry, it seems you may have stepped away. I'll call back. Goodbye."
    );
    twiml.hangup();

    res.type('text/xml');
    return res.send(twiml.toString());
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Error during AI conversation:', err);
    updateSession(sessionId, { status: 'error' });
    twiml.say(
      'We encountered an error generating a response. Please try again later. Goodbye.'
    );
    twiml.hangup();
    res.type('text/xml');
    return res.send(twiml.toString());
  }
});

// TwiML: Voicemail
app.all('/twiml/voicemail', (req, res) => {
  const { sessionId } = req.query;
  const twiml = new VoiceResponse();

  if (!sessionId || !sessions[sessionId]) {
    twiml.say(
      'Hello, this is a message for the intended recipient. We tried to reach you today but were unable to connect. We will try calling you again soon. Thank you and have a wonderful day. Goodbye.'
    );
    twiml.hangup();
    res.type('text/xml');
    return res.send(twiml.toString());
  }

  const session = sessions[sessionId];

  updateSession(sessionId, { status: 'voicemail' });

  twiml.say(
    `Hello, this is a message for ${session.name}. We tried to reach you today but were unable to connect. We will try calling you again soon. Thank you and have a wonderful day. Goodbye.`
  );
  twiml.hangup();

  res.type('text/xml');
  return res.send(twiml.toString());
});

const PORT = process.env.PORT || 3001;
const resolvedBaseUrl = SERVER_BASE_URL || `http://localhost:${PORT}`;

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(
    `DialerAI backend listening on port ${PORT}. Public base URL (for Twilio webhooks) is ${resolvedBaseUrl}.`
  );
});

