const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('./db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || (() => {
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be set in production');
  return 'dev-only-secret-change-me';
})();
const GUEST_LIMIT = 5;
const USER_LIMIT = 10;

// ---------- helpers ----------
const sign = (payload) => jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

function auth(required = true) {
  return (req, res, next) => {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return required ? res.status(401).json({ error: 'Authentication required' }) : next();
    try {
      req.auth = jwt.verify(token, JWT_SECRET);
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
}
const adminOnly = (req, res, next) =>
  req.auth && req.auth.role === 'admin' ? next() : res.status(403).json({ error: 'Administrator access required' });
const registeredOnly = (req, res, next) =>
  req.auth && req.auth.role !== 'guest' ? next() : res.status(403).json({ error: 'Please register or log in to use this feature' });

const publicUser = (u) => ({ id: u.id, fullName: u.full_name, email: u.email, role: u.role });

function downloadStatus(auth) {
  if (auth.role === 'guest') {
    const used = db.prepare('SELECT COUNT(*) n FROM downloads WHERE guest_id = ?').get(auth.sub).n;
    return { used, limit: GUEST_LIMIT, remaining: Math.max(0, GUEST_LIMIT - used) };
  }
  const used = db.prepare('SELECT COUNT(*) n FROM downloads WHERE user_id = ?').get(auth.sub).n;
  return { used, limit: USER_LIMIT, remaining: Math.max(0, USER_LIMIT - used) };
}

const emailOk = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254;
const passOk = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p);
const bookIdParam = (value) => /^\d+$/.test(value) ? Number(value) : Number.NaN;
const bookInput = (body) => {
  const fields = ['title', 'author', 'category', 'downloadUrl', 'license', 'source'];
  for (const field of fields) {
    if (typeof body?.[field] !== 'string' || !body[field].trim() || body[field].trim().length > 500)
      return { error: `${field} is required and must be 1-500 characters` };
  }
  if (typeof body.description !== 'string' || body.description.trim().length > 4000)
    return { error: 'description must be 0-4000 characters' };
  let downloadUrl;
  try { downloadUrl = new URL(body.downloadUrl.trim()); }
  catch { return { error: 'downloadUrl must be a valid HTTPS URL' }; }
  if (downloadUrl.protocol !== 'https:') return { error: 'downloadUrl must use HTTPS' };
  const year = body.year === '' || body.year == null ? null : Number(body.year);
  if (year !== null && (!Number.isInteger(year) || year < -3000 || year > new Date().getFullYear()))
    return { error: 'year must be a valid integer year' };
  return {
    value: {
      title: body.title.trim(), author: body.author.trim(), category: body.category.trim(),
      description: body.description.trim(), downloadUrl: downloadUrl.toString(),
      license: body.license.trim(), source: body.source.trim(), year,
    },
  };
};
const adminBookRow = (book) => ({
  ...bookRow(book), downloadUrl: book.download_url,
});
const recordAiTool = (authInfo, name, args, result) => {
  db.prepare('INSERT INTO ai_tool_logs (user_id, tool_name, arguments, result) VALUES (?,?,?,?)')
    .run(authInfo.role === 'guest' ? null : authInfo.sub, name, JSON.stringify(args), JSON.stringify(result));
};

// ---------- health ----------
router.get('/health', (_req, res) => {
  const books = db.prepare('SELECT COUNT(*) n FROM books').get().n;
  res.json({ status: 'ok', service: 'elibrary-ai', phase: 3, books });
});

// ---------- auth ----------
router.post('/auth/register', (req, res) => {
  const { fullName, email, password } = req.body || {};
  if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.length > 100)
    return res.status(400).json({ error: 'Full name must be 2-100 characters' });
  if (!emailOk(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (!passOk(password)) return res.status(400).json({ error: 'Password must be 8+ characters with letters and numbers' });
  const mail = email.trim().toLowerCase();
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(mail))
    return res.status(409).json({ error: 'Email is already registered' });
  const info = db.prepare('INSERT INTO users (full_name,email,password_hash) VALUES (?,?,?)')
  .run(fullName.trim(), mail, bcrypt.hashSync(password, 10));
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ token: sign({ sub: user.id, role: user.role }), user: publicUser(user) });
});

router.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!emailOk(email) || typeof password !== 'string') return res.status(400).json({ error: 'Email and password are required' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash))
    return res.status(401).json({ error: 'Incorrect email or password' });
  res.json({ token: sign({ sub: user.id, role: user.role }), user: publicUser(user) });
});

router.post('/auth/guest', (_req, res) => {
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO guest_sessions (id) VALUES (?)').run(id);
  res.status(201).json({
    token: sign({ sub: id, role: 'guest' }),
    user: { id, fullName: 'Guest', email: null, role: 'guest' },
  });
});

// Stateless JWT: logout is confirmed server-side; clients discard the token.
router.post('/auth/logout', auth(false), (_req, res) => res.json({ message: 'Logged out' }));

router.get('/auth/me', auth(), (req, res) => {
  if (req.auth.role === 'guest')
    return res.json({ user: { id: req.auth.sub, fullName: 'Guest', email: null, role: 'guest' }, downloads: downloadStatus(req.auth) });
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.auth.sub);
  if (!user) return res.status(401).json({ error: 'Account no longer exists' });
  res.json({ user: publicUser(user), downloads: downloadStatus(req.auth) });
});

// ---------- books ----------
const bookRow = (b) => ({
  id: b.id, title: b.title, author: b.author, category: b.category, description: b.description,
  coverUrl: `/api/books/${b.id}/cover`, license: b.license, source: b.source, year: b.year,
});

const coverSvg = require('./cover-art');

router.get('/books', auth(false), (req, res) => {
  const { q, author, category } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
  const where = []; const params = [];
  if (q) { where.push('(title LIKE ? OR author LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (author) { where.push('author LIKE ?'); params.push(`%${author}%`); }
  if (category) { where.push('category = ?'); params.push(category); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = db.prepare(`SELECT COUNT(*) n FROM books ${w}`).get(...params).n;
  const rows = db.prepare(`SELECT * FROM books ${w} ORDER BY title LIMIT ? OFFSET ?`).all(...params, limit, (page - 1) * limit);
  res.json({ total, page, limit, books: rows.map(bookRow) });
});

router.get('/categories', (_req, res) => {
  res.json({ categories: db.prepare('SELECT category name, COUNT(*) count FROM books GROUP BY category ORDER BY category').all() });
});

router.get('/books/:id', (req, res) => {
  const b = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
  if (!b) return res.status(404).json({ error: 'Book not found' });
  res.json({ book: bookRow(b) });
});

router.get('/books/:id/cover', (req, res) => {
  const b = db.prepare('SELECT title, author, category, cover_url FROM books WHERE id = ?').get(req.params.id);
  if (!b) return res.status(404).json({ error: 'Book not found' });
  const book = { title: b.title, author: b.author, category: b.category };
  res.set('Content-Type', 'image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(coverSvg(book));
});

// Download: limits are ENFORCED HERE (guest 5 per session, registered 10 per account).
router.post('/books/:id/download', auth(), (req, res) => {
  const b = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
  if (!b) return res.status(404).json({ error: 'Book not found' });
  const isGuest = req.auth.role === 'guest';
  const result = db.transaction(() => {
    const st = downloadStatus(req.auth);
    const already = isGuest
      ? db.prepare('SELECT 1 FROM downloads WHERE guest_id=? AND book_id=?').get(req.auth.sub, b.id)
      : db.prepare('SELECT 1 FROM downloads WHERE user_id=? AND book_id=?').get(req.auth.sub, b.id);
    if (already) return { ok: true, downloads: st, repeat: true };       // re-download of the same book is free
    if (st.remaining <= 0) return { ok: false };
    db.prepare('INSERT INTO downloads (user_id, guest_id, book_id) VALUES (?,?,?)')
      .run(isGuest ? null : req.auth.sub, isGuest ? req.auth.sub : null, b.id);
    return { ok: true, downloads: downloadStatus(req.auth) };
  })();
  if (!result.ok)
    return res.status(403).json({
      error: isGuest ? `Guest download limit reached (${GUEST_LIMIT}). Register to get ${USER_LIMIT} downloads.`
                     : `Download limit reached (${USER_LIMIT}).`,
      downloads: downloadStatus(req.auth),
    });
  res.json({ downloadUrl: b.download_url, license: b.license, downloads: result.downloads });
});

// ---------- favorites & my library (registered only) ----------
router.get('/favorites', auth(), registeredOnly, (req, res) => {
  const rows = db.prepare('SELECT b.* FROM favorites f JOIN books b ON b.id=f.book_id WHERE f.user_id=? ORDER BY f.created_at DESC').all(req.auth.sub);
  res.json({ books: rows.map(bookRow) });
});
router.put('/favorites/:id', auth(), registeredOnly, (req, res) => {
  if (!db.prepare('SELECT 1 FROM books WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Book not found' });
  db.prepare('INSERT OR IGNORE INTO favorites (user_id, book_id) VALUES (?,?)').run(req.auth.sub, req.params.id);
  res.json({ favorite: true });
});
router.delete('/favorites/:id', auth(), registeredOnly, (req, res) => {
  db.prepare('DELETE FROM favorites WHERE user_id=? AND book_id=?').run(req.auth.sub, req.params.id);
  res.json({ favorite: false });
});
router.get('/library', auth(), registeredOnly, (req, res) => {
  const rows = db.prepare('SELECT b.* FROM library l JOIN books b ON b.id=l.book_id WHERE l.user_id=? ORDER BY l.created_at DESC').all(req.auth.sub);
  res.json({ books: rows.map(bookRow) });
});
router.put('/library/:id', auth(), registeredOnly, (req, res) => {
  if (!db.prepare('SELECT 1 FROM books WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Book not found' });
  db.prepare('INSERT OR IGNORE INTO library (user_id, book_id) VALUES (?,?)').run(req.auth.sub, req.params.id);
  res.json({ inLibrary: true });
});
router.delete('/library/:id', auth(), registeredOnly, (req, res) => {
  db.prepare('DELETE FROM library WHERE user_id=? AND book_id=?').run(req.auth.sub, req.params.id);
  res.json({ inLibrary: false });
});

// ---------- admin ----------
router.get('/admin/stats', auth(), adminOnly, (_req, res) => {
  const n = (sql) => db.prepare(sql).get().n;
  res.json({
    users: n("SELECT COUNT(*) n FROM users WHERE role='user'"),
    guests: n('SELECT COUNT(*) n FROM guest_sessions'),
    books: n('SELECT COUNT(*) n FROM books'),
    downloads: n('SELECT COUNT(*) n FROM downloads'),
    targetBooks: 200,
  });
});

router.get('/admin/books', auth(), adminOnly, (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
  const where = q ? 'WHERE title LIKE ? OR author LIKE ? OR category LIKE ?' : '';
  const params = q ? [`%${q}%`, `%${q}%`, `%${q}%`] : [];
  const total = db.prepare(`SELECT COUNT(*) n FROM books ${where}`).get(...params).n;
  const books = db.prepare(`SELECT * FROM books ${where} ORDER BY title LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit).map(adminBookRow);
  res.json({ books, total, page, limit });
});

router.post('/admin/books', auth(), adminOnly, (req, res) => {
  const parsed = bookInput(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const { title, author, category, description, downloadUrl, license, source, year } = parsed.value;
  if (db.prepare('SELECT 1 FROM books WHERE title = ? AND author = ?').get(title, author))
    return res.status(409).json({ error: 'A book with this title and author already exists' });
  const result = db.prepare(`INSERT INTO books
    (title, author, category, description, download_url, license, source, year)
    VALUES (?,?,?,?,?,?,?,?)`).run(title, author, category, description, downloadUrl, license, source, year);
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ book: adminBookRow(book) });
});

router.put('/admin/books/:id', auth(), adminOnly, (req, res) => {
  const parsed = bookInput(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const id = bookIdParam(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid book id' });
  const existing = db.prepare('SELECT 1 FROM books WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Book not found' });
  const { title, author, category, description, downloadUrl, license, source, year } = parsed.value;
  if (db.prepare('SELECT 1 FROM books WHERE title = ? AND author = ? AND id != ?').get(title, author, id))
    return res.status(409).json({ error: 'A book with this title and author already exists' });
  db.prepare(`UPDATE books SET title=?, author=?, category=?, description=?, download_url=?,
    license=?, source=?, year=? WHERE id=?`)
    .run(title, author, category, description, downloadUrl, license, source, year, id);
  res.json({ book: adminBookRow(db.prepare('SELECT * FROM books WHERE id = ?').get(id)) });
});

router.delete('/admin/books/:id', auth(), adminOnly, (req, res) => {
  const id = bookIdParam(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid book id' });
  const result = db.prepare('DELETE FROM books WHERE id = ?').run(id);
  if (!result.changes) return res.status(404).json({ error: 'Book not found' });
  res.json({ deleted: true });
});

// ---------- database-backed catalog assistant ----------
router.get('/ai/architecture', (_req, res) => {
  res.json({
    status: 'active',
    phase: 3,
    pattern: 'Embedded catalog agent dispatching server-side tools against the shared database',
    endpoint: 'POST /api/ai/chat  { message } or { confirmationToken }',
    tools: [
      { name: 'search_books', description: 'Search the real catalog by title, author or category' },
      { name: 'get_book_details', description: 'Retrieve full details for a book id' },
      { name: 'compare_books', description: 'Compare two or more books side-by-side' },
      { name: 'recommend_books', description: 'Recommend books from the catalog based on stated interests' },
      { name: 'save_to_library', description: 'Save a book to My Library (requires explicit user confirmation)' },
    ],
    provider: 'Built-in catalog assistant using the shared database',
    safety: ['Tools run server-side under the caller\'s JWT', 'save_to_library requires a signed confirmation token', 'Every tool call is logged in ai_tool_logs'],
  });
});

router.post('/ai/chat', auth(), (req, res) => {
  const requestBody = req.body || {};
  const { message, confirmationToken } = requestBody;
  if (typeof confirmationToken === 'string' && confirmationToken) {
    let confirmation;
    try { confirmation = jwt.verify(confirmationToken, JWT_SECRET); }
    catch { return res.status(400).json({ error: 'Confirmation expired or invalid. Ask the assistant to prepare the action again.' }); }
    if (confirmation.purpose !== 'save-to-library' || confirmation.sub !== req.auth.sub || req.auth.role === 'guest')
      return res.status(403).json({ error: 'This confirmation is not valid for your account' });
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(confirmation.bookId);
    if (!book) return res.status(404).json({ error: 'Book no longer exists' });
    db.prepare('INSERT OR IGNORE INTO library (user_id, book_id, added_via) VALUES (?,?,?)')
      .run(req.auth.sub, book.id, 'ai_agent');
    const result = { id: book.id, title: book.title, saved: true };
    recordAiTool(req.auth, 'save_to_library', { bookId: book.id, confirmed: true }, result);
    return res.json({ reply: `“${book.title}” is now in your library.`, toolCalls: ['save_to_library'], books: [bookRow(book)] });
  }
  if (typeof message !== 'string' || !message.trim() || message.length > 1000)
    return res.status(400).json({ error: 'Message must be 1-1000 characters' });

  const prompt = message.trim();
  const normalized = prompt.toLowerCase();
  const contextIds = Array.isArray(requestBody.contextBookIds)
    ? [...new Set(requestBody.contextBookIds.filter((id) => Number.isSafeInteger(id) && id > 0))].slice(0, 6)
    : [];
  const contextBooks = contextIds.length
    ? db.prepare(`SELECT * FROM books WHERE id IN (${contextIds.map(() => '?').join(',')})`).all(...contextIds)
      .sort((a, b) => contextIds.indexOf(a.id) - contextIds.indexOf(b.id))
    : [];
  const booksInPrompt = () => {
    const seenTitles = new Set();
    return db.prepare('SELECT * FROM books ORDER BY length(title) DESC').all().filter((book) => {
      const baseTitle = book.title.split(/[;:]/)[0].trim().toLowerCase();
      if ((!normalized.includes(book.title.toLowerCase()) && !normalized.includes(baseTitle)) || seenTitles.has(baseTitle))
        return false;
      seenTitles.add(baseTitle);
      return true;
    });
  };
  const findBook = (text) => booksInPrompt().find((book) => text.includes(book.title.toLowerCase())
    || text.includes(book.title.split(/[;:]/)[0].trim().toLowerCase()));
  const contextReference = contextBooks.length && /\b(it|that|them|those|these|first|second|former|latter|more|compare|which one)\b/.test(normalized)
    ? (/\b(second|latter)\b/.test(normalized) ? contextBooks[1] : contextBooks[0])
    : null;
  const searchBooks = (query) => {
    const terms = query.toLowerCase().split(/[^a-z0-9]+/).filter((term) => term.length > 2);
    if (!terms.length) return [];
    const predicates = terms.map(() => '(lower(title) LIKE ? OR lower(author) LIKE ? OR lower(category) LIKE ?)');
    const params = terms.flatMap((term) => [`%${term}%`, `%${term}%`, `%${term}%`]);
    return db.prepare(`SELECT * FROM books WHERE ${predicates.join(' OR ')} ORDER BY title LIMIT 6`).all(...params);
  };
  let toolName, args, results = [], reply, pendingAction;
  let toolCalls = [];
  const exactBook = findBook(normalized);

  if (/\b(compare|difference|vs\.?|versus)\b/.test(normalized)) {
    toolName = 'compare_books';
    results = booksInPrompt().slice(0, 4);
    if (results.length < 2) results = contextBooks.slice(0, 4);
    args = { titles: results.map((book) => book.title) };
    reply = results.length >= 2
      ? `Here are ${results.length} books from the catalog to compare.`
      : 'Name two catalog titles you would like me to compare.';
  } else if (/\b(save|add|put)\b/.test(normalized) && /\b(library|reading list|shelf)\b/.test(normalized)) {
    toolName = 'save_to_library';
    const bookToSave = exactBook || contextReference;
    args = { requestedTitle: bookToSave?.title || null };
    if (!bookToSave) reply = 'Tell me the exact title you want to add to your library.';
    else if (req.auth.role === 'guest') reply = 'Please register or log in to save books to your library.';
    else {
      pendingAction = {
        type: 'save_to_library',
        book: bookRow(bookToSave),
        confirmationToken: jwt.sign(
          { sub: req.auth.sub, purpose: 'save-to-library', bookId: bookToSave.id },
          JWT_SECRET,
          { expiresIn: '5m' },
        ),
      };
      reply = `I found “${bookToSave.title}”. Confirm below if you want to save it to your library.`;
    }
  } else if (/\b(recommend|suggest|similar|what should i read)\b/.test(normalized)) {
    toolName = 'search_books';
    const category = db.prepare('SELECT category FROM books GROUP BY category').all()
      .map((row) => row.category).find((name) => normalized.includes(name.toLowerCase())
        || (name === 'Science Fiction' && /\b(sci[\s-]?fi|scifi)\b/.test(normalized)));
    const query = category || prompt;
    args = { query, category: category || null };
    const candidates = category
      ? db.prepare('SELECT * FROM books WHERE category = ? ORDER BY title LIMIT 6').all(category)
      : searchBooks(query);
    const candidateBooks = candidates.length
      ? candidates
      : category
        ? db.prepare('SELECT * FROM books WHERE category = ? ORDER BY title LIMIT 6').all(category)
        : db.prepare('SELECT * FROM books ORDER BY title LIMIT 6').all();
    const ids = candidateBooks.slice(0, 6).map((book) => book.id);
    toolCalls = ['search_books', 'get_book_details'];
    recordAiTool(req.auth, 'search_books', args, { bookIds: ids });
    const detailRows = ids.length
      ? db.prepare(`SELECT * FROM books WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids)
      : [];
    const detailsById = new Map(detailRows.map((book) => [book.id, book]));
    results = ids.map((id) => detailsById.get(id)).filter(Boolean);
    recordAiTool(req.auth, 'get_book_details', { bookIds: ids }, { bookIds: results.map((book) => book.id) });
    toolName = 'recommend_books';
    reply = category
      ? `Here are some ${category} titles from the catalog.`
      : 'Here are a few books from the catalog to get you started.';
  } else if (exactBook || contextReference) {
    const book = exactBook || contextReference;
    toolName = 'get_book_details';
    args = { title: book.title };
    results = [book];
    reply = `${book.title} by ${book.author}: ${book.description || 'No description is available yet.'}`;
  } else {
    toolName = 'search_books';
    args = { query: prompt };
    results = searchBooks(prompt);
    reply = results.length
      ? `I found ${results.length} matching catalog title${results.length === 1 ? '' : 's'}.`
      : 'I could not find a matching title. Try a book name, author, or category such as “science fiction”.';
  }

  const publicBooks = results.map(bookRow);
  if (toolCalls.length === 0) {
    toolCalls = [toolName];
    recordAiTool(req.auth, toolName, args, { reply, bookIds: results.map((book) => book.id), pending: Boolean(pendingAction) });
  }
  res.json({ reply, toolCalls, books: publicBooks, ...(pendingAction ? { pendingAction } : {}) });
});

module.exports = router;
