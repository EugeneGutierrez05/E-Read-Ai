process.env.NODE_ENV = 'test';
process.env.DB_PATH = require('path').join(require('os').tmpdir(), `elib-test-${Date.now()}.db`);
process.env.ADMIN_EMAIL = 'admin@elibrary.local';
process.env.ADMIN_PASSWORD = 'Admin@12345';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/server');

let server, base;
before(() => new Promise((r) => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}/api`; r(); }); }));
after(() => server.close());

const call = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
};

test('health + seeded catalog', async () => {
  const r = await call('/health');
  assert.equal(r.status, 200);
  assert.ok(r.data.books >= 200);
});

test('register, duplicate, login, me, logout', async () => {
  const body = { fullName: 'Test User', email: 'test@example.com', password: 'Passw0rd1' };
  const reg = await call('/auth/register', { method: 'POST', body });
  assert.equal(reg.status, 201);
  assert.equal((await call('/auth/register', { method: 'POST', body })).status, 409);
  assert.equal((await call('/auth/register', { method: 'POST', body: { ...body, email: 'x@y.com', password: 'short' } })).status, 400);
  assert.equal((await call('/auth/login', { method: 'POST', body: { email: body.email, password: 'wrong' } })).status, 401);
  const login = await call('/auth/login', { method: 'POST', body: { email: body.email, password: body.password } });
  assert.equal(login.status, 200);
  const me = await call('/auth/me', { token: login.data.token });
  assert.equal(me.data.downloads.limit, 10);
  assert.equal((await call('/auth/logout', { method: 'POST', token: login.data.token })).status, 200);
});

test('search and filter', async () => {
  assert.ok((await call('/books?q=austen')).data.total >= 2);
  assert.ok((await call('/books?category=Science%20Fiction')).data.total >= 3);
});

test('book covers return title-specific illustrated SVGs', async () => {
  const pride = await fetch(base + '/books/1/cover');
  const prideSvg = await pride.text();
  assert.equal(pride.status, 200);
  assert.match(pride.headers.get('content-type'), /image\/svg\+xml/);
  assert.match(prideSvg, /Pride and Prejudice<\/tspan>/);
  assert.match(prideSvg, /E-READ CLASSICS/);

  const moby = await fetch(base + '/books/9/cover');
  const mobySvg = await moby.text();
  assert.equal(moby.status, 200);
  assert.match(mobySvg, /Moby Dick/);
  assert.match(mobySvg, /<path d="M73 258/);
});

test('guest limited to 5 downloads (backend enforced)', async () => {
  const g = await call('/auth/guest', { method: 'POST' });
  const t = g.data.token;
  for (let id = 1; id <= 5; id++) assert.equal((await call(`/books/${id}/download`, { method: 'POST', token: t })).status, 200);
  const sixth = await call('/books/6/download', { method: 'POST', token: t });
  assert.equal(sixth.status, 403);
  assert.equal(sixth.data.downloads.used, 5);
  assert.equal((await call('/favorites', { token: t })).status, 403);   // guests have no My Library
});

test('registered user limited to 10 downloads', async () => {
  const reg = await call('/auth/register', { method: 'POST', body: { fullName: 'Ten Limit', email: 'ten@example.com', password: 'Passw0rd1' } });
  const t = reg.data.token;
  for (let id = 1; id <= 10; id++) assert.equal((await call(`/books/${id}/download`, { method: 'POST', token: t })).status, 200);
  assert.equal((await call('/books/11/download', { method: 'POST', token: t })).status, 403);
  assert.equal((await call('/books/1/download', { method: 'POST', token: t })).status, 200); // repeat is free
});

test('favorites and library sync', async () => {
  const reg = await call('/auth/register', { method: 'POST', body: { fullName: 'Fav User', email: 'fav@example.com', password: 'Passw0rd1' } });
  const t = reg.data.token;
  await call('/favorites/3', { method: 'PUT', token: t });
  await call('/library/4', { method: 'PUT', token: t });
  assert.equal((await call('/favorites', { token: t })).data.books.length, 1);
  assert.equal((await call('/library', { token: t })).data.books[0].id, 4);
});

test('admin-only stats', async () => {
  const user = await call('/auth/register', { method: 'POST', body: { fullName: 'Plain User', email: 'plain@example.com', password: 'Passw0rd1' } });
  assert.equal((await call('/admin/stats', { token: user.data.token })).status, 403);
  const admin = await call('/auth/login', { method: 'POST', body: { email: 'admin@elibrary.local', password: 'Admin@12345' } });
  assert.equal((await call('/admin/stats', { token: admin.data.token })).status, 200);
});

test('admin can create, edit, and delete catalog books; regular users are blocked', async () => {
  const user = await call('/auth/register', {
    method: 'POST',
    body: { fullName: 'Catalog User', email: 'catalog@example.com', password: 'Passw0rd1' },
  });
  assert.equal((await call('/admin/books', { token: user.data.token })).status, 403);
  const admin = await call('/auth/login', {
    method: 'POST',
    body: { email: 'admin@elibrary.local', password: 'Admin@12345' },
  });
  const book = {
    title: 'Test Admin Book', author: 'Test Author', category: 'Test Category',
    description: 'A book created by the admin API test.', downloadUrl: 'https://example.org/book.txt',
    license: 'Public Domain', source: 'Test Source', year: 1900,
  };
  const created = await call('/admin/books', { method: 'POST', token: admin.data.token, body: book });
  assert.equal(created.status, 201);
  const id = created.data.book.id;
  assert.equal(created.data.book.downloadUrl, book.downloadUrl);
  assert.equal((await call('/admin/books', { method: 'POST', token: admin.data.token, body: book })).status, 409);
  assert.equal((await call('/admin/books', {
    method: 'POST', token: admin.data.token, body: { ...book, title: 'Bad URL Book', downloadUrl: 'http://example.org/book' },
  })).status, 400);
  assert.equal((await call(`/admin/books/${id}oops`, {
    method: 'DELETE', token: admin.data.token,
  })).status, 400);
  const edited = await call(`/admin/books/${id}`, {
    method: 'PUT', token: admin.data.token, body: { ...book, title: 'Edited Admin Book' },
  });
  assert.equal(edited.status, 200);
  assert.equal(edited.data.book.title, 'Edited Admin Book');
  assert.equal((await call(`/admin/books/${id}`, { method: 'DELETE', token: admin.data.token })).status, 200);
  assert.equal((await call(`/admin/books/${id}`, {
    method: 'PUT', token: admin.data.token, body: book,
  })).status, 404);
});

test('catalog assistant searches, compares, and saves only after signed confirmation', async () => {
  const guest = await call('/auth/guest', { method: 'POST' });
  const guestSave = await call('/ai/chat', {
    method: 'POST', token: guest.data.token, body: { message: 'Add Dracula to my library' },
  });
  assert.match(guestSave.data.reply, /register or log in/i);
  assert.equal(guestSave.data.pendingAction, undefined);

  const registered = await call('/auth/register', {
    method: 'POST',
    body: { fullName: 'AI User', email: 'ai@example.com', password: 'Passw0rd1' },
  });
  const token = registered.data.token;
  assert.equal((await call('/ai/chat', { method: 'POST', token, body: {} })).status, 400);
  const recommendation = await call('/ai/chat', {
    method: 'POST', token, body: { message: 'Recommend philosophy books' },
  });
  assert.equal(recommendation.status, 200);
  assert.deepEqual(recommendation.data.toolCalls, ['search_books', 'get_book_details']);
  assert.ok(recommendation.data.books.length > 0);
  assert.ok(recommendation.data.books.every((book) => book.category === 'Philosophy'));

  const contextualComparison = await call('/ai/chat', {
    method: 'POST',
    token,
    body: {
      message: 'Compare the first two',
      contextBookIds: recommendation.data.books.slice(0, 2).map((book) => book.id),
    },
  });
  assert.equal(contextualComparison.data.toolCalls[0], 'compare_books');
  assert.deepEqual(
    contextualComparison.data.books.map((book) => book.id),
    recommendation.data.books.slice(0, 2).map((book) => book.id),
  );
  const contextualDetail = await call('/ai/chat', {
    method: 'POST',
    token,
    body: { message: 'Tell me more about the second one', contextBookIds: contextualComparison.data.books.map((book) => book.id) },
  });
  assert.equal(contextualDetail.data.toolCalls[0], 'get_book_details');
  assert.equal(contextualDetail.data.books[0].id, recommendation.data.books[1].id);

  const sciFi = await call('/ai/chat', {
    method: 'POST', token, body: { message: 'Recommend classic sci-fi books' },
  });
  assert.ok(sciFi.data.books.every((book) => book.category === 'Science Fiction'));

  const comparison = await call('/ai/chat', {
    method: 'POST', token, body: { message: 'Compare Frankenstein and Dracula' },
  });
  assert.equal(comparison.data.toolCalls[0], 'compare_books');
  assert.equal(comparison.data.books.length, 2);
  const shortTitleComparison = await call('/ai/chat', {
    method: 'POST', token, body: { message: 'Compare Moby Dick and Dracula' },
  });
  assert.equal(shortTitleComparison.data.books.length, 2);

  const pending = await call('/ai/chat', {
    method: 'POST', token, body: { message: 'Add Dracula to my library' },
  });
  assert.equal(pending.data.toolCalls[0], 'save_to_library');
  assert.ok(pending.data.pendingAction.confirmationToken);
  assert.equal((await call('/library', { token })).data.books.length, 0);

  const otherUser = await call('/auth/register', {
    method: 'POST',
    body: { fullName: 'Other User', email: 'other-ai@example.com', password: 'Passw0rd1' },
  });
  assert.equal((await call('/ai/chat', {
    method: 'POST',
    token: otherUser.data.token,
    body: { confirmationToken: pending.data.pendingAction.confirmationToken },
  })).status, 403);

  const saved = await call('/ai/chat', {
    method: 'POST', token, body: { confirmationToken: pending.data.pendingAction.confirmationToken },
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.books[0].title, 'Dracula');
  assert.equal((await call('/library', { token })).data.books[0].title, 'Dracula');
});
