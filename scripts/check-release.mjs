import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const tag = process.argv[2];
const stableTag = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

const { version } = readJson('package.json');
const lock = readJson('package-lock.json');
const { versionCode } = readJson('app.json').expo.android;

assert.match(tag ?? '', stableTag, 'Release tag must use vMAJOR.MINOR.PATCH');
assert.equal(tag, `v${version}`, 'The tag must match the root package version');
assert.equal(lock.version, version, 'The package lock must match the root package version');
assert.equal(lock.packages[''].version, version, 'The root lockfile entry must match the package version');
assert.ok(Number.isInteger(versionCode) && versionCode >= 1 && versionCode <= 2_100_000_000, 'Invalid Android versionCode');
assert.equal(git('cat-file', '-t', `refs/tags/${tag}`), 'tag', 'Release tags must be annotated');
assert.equal(git('rev-parse', `${tag}^{commit}`), git('rev-parse', 'HEAD'), 'Release tag must match the checked-out commit');
git('merge-base', '--is-ancestor', 'HEAD', 'origin/master');

const stableTags = git('tag', '--sort=-version:refname').split('\n').filter((value) => stableTag.test(value));
assert.equal(stableTags[0], tag, 'Release versions must increase');
if (stableTags.length > 1) {
  const previousCode = JSON.parse(git('show', `${stableTags[1]}:app.json`)).expo.android.versionCode;
  assert.ok(Number.isInteger(previousCode) && versionCode > previousCode, 'Android versionCode must increase');
}

console.log(`Validated release ${tag} with Android versionCode ${versionCode}.`);
