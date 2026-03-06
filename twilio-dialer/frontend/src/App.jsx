import React, { useEffect, useMemo, useRef, useState } from 'react';

const styles = `
  :root {
    --bg: #0a0b0e;
    --surface: #111318;
    --surface2: #181c24;
    --border: #252a35;
    --border-bright: #2e3a4e;
    --cyan: #00e5c8;
    --cyan-dim: #00b09e;
    --cyan-glow: rgba(0, 229, 200, 0.12);
    --cyan-glow-bright: rgba(0, 229, 200, 0.25);
    --red: #ff4d6a;
    --amber: #ffb347;
    --green: #39e587;
    --text: #e8eaf0;
    --text-dim: #7a8299;
    --text-muted: #3d4456;
    --mono: 'DM Mono', monospace;
    --sans: 'Syne', sans-serif;
  }

  * {
    box-sizing: border-box;
  }

  body {
    margin: 0;
    min-height: 100vh;
    background: var(--bg);
    color: var(--text);
    font-family: var(--sans);
    -webkit-font-smoothing: antialiased;
  }

  body::before {
    content: '';
    position: fixed;
    inset: 0;
    pointer-events: none;
    opacity: 0.35;
    mix-blend-mode: soft-light;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='noStitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.35'/></svg>");
    z-index: -1;
  }

  #root {
    min-height: 100vh;
    display: grid;
    place-items: stretch;
  }

  .app-shell {
    max-width: 960px;
    margin: 0 auto;
    padding: 24px;
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: 20px;
  }

  .app-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .app-header-left {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .logo-mark {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    border: 1px solid var(--cyan);
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(circle at 30% 10%, var(--cyan-glow-bright), transparent),
                radial-gradient(circle at 70% 90%, rgba(0,0,0,0.8), transparent),
                var(--surface2);
    box-shadow:
      0 0 0 1px rgba(0, 229, 200, 0.4),
      0 0 24px rgba(0, 229, 200, 0.5),
      0 12px 30px rgba(0, 0, 0, 0.9);
  }

  .logo-icon {
    width: 22px;
    height: 22px;
    fill: var(--cyan);
  }

  .title-block {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .app-title {
    letter-spacing: 0.14em;
    font-weight: 800;
    font-size: 20px;
  }

  .app-title span {
    color: var(--cyan);
  }

  .app-subtitle {
    font-family: var(--mono);
    font-size: 11px;
    letter-spacing: 0.18em;
    color: var(--text-dim);
    text-transform: uppercase;
  }

  .status-indicator {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--mono);
    font-size: 11px;
    color: var(--text-dim);
  }

  .status-dot {
    position: relative;
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: var(--border);
  }

  .status-dot.online {
    background: var(--green);
  }

  .status-dot.online::after {
    content: '';
    position: absolute;
    inset: -4px;
    border-radius: inherit;
    border: 1px solid rgba(57, 229, 135, 0.6);
    animation: pulse 1.4s infinite;
  }

  .status-dot.offline {
    background: var(--red);
  }

  .status-text {
    text-transform: uppercase;
  }

  @keyframes pulse {
    0% {
      transform: scale(0.8);
      opacity: 0.7;
    }
    70% {
      transform: scale(1.4);
      opacity: 0;
    }
    100% {
      transform: scale(1.4);
      opacity: 0;
    }
  }

  .main-content {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .panel {
    background: radial-gradient(circle at 0 0, rgba(0, 229, 200, 0.12), transparent 55%),
                var(--surface);
    border-radius: 14px;
    border: 1px solid var(--border);
    padding: 16px 18px;
    position: relative;
    box-shadow:
      0 0 0 1px rgba(0, 0, 0, 0.7),
      0 18px 40px rgba(0, 0, 0, 0.7);
  }

  .panel-subtle {
    background: var(--surface);
    box-shadow:
      0 0 0 1px rgba(0, 0, 0, 0.7),
      0 14px 36px rgba(0, 0, 0, 0.75);
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .panel-title {
    font-size: 13px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-dim);
  }

  .panel-tag {
    font-family: var(--mono);
    font-size: 10px;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--border);
    color: var(--text-muted);
    text-transform: uppercase;
  }

  .grid-2 {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.1fr);
    gap: 16px;
  }

  @media (max-width: 640px) {
    .app-shell {
      padding: 18px;
    }

    .app-header {
      flex-direction: column;
      align-items: flex-start;
    }

    .grid-2 {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 10px;
  }

  .field-label-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }

  .field-label {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: var(--text-dim);
  }

  .field-hint {
    font-family: var(--mono);
    font-size: 10px;
    color: var(--text-muted);
  }

  .field-input,
  .field-select,
  .field-textarea {
    width: 100%;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: radial-gradient(circle at 0 0, rgba(0, 229, 200, 0.04), transparent 60%),
                var(--surface2);
    padding: 10px 11px;
    color: var(--text);
    font-family: var(--sans);
    font-size: 13px;
    outline: none;
    transition:
      border-color 140ms ease-out,
      box-shadow 140ms ease-out,
      background-color 140ms ease-out,
      transform 120ms ease-out;
  }

  .field-textarea {
    resize: vertical;
    min-height: 120px;
    font-family: var(--sans);
    line-height: 1.5;
  }

  .field-input:focus,
  .field-select:focus,
  .field-textarea:focus {
    border-color: var(--cyan);
    box-shadow:
      0 0 0 1px var(--border-bright),
      0 0 0 1px rgba(0, 229, 200, 0.4),
      0 0 26px var(--cyan-glow-bright);
    background: var(--surface2);
    transform: translateY(-1px);
  }

  .field-input::placeholder,
  .field-textarea::placeholder {
    color: var(--text-muted);
  }

  .textarea-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 4px;
  }

  .char-count {
    font-family: var(--mono);
    font-size: 10px;
    color: var(--text-muted);
  }

  .help-text {
    font-family: var(--mono);
    font-size: 10px;
    color: var(--text-muted);
  }

  .call-panel {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .call-button {
    width: 100%;
    border-radius: 999px;
    border: none;
    padding: 13px 18px;
    background: var(--cyan);
    color: #020304;
    font-weight: 800;
    font-size: 14px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    box-shadow:
      0 0 0 1px rgba(0, 0, 0, 0.7),
      0 12px 26px rgba(0, 229, 200, 0.27);
    transition:
      transform 120ms ease-out,
      box-shadow 120ms ease-out,
      background-color 120ms ease-out,
      filter 120ms ease-out;
  }

  .call-button:hover:not(:disabled) {
    transform: translateY(-1px);
    background: #12f2d3;
    box-shadow:
      0 0 0 1px rgba(0, 0, 0, 0.7),
      0 18px 32px rgba(0, 229, 200, 0.32);
    filter: saturate(1.15);
  }

  .call-button:disabled {
    cursor: not-allowed;
    opacity: 0.5;
    box-shadow:
      0 0 0 1px rgba(0, 0, 0, 0.7),
      0 4px 14px rgba(0, 0, 0, 0.9);
  }

  .spinner {
    width: 14px;
    height: 14px;
    border-radius: 999px;
    border: 2px solid rgba(1, 12, 8, 0.3);
    border-top-color: #000000;
    animation: spin 600ms linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .call-label {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .call-label-icon {
    width: 14px;
    height: 14px;
    border-radius: 4px;
    border: 1px solid rgba(0, 0, 0, 0.8);
    background: linear-gradient(145deg, #02050a, #05110f);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .call-label-icon svg {
    width: 10px;
    height: 10px;
    fill: #000000;
  }

  .call-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .call-meta-note {
    font-family: var(--mono);
    font-size: 10px;
    color: var(--text-muted);
  }

  .log-panel-inner {
    background: radial-gradient(circle at 0 0, rgba(0, 229, 200, 0.08), transparent 65%),
                #05060a;
    border-radius: 10px;
    border: 1px solid var(--border);
    padding: 10px 10px 8px;
    font-family: var(--mono);
    font-size: 11px;
    max-height: 220px;
    overflow: auto;
  }

  .log-entry {
    display: grid;
    grid-template-columns: 74px minmax(0, 1fr);
    gap: 8px;
    padding: 3px 0;
    opacity: 0;
    transform: translateY(4px);
    animation: fade-in 140ms ease-out forwards;
  }

  .log-time {
    color: var(--text-muted);
  }

  .log-msg {
    white-space: pre-wrap;
  }

  .log-msg.info {
    color: var(--cyan-dim);
  }

  .log-msg.success {
    color: var(--green);
  }

  .log-msg.error {
    color: var(--red);
  }

  .log-msg.warn {
    color: var(--amber);
  }

  @keyframes fade-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .log-empty {
    text-align: center;
    padding: 16px 0;
    font-style: italic;
    color: var(--text-muted);
  }

  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-family: var(--mono);
    font-size: 11px;
    color: var(--text-muted);
    padding-top: 4px;
    border-top: 1px solid rgba(16, 20, 28, 0.8);
  }

  .footer-links {
    display: flex;
    gap: 12px;
  }

  .footer-links a {
    color: var(--text-muted);
    text-decoration: none;
    border-bottom: 1px dashed rgba(122, 130, 153, 0.4);
    padding-bottom: 1px;
  }

  .footer-links a:hover {
    color: var(--cyan);
    border-bottom-color: var(--cyan);
  }

  @media (max-width: 640px) {
    .footer {
      flex-direction: column;
      align-items: flex-start;
    }
  }

  .active-call-banner {
    display: flex;
    align-items: center;
    gap: 18px;
    padding: 10px 14px;
    border-radius: 12px;
    background: linear-gradient(120deg, rgba(0, 229, 200, 0.26), rgba(0, 229, 200, 0.02));
    border: 1px solid rgba(0, 229, 200, 0.4);
    box-shadow:
      0 0 0 1px rgba(0, 0, 0, 0.8),
      0 12px 32px rgba(0, 229, 200, 0.35);
  }

  .active-call-icon {
    width: 32px;
    height: 32px;
    border-radius: 999px;
    background: radial-gradient(circle at 30% 20%, #ffffff, #00e5c8);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    box-shadow:
      0 0 0 1px rgba(0, 0, 0, 0.8),
      0 0 0 4px rgba(0, 229, 200, 0.35),
      0 0 32px rgba(0, 229, 200, 0.65);
  }

  .active-call-icon::after {
    content: '';
    position: absolute;
    inset: -6px;
    border-radius: inherit;
    border: 1px solid rgba(0, 229, 200, 0.4);
    animation: ring-pulse 1.6s infinite;
  }

  @keyframes ring-pulse {
    0% {
      transform: scale(0.8);
      opacity: 0.9;
    }
    60% {
      transform: scale(1.15);
      opacity: 0;
    }
    100% {
      transform: scale(1.15);
      opacity: 0;
    }
  }

  .active-call-icon svg {
    width: 18px;
    height: 18px;
    fill: #020304;
  }

  .active-call-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .active-call-target {
    font-size: 13px;
    font-weight: 600;
  }

  .active-call-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    font-family: var(--mono);
    font-size: 10px;
    color: var(--text-dim);
  }

  .meta-pill {
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(10, 12, 17, 0.92);
    border: 1px solid rgba(56, 70, 96, 0.9);
  }

  .active-call-right {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .status-badge {
    font-family: var(--mono);
    font-size: 10px;
    padding: 3px 9px;
    border-radius: 999px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    border: 1px solid rgba(1, 13, 10, 0.8);
    background: rgba(2, 7, 10, 0.96);
  }

  .status-initiated {
    color: var(--amber);
    border-color: rgba(255, 179, 71, 0.7);
  }

  .status-greeting {
    color: var(--amber);
    border-color: rgba(255, 179, 71, 0.7);
  }

  .status-in-conversation {
    color: var(--green);
    border-color: rgba(57, 229, 135, 0.7);
  }

  .status-completed,
  .status-left-message,
  .status-voicemail {
    color: var(--cyan);
    border-color: rgba(0, 229, 200, 0.8);
  }

  .status-error {
    color: var(--red);
    border-color: rgba(255, 77, 106, 0.8);
  }

  .waveform {
    display: flex;
    align-items: flex-end;
    gap: 3px;
    width: 32px;
    height: 16px;
  }

  .bar {
    flex: 1;
    border-radius: 999px;
    background: rgba(0, 229, 200, 0.6);
    transform-origin: center bottom;
    transform: scaleY(0.3);
  }

  .waveform.active .bar {
    animation: wave 900ms ease-in-out infinite;
  }

  .bar:nth-child(2) {
    animation-delay: 90ms;
  }

  .bar:nth-child(3) {
    animation-delay: 180ms;
  }

  .bar:nth-child(4) {
    animation-delay: 270ms;
  }

  .bar:nth-child(5) {
    animation-delay: 360ms;
  }

  @keyframes wave {
    0%,
    100% {
      transform: scaleY(0.28);
    }
    40% {
      transform: scaleY(1);
    }
    70% {
      transform: scaleY(0.45);
    }
  }
`;

const voiceOptions = [
  { id: 'alice', label: 'Alice — US Female' },
  { id: 'woman', label: 'Woman — US Female' },
  { id: 'man', label: 'Man — US Male' },
  { id: 'Polly.Joanna', label: 'Joanna — Neural US Female' },
  { id: 'Polly.Matthew', label: 'Matthew — Neural US Male' },
  { id: 'Polly.Amy', label: 'Amy — Neural UK Female' },
  { id: 'Polly.Brian', label: 'Brian — Neural UK Male' },
  { id: 'Polly.Olivia', label: 'Olivia — Neural AU Female' },
];

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

function injectStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('dialerai-styles')) return;
  const style = document.createElement('style');
  style.id = 'dialerai-styles';
  style.textContent = styles;
  document.head.appendChild(style);
}

function App() {
  injectStyles();

  const [form, setForm] = useState({
    name: '',
    number: '',
    voice: 'alice',
    prompt: '',
  });

  const [loading, setLoading] = useState(false);
  const [activeCall, setActiveCall] = useState(null);
  const [logs, setLogs] = useState([]);
  const [backendOnline, setBackendOnline] = useState(null);

  const logEndRef = useRef(null);

  const isFormValid = useMemo(
    () =>
      form.name.trim().length > 0 &&
      form.number.trim().length > 0 &&
      form.prompt.trim().length > 0,
    [form]
  );

  const currentVoiceLabel = useMemo(() => {
    if (!activeCall?.voice) return null;
    const v = voiceOptions.find((opt) => opt.id === activeCall.voice);
    return v ? v.label : activeCall.voice;
  }, [activeCall]);

  const addLog = (msg, type = 'info') => {
    setLogs((prev) => [
      ...prev,
      {
        time: new Date().toLocaleTimeString('en-US', {
          hour12: false,
        }),
        msg,
        type,
      },
    ]);
  };

  useEffect(() => {
    if (!logEndRef.current) return;
    logEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [logs]);

  useEffect(() => {
    let cancelled = false;
    const checkHealth = async () => {
      try {
        const res = await fetch(`${API_BASE}/health`);
        if (!res.ok) throw new Error('Health check failed');
        const data = await res.json();
        if (!cancelled) {
          setBackendOnline(true);
          addLog('Backend online · health check passed', 'success');
          if (data?.timestamp) {
            addLog(`Server time: ${data.timestamp}`, 'info');
          }
        }
      } catch {
        if (!cancelled) {
          setBackendOnline(false);
          addLog('Backend offline · check that the server is running on port 3001', 'error');
        }
      }
    };
    checkHealth();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeCall?.sessionId) return undefined;

    const terminalStatuses = new Set([
      'completed',
      'left-message',
      'voicemail',
      'error',
    ]);

    let cancelled = false;

    const statusToLog = (status) => {
      const map = {
        greeting: '📞 Call connected — identifying caller',
        'in-conversation': '🗣️  Target confirmed — AI conversation started',
        'left-message': '📩 Target not available — callback message left',
        voicemail: '📼 Voicemail detected — message left',
        completed: '✅ Call completed successfully',
        error: '❌ Call encountered an error',
      };
      return map[status] || null;
    };

    const intervalId = setInterval(async () => {
      if (cancelled) return;
      try {
        const res = await fetch(`${API_BASE}/call-status/${activeCall.sessionId}`);
        if (!res.ok) {
          if (res.status === 404) {
            addLog('Call session not found on server.', 'error');
            setActiveCall(null);
            clearInterval(intervalId);
          }
          return;
        }
        const data = await res.json();
        setActiveCall((prev) => {
          if (!prev) return { ...data };
          const prevStatus = prev.status;
          const next = { ...prev, ...data };
          if (data.status && data.status !== prevStatus) {
            const msg = statusToLog(data.status);
            if (msg) {
              addLog(msg, data.status === 'error' ? 'error' : 'info');
            }
          }
          return next;
        });

        if (data.status && terminalStatuses.has(data.status)) {
          clearInterval(intervalId);
        }
      } catch {
        addLog('Failed to poll call status.', 'warn');
      }
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [activeCall?.sessionId]);

  const handleInputChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({
      ...prev,
      [field]: field === 'prompt' ? value.slice(0, 1000) : value,
    }));
  };

  const handleCall = async () => {
    if (!isFormValid || loading || backendOnline === false) return;
    setLoading(true);

    try {
      const params = new URLSearchParams({
        name: form.name.trim(),
        number: form.number.trim(),
        voice: form.voice,
        prompt: form.prompt.trim(),
      });

      const res = await fetch(`${API_BASE}/call?${params.toString()}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const msg =
          errorData?.error ||
          'Failed to initiate call. Check the backend logs for more details.';
        addLog(msg, 'error');
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (!data.success) {
        addLog(
          data.error ||
            'Backend did not acknowledge success when initiating the call.',
          'error'
        );
        setLoading(false);
        return;
      }

      addLog(
        `Outbound call initiated · session ${data.sessionId} · Twilio SID ${data.callSid}`,
        'success'
      );

      setActiveCall({
        sessionId: data.sessionId,
        callSid: data.callSid,
        name: form.name.trim(),
        number: form.number.trim(),
        voice: form.voice,
        status: 'initiated',
      });
    } catch {
      addLog(
        'Request to /call failed. Verify that the backend is reachable and CORS/proxy are configured.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const statusLabel = (status) => {
    if (!status) return 'INITIATED';
    return String(status).toUpperCase();
  };

  const isWaveActive =
    activeCall &&
    activeCall.status &&
    ['initiated', 'greeting', 'in-conversation'].includes(activeCall.status);

  const disableCallButton =
    !isFormValid || loading || backendOnline === false || backendOnline === null;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-left">
          <div className="logo-mark" aria-hidden="true">
            <svg
              className="logo-icon"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24 11.72 11.72 0 003.68.59 1 1 0 011 1V20a1 1 0 01-1 1C11.61 21 3 12.39 3 2a1 1 0 011-1h3.47a1 1 0 011 1 11.72 11.72 0 00.59 3.68 1 1 0 01-.25 1.01l-2.19 2.1z" />
            </svg>
          </div>
          <div className="title-block">
            <div className="app-title">
              DIALER<span>AI</span>
            </div>
            <div className="app-subtitle">AI-POWERED OUTBOUND CALLING</div>
          </div>
        </div>
        <div className="status-indicator">
          <div
            className={
              'status-dot ' +
              (backendOnline === null
                ? ''
                : backendOnline
                ? 'online'
                : 'offline')
            }
          />
          <span className="status-text">
            {backendOnline === null
              ? 'CHECKING BACKEND'
              : backendOnline
              ? 'BACKEND ONLINE'
              : 'BACKEND OFFLINE'}
          </span>
        </div>
      </header>

      <main className="main-content">
        {activeCall && (
          <div className="active-call-banner">
            <div className="active-call-icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24 11.72 11.72 0 003.68.59 1 1 0 011 1V20a1 1 0 01-1 1C11.61 21 3 12.39 3 2a1 1 0 011-1h3.47a1 1 0 011 1 11.72 11.72 0 00.59 3.68 1 1 0 01-.25 1.01l-2.19 2.1z" />
              </svg>
            </div>
            <div className="active-call-main">
              <div className="active-call-target">
                Calling {activeCall.name}{' '}
                <span style={{ color: 'var(--text-dim)', fontWeight: 400 }}>
                  · {activeCall.number}
                </span>
              </div>
              <div className="active-call-meta">
                <div className="meta-pill">
                  VOICE · {currentVoiceLabel || activeCall.voice}
                </div>
                {activeCall.callSid && (
                  <div className="meta-pill">
                    SID · {String(activeCall.callSid).slice(0, 10)}…
                  </div>
                )}
              </div>
            </div>
            <div className="active-call-right">
              <div
                className={
                  'status-badge ' +
                  (activeCall.status
                    ? `status-${String(activeCall.status).toLowerCase()}`
                    : 'status-initiated')
                }
              >
                {statusLabel(activeCall.status)}
              </div>
              <div className={'waveform ' + (isWaveActive ? 'active' : '')}>
                <div className="bar" />
                <div className="bar" />
                <div className="bar" />
                <div className="bar" />
                <div className="bar" />
              </div>
            </div>
          </div>
        )}

        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <div className="panel-title">Target Details</div>
              <div className="panel-tag">CALLEE</div>
            </div>
            <div>
              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="name" className="field-label">
                    Full Name
                  </label>
                </div>
                <input
                  id="name"
                  className="field-input"
                  type="text"
                  placeholder="e.g. Sarah Johnson"
                  value={form.name}
                  onChange={handleInputChange('name')}
                />
              </div>

              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="number" className="field-label">
                    Phone Number
                  </label>
                  <span className="field-hint">
                    Include country code, e.g. +1
                  </span>
                </div>
                <input
                  id="number"
                  className="field-input"
                  type="tel"
                  placeholder="+1 555 000 0000"
                  value={form.number}
                  onChange={handleInputChange('number')}
                />
              </div>

              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="voice" className="field-label">
                    AI Voice
                  </label>
                  <span className="field-hint">
                    Neural voices require Twilio add-ons
                  </span>
                </div>
                <select
                  id="voice"
                  className="field-select"
                  value={form.voice}
                  onChange={handleInputChange('voice')}
                >
                  {voiceOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div className="panel-title">Dialog Prompt</div>
              <div className="panel-tag">AI INSTRUCTIONS</div>
            </div>
            <div>
              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="prompt" className="field-label">
                    Conversation Instructions
                  </label>
                </div>
                <textarea
                  id="prompt"
                  className="field-textarea"
                  placeholder="Example: You are calling to confirm a dental appointment for Sarah Johnson tomorrow at 10:30am. Verify that they can still attend, reschedule if needed, and politely end the call once a time is confirmed. Keep answers under three sentences and sound like a concise, professional human assistant."
                  maxLength={1000}
                  value={form.prompt}
                  onChange={handleInputChange('prompt')}
                />
                <div className="textarea-footer">
                  <span className="char-count">
                    {form.prompt.length} / 1000
                  </span>
                  <span className="help-text">
                    The AI will follow these steps, speak naturally, and leave a
                    callback-style message if the target is not available.
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <section className="panel panel-subtle call-panel">
          <button
            type="button"
            className="call-button"
            onClick={handleCall}
            disabled={disableCallButton}
          >
            {loading ? (
              <>
                <div className="spinner" />
                <span>Connecting…</span>
              </>
            ) : (
              <span className="call-label">
                <span className="call-label-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24 11.72 11.72 0 003.68.59 1 1 0 011 1V20a1 1 0 01-1 1C11.61 21 3 12.39 3 2a1 1 0 011-1h3.47a1 1 0 011 1 11.72 11.72 0 00.59 3.68 1 1 0 01-.25 1.01l-2.19 2.1z" />
                  </svg>
                </span>
                <span>Place Outbound Call</span>
              </span>
            )}
          </button>
          <div className="call-meta">
            <span className="call-meta-note">
              Calls are placed via Twilio · AI dialog powered by OpenAI.
            </span>
          </div>
        </section>

        <section className="panel panel-subtle">
          <div className="panel-header">
            <div className="panel-title">Activity Log</div>
            <div className="panel-tag">EVENT STREAM</div>
          </div>
          <div className="log-panel-inner">
            {logs.length === 0 ? (
              <div className="log-empty">
                No activity yet. Configure your .env, start the backend and
                frontend, then place a call to see realtime events.
              </div>
            ) : (
              <>
                {logs.map((entry, idx) => (
                  <div className="log-entry" key={idx}>
                    <div className="log-time">{entry.time}</div>
                    <div className={'log-msg ' + entry.type}>{entry.msg}</div>
                  </div>
                ))}
                <div ref={logEndRef} />
              </>
            )}
          </div>
        </section>
      </main>

      <footer className="footer">
        <div>DialerAI · Twilio + OpenAI</div>
        <div className="footer-links">
          <a
            href="https://www.twilio.com/docs/voice"
            target="_blank"
            rel="noreferrer"
          >
            Twilio Voice Docs
          </a>
          <a
            href="https://platform.openai.com/docs"
            target="_blank"
            rel="noreferrer"
          >
            OpenAI API Docs
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;

