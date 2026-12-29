import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import crypto from 'node:crypto';

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const db = new Database(path.join(path.dirname(fileURLToPath(import.meta.url)), 'helpdesk.db'));
db.exec(`
  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    role TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');

const KNOWLEDGE = [
  {
    keys: ['admission', 'register for course', 'enrollment', 'enrol', 'apply', 'registration'],
    answer:
      'Admissions: Applications open each June on the college portal. Fill the online form, upload your mark sheets and ID proof, and pay the one-time registration fee. Shortlisted candidates get a counselling call within 2 weeks. Late applications are accepted until the end of July with a small late fee.',
  },
  {
    keys: ['exam', 'schedule', 'timetable for exam', 'examination', 'hall ticket', 'admit card'],
    answer:
      'Exams: Semester exam schedules are posted on the student portal about 3 weeks before they start. Download your hall ticket at least 2 days before your first paper — it is required at the exam center. Arrive 30 minutes early with your student ID. Phones and smartwatches are not allowed inside the hall.',
  },
  {
    keys: ['fee', 'payment', 'scholarship', 'pay', 'tuition', 'refund'],
    answer:
      'Fees and scholarships: Fee payments are due in two installments, by July 31 and January 31, payable through the student portal. Scholarships (merit and need-based) open for applications each August — check the Financial Aid page for eligibility. A late fee applies after each deadline, so set a reminder.',
  },
  {
    keys: ['attendance', 'attendance requirement', 'shortage', 'how many classes'],
    answer:
      'Attendance: You must attend at least 75% of classes in every subject to sit for the semester exam. Your live attendance percentage is on the student portal under "Academics". If you fall below 75%, apply for a condonation with valid documents before the exam forms are due.',
  },
  {
    keys: ['timetable', 'class schedule', 'lecture', 'which class', 'class timing'],
    answer:
      'Timetable: Class timetables are published on the student portal at the start of each semester under "My Timetable". Lectures run Monday to Friday, 9:00 AM to 4:00 PM, with labs usually in the afternoon. If a schedule changes, your department will notify you by email and on the portal.',
  },
  {
    keys: ['library', 'book', 'borrow', 'library card', 'return'],
    answer:
      'Library: The library is open 8:00 AM to 8:00 PM on weekdays and 9:00 AM to 1:00 PM on Saturdays. You can borrow up to 4 books for 14 days with your student ID. Late returns cost a small fine per day. The digital library gives you free access to journals and e-books from any campus computer.',
  },
  {
    keys: ['facility', 'hostel', 'canteen', 'gym', 'sports', 'lab', 'wifi', 'transport', 'campus'],
    answer:
      'Campus facilities: Hostel rooms are allotted at admission — contact the warden for availability. The canteen serves meals 8 AM to 6 PM, the gym and sports grounds are open until 7 PM, and free campus wifi covers every building. College buses run on main routes; find the transport schedule on the portal.',
  },
  {
    keys: ['login', 'password', 'account', 'sign in', 'portal', 'user id'],
    answer:
      'Student login: Use your enrollment number and password on the college portal. If you forget your password, click "Forgot password" and a reset link will be emailed to you. Accounts lock for 30 minutes after 5 failed attempts. For other login problems, visit the IT helpdesk in the admin block.',
  },
];

function getAnswer(question) {
  const q = String(question).toLowerCase();
  for (const item of KNOWLEDGE) {
    if (item.keys.some((k) => q.includes(k))) return item.answer;
  }
  return "Sorry, I don't have an answer for that yet. Try asking about admissions, exams, fees, scholarships, attendance, timetable, the library or campus facilities.";
}

app.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'Smart Student Helpdesk API' });
});

app.post('/register', (req, res) => {
  const { name, email, password } = req.body ?? {};
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ error: 'Please fill in your name, email and a password.' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  try {
    const result = db
      .prepare('INSERT INTO students (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name.trim(), email.trim().toLowerCase(), hash(password));
    return res.json({ id: result.lastInsertRowid, name: name.trim(), email: email.trim().toLowerCase() });
  } catch (e) {
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'That email is already registered. Try logging in.' });
    }
    throw e;
  }
});

app.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email?.trim() || !password) {
    return res.status(400).json({ error: 'Please enter your email and password.' });
  }
  const student = db
    .prepare('SELECT id, name, email, password_hash FROM students WHERE email = ?')
    .get(email.trim().toLowerCase());
  if (!student || student.password_hash !== hash(password)) {
    return res.status(401).json({ error: 'Wrong email or password. Please try again.' });
  }
  return res.json({ id: student.id, name: student.name, email: student.email });
});

app.post('/chat', (req, res) => {
  const { question, student_id: studentId } = req.body ?? {};
  if (!question || typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'Please type a question.' });
  }
  const trimmed = question.trim().slice(0, 500);
  const answer = getAnswer(trimmed);
  const insert = db.prepare('INSERT INTO messages (student_id, role, text) VALUES (?, ?, ?)');
  insert.run(studentId ?? null, 'student', trimmed);
  insert.run(studentId ?? null, 'bot', answer);
  return res.json({ question: trimmed, answer });
});

app.get('/history', (req, res) => {
  const studentId = req.query.student_id ? Number(req.query.student_id) : null;
  const rows = db
    .prepare(
      'SELECT id, role, text, created_at FROM messages WHERE student_id IS ? OR (? IS NULL AND student_id IS NULL) ORDER BY id ASC'
    )
    .all(studentId, studentId);
  res.json(rows);
});

app.delete('/history', (req, res) => {
  const studentId = req.query.student_id ? Number(req.query.student_id) : null;
  db.prepare('DELETE FROM messages WHERE student_id IS ? OR (? IS NULL AND student_id IS NULL)').run(
    studentId,
    studentId
  );
  res.json({ status: 'cleared' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error. Please try again.' });
});

app.listen(PORT, () => {
  console.log(`Smart Student Helpdesk backend running on http://localhost:${PORT}`);
});
