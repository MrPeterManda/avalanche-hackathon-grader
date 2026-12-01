/**
 * Event configuration: the one file to change for a new event.
 *
 * Everything here is plain data. Secrets (the GitHub token and the Anthropic
 * key) are never written in code; they live in Script Properties, see
 * README.md.
 */

var EVENT = {
  name: 'Team1 x OKX Mini Hackathon',
  location: 'Johannesburg',
  // Named in every form's privacy notice (POPIA section 18): who collects the
  // answers, a contact for questions, and how long the answers are kept.
  // setup() refuses to run while either still reads 'to be set'.
  organisers: "Team1 South Africa, WeThinkCode_ and Africa's Blockchain Club",
  privacyContact: 'to be set',
  retentionDays: 90,
  // South African time. Submissions stamped after the cut-off never count.
  startIso: '2026-11-28T09:00:00+02:00',
  cutoffIso: '2026-11-28T15:20:00+02:00',
  tracks: ['Lay-by Smart', 'TaxiLedger', 'ShopCredit', 'Stokvel Vault', 'TabProof'],
  // The minimum workflow each track must show; quoted to the AI briefing.
  trackDemo: {
    'Lay-by Smart':
      'Create a lay-by agreement; record customer instalments; track the outstanding balance; handle cancellations or refunds.',
    TaxiLedger: 'Register a taxi operator; record member contributions; issue verifiable payment records.',
    ShopCredit:
      'Create an IOU; record the customer acknowledgement; accept partial repayments; close the account once fully settled.',
    'Stokvel Vault':
      'Register group members; track individual contributions; implement agreed payout rules; release funds only when the required approval conditions are met.',
    TabProof:
      'Open a bonded tab for a trader; accept signed payment vouchers created off-chain; pay a supplier when a voucher is redeemed; punish a trader who signs two different vouchers with the same number; return the unspent bond when the tab closes.',
  },
};

var FUJI = {
  rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
  chainId: 43113,
  maxTransactionsChecked: 10,
  attempts: 3,
};

var GITHUB = {
  apiBase: 'https://api.github.com',
  maxSourceFiles: 20,
  maxSourceBytes: 200000,
  maxCommitsRead: 100,
  // A README must be longer than this to count; it filters out empty stubs, not
  // the longer templates some tools generate.
  minReadmeBytes: 200,
};

var SIMILARITY = {
  kgram: 9,
  sketchSize: 256,
  fullCreditAtOrBelow: 0.25,
  zeroCreditAtOrAbove: 0.6,
  flagAtOrAbove: 0.5,
};

var BRIEFING = {
  url: 'https://api.anthropic.com/v1/messages',
  apiVersion: '2026-10-21',
  model: 'claude-opus-5-5',
  fallbackBeta: 'server-side-fallback-2026-07-01',
  maxTokens: 4000,
  effort: 'low',
  // A cost ceiling per team. When the source is longer, the model is told so
  // and the briefing says it covers part of the code.
  maxSourceChars: 120000,
};

// Apps Script stops a run at six minutes. Long jobs stop starting new work
// after this, leaving room for one slow team to finish, and say what is left.
var TIME_BUDGET_MS = 150000;
// Writes take a moment; a long wait means something is stuck, and the trigger
// is better failing visibly than holding the queue.
var LOCK_WAIT_MS = 60000;

var TAB = {
  auto: 'Auto',
  judges: 'Judges',
  leaderboard: 'Leaderboard',
  fingerprints: 'Fingerprints',
  links: 'Links',
  briefing: 'Briefing',
  payout: 'Prize payout',
  builderHub: 'Builder Hub sign-ups',
};

// Team submission form questions. The titles are also the keys used to read
// a response, so change them here only.
var Q = {
  team: 'Team name',
  track: 'Track',
  members: 'Team members',
  repo: 'Public GitHub repository link',
  contract: 'Fuji contract address',
  txs: 'Transaction hashes',
  why: 'Why does this need a blockchain?',
  demo: 'Demo link (optional)',
};

// Judges form questions and the most each one can score.
var J = {
  judge: 'Judge name',
  team: 'Team',
  demo: 'Live demo of the track workflow (0 to 20)',
  useful: 'Practical usefulness and clarity of the problem (0 to 20)',
  technical: 'Access controls and code quality shown (0 to 5)',
  potential: 'Differentiation and potential to develop further (0 to 5)',
  comments: 'Comments (optional)',
};

var NO_TEAMS = 'No teams have submitted yet';

var AUTO_HEADERS = [
  'Timestamp',
  'Team',
  'Track',
  'Members',
  'Repository',
  'Contract address',
  'Deployment (10)',
  'Transactions (10)',
  'Why blockchain (5)',
  'README (5)',
  'Tests (5)',
  'Access control (5)',
  'Originality (10)',
  'Automatic total (50)',
  'Highest similarity',
  'Flags',
  'Notes',
  'Why blockchain answer',
  'Demo link',
];

// Column positions in AUTO_HEADERS, so rows are never read by magic number.
var AUTO_COL = {
  when: 0,
  team: 1,
  track: 2,
  repo: 4,
  contract: 5,
  deployment: 6,
  total: 13,
  flags: 15,
};

var JUDGE_HEADERS = [
  'Timestamp',
  'Judge',
  'Team',
  'Live demo (20)',
  'Usefulness (20)',
  'Technical (5)',
  'Potential (5)',
  'Judge total (50)',
  'Comments',
];

var JUDGE_COL = { judge: 1, team: 2, total: 7 };

var LEADER_HEADERS = [
  'Rank',
  'Team',
  'Track',
  'Automatic (50)',
  'Judge average (50)',
  'Judges',
  'Total (100)',
  'Eligible for prizes',
  'Flags',
];

// Columns formatted as plain text in each tab (zero-based), see addTab_.
var TEXT_COLUMNS = {
  Auto: [1, 2, 3, 4, 5],
  Judges: [1, 2],
  Leaderboard: [1, 2],
  Fingerprints: [1, 2, 3],
  Briefing: [1, 2, 3],
};

var FINGERPRINT_HEADERS = ['Timestamp', 'Team', 'Repository', 'Sketch'];

var BRIEFING_HEADERS = [
  'Timestamp',
  'Team',
  'Track',
  'Repository',
  'AI briefing for judges (advisory; no points; read the lowest row for each team)',
];
