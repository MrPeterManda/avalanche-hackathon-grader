'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSource } = require('./load');

const src = loadSource();

const LAYBY = `pragma solidity ^0.8.20;
contract LayBy { address public owner; struct Agreement { address buyer; uint256 price; uint256 paid; bool cancelled; }
 mapping(uint256 => Agreement) public agreements; uint256 public nextId;
 constructor() { owner = msg.sender; }
 function create(address buyer, uint256 price) external returns (uint256 id) { require(msg.sender == owner, "not owner"); id = nextId++; agreements[id] = Agreement(buyer, price, 0, false); }
 function pay(uint256 id, uint256 amount) external { Agreement storage a = agreements[id]; require(!a.cancelled, "cancelled"); require(a.paid + amount <= a.price, "too much"); a.paid += amount; }
 function balance(uint256 id) external view returns (uint256) { Agreement storage a = agreements[id]; return a.price - a.paid; }
 function cancel(uint256 id) external { Agreement storage a = agreements[id]; require(msg.sender == owner || msg.sender == a.buyer, "no"); a.cancelled = true; } }`;

const STOKVEL = `pragma solidity ^0.8.20;
contract Stokvel { mapping(address => bool) public isMember; mapping(address => uint256) public contributed; address[] public members; uint256 public pot; uint256 public approvals; uint256 public threshold;
 event Joined(address who); event Paid(address to, uint256 amount);
 modifier onlyMember() { if (!isMember[msg.sender]) revert("member only"); _; }
 function join() external { isMember[msg.sender] = true; members.push(msg.sender); emit Joined(msg.sender); }
 function contribute() external payable onlyMember { contributed[msg.sender] += msg.value; pot += msg.value; }
 function approve() external onlyMember { approvals += 1; }
 function payout(address payable to) external onlyMember { if (approvals < threshold) revert("not approved"); uint256 amount = pot; pot = 0; approvals = 0; to.transfer(amount); emit Paid(to, amount); } }`;

test('renaming identifiers and adding comments does not hide copied code', () => {
  const renamed =
    LAYBY.replace(/agreements/g, 'deals')
      .replace(/\bbuyer\b/g, 'customer')
      .replace(/LayBy/g, 'Instalments') + '\n// our own work';
  assert.equal(src.sketchSimilarity_(src.makeSketch_(LAYBY), src.makeSketch_(renamed)), 1);
});

test('unrelated contracts are not similar', () => {
  assert.ok(src.sketchSimilarity_(src.makeSketch_(LAYBY), src.makeSketch_(STOKVEL)) < 0.1);
});

test('two teams that both kept the starter contract are not flagged as copying each other', () => {
  assert.deepEqual([...src.makeSketch_(src.STARTER_SOURCE)], []);
  assert.equal(src.ownCodeShare_(src.STARTER_SOURCE), 0);
  // A few generic sequences (a constructor setting the owner) also occur in the starter.
  assert.ok(src.ownCodeShare_(LAYBY) >= 90);
});

test('originality falls from 10 to 0 between the two similarity thresholds', () => {
  assert.equal(src.originalityScore_(0.25), 10);
  assert.equal(src.originalityScore_(0.425), 5);
  assert.equal(src.originalityScore_(0.6), 0);
});

test('a web address inside a string does not swallow the code after it', () => {
  const line = 'string url = "https://example.org"; require(msg.sender == owner);';
  assert.ok(src.hasAccessControl_(line));
  assert.match(src.cleanSource_(line), /require\(msg\.sender == owner\)/);
});

test('only the newest sketch of each team is compared, so replaced code stops counting', () => {
  const rows = [
    [new Date('2026-11-28T10:00:00Z'), 'Beta', 'b/old', '1 2 3'],
    [new Date('2026-11-28T12:00:00Z'), 'beta', 'b/new', '7 8 9'],
    [new Date('2026-11-28T11:00:00Z'), 'Alpha', 'a/one', '4 5 6'],
  ];
  const latest = src.latestSketches_(rows);
  assert.deepEqual(
    [...latest].map((e) => [e.key, [...e.sketch]]),
    [
      ['beta', [7, 8, 9]],
      ['alpha', [4, 5, 6]],
    ]
  );
});

test("a newer submission with no code of its own clears the team's earlier sketch", () => {
  const rows = [
    [new Date('2026-11-28T10:00:00Z'), 'Beta', 'b/repo', '1 2 3'],
    [new Date('2026-11-28T12:00:00Z'), 'Beta', 'b/repo', ''],
  ];
  assert.deepEqual([...src.latestSketches_(rows)[0].sketch], []);
});
