// Fixture test definition. Listed by adoption, never run during discovery.
const test = require('node:test');
const assert = require('node:assert');

test('placeholder: store exports functions', () => {
  const store = require('../src/store');
  assert.equal(typeof store.add, 'function');
});
