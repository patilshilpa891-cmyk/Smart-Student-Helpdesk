import { useEffect, useRef, useState } from 'react';
import {
  GraduationCap,
  Send,
  Trash2,
  LogOut,
  BookOpen,
  Eye,
  EyeOff,
  CalendarCheck,
  Wallet,
  Library,
} from 'lucide-react';
import './App.css';

type Student = { id: number; name: string; email: string };
type Message = { role: 'student' | 'bot'; text: string };

const SUGGESTIONS = [
  'When do admissions open?',
  'What is the exam schedule?',
  'How do I pay my fees?',
  'What is the attendance requirement?',
  'What are the library timings?',
];

const WELCOME =
  'Hi! I am your student helpdesk assistant. Ask me about admissions, exams, fees, scholarships, attendance, timetable, library or campus facilities — or pick a question below.';

export default function App() {
  const [student, setStudent] = useState<Student | null>(null);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [messages, setMessages] = useState<Message[]>([{ role: 'bot', text: WELCOME }]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const setField = (key: 'name' | 'email' | 'password', value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const readData = async (res: Response) => {
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('Cannot reach the helpdesk server. Please try again in a moment.');
    }
  };

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch(mode === 'login' ? '/api/login' : '/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await readData(res);
      if (!res.ok) throw new Error(data?.error || 'Something went wrong.');
      setStudent(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setAuthBusy(false);
    }
  };

  const send = async (question: string) => {
    const text = question.trim();
    if (!text || sending) return;
    setMessages((m) => [...m, { role: 'student', text }]);
    setInput('');
    setSending(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, student_id: student?.id }),
      });
      const data = await readData(res);
      if (!res.ok) throw new Error(data?.error || 'Something went wrong.');
      setMessages((m) => [...m, { role: 'bot', text: data.answer }]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: 'bot', text: 'Sorry, I could not reach the server. Please try again.' },
      ]);
    } finally {
      setSending(false);
    }
  };

  const clearChat = async () => {
    setMessages([{ role: 'bot', text: WELCOME }]);
    try {
      await fetch(`/api/history${student ? `?student_id=${student.id}` : ''}`, { method: 'DELETE' });
    } catch {
      // history clear is best-effort; the visible chat is already reset
    }
  };

  const logout = () => {
    setStudent(null);
    setForm({ name: '', email: '', password: '' });
    setMessages([{ role: 'bot', text: WELCOME }]);
  };

  if (!student) {
    return (
      <div className="app auth-page">
        <main className="auth-split">
          <section className="auth-hero">
            <div className="auth-hero-badge">
              <GraduationCap size={22} />
              Smart Student Helpdesk
            </div>
            <h1>
              Your campus questions,
              <br />
              answered in seconds.
            </h1>
            <p className="auth-hero-sub">
              One friendly assistant for admissions, exams, fees, attendance, the library and every
corner of campus life.
            </p>
            <ul className="auth-hero-points">
              <li>
                <CalendarCheck size={18} />
                Exam schedules and admission dates
              </li>
              <li>
                <Wallet size={18} />
                Fee deadlines and scholarship guidance
              </li>
              <li>
                <Library size={18} />
                Library timings and campus facilities
              </li>
            </ul>
          </section>

          <section className="auth-panel">
            <form className="auth-card" onSubmit={submitAuth}>
              <div className="auth-card-icon">
                <GraduationCap size={24} />
              </div>
              <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
              <p className="auth-card-sub">
                {mode === 'login'
                  ? 'Log in to chat with your helpdesk assistant.'
                  : 'Register once, then ask anything about college.'}
              </p>
              {mode === 'register' && (
                <label className="auth-field">
                  <span>Full name</span>
                  <input
                    placeholder="Asha Verma"
                    value={form.name}
                    onChange={(e) => setField('name', e.target.value)}
                  />
                </label>
              )}
              <label className="auth-field">
                <span>Email</span>
                <input
                  type="email"
                  placeholder="you@college.edu"
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                />
              </label>
              <label className="auth-field">
                <span>Password</span>
                <div className="password-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={mode === 'login' ? 'Your password' : 'At least 6 characters'}
                    value={form.password}
                    onChange={(e) => setField('password', e.target.value)}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
              {authError && <p className="auth-error">{authError}</p>}
              <button type="submit" className="auth-submit" disabled={authBusy}>
                {authBusy ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Register'}
              </button>
              <p className="auth-switch">
                {mode === 'login' ? "Don't have an account? " : 'Already registered? '}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setAuthError('');
                  }}
                >
                  {mode === 'login' ? 'Register here' : 'Log in here'}
                </button>
              </p>
            </form>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-icon">
          <GraduationCap size={26} />
        </div>
        <div>
          <h1>Smart Student Helpdesk</h1>
          <p>Hello {student.name}, how can I help today?</p>
        </div>
        <div className="header-actions">
          <button className="clear-btn" onClick={clearChat} title="Clear chat">
            <Trash2 size={16} />
            Clear Chat
          </button>
          <button className="clear-btn" onClick={logout} title="Log out">
            <LogOut size={16} />
            Log Out
          </button>
        </div>
      </header>

      <main className="chat-window">
        <div className="messages">
          {messages.map((m, i) => (
            <div key={i} className={`bubble-row ${m.role}`}>
              <div className={`bubble ${m.role}`}>
                {m.role === 'bot' && (
                  <span className="bubble-icon">
                    <BookOpen size={14} />
                  </span>
                )}
                {m.text}
              </div>
            </div>
          ))}
          {sending && (
            <div className="bubble-row bot">
              <div className="bubble bot typing">
                <span /><span /><span />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} className="suggestion" onClick={() => send(s)} disabled={sending}>
              {s}
            </button>
          ))}
        </div>

        <form
          className="input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about admissions, exams, fees, library..."
            aria-label="Ask a question"
          />
          <button type="submit" disabled={sending || !input.trim()}>
            <Send size={18} />
            Send
          </button>
        </form>
      </main>
    </div>
  );
}
