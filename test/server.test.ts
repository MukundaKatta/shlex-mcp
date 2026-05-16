import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { split, quote } from '../src/server.js';

test('split basic command', () => {
  assert.deepEqual(split('ls -la /tmp'), ['ls', '-la', '/tmp']);
});

test('split honours double quotes', () => {
  assert.deepEqual(split('echo "hello world"'), ['echo', 'hello world']);
});

test('split honours single quotes (literal)', () => {
  assert.deepEqual(split("echo 'a\\b'"), ['echo', 'a\\b']);
});

test('split backslash escape', () => {
  assert.deepEqual(split('echo a\\ b'), ['echo', 'a b']);
});

test('split throws on unbalanced quote', () => {
  assert.throws(() => split('echo "unfinished'));
});

test('quote leaves safe input alone', () => {
  assert.equal(quote('safe'), 'safe');
  assert.equal(quote('/tmp/file.txt'), '/tmp/file.txt');
});

test('quote single-quotes unsafe input', () => {
  assert.equal(quote('hello world'), "'hello world'");
});

test('quote handles embedded apostrophes', () => {
  assert.equal(quote("it's"), "'it'\\''s'");
});

test('quote+split round-trips', () => {
  const args = ['hello world', "it's", 'normal', '$HOME', 'a;b'];
  const cmd = args.map(quote).join(' ');
  assert.deepEqual(split(cmd), args);
});
