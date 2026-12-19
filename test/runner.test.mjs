import assert from 'node:assert/strict';
import test from 'node:test';
import { bwrapCandidates, main, parseProfile } from '../runner.mjs';

const validProfile = [
  '--ro-bind', '/', '/',
  '--dev', '/dev',
  '--unshare-pid',
  '--proc', '/proc',
  '--die-with-parent',
  '--tmpfs', '/tmp',
  '--bind', '/work', '/work',
  '--',
  '/bin/echo', 'hello',
];

test('discovers bwrap from PATH without a hardcoded user profile', () => {
  const candidates = bwrapCandidates({ PATH: '/custom/bin:/usr/bin' });
  assert.equal(candidates[0], '/custom/bin/bwrap');
  assert.ok(candidates.includes('/run/current-system/sw/bin/bwrap'));
});

test('parses the DSH bwrap-compatible profile', () => {
  const profile = parseProfile(validProfile);
  assert.deepEqual(profile.command, ['/bin/echo', 'hello']);
  assert.ok(profile.readOnly.includes('/'));
  assert.ok(profile.readWrite.includes('/tmp'));
  assert.ok(profile.readWrite.includes('/work'));
});

test('rejects bind mounts whose source and target differ', () => {
  assert.throws(
    () => parseProfile([
      '--ro-bind', '/', '/',
      '--dev', '/dev',
      '--unshare-pid',
      '--proc', '/proc',
      '--die-with-parent',
      '--bind', '/a', '/b',
      '--',
      '/bin/true',
    ]),
    /source and target must match/u,
  );
});

test('missing profile exits 125 with the expected diagnostic prefix', async () => {
  // The installed profile currently matches dsh-nvrun's original signature.
  let stderr = '';
  const originalWrite = process.stderr.write;
  process.stderr.write = (chunk) => {
    stderr += String(chunk);
    return true;
  };
  let code;
  try {
    code = await main([]);
  } finally {
    process.stderr.write = originalWrite;
  }
  assert.equal(code, 125);
  assert.match(stderr, /^dsh-gpu-runner: /u);
});
