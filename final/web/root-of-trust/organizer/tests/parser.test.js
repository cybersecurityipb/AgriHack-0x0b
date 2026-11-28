// Unit check: the validator's canonical decoder and JSON.parse resolve repeated keys differently (by design).
const assert = require('assert');
const { canonicalParse } = require('../../root-of-trust/src/services/manifest-validator');

const doc = '{"a":1,"b":{"c":"x","c":"y"},"a":2}';
const canon = canonicalParse(doc);
const std = JSON.parse(doc);
assert.strictEqual(canon.a, 1);
assert.strictEqual(canon.b.c, 'x');
assert.strictEqual(std.a, 2);
assert.strictEqual(std.b.c, 'y');

// Canonical decoder agrees with JSON.parse on documents without repeated keys
const plain = '{"s":"t\\u00e9st\\n","n":-1.5e2,"arr":[true,false,null,{"k":[]}]}';
assert.deepStrictEqual(canonicalParse(plain), JSON.parse(plain));

// Rejects malformed input
for (const bad of ['{', '{"a":1,}', '[1 2]', '{"a":01}', '"\u0001"', '{} x']) {
  assert.throws(() => canonicalParse(bad));
}
// __proto__ is stored as a plain own property, never alters the prototype
const p = canonicalParse('{"__proto__":{"polluted":1}}');
assert.strictEqual(({}).polluted, undefined);
assert.strictEqual(Object.getPrototypeOf(p), Object.prototype);
console.log('PASS  parser behaviour (canonical first-wins vs JSON.parse last-wins)');
