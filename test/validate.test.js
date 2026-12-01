'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSource } = require('./load');

const src = loadSource();

test('a repository link is read only from github.com, whatever form it is typed in', () => {
  assert.deepEqual({ ...src.parseRepo_('https://github.com/Foo-1/bar.baz.git') }, { owner: 'Foo-1', repo: 'bar.baz' });
  assert.deepEqual({ ...src.parseRepo_('github.com/a/b/tree/main') }, { owner: 'a', repo: 'b' });
  assert.deepEqual({ ...src.parseRepo_('git@github.com:team/vault') }, { owner: 'team', repo: 'vault' });
  assert.equal(src.parseRepo_('https://gitlab.com/a/b'), null);
  assert.equal(src.parseRepo_('https://evil.example/github.com/a/b'), null);
  assert.equal(src.parseRepo_('https://notgithub.com/a/b'), null);
});

test('owner and repository names that GitHub would refuse never reach a request', () => {
  assert.equal(src.parseRepo_('https://github.com/-bad/repo'), null);
  assert.equal(src.parseRepo_('https://github.com/a/..'), null);
  assert.equal(src.parseRepo_('https://github.com/a%2F..%2Fusers/repo'), null);
  assert.equal(src.parseRepo_('https://github.com/' + 'a'.repeat(40) + '/repo'), null);
});

test('transaction hashes are found anywhere in the text, once each, and partial hashes are ignored', () => {
  const h = '0x' + 'ab'.repeat(32);
  assert.deepEqual([...src.parseTxHashes_(h + '\n' + h.toUpperCase().replace('0X', '0x') + ' 0x1234')], [h]);
  assert.deepEqual([...src.parseTxHashes_(h + 'ff')], []);
});

test('a contract address must be exactly one address', () => {
  assert.equal(
    src.normaliseAddress_(' 0xAbC0000000000000000000000000000000000001 '),
    '0xabc0000000000000000000000000000000000001'
  );
  assert.equal(src.normaliseAddress_('0xabc'), '');
  assert.equal(src.normaliseAddress_('0x' + '1'.repeat(40) + ' 0x' + '2'.repeat(40)), '');
});

test('form text is never written to a cell as a formula', () => {
  assert.equal(src.safeCell_('=IMPORTXML("https://x")'), '\'=IMPORTXML("https://x")');
  assert.equal(src.safeCell_('+1'), "'+1");
  assert.equal(src.safeCell_('@team'), "'@team");
  assert.equal(src.safeCell_('Team Alpha'), 'Team Alpha');
});

test('a submission one second after the cut-off is late; an unreadable time is not', () => {
  const cutoff = '2026-11-28T15:20:00+02:00';
  assert.equal(src.isLate_(new Date('2026-11-28T15:20:01+02:00'), cutoff), true);
  assert.equal(src.isLate_(new Date('2026-11-28T15:20:00+02:00'), cutoff), false);
  assert.equal(src.isLate_('not a date', cutoff), false);
});

test('every form ends with a privacy notice naming who collects, why and for how long', () => {
  const notice = src.privacyNotice_('pay the prize to the right wallet');
  assert.match(notice, /collect these answers to pay the prize to the right wallet/);
  assert.match(notice, new RegExp('deleted ' + src.EVENT.retentionDays + ' days after the event'));
  assert.ok(!/Anthropic/.test(notice));
});

test('when briefings are on, the team form says code and answers go to an AI service abroad', () => {
  const notice = src.privacyNotice_('score the hackathon', true);
  assert.match(notice, /sent to Anthropic, an AI service outside South Africa/);
});

test('setup and the follow-up forms refuse a placeholder or empty privacy contact', () => {
  assert.equal(src.isPrivacyConfigured_({ organisers: 'Team1 South Africa', privacyContact: 'to be set' }), false);
  assert.equal(src.isPrivacyConfigured_({ organisers: 'Team1 South Africa', privacyContact: '  ' }), false);
  assert.equal(
    src.isPrivacyConfigured_({ organisers: 'Team1 South Africa', privacyContact: 'privacy@example.com' }),
    true
  );
});
