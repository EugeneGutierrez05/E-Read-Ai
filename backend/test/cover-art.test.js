const { test } = require('node:test');
const assert = require('node:assert/strict');
const books = require('../src/catalog.json');
const coverSvg = require('../src/cover-art');

test('every catalog category receives its own illustrated cover art', () => {
  const categories = [...new Set(books.map((book) => book.category))];

  for (const category of categories) {
    const svg = coverSvg({ title: `A ${category} Tale`, author: 'Test Author', category });
    const artLabel = category.toLowerCase().replace(/\s+/g, '-');
    assert.ok(svg.includes(`data-cover-art="${artLabel}"`), `${category} should have category artwork`);
    assert.match(svg, /<(?:path|circle|rect)/);
  }
});

test('long catalog titles are shortened to fit the cover title area', () => {
  const book = books.find((item) => item.title.startsWith('An Etymological Dictionary'));
  const svg = coverSvg(book);

  assert.equal((svg.match(/<tspan\b/g) || []).length, 4);
  assert.match(svg, /\.\.\.<\/tspan>/);
});
