export const LEVEL = ['', 'New to AI', 'Tried a few things', 'Building already'];

export const PAST = [
  ['Build a multimodal AI app: text, image and voice', '2026-12-26'],
  ['Beyond vibe coding', '2026-12-13'],
  ['LinkedIn Optimization Workshop', '2026-10-29'],
  ['Build your first AI agent', '2026-10-04'],
  ['Beyond ChatGPT', '2026-09-03'],
  ['Build with Claude', '2026-08-16'],
  ['Beyond Prompting: LOOP Engineering', '2026-07-26'],
  ['How to communicate with intelligence', '2026-07-05'],
  ['Build your first app with AI', '2026-06-14'],
  ['Open discussion', '2026-05-24'],
];

export const CRIT = [
  ['aud', 'Fits the audience', 3],
  ['next', 'Builds on past sessions', 2],
  ['hands', 'Everyone makes something', 3],
  ['light', 'Works on weak Wi-Fi and free accounts', 2],
  ['local', 'Solves a Karachi problem', 2],
  ['votes', 'Votes', 2],
];

export const NEEDS = [
  ['screen', 'Projector or screen'],
  ['power', 'Power and Wi-Fi'],
  ['step', 'Lift or step-free entry'],
  ['free', 'Free of charge'],
];

// r = [builds on past, hands-on, light setup, local use]; split = watch/build/talk %
export const TOPICS = [
  {
    id: 'whatsapp',
    t: 'Build a WhatsApp assistant for a small shop',
    d: 'Leave with a bot that answers price, timing and order questions from a shop’s own list, and hands over to a person when unsure.',
    why: 'Comes from the ideas wall: a bot that answers shop orders at night. A concrete use for the agents of session 7.',
    l: 2,
    r: [5, 5, 2, 5],
    split: [20, 55, 25],
    must: [
      'Has run a chat or WhatsApp bot that real customers used',
      'Can explain WhatsApp Business rules, message costs and opt-in',
      'Can show how the bot hands over to a human',
    ],
    good: [
      'Has worked with a Karachi shop or home business',
      'Has handled Roman Urdu messages',
    ],
    ask: [
      'What did customers ask that the bot got wrong?',
      'What does it cost to run for a month?',
    ],
  },
  {
    id: 'quiz',
    t: 'Turn your lecture slides into a quiz',
    d: 'Leave with a study tool that reads your own notes, asks questions and points to the slide each answer came from.',
    why: 'Comes from the ideas wall, and suits the students in the room before exams.',
    l: 1,
    r: [4, 5, 4, 4],
    split: [20, 55, 25],
    must: [
      'Has built something that answers from a person’s own documents',
      'Can show how to check an answer against its source',
      'Can explain it without jargon to a first-timer',
    ],
    good: [
      'Teaches, tutors or is a current student',
      'Has tested it on scanned or Urdu notes',
    ],
    ask: [
      'Show us a question it got wrong. Why did that happen?',
      'What works on a phone with no laptop?',
    ],
  },
  {
    id: 'ship',
    t: 'Ship it: put your app in front of five real users',
    d: 'Bring an unfinished app from an earlier session. Leave with it online and tested by five people in the room.',
    why: 'The direct next step after sessions 8 and 9: finishing instead of starting again.',
    l: 2,
    r: [5, 5, 2, 3],
    split: [15, 60, 25],
    must: [
      'Has launched a product that people outside their circle use',
      'Can deploy a beginner’s app live and recover when it breaks',
      'Can explain keys, passwords and user data safely',
    ],
    good: [
      'Has run user tests',
      'Can bring one or two helpers for stuck laptops',
    ],
    ask: [
      'What broke in the first week after launch?',
      'Which free hosting would you use, and what are its limits?',
    ],
  },
  {
    id: 'urdu',
    t: 'Make AI work in Urdu and Roman Urdu',
    d: 'Compare tools on the same Urdu voice notes and messages, then build a small helper for someone who doesn’t type English.',
    why: 'Extends session 9’s voice work to people the room knows at home.',
    l: 1,
    r: [5, 4, 3, 5],
    split: [25, 45, 30],
    must: [
      'Has built or evaluated something using Urdu speech or text',
      'Can demonstrate failures with accents and mixed language',
      'Speaks Urdu comfortably in front of a room',
    ],
    good: [
      'Has a background in language, linguistics or accessibility',
      'Knows open Urdu datasets',
    ],
    ask: [
      'Which tool handles a Karachi voice note best, and how did you test?',
      'Whose voice did you use, and did they agree?',
    ],
  },
  {
    id: 'evals',
    t: 'Is your AI app any good? Test it',
    d: 'Write twenty test cases for an AI feature, score it, change one thing and see whether it improved.',
    why: 'Deepens “Beyond vibe coding”: building something that holds up.',
    l: 3,
    r: [5, 4, 3, 2],
    split: [25, 50, 25],
    must: [
      'Has tested an AI feature with a repeatable set of cases',
      'Can show a result that got worse after a change',
      'Can teach scoring without heavy maths',
    ],
    good: [
      'Has worked in QA, data or research',
      'Can share an example set',
    ],
    ask: [
      'How do you decide a wrong answer is serious?',
      'What do you do when the grader is also an AI?',
    ],
  },
  {
    id: 'noinc',
    t: 'Hand one boring task to AI, without code',
    d: 'Map a weekly chore such as invoices, emails or reports, and automate the safest part of it.',
    why: 'Welcomes professionals from other fields and needs no programming.',
    l: 1,
    r: [3, 5, 3, 4],
    split: [20, 55, 25],
    must: [
      'Has automated a real task at work and kept using it',
      'Can show the time it takes before and after',
      'Knows which data should not go into such a tool',
    ],
    good: [
      'Comes from accounts, HR, teaching or operations',
      'Knows more than one tool',
    ],
    ask: [
      'What happens when the automation fails quietly?',
      'Can people follow along on free accounts?',
    ],
  },
  {
    id: 'data',
    t: 'Ask your spreadsheet a question',
    d: 'Use AI to clean a messy sheet, find a pattern and check the answer by hand.',
    why: 'Practises pattern-finding, one of the three things every session should serve.',
    l: 1,
    r: [3, 5, 4, 4],
    split: [20, 55, 25],
    must: [
      'Works with real data regularly',
      'Can catch a wrong AI calculation live',
      'Can supply a practice file with no private data in it',
    ],
    good: [
      'Uses Karachi data such as prices, weather or traffic',
      'Can explain charts plainly',
    ],
    ask: [
      'When would you not trust the answer?',
      'What practice file would you bring?',
    ],
  },
  {
    id: 'bus',
    t: 'Plan the cheapest bus route across Karachi',
    d: 'Small teams collect route facts, build a simple planner and test it against people who ride every day.',
    why: 'Comes from the ideas wall. The room itself holds much of the missing data.',
    l: 2,
    r: [4, 4, 2, 5],
    split: [15, 60, 25],
    must: [
      'Has built with maps, routes or location data',
      'Can prepare a small checked set of routes beforehand',
      'Can show where the AI invents a stop or a fare',
    ],
    good: [
      'Rides or studies Karachi public transport',
      'Has worked on civic or open data',
    ],
    ask: [
      'Where does your route data come from, and how old is it?',
      'What can a team finish in an hour?',
    ],
  },
  {
    id: 'safe',
    t: 'Spot the fake: scams, deepfakes and safe AI use',
    d: 'Test yourself on real and fake examples, then write a one-page safety guide for your family.',
    why: 'Useful to anyone, with or without a laptop. A new subject for the baithak.',
    l: 1,
    r: [2, 3, 5, 5],
    split: [30, 35, 35],
    must: [
      'Works in security, fact-checking or fraud, or has researched it',
      'Can show examples without teaching people to run scams',
      'Gives advice that works for parents as well as developers',
    ],
    good: [
      'Knows how to report cybercrime in Pakistan',
      'Has trained non-technical groups',
    ],
    ask: [
      'What should someone do in the first ten minutes after a scam?',
      'Do you have permission to show each example?',
    ],
  },
  {
    id: 'local',
    t: 'Run an AI model on your own laptop',
    d: 'Install a small model, use it with the Wi-Fi off, and compare it with an online one.',
    why: 'Answers questions of privacy, cost and patchy internet.',
    l: 3,
    r: [4, 5, 2, 3],
    split: [20, 55, 25],
    must: [
      'Uses local models regularly',
      'Knows what runs on an ordinary student laptop',
      'Can bring the model files on USB drives',
    ],
    good: [
      'Can compare speed and quality honestly',
      'Can explain model licences',
    ],
    ask: [
      'What is the weakest laptop this works on?',
      'What will people without one do?',
    ],
  },
  {
    id: 'founders',
    t: 'Founders teardown: pitch it, test it, fix it',
    d: 'Three founders show an AI product. The room uses it, says what is unclear, and helps fix one thing.',
    why: 'A trial run of the Founders Meetup listed as starting soon.',
    l: 2,
    r: [3, 3, 4, 4],
    split: [30, 40, 30],
    must: [
      'Has built a product with paying or regular users',
      'Gives direct feedback without humiliating anyone',
      'Declares any investment or sales interest in the presenters',
    ],
    good: [
      'Has closed or changed a failed product',
      'Can chair a room to time',
    ],
    ask: [
      'What feedback changed your own product?',
      'Are you selling anything to this audience?',
    ],
  },
  {
    id: 'walk',
    t: 'AI Walk: talk it through on foot',
    d: 'Pairs walk with a question card, swap partners, and finish by sharing one idea worth building.',
    why: 'The AI Walk is on the site as coming soon. It serves the health pillar.',
    l: 1,
    r: [3, 2, 5, 3],
    split: [15, 55, 30],
    walk: 1,
    must: [
      'Can host conversation without slides or a mic',
      'Will walk the route beforehand and check access and safety',
      'Can include quieter people and slower walkers',
    ],
    good: [
      'Has led walks, scouts or community groups',
      'Has first-aid training',
    ],
    ask: [
      'What is the plan for heat, rain or someone who can’t walk far?',
      'Which three questions would you start with?',
    ],
  },
];

export const BASICS = [
  'Can show something they made, live',
  'Can teach a mixed room, with help for beginners',
  'Will tell what went wrong as well as what worked',
  'No sales pitch, and no promises of jobs or income',
  'Is free on the date and agrees to speak unpaid',
];

const S = 'https://ai-baithak.com/sessions/';

export const VENUES = [
  { id: 'workmore', n: 'WorkMore, The Pavilion', a: 'Shahra-e-Faisal', k: 'Coworking', last: '2026-12-26', h: 'Session 9', x: 'Second floor with a lift, according to the session page.', step: 'y', free: 'y', u: S + 'session-9' },
  { id: 'colabs', n: 'Colabs', a: 'DHA Phase 5', k: 'Coworking', last: '2026-12-13', h: 'Sessions 5, 7 and 8', x: 'The most-used host so far.', free: 'y', u: 'https://ai-baithak.com/partners' },
  { id: 'uok', n: 'University of Karachi, with ACS UoK', a: 'University Road', k: 'University', last: '2026-09-03', h: 'Session 6', x: 'The baithak filled a lecture hall here. Ask ACS UoK about campus entry for outside guests.', free: 'y', u: 'https://ai-baithak.com/about' },
  { id: 'szabist', n: 'SZABIST, Seminar Hall 99', a: 'Clifton', k: 'University', last: '2026-10-29', h: 'LinkedIn workshop', x: 'Hosted the October workshop.', free: 'y', u: S + 'linkedin-optimization-workshop' },
  { id: 'kitab', low: 1, n: 'Kitab Ghar', a: 'PECHS', k: 'Library', last: '2026-06-14', h: 'Session 2', x: 'Nearly closed in May 2026, and was discussing 11 more months at its site. Confirm it is open and where.', free: 'y', u: 'https://tribune.com.pk/story/2606203/citizens-step-in-to-save-karachis-kitab-ghar' },
  { id: 'skil', n: 'Skil Training Center', a: 'Nazimabad', k: 'Training centre', last: '2026-07-05', h: 'Session 3', x: 'The only past host in Nazimabad.', free: 'y', u: S + '3-how-to-communicate-with-intelligence' },
  { id: 'ilc', n: 'Islamic Learning Center', a: 'Area not listed', k: 'Training centre', last: '2026-07-26', h: 'Session 4', x: 'The room split into small groups here, so ask for the same layout.', free: 'y', u: S + '4-beyond-prompting-loop-engineering' },
  { id: 'queeta', low: 1, n: 'Queeta Hotel', a: 'Area not listed', k: 'Café or hotel', last: '2026-05-24', h: 'Session 1', x: 'Hosted the first baithak, with five people. Check whether a larger group fits.', free: 'y', u: 'https://ai-baithak.com/about' },
  { id: 'skillv', n: 'Skill Valley', a: 'Area not listed', k: 'Partner', x: 'Listed as a venue partner, with no session credited to it yet.', u: 'https://ai-baithak.com/partners' },
  { id: 'tlc', n: 'The Learning Circle', a: 'Area not listed', k: 'Partner', x: 'Listed as a venue partner, with no session credited to it yet.', u: 'https://ai-baithak.com/partners' },
  { id: 'tdf', n: 'Dawood Foundation Business Hub', a: 'Area not listed', k: 'Auditorium', cap: 100, screen: 'y', free: 'n', x: 'Seats 100, with multimedia, sound and Wi-Fi. It is a rental space, so ask whether they would lend it.', u: 'https://dawoodfoundation.org/rental_spaces' },
  { id: 'nic', n: 'National Incubation Center, NED University', a: 'University Road', k: 'Incubator', x: 'A TEDx listing names a training room here. Outside bookings are not confirmed.', u: 'https://www.ted.com/tedx/events/55843' },
  { id: 'iba', n: 'IBA Main Campus', a: 'University Road', k: 'University', x: 'A Google developer student group has run a hackathon here. A student society is the likely way in.', u: 'https://gdg.community.dev/events/details/google-gdg-on-campus-institute-of-business-administration-karachi-pakistan-presents-hackfest-x-datathon-1/cohost-gdg-on-campus-dha-suffa-university-karachi-pakistan' },
  { id: 'do', n: 'DigitalOcean Karachi office', a: 'Area not listed', k: 'Company office', x: 'Listed as host of GDG Kolachi’s Blaze 5.0 in July 2026, so it has opened its doors to a tech community.', u: 'https://gdg.community.dev/events/details/google-gdg-kolachi-presents-blaze-50/' },
  { id: 't2f', n: 'T2F, The Second Floor', a: 'Korangi', k: 'Arts space', x: 'Left its DHA Phase 2 home in June 2026 for a larger site with two auditoria planned. Reopening is not confirmed.', u: 'https://tribune.com.pk/story/2614532/karachis-t2f-unveils-plans-for-larger-home-operations-to-resume-in-august' },
  { id: 'frere', n: 'Frere Hall gardens', a: 'Civil Lines', k: 'Outdoors', out: 1, x: 'A public garden to consider for an AI Walk. Check permission, shade, toilets and opening hours.', u: 'https://en.wikipedia.org/wiki/Frere_Hall' },
];

export const STATUS = ['Not asked', 'Asked', 'Offered', 'Declined'];

export const DEF = {
  aud: 0,
  seats: 40,
  needs: ['screen', 'power', 'free'],
  date: '2027-01-17',
  time: '14:00',
  len: 150,
  w: {},
};

export const COLS = ['plan', 'topics', 'venues', 'speakers', 'rsvps', 'archive', 'activity'];
