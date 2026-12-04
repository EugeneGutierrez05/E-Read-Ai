const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceRoleKey) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for the Supabase backend');
}

const db = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
if (process.env.NODE_ENV === 'production' && JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production');
}
const GUEST_LIMIT = 5;
const USER_LIMIT = 10;

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const throwIfError = ({ data, error }) => {
  if (error) throw error;
  return data;
};
const sign = (payload) => jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
const publicUser = (user) => ({
  id: Number(user.id),
  fullName: user.full_name,
  email: user.email,
  role: user.role,
});
const bookRow = (book) => ({
  id: Number(book.id),
  title: book.title,
  author: book.author,
  category: book.category,
  description: book.description,
  coverUrl: `/api/books/${book.id}/cover`,
  license: book.license,
  source: book.source,
  year: book.year,
});
const adminBookRow = (book) => ({ ...bookRow(book), downloadUrl: book.download_url });

function auth(required = true) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return required ? res.status(401).json({ error: 'Authentication required' }) : next();
    try {
      req.auth = jwt.verify(token, JWT_SECRET);
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
}
const adminOnly = (req, res, next) =>
  req.auth?.role === 'admin' ? next() : res.status(403).json({ error: 'Administrator access required' });
const registeredOnly = (req, res, next) =>
  req.auth?.role && req.auth.role !== 'guest'
    ? next()
    : res.status(403).json({ error: 'Please register or log in to use this feature' });
const emailOk = (email) => typeof email === 'string'
  && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
const passOk = (password) => typeof password === 'string'
  && password.length >= 8 && password.length <= 72 && /[A-Za-z]/.test(password) && /\d/.test(password);
const bookIdParam = (value) => /^\d+$/.test(value) ? Number(value) : Number.NaN;

function bookInput(body) {
  const fields = ['title', 'author', 'category', 'downloadUrl', 'license', 'source'];
  for (const field of fields) {
    if (typeof body?.[field] !== 'string' || !body[field].trim() || body[field].trim().length > 500) {
      return { error: `${field} is required and must be 1-500 characters` };
    }
  }
  if (typeof body.description !== 'string' || body.description.trim().length > 4000) {
    return { error: 'description must be 0-4000 characters' };
  }
  let downloadUrl;
  try { downloadUrl = new URL(body.downloadUrl.trim()); }
  catch { return { error: 'downloadUrl must be a valid HTTPS URL' }; }
  if (downloadUrl.protocol !== 'https:') return { error: 'downloadUrl must use HTTPS' };
  const year = body.year === '' || body.year == null ? null : Number(body.year);
  if (year !== null && (!Number.isInteger(year) || year < -3000 || year > new Date().getFullYear())) {
    return { error: 'year must be a valid integer year' };
  }
  return {
    value: {
      title: body.title.trim(),
      author: body.author.trim(),
      category: body.category.trim(),
      description: body.description.trim(),
      download_url: downloadUrl.toString(),
      license: body.license.trim(),
      source: body.source.trim(),
      year,
    },
  };
}

async function findBook(id) {
  const { data, error } = await db.from('books').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

async function searchCatalog({ query = null, author = null, category = null, limit = 20, offset = 0 } = {}) {
  return throwIfError(await db.rpc('search_catalog', {
    p_query: query,
    p_author: author,
    p_category: category,
    p_limit: limit,
    p_offset: offset,
  }));
}

async function countRows(table, configure = (query) => query) {
  let query = db.from(table).select('id', { count: 'exact', head: true });
  query = configure(query);
  const { count, error } = await query;
  if (error) throw error;
  return count || 0;
}

async function downloadStatus(authInfo) {
  const isGuest = authInfo.role === 'guest';
  const used = await countRows('downloads', (query) =>
    query.eq(isGuest ? 'guest_id' : 'user_id', authInfo.sub));
  const limit = isGuest ? GUEST_LIMIT : USER_LIMIT;
  return { used, limit, remaining: Math.max(0, limit - used) };
}

async function recordAiTool(authInfo, name, args, result) {
  const userId = authInfo.role === 'guest' ? null : Number(authInfo.sub);
  throwIfError(await db.from('ai_tool_logs').insert({
    user_id: userId,
    tool_name: name,
    arguments: args,
    result,
  }));
}

function coverSvg(book) {
  const escapeXml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[char]);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
    <defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#658c80"/><stop offset="1" stop-color="#354c5c"/></linearGradient></defs>
    <rect width="400" height="600" rx="18" fill="url(#g)"/><rect x="24" y="24" width="352" height="552" rx="12" fill="none" stroke="#f5e5c5" stroke-width="2"/>
    <circle cx="200" cy="210" r="92" fill="none" stroke="#f0d6a0" stroke-width="8"/><path d="M200 118v184m-92-92h184" stroke="#f0d6a0" stroke-width="7"/>
    <text x="200" y="420" fill="#fff8e9" font-family="Georgia,serif" font-size="25" text-anchor="middle">${escapeXml(book.title)}</text>
    <text x="200" y="510" fill="#f4e5c8" font-family="Arial,sans-serif" font-size="17" text-anchor="middle">${escapeXml(book.author)}</text>
    <text x="200" y="550" fill="#f2d99f" font-family="Arial,sans-serif" font-size="13" text-anchor="middle">${escapeXml(book.category.toUpperCase())}</text>
  </svg>`;
}

router.get('/health', asyncRoute(async (_req, res) => {
  const books = await countRows('books');
  res.json({ status: 'ok', service: 'elibrary-ai', phase: 3, books, database: 'supabase' });
}));

router.post('/auth/register', asyncRoute(async (req, res) => {
  const { fullName, email, password } = req.body || {};
  if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.length > 100) {
    return res.status(400).json({ error: 'Full name must be 2-100 characters' });
  }
  if (!emailOk(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (!passOk(password)) return res.status(400).json({ error: 'Password must be 8+ characters with letters and numbers' });
  const result = await db.from('users').insert({
    full_name: fullName.trim(),
    email: email.trim().toLowerCase(),
    password_hash: bcrypt.hashSync(password, 10),
  }).select('*').single();
  if (result.error?.code === '23505') return res.status(409).json({ error: 'Email is already registered' });
  const user = throwIfError(result);
  res.status(201).json({ token: sign({ sub: user.id, role: user.role }), user: publicUser(user) });
}));

router.post('/auth/login', asyncRoute(async (req, res) => {
  const { email, password } = req.body || {};
  if (!emailOk(email) || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const user = throwIfError(await db.from('users').select('*')
    .eq('email', email.trim().toLowerCase()).maybeSingle());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Incorrect email or password' });
  }
  res.json({ token: sign({ sub: user.id, role: user.role }), user: publicUser(user) });
}));

router.post('/auth/guest', asyncRoute(async (_req, res) => {
  const id = crypto.randomUUID();
  throwIfError(await db.from('guest_sessions').insert({ id }));
  res.status(201).json({
    token: sign({ sub: id, role: 'guest' }),
    user: { id, fullName: 'Guest', email: null, role: 'guest' },
  });
}));

router.post('/auth/logout', auth(false), (_req, res) => res.json({ message: 'Logged out' }));

router.get('/auth/me', auth(), asyncRoute(async (req, res) => {
  if (req.auth.role === 'guest') {
    return res.json({
      user: { id: req.auth.sub, fullName: 'Guest', email: null, role: 'guest' },
      downloads: await downloadStatus(req.auth),
    });
  }
  const user = throwIfError(await db.from('users').select('*').eq('id', req.auth.sub).maybeSingle());
  if (!user) return res.status(401).json({ error: 'Account no longer exists' });
  res.json({ user: publicUser(user), downloads: await downloadStatus(req.auth) });
}));

router.get('/books', auth(false), asyncRoute(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const result = await searchCatalog({
    query: typeof req.query.q === 'string' ? req.query.q.trim() || null : null,
    author: typeof req.query.author === 'string' ? req.query.author.trim() || null : null,
    category: typeof req.query.category === 'string' ? req.query.category.trim() || null : null,
    limit,
    offset: (page - 1) * limit,
  });
  res.json({ total: result.total, page, limit, books: result.books.map(bookRow) });
}));

router.get('/categories', asyncRoute(async (_req, res) => {
  const books = throwIfError(await db.from('books').select('category'));
  const categories = new Map();
  for (const book of books) categories.set(book.category, (categories.get(book.category) || 0) + 1);
  res.json({
    categories: [...categories].sort(([a], [b]) => a.localeCompare(b))
      .map(([name, count]) => ({ name, count })),
  });
}));

router.get('/books/:id', asyncRoute(async (req, res) => {
  const book = await findBook(req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json({ book: bookRow(book) });
}));

router.get('/books/:id/cover', asyncRoute(async (req, res) => {
  const book = await findBook(req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.set('Content-Type', 'image/svg+xml').set('Cache-Control', 'public, max-age=86400')
    .send(coverSvg(book));
}));

router.post('/books/:id/download', auth(), asyncRoute(async (req, res) => {
  const book = await findBook(req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  const isGuest = req.auth.role === 'guest';
  const result = throwIfError(await db.rpc('record_book_download', {
    p_user_id: isGuest ? null : Number(req.auth.sub),
    p_guest_id: isGuest ? req.auth.sub : null,
    p_book_id: Number(book.id),
    p_limit: isGuest ? GUEST_LIMIT : USER_LIMIT,
  }));
  const downloads = {
    used: result.used,
    limit: isGuest ? GUEST_LIMIT : USER_LIMIT,
    remaining: Math.max(0, (isGuest ? GUEST_LIMIT : USER_LIMIT) - result.used),
  };
  if (!result.ok) {
    return res.status(403).json({
      error: isGuest
        ? `Guest download limit reached (${GUEST_LIMIT}). Register to get ${USER_LIMIT} downloads.`
        : `Download limit reached (${USER_LIMIT}).`,
      downloads,
    });
  }
  res.json({ downloadUrl: book.download_url, license: book.license, downloads });
}));

router.get('/favorites', auth(), registeredOnly, asyncRoute(async (req, res) => {
  const rows = throwIfError(await db.from('favorites').select('books(*)')
    .eq('user_id', req.auth.sub).order('created_at', { ascending: false }));
  res.json({ books: rows.map((row) => bookRow(row.books)) });
}));
router.put('/favorites/:id', auth(), registeredOnly, asyncRoute(async (req, res) => {
  if (!await findBook(req.params.id)) return res.status(404).json({ error: 'Book not found' });
  throwIfError(await db.from('favorites').upsert(
    { user_id: Number(req.auth.sub), book_id: Number(req.params.id) },
    { onConflict: 'user_id,book_id', ignoreDuplicates: true },
  ));
  res.json({ favorite: true });
}));
router.delete('/favorites/:id', auth(), registeredOnly, asyncRoute(async (req, res) => {
  throwIfError(await db.from('favorites').delete()
    .eq('user_id', req.auth.sub).eq('book_id', req.params.id));
  res.json({ favorite: false });
}));
router.get('/library', auth(), registeredOnly, asyncRoute(async (req, res) => {
  const rows = throwIfError(await db.from('library').select('books(*)')
    .eq('user_id', req.auth.sub).order('created_at', { ascending: false }));
  res.json({ books: rows.map((row) => bookRow(row.books)) });
}));
router.put('/library/:id', auth(), registeredOnly, asyncRoute(async (req, res) => {
  if (!await findBook(req.params.id)) return res.status(404).json({ error: 'Book not found' });
  throwIfError(await db.from('library').upsert(
    { user_id: Number(req.auth.sub), book_id: Number(req.params.id), added_via: 'manual' },
    { onConflict: 'user_id,book_id', ignoreDuplicates: true },
  ));
  res.json({ inLibrary: true });
}));
router.delete('/library/:id', auth(), registeredOnly, asyncRoute(async (req, res) => {
  throwIfError(await db.from('library').delete()
    .eq('user_id', req.auth.sub).eq('book_id', req.params.id));
  res.json({ inLibrary: false });
}));

router.get('/admin/stats', auth(), adminOnly, asyncRoute(async (_req, res) => {
  const [users, guests, books, downloads] = await Promise.all([
    countRows('users', (query) => query.eq('role', 'user')),
    countRows('guest_sessions'),
    countRows('books'),
    countRows('downloads'),
  ]);
  res.json({ users, guests, books, downloads, targetBooks: 200 });
}));

router.get('/admin/books', auth(), adminOnly, asyncRoute(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
  const result = await searchCatalog({
    query: typeof req.query.q === 'string' ? req.query.q.trim() || null : null,
    limit,
    offset: (page - 1) * limit,
  });
  res.json({ books: result.books.map(adminBookRow), total: result.total, page, limit });
}));

router.post('/admin/books', auth(), adminOnly, asyncRoute(async (req, res) => {
  const parsed = bookInput(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const result = await db.from('books').insert(parsed.value).select('*').single();
  if (result.error?.code === '23505') {
    return res.status(409).json({ error: 'A book with this title and author already exists' });
  }
  res.status(201).json({ book: adminBookRow(throwIfError(result)) });
}));

router.put('/admin/books/:id', auth(), adminOnly, asyncRoute(async (req, res) => {
  const parsed = bookInput(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const id = bookIdParam(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid book id' });
  const result = await db.from('books').update(parsed.value).eq('id', id).select('*').maybeSingle();
  if (result.error?.code === '23505') {
    return res.status(409).json({ error: 'A book with this title and author already exists' });
  }
  const book = throwIfError(result);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json({ book: adminBookRow(book) });
}));

router.delete('/admin/books/:id', auth(), adminOnly, asyncRoute(async (req, res) => {
  const id = bookIdParam(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid book id' });
  const deleted = throwIfError(await db.from('books').delete().eq('id', id).select('id').maybeSingle());
  if (!deleted) return res.status(404).json({ error: 'Book not found' });
  res.json({ deleted: true });
}));

router.get('/ai/architecture', (_req, res) => {
  res.json({
    status: 'active',
    phase: 3,
    pattern: 'Embedded catalog agent dispatching server-side tools against the shared Supabase database',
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

router.post('/ai/chat', auth(), asyncRoute(async (req, res) => {
  const body = req.body || {};
  if (typeof body.confirmationToken === 'string' && body.confirmationToken) {
    let confirmation;
    try { confirmation = jwt.verify(body.confirmationToken, JWT_SECRET); }
    catch {
      return res.status(400).json({ error: 'Confirmation expired or invalid. Ask the assistant to prepare the action again.' });
    }
    if (confirmation.purpose !== 'save-to-library' || confirmation.sub !== req.auth.sub || req.auth.role === 'guest') {
      return res.status(403).json({ error: 'This confirmation is not valid for your account' });
    }
    const book = await findBook(confirmation.bookId);
    if (!book) return res.status(404).json({ error: 'Book no longer exists' });
    throwIfError(await db.from('library').upsert(
      { user_id: Number(req.auth.sub), book_id: Number(book.id), added_via: 'ai_agent' },
      { onConflict: 'user_id,book_id', ignoreDuplicates: true },
    ));
    await recordAiTool(req.auth, 'save_to_library', { bookId: book.id, confirmed: true }, { id: book.id, title: book.title, saved: true });
    return res.json({ reply: `“${book.title}” is now in your library.`, toolCalls: ['save_to_library'], books: [bookRow(book)] });
  }
  if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > 1000) {
    return res.status(400).json({ error: 'Message must be 1-1000 characters' });
  }

  const prompt = body.message.trim();
  const normalized = prompt.toLowerCase();
  const contextIds = Array.isArray(body.contextBookIds)
    ? [...new Set(body.contextBookIds.filter((id) => Number.isSafeInteger(id) && id > 0))].slice(0, 6)
    : [];
  const contextBooks = contextIds.length
    ? throwIfError(await db.from('books').select('*').in('id', contextIds))
      .sort((a, b) => contextIds.indexOf(Number(a.id)) - contextIds.indexOf(Number(b.id)))
    : [];
  const allBooks = throwIfError(await db.from('books').select('*').order('title'));
  const booksInPrompt = () => {
    const seenTitles = new Set();
    return [...allBooks].sort((a, b) => b.title.length - a.title.length).filter((book) => {
      const baseTitle = book.title.split(/[;:]/)[0].trim().toLowerCase();
      if ((!normalized.includes(book.title.toLowerCase()) && !normalized.includes(baseTitle)) || seenTitles.has(baseTitle)) {
        return false;
      }
      seenTitles.add(baseTitle);
      return true;
    });
  };
  const contextReference = contextBooks.length
    && /\b(it|that|them|those|these|first|second|former|latter|more|compare|which one)\b/.test(normalized)
    ? (/\b(second|latter)\b/.test(normalized) ? contextBooks[1] : contextBooks[0])
    : null;
  const searchBooks = async (query) => {
    const result = await searchCatalog({ query, limit: 6 });
    return result.books;
  };
  const exactBook = booksInPrompt()[0];
  let toolName;
  let args;
  let results = [];
  let reply;
  let pendingAction;
  let toolCalls = [];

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
          { sub: req.auth.sub, purpose: 'save-to-library', bookId: Number(bookToSave.id) },
          JWT_SECRET,
          { expiresIn: '5m' },
        ),
      };
      reply = `I found “${bookToSave.title}”. Confirm below if you want to save it to your library.`;
    }
  } else if (/\b(recommend|suggest|similar|what should i read)\b/.test(normalized)) {
    const categories = [...new Set(allBooks.map((book) => book.category))];
    const category = categories.find((name) => normalized.includes(name.toLowerCase())
      || (name === 'Science Fiction' && /\b(sci[\s-]?fi|scifi)\b/.test(normalized)));
    const query = category || prompt;
    args = { query, category: category || null };
    const candidates = category
      ? allBooks.filter((book) => book.category === category).slice(0, 6)
      : await searchBooks(query);
    results = candidates.length ? candidates : allBooks.slice(0, 6);
    toolCalls = ['search_books', 'get_book_details'];
    await recordAiTool(req.auth, 'search_books', args, { bookIds: results.map((book) => book.id) });
    await recordAiTool(req.auth, 'get_book_details', { bookIds: results.map((book) => book.id) }, {
      bookIds: results.map((book) => book.id),
    });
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
    results = await searchBooks(prompt);
    reply = results.length
      ? `I found ${results.length} matching catalog title${results.length === 1 ? '' : 's'}.`
      : 'I could not find a matching title. Try a book name, author, or category such as “science fiction”.';
  }

  if (toolCalls.length === 0) {
    toolCalls = [toolName];
    await recordAiTool(req.auth, toolName, args, {
      reply,
      bookIds: results.map((book) => book.id),
      pending: Boolean(pendingAction),
    });
  }
  res.json({
    reply,
    toolCalls,
    books: results.map(bookRow),
    ...(pendingAction ? { pendingAction } : {}),
  });
}));

module.exports = router;
