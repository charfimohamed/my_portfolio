// Public information from Mohamed's résumé. Covers are editorial illustrations,
// not product screenshots. Keep project IDs stable for incoming links.
export const roomNames = ['education', 'experience', 'projects'];
export const collections = {
  education: [
    {
      title: 'Data Science',
      when: '2023–26',
      company: 'MSc · EPFL, Lausanne',
      note: 'For my thesis at MAYA, I built tools that turn questions about company data into reports.',
      link: ['Thesis project', '#projects/reporting'],
    },
    {
      title: 'Communication Systems',
      when: '2023',
      company: 'BSc · EPFL, Lausanne',
      note: 'I studied how computers send and receive information, from individual signals to entire networks.',
    },
    {
      title: 'Exchange in Denmark',
      when: '2022–23',
      company: 'Technical University of Denmark',
      note: 'I spent a year studying computer science at DTU during my bachelor’s at EPFL.',
      link: ['Battleship project', '#projects/ships'],
    },
  ],
  experience: [
    {
      title: 'MAYA',
      when: '2025–now',
      company: 'Forward Deployed Engineer · Geneva',
      note: 'I built the investor platform and data room for MAYA Private Capital Investments.',
      link: ['Investor platform', '#projects/investor-platform'],
    },
    {
      title: 'Philip Morris International',
      when: '2025',
      company: 'Data Analyst / Software Engineer Intern · Neuchâtel',
      note: 'I built a shift planner that put line assignments and training schedules on factory touchscreens.',
    },
    {
      title: 'DNEXT Intelligence',
      when: '2024–25',
      company: 'Junior Data Analyst · Morges',
      note: 'I combined crop forecasts, futures prices and production costs to predict figures in US agriculture reports.',
    },
    {
      title: 'EPFL',
      when: '2023–24',
      company: 'Teaching Assistant · Lausanne',
      note: 'I taught Java in introductory programming sessions and graded projects and exams.',
    },
    {
      title: 'ST2i',
      when: '2023',
      company: 'Full-stack developer intern · Tunis',
      note: 'In Tunis, I worked on both the interface and the server behind a web app.',
    },
  ],
  projects: [
    {
      id: 'journey-planner',
      title: 'Swiss journey planner',
      company: 'EPFL · 2024',
      note: 'I used Swiss timetables and past delays to estimate the odds of catching a connection.',
      link: ['GitHub', 'https://github.com/charfimohamed/Robust_Journey_Planner'],
      site: ['Watch demo', 'https://www.youtube.com/watch?v=Mg1aony7VM0&t=122s'],
    },
    {
      id: 'investor-platform',
      title: 'Investor platform',
      company: 'MAYA · Web & iOS',
      note: 'Investors can check their holdings and read reports on the web or on an iPhone.',
    },
    {
      id: 'data-room',
      title: 'Data room',
      company: 'MAYA',
      note: 'Teams can share documents, choose who can open each file and read it in the browser.',
    },
    {
      id: 'road-mapping',
      title: 'Satellite road mapping',
      company: 'EPFL · 2023–24',
      note: 'I compared three neural networks to see which traced roads most accurately in satellite images.',
      link: ['GitHub', 'https://github.com/charfimohamed/road_segmentation_project'],
    },
    {
      id: 'website',
      title: 'MAYA website',
      company: 'MAYA',
      note: 'My colleagues use the site I built to publish news and job openings.',
      link: ['Visit site', 'https://maya-pci.com/'],
    },
    {
      id: 'crm',
      title: 'Deal tracking',
      company: 'MAYA · CRM',
      note: 'I added features for tracking investment opportunities, assigning follow-ups and sending reminders.',
    },
    {
      id: 'reporting',
      title: 'AI reporting tools',
      company: 'MAYA · Master’s thesis',
      note: 'My colleagues can ask questions about company data and turn the answers into draft reports.',
    },
  ],
};
