// Saved Pocket records must survive app updates.
// Under the EU product liability directive 2024/2853, losing or corrupting a user's
// non-professional data counts as damage (see AGENTS.md, 2026-12-06).
// The record below is pinned exactly as today's app (stored format v1) writes it to
// localStorage / Capacitor Preferences. If the stored format ever changes, add a
// migration from v1 so this record still loads, and keep this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBackup, emptyState } from '../src/core.mjs';

const SAVED_V1 = JSON.stringify({
  version: 1,
  projects: [{
    id: 'p-1',
    name: '이사 준비',
    note: '견적 두 곳 비교',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-06T09:00:00.000Z',
    entries: [
      { id: 'e-1', kind: 'split', input: { total: 50000, people: 3 }, createdAt: '2026-12-06T09:00:00.000Z', title: '이사 비용 나누기' },
      { id: 'e-2', kind: 'percent', input: { mode: 'change', a: 100000, b: 15 }, createdAt: '2026-12-06T09:05:00.000Z', title: '견적 인상률' },
    ],
    tasks: [
      { id: 't-1', text: '박스 주문', done: true },
      { id: 't-2', text: '관리비 정산', done: false },
    ],
  }],
  favorites: ['unit', 'salary', 'compound'],
  recent: ['split', 'percent'],
});

test('a record saved by the v1 app still loads unchanged on startup', () => {
  // The app's startup path: main.js reads storage, then state = parseBackup(raw).
  const state = parseBackup(SAVED_V1);
  assert.equal(state.projects.length, 1);
  const p = state.projects[0];
  assert.equal(p.name, '이사 준비');
  assert.equal(p.note, '견적 두 곳 비교');
  assert.deepEqual(p.entries.map((e) => [e.id, e.kind, e.title]), [
    ['e-1', 'split', '이사 비용 나누기'],
    ['e-2', 'percent', '견적 인상률'],
  ]);
  assert.deepEqual(p.entries[0].input, { total: 50000, people: 3 });
  assert.deepEqual(p.entries[1].input, { mode: 'change', a: 100000, b: 15 });
  assert.deepEqual(p.tasks.map((t) => [t.text, t.done]), [['박스 주문', true], ['관리비 정산', false]]);
  assert.deepEqual(state.favorites, ['unit', 'salary', 'compound']);
  assert.deepEqual(state.recent, ['split', 'percent']);
});

test('the stored format changes only together with a migration from v1', () => {
  assert.equal(
    emptyState().version,
    1,
    'The stored format changed: add a migration from v1, keep the v1 record above loading, then update this pin.',
  );
});
