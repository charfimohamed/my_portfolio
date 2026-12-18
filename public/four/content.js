import { collections } from '/scripts/room/works.js';

export const versions = {
  switch: {
    name: 'Behind the Button',
    rooms: ['The lab', 'Projects', 'Background', 'Contact'],
    action: 'Explore',
  },
  house: { name: 'Aura House', rooms: ['The lab', 'Projects', 'Résumé', 'Contact'], action: 'Enter the house' },
  paper: { name: 'One Page', rooms: ['The studio', 'Projects', 'Journey', 'Contact'], action: 'Open the map' },
  after: { name: 'After Hours', rooms: ['About me', 'Projects', 'Résumé', 'Contact'], action: 'Go to desk' },
};

const source = 'https://github.com/charfimohamed/';
const old = (id) => collections.projects.find((p) => p.id === id);
function entry(id, title, company, note, repo, url) {
  const item = { id, title, company, note };
  if (repo) item.link = ['GitHub', source + repo];
  if (url) item.site = [new URL(url).hostname === 'www.youtube.com' ? 'Watch demo' : 'Live demo', url];
  return item;
}
// Public projects are listed once, regardless of their presence in both the CV and GitHub.
export const shelves = {
  Personal: [
    entry(
      'aura',
      'Aura Home',
      'Smart home · 3D',
      'I built a 3D model of my apartment for a wall tablet and my iOS app. Tap a lamp in either one and the home server I set up switches it on.',
      null,
      'https://www.youtube.com/watch?v=J3q-MDLYxr0',
    ),
    entry(
      'bot',
      'Aura Bot',
      'Desktop & mobile',
      'An assistant I can use at my desk or on my phone. It brings conversations, voice calls and recurring tasks into one workspace.',
      null,
      'https://www.youtube.com/watch?v=l80bxRxM4zA',
    ),
    entry(
      'editor',
      'Inside an editor',
      'Interface study',
      'I rebuilt the little interactions in an editor, down to how undo behaves after you paste a group of spreadsheet cells.',
    ),
    entry(
      'films',
      'Frame by frame',
      'Motion & sound',
      'I studied the timing of individual cuts in product films, then experimented with editing my own sequences to music.',
    ),
    entry(
      'portfolio',
      'My portfolio',
      'JavaScript',
      'An earlier version of this website. It brings my public repositories into the project list automatically.',
      'my_portfolio/tree/a1fd83b7fc0f68bbab2fc199ad0e65ac744188e9',
    ),
  ],
  MAYA: ['investor-platform', 'data-room', 'website', 'crm', 'reporting'].map(old),
  Data: [
    old('journey-planner'),
    old('road-mapping'),
    entry(
      'movies',
      'IMDb ratings',
      'Data story',
      'Can the actors or budget predict a film’s rating? We brought together movie data to test those assumptions.',
      'IMDb_ratings_analysis',
      'https://charfimohamed.github.io/IMDb_ratings_analysis/',
    ),
    entry(
      'football',
      'Football in numbers',
      'Interactive charts',
      'Compare the players and teams in different leagues by pace, passing, defending and more.',
      'football_data_visualisation',
      'https://charfimohamed.github.io/football_data_visualisation/',
    ),
    entry(
      'mlops',
      'Cats & dogs',
      'Machine learning',
      'I used a simple image classifier to explore the rest of the process, from cloud training to a working API.',
      'mlops_project',
    ),
  ],
  Play: [
    entry(
      'robot',
      'Cellulo Pong',
      'Robotics · Unity',
      'Players control physical robots to play table tennis. Our game turns rehabilitation movements into a rally.',
      'Cellulo_pong_rehabilitation_game',
      'https://www.youtube.com/watch?v=PQ75hVtuj0o',
    ),
    entry(
      'music',
      'AudioAvenue',
      'Music · Databases',
      'A team project exploring how to organise tracks, artists and listening activity in a music player.',
      'AudioAvenue',
    ),
    entry(
      'tchu',
      'tCHu',
      'Java · Two players',
      'A railway board game for two players, set on a map of Switzerland.',
      'tchu_game',
      'https://www.youtube.com/watch?v=0Nb68S0yJuk',
    ),
    entry(
      'arcade',
      'Super Pac Man',
      'Java · Arcade',
      'An experiment in changing the rules of a familiar maze game.',
      'super_pac_man_game',
      'https://www.youtube.com/watch?v=doSPkqdf-5w',
    ),
    entry(
      'ships',
      'Battleship',
      'Java · DTU',
      'A team software project bringing a tabletop guessing game to a graphical interface, with sound and automated tests.',
    ),
  ],
  Research: [
    entry(
      'debate',
      'ArguMate',
      'Learning through debate',
      'Answer a question, debate your reasoning with a language model, then decide if you want to revise your answer.',
    ),
    entry(
      'course',
      'Mistral Mind',
      'EPFL · Language models',
      'We adapted a language model to answer exam questions using material from EPFL courses.',
      'education_related_chatbot',
    ),
    entry(
      'search',
      'Finding a document',
      'Information retrieval',
      'We compared keyword search and vector models. In our experiments, a classic ranking algorithm called BM25 came out ahead.',
    ),
    entry(
      'fingerprint',
      'Fingerprint verification',
      'Android · Java',
      'A mobile form and its companion database for biometric verification.',
      'biometric_fingerprint_verification_app',
      'https://www.youtube.com/watch?v=fYLwLMSjSjw',
    ),
    entry(
      'cipher',
      'Message encoding',
      'Java',
      'A Java library for exploring classic ways of encoding and decoding messages.',
      'encyption-decryption-project',
    ),
  ],
};
export const journey = {
  Experience: [
    collections.experience[0],
    {
      title: 'AMLD Africa',
      when: '2024–now',
      company: 'Content team · Lausanne',
      note: 'I’m part of the content team for Applied Machine Learning Days Africa.',
    },
    ...collections.experience.slice(1),
  ],
  Education: [collections.education[0], collections.education[2], collections.education[1]],
};

const tones = ['#c64f32', '#324e5c', '#ce905b', '#506349', '#654038', '#393963'];
// Small relief prints for the index. All drawn here except the seven existing local editions.
const art = {
  aura: '<path d="M20 72V39l30-23 30 23v33H60V48H40v24Z"/><circle cx="50" cy="35" r="5"/>',
  bot: '<rect x="18" y="29" width="65" height="44" rx="14"/><path d="M50 29V15m-7 0h14M34 43v13m32-13v13M42 61q8 6 16 0"/>',
  editor:
    '<path d="M15 16h70v62H15zM15 34h70M15 56h70M39 16v62M62 16v62"/><path fill="currentColor" d="M40 35h21v20H40z"/>',
  films:
    '<path d="M18 13h64v68H18zM18 24h64M18 70h64M40 32v30l24-15Z"/><path stroke-dasharray="7 6" stroke-width="4" d="M22 18h59M22 76h59"/>',
  portfolio:
    '<rect x="14" y="16" width="72" height="54" rx="3"/><path d="M14 28h72M35 80h30M50 70v10M47 40 35 49l12 9M55 40l12 9-12 9"/>',
  movies:
    '<circle cx="48" cy="45" r="32"/><path d="M48 77H90"/>' +
    [0, 1, 2, 3, 4]
      .map((i) => '<circle cx="48" cy="26" r="6" transform="rotate(' + i * 72 + ' 48 45)"/>')
      .join(''),
  football:
    '<circle cx="50" cy="47" r="35"/><path d="M50 27 69 40 61 61H39L31 40ZM50 27V12M69 40 84 35M61 61 70 75M39 61 30 75M31 40 16 35"/>',
  mlops:
    '<path d="M22 48V13l17 16q11-5 22 0l17-16v35a28 27 0 1 1-56 0Zm13-6v6m30-6v6M15 54l17 2M15 65l17-5m52-6-16 2m16 9-16-5M44 56h12l-6 6Z"/>',
  robot:
    '<circle cx="40" cy="36" r="22"/><circle cx="78" cy="33" r="7"/><path d="M25 51 51 18M53 53l21 21 7-7-23-22"/>',
  music:
    '<path d="M35 67V26l42-10v41M35 37l42-10"/><ellipse cx="25" cy="67" rx="10" ry="8"/><ellipse cx="67" cy="57" rx="10" ry="8"/>',
  tchu: '<rect x="24" y="12" width="52" height="51" rx="11"/><path d="M24 26h52M24 44h52M50 26v18M35 63 21 81m44-18 14 18M27 73h45M33 53h6m22 0h6"/>',
  arcade: '<path d="M13 25h72v47H13zM18 34h19v15h23V34h15M25 63h17m17-5h17"/><circle cx="32" cy="57" r="3"/>',
  ships: '<path d="m14 50 13 17h44l15-17H14Zm17 0V27h29v23m-17-23V13h8v14M11 76q9 7 18 0t18 0 18 0 18 0"/>',
  debate: '<path d="M12 15h56v35H37L19 61V50h-7zM68 32h20v34H77v13L60 66H38V50M23 30h32m-32 9h22"/>',
  course: '<path d="m9 33 41-17 41 17-41 18Zm14 6v20q26 18 54 0V39M87 35V71"/>',
  search: '<circle cx="41" cy="39" r="25"/><path d="m59 57 23 23M28 32h26M28 42h16"/>',
  fingerprint: [0, 1, 2, 3]
    .map(
      (i) =>
        '<path d="M' +
        (20 + i * 8) +
        ' 64v-20a' +
        (30 - i * 8) +
        ' ' +
        (30 - i * 8) +
        ' 0 0 1 ' +
        (60 - 16 * i) +
        ' 0q0 19 -9 30"/>',
    )
    .join(''),
  cipher: '<circle cx="32" cy="36" r="17"/><path d="m43 48 30 30 7-7-5-5 7-7-6-6-7 7-17-17M25 31h6"/>',
};
export function cover(item, i) {
  const shape = art[item.id];
  if (!shape) return '<img alt="" src="/images/editions/' + item.id + '.svg">';
  return (
    '<div class="print" style="--print:' +
    tones[i % tones.length] +
    '"><svg viewBox="0 0 100 94" aria-hidden="true" stroke-width="2.3">' +
    shape +
    '</svg></div>'
  );
}
