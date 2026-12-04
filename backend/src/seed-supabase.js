require('dotenv').config();

const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
const catalog = require('./catalog.json');

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before seeding');
}
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters before seeding');
}
if (catalog.length < 200 || new Set(catalog.map((book) => `${book.title}\0${book.author}`)).size < 200) {
  throw new Error('The seed catalog must contain at least 200 unique title-author pairs');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const throwIfError = ({ data, error }) => {
  if (error) throw error;
  return data;
};

async function seed() {
  const books = catalog.map((book) => ({
    title: book.title,
    author: book.author,
    category: book.category,
    description: book.description || '',
    download_url: book.downloadUrl,
    license: book.license || 'Public Domain',
    source: book.source || 'Project Gutenberg',
    year: book.year,
  }));
  for (let offset = 0; offset < books.length; offset += 100) {
    throwIfError(await supabase.from('books').upsert(books.slice(offset, offset + 100), {
      onConflict: 'title,author',
      ignoreDuplicates: true,
    }));
  }

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = throwIfError(await supabase.from('users').select('id').eq('email', email).maybeSingle());
  const admin = {
    full_name: 'Library Administrator',
    email,
    password_hash: bcrypt.hashSync(ADMIN_PASSWORD, 12),
    role: 'admin',
  };
  if (existing) {
    throwIfError(await supabase.from('users').update(admin).eq('id', existing.id));
  } else {
    throwIfError(await supabase.from('users').insert(admin));
  }

  const { count, error } = await supabase.from('books').select('id', { count: 'exact', head: true });
  if (error) throw error;
  if (count < 200) throw new Error(`Supabase catalog seed completed with only ${count} books`);
  console.log(`Seeded catalog (${count} books) and configured administrator ${email}`);
}

seed().catch((error) => {
  console.error('Supabase seed failed:', error.message);
  process.exitCode = 1;
});
