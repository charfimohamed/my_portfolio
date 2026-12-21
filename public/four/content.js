import { collections } from '/scripts/room/works.js';

export const versions = {
  switch: {
    name: 'Behind the Button',
    rooms: ['The lab', 'Projects', 'Background', 'Contact'],
    action: 'Explore',
  },
  house: {
    name: 'Aura House',
    rooms: ['The lab', 'Projects', 'Résumé', 'Contact'],
    action: 'Enter the house',
  },
  paper: {
    name: 'One Page',
    rooms: ['The studio', 'Projects', 'Journey', 'Contact'],
    action: 'Open the map',
  },
  after: { name: 'After Hours', rooms: ['About me', 'Projects', 'Résumé', 'Contact'], action: 'Go to desk' },
};

export const shelves = {
  Personal: [
    {
      id: 'aura',
      title: 'Aura Home',
      company: 'Smart home · 3D',
      note: 'I drew my apartment in 3D. Tap the donut lamp on the tablet and the real one lights up.',
      site: ['Watch demo', 'https://www.youtube.com/watch?v=-hBR72Wn830'],
    },
    {
      id: 'bot',
      title: 'Aura Bot',
      company: 'Desktop & mobile',
      note: 'I asked a bot to find a secondhand Echo Dot. On days when it finds nothing, it leaves me alone.',
      site: ['Watch demo', 'https://www.youtube.com/watch?v=PKd_hJWxLY0'],
    },
  ],
  MAYA: [
    {
      id: 'investor-platform',
      title: 'Investor platform',
      company: 'MAYA · Web & iOS',
      note: 'I built the web and iOS versions of MAYA’s investor platform, with a focus on making reports easy to read on either screen.',
    },
    {
      id: 'data-room',
      title: 'Investment data room',
      company: 'MAYA · Web',
      note: 'I built a data room where people can share investment documents and read them directly in the browser.',
    },
    {
      id: 'reporting',
      title: 'AI-assisted reporting',
      company: 'MAYA · EPFL thesis',
      note: 'For my master’s thesis at EPFL, I built tools to help the investment team draft reports with AI.',
    },
    {
      id: 'crm',
      title: 'Deal tracking',
      company: 'MAYA · CRM',
      note: 'I added features to MAYA’s CRM to help the team follow investment opportunities over time.',
    },
    {
      id: 'website',
      title: 'Company website',
      company: 'MAYA · Web',
      note: 'I built MAYA’s public website and gave the team a way to publish news and job openings themselves.',
    },
  ],
  EPFL: [
    {
      id: 'cipher',
      title: 'Message encoding',
      company: 'EPFL · 2020',
      note: 'One of my first Java projects. I wrote a small library that turns a message into a secret note and back again.',
      link: ['GitHub', 'https://github.com/charfimohamed/encyption-decryption-project'],
      site: ['Watch demo', 'https://www.youtube.com/watch?v=udfSBuRT4OY'],
    },
    {
      id: 'arcade',
      title: 'Super Pac-Man',
      company: 'EPFL · 2020',
      note: 'In my first semester, I built a maze game where water slows you down and a teleporter can get you out of trouble.',
      link: ['GitHub', 'https://github.com/charfimohamed/super_pac_man_game'],
      site: ['Watch demo', 'https://www.youtube.com/watch?v=dO_UntWPSyU'],
    },
    {
      id: 'tchu',
      title: 'tCHu',
      company: 'EPFL · 2021',
      note: 'Two players race to connect Swiss cities. Omar Mezghani and I made the game check your tickets as you lay the tracks.',
      link: ['GitHub', 'https://github.com/charfimohamed/tchu_game'],
      site: ['Watch demo', 'https://www.youtube.com/watch?v=sEMWe9gsCUY'],
    },
    {
      id: 'robot',
      title: 'Cellulo Pong',
      company: 'EPFL · 2022',
      note: 'We built a rehabilitation game that turns repeated arm movements into a rally. Slide a robot across the table to control your paddle.',
      link: ['GitHub', 'https://github.com/charfimohamed/Cellulo_pong_rehabilitation_game'],
      site: ['Watch demo', 'https://www.youtube.com/watch?v=pRrKReOD3E8'],
    },
    {
      id: 'road-mapping',
      title: 'Satellite road mapping',
      company: 'EPFL · 2023–24',
      note: 'We built a tool that traces roads in satellite images. We compared three neural networks to see which streets each one missed.',
      link: ['GitHub', 'https://github.com/charfimohamed/road_segmentation_project'],
      site: ['Watch demo', 'https://www.youtube.com/watch?v=HE1C2W2ogG0'],
    },
    {
      id: 'journey-planner',
      title: 'Swiss journey planner',
      company: 'EPFL · 2024',
      note: 'We built a journey planner for public transport around Lausanne. It uses past delays to estimate your chances of making each connection.',
      link: ['GitHub', 'https://github.com/charfimohamed/Robust_Journey_Planner'],
      site: ['Watch demo', 'https://www.youtube.com/watch?v=Xk0T6JlU9mc'],
    },
    {
      id: 'debate',
      title: 'ArgueMate',
      company: 'EPFL · 2024',
      note: 'I built a web app where students practise defending an opinion in a debate with AI. We studied how they responded when the AI looked for common ground or tried to change their minds.',
      site: ['Watch demo', 'https://www.youtube.com/watch?v=OQpko4leHF0'],
    },
  ],
  Internship: [
    {
      id: 'fingerprint',
      title: 'Fingerprint verification',
      company: 'Internship · 2023',
      note: 'I built my first Android app for an international bank’s aid programme in Africa. I used the BioMini SDK to connect a physical fingerprint reader so staff could spot duplicate registrations when applicants had no national ID card.',
      link: ['GitHub', 'https://github.com/charfimohamed/biometric_fingerprint_verification_app'],
      site: ['Watch demo', 'https://www.youtube.com/watch?v=kbAIByResoE'],
    },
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
