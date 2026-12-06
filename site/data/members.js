// Six invented members, each the card's record (SPEC.md B3), and the two lists a member would see: a leaderboard and a
// short chat. Their badges are the ones their profiles earn (profiles.js), best first. Data only; no task changes this
// file.

export const members = [
  {
    name: 'ada', hansian: '0003', image: '/hansians/previews/0003-50bc662af2b3.webp', level: 3,
    residency: 'permanent', status: 'founder', testNetwork: false,
    badges: [
      { id: 'society-top-3', tier: 3 }, { id: 'top-marks', tier: 3 }, { id: 'builder', tier: 2 },
      { id: 'factory-top-3', tier: 1 }, { id: 'bug-hunter', tier: 1 }, { id: 'on-a-roll', tier: 1 },
      { id: 'all-rounder', tier: 0 }, { id: 'pioneer', tier: 0 }, { id: 'first-bug', tier: 0 },
      { id: 'first-task', tier: 0 },
    ],
  },
  {
    name: 'kenji_m', hansian: '0001', image: '/hansians/previews/0001-483112d39e25.webp', level: 3,
    residency: 'temp', status: 'resident', testNetwork: false,
    badges: [
      { id: 'hub-voice', tier: 2 }, { id: 'bug-hunter', tier: 2 }, { id: 'guardian', tier: 1 },
      { id: 'on-a-roll', tier: 1 }, { id: 'pioneer', tier: 0 }, { id: 'first-bug', tier: 0 },
      { id: 'first-task', tier: 0 },
    ],
  },
  {
    name: 'mira', hansian: '0089', image: '/hansians/previews/0089-246a4990ae93.webp', level: 1,
    residency: 'visitor', status: 'visitor', testNetwork: false,
    badges: [{ id: 'first-task', tier: 0 }],
  },
  {
    name: 'otto99', hansian: null, image: null, level: 0,
    residency: 'visitor', status: 'visitor', testNetwork: true,
    badges: [],
  },
  {
    name: 'a_very_long_name_020', hansian: '0420', image: null, level: 2,
    residency: 'permanent', status: 'citizen', testNetwork: false,
    badges: [
      { id: 'factory-top-3', tier: 3 }, { id: 'hub-voice', tier: 3 }, { id: 'top-marks', tier: 3 },
      { id: 'guardian', tier: 3 }, { id: 'bug-hunter', tier: 3 }, { id: 'builder', tier: 3 },
      { id: 'on-a-roll', tier: 3 }, { id: 'society-top-3', tier: 1 }, { id: 'all-rounder', tier: 0 },
      { id: 'pioneer', tier: 0 }, { id: 'first-bug', tier: 0 }, { id: 'first-task', tier: 0 },
    ],
  },
  {
    name: 'zed', hansian: null, image: null, level: 2,
    residency: 'permanent', status: 'resident', testNetwork: false,
    badges: [
      { id: 'on-a-roll', tier: 2 }, { id: 'builder', tier: 1 }, { id: 'pioneer', tier: 0 },
      { id: 'first-task', tier: 0 },
    ],
  },
];

export const board = [
  { rank: 1, name: 'ada', total: '412,800 UBAI' },
  { rank: 2, name: 'a_very_long_name_020', total: '288,150 UBAI' },
  { rank: 3, name: 'kenji_m', total: '201,400 UBAI' },
  { rank: 4, name: 'zed', total: '96,020 UBAI' },
  { rank: 5, name: 'mira', total: '12,500 UBAI' },
  { rank: 6, name: 'otto99', total: '1,000 UBAI' },
];

// ghost_7 is a name the page holds no member for: it gets no card and no profile.
export const chat = [
  { name: 'kenji_m', text: 'Morning all. Two bugs found before breakfast.' },
  { name: 'otto99', text: 'Hello! Just got here.' },
  { name: 'ada', text: 'Welcome, otto99. Press anyone to see their full profile.' },
  { name: 'ghost_7', text: 'Is the Factory leaderboard live yet?' },
  { name: 'a_very_long_name_020', text: 'Twelve badges and counting.' },
  { name: 'mira', text: 'First task done. That felt good.' },
  { name: 'zed', text: 'Thirty four days in a row now.' },
];
