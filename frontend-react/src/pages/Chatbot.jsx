import { useEffect, useRef, useState } from 'react';
import { api } from '../api';

const SUGGESTIONS = [
  'How many meals are available?',
  'Any vegetarian meals right now?',
  'What was collected most recently?',
];

export default function Chatbot() {
  const [messages, setMessages] = useState([
    { role: 'bot', text: "Hi! I'm the HostelFeed assistant. Ask me about pending surplus food, quantities, or recent activity." },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, sending]);

  async function send(text) {
    const q = (text ?? input).trim();
    if (!q || sending) return;
    setMessages(m => [...m, { role: 'me', text: q }]);
    setInput('');
    setSending(true);
    const res = await api('/api/chat', { method: 'POST', body: { message: q } });
    setSending(false);
    if (!res.ok) {
      setMessages(m => [...m, { role: 'bot', text: res.message || "Sorry, I couldn't answer that." }]);
      return;
    }
    setMessages(m => [...m, { role: 'bot', text: res.answer, sql: res.sql }]);
  }

  return (
    <div>
      <div className="ptitle">Ask AI Assistant</div>
      <div className="psub">Ask questions about available surplus food — answered live from the database</div>

      <div className="card" style={{ padding: '16px 20px' }}>
        <div className="chat-wrap">
          <div className="csuggest">
            {SUGGESTIONS.map(s => (
              <button key={s} className="cchip" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
          <div className="chat-log" ref={logRef}>
            {messages.map((m, i) => (
              <div className={`crow ${m.role === 'me' ? 'me' : 'bot'}`} key={i}>
                <div className="cbub">
                  {m.text}
                  {m.sql && <div className="csql">{m.sql}</div>}
                </div>
              </div>
            ))}
            {sending && (
              <div className="crow bot">
                <div className="cbub">
                  <div className="ctyping"><span></span><span></span><span></span></div>
                </div>
              </div>
            )}
          </div>
          <div className="cinputbar">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              placeholder="e.g. How many meals are available?"
            />
            <button className="btn btn-p" onClick={() => send()} disabled={sending}>Send →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
