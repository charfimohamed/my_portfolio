// The SVGs are vector page renders of /resume.pdf. Keep its link rectangles
// in page points (measured from the top left) so they scale with the paper.
const pageWidth = 595.2756;
const pageHeight = 841.8898;
const pages = [
  {
    description: 'Mohamed Charfi, Forward Deployed Engineer. Contact details, experience and personal projects.',
    links: [
      ["Email Mohamed", "#contact", 167.0, 108.2, 129.44, 12.8],
      ["Call Mohamed", "tel:+41788184050", 316.44, 108.2, 82.08, 12.8],
      ["Mohamed’s website", "#intro", 48, 126.2, 93.67, 12.8],
      ["LinkedIn profile", "https://www.linkedin.com/in/mohamedcharfi/", 161.67, 126.2, 146.07, 12.8],
      ["GitHub profile", "https://github.com/charfimohamed", 327.74, 126.2, 127.28, 12.8],
      ["MAYA Private Capital Investments", "https://maya-pci.com/", 48, 256.2, 166.75, 13.8],
      ["Aura Home", "#projects/aura", 48, 661, 63.18, 15],
      ["Aura Bot", "#projects/bot", 48, 721, 48.59, 15],
    ],
  },
  {
    description: 'Education, EPFL projects, community, technical skills and languages.',
    links: [
      ["ArgueMate", "#projects/debate", 48, 274, 62.9, 15],
      ["Swiss public transport journey planner", "https://github.com/charfimohamed/Robust_Journey_Planner", 48, 338, 212.17, 15],
      ["Road segmentation from satellite imagery", "https://github.com/charfimohamed/road_segmentation_project", 48, 402, 232.97, 15],
      ["Cellulo Pong", "https://github.com/charfimohamed/Cellulo_pong_rehabilitation_game", 48, 466, 71.4, 15],
    ],
  },
];

const symbols = {
  previous: '<path d="m6 15 6-6 6 6"/>',
  next: '<path d="m6 9 6 6 6-6"/>',
  less: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/>',
  more: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  page: '<rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
  width: '<path d="M3 4v16M21 4v16M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3"/>',
  download: '<path d="M12 2v13m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
};
const icon = (key) => `<svg viewBox="0 0 24 24" aria-hidden="true">${symbols[key]}</svg>`;
const button = (key, label) =>
  `<button type="button" class="pv-${key}" aria-label="${label}" title="${label}">${icon(key)}</button>`;

function paper({ description, links }, index) {
  const annotations = links.map(([label, url, x, y, w, h]) => {
    const target = url.startsWith('https:') ? 'target="_blank" rel="noopener"' : '';
    return `<a href="${url}" ${target} aria-label="${label}" title="${label}"
      style="left:${(100 * x) / pageWidth}%;top:${(100 * y) / pageHeight}%;width:${(100 * w) / pageWidth}%;height:${(100 * h) / pageHeight}%"></a>`;
  });
  return `<div class="pv-paper">
    <img src="/rooms/studio/resume-${index + 1}.svg" draggable="false" alt="Page ${index + 1}. ${description}">
    <svg class="pv-text" role="group" viewBox="0 0 ${pageWidth} ${pageHeight}">
      ${textLayers[index]
        .map(
          ([x, y, width, size, text]) =>
            `<text x="${x}" y="${y}" textLength="${width}" lengthAdjust="spacingAndGlyphs" font-size="${size}">${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</text>`,
        )
        .join('')}
    </svg>
    ${annotations.join('')}
  </div>`;
}

export function mountPreview(host) {
  host.innerHTML = `<div class="pv-reader">
    <div class="pv-tools" role="group" aria-label="Document controls">
      <div>
        ${button('previous', 'Previous page')}${button('next', 'Next page')}
        <span class="pv-count" aria-live="polite" aria-atomic="true"><span>Page </span><b>1</b> of ${pages.length}</span>
      </div>
      <div>
        ${button('less', 'Zoom out')}<button type="button" class="pv-scale" title="Actual size (0)" aria-label="Actual size"></button>${button('more', 'Zoom in')}
        ${button('page', 'Fit page')}
      </div>
      <a href="/resume.pdf" download="Mohamed-Charfi-Resume.pdf" aria-label="Download PDF" title="Download PDF">
        ${icon('download')}<span>Download</span>
      </a>
    </div>
    <div class="pv-document" role="region" aria-label="Résumé pages" aria-keyshortcuts="ArrowLeft ArrowRight Home End + - 0" tabindex="0">
      ${pages.map(paper).join('')}
    </div>
  </div>`;

  const get = (name) => host.querySelector('.pv-' + name);
  const view = get('document');
  const sheets = [...view.children];
  const fit = get('page');
  const previous = get('previous');
  const next = get('next');
  const magnification = get('scale');
  const naturalWidth = (pageWidth * 96) / 72;
  const naturalHeight = (pageHeight * 96) / 72;
  let mode = 'width';
  let scale = 1;
  let current = 0;

  function updatePage() {
    if (!view.clientHeight) return;
    const allVisible = view.scrollHeight <= view.clientHeight;
    const middle = view.scrollTop + view.clientHeight / 2;
    const index = allVisible
      ? 0
      : Math.max(
          0,
          sheets.findLastIndex((sheet) => sheet.offsetTop <= middle),
        );
    if (current !== index) get('count b').textContent = index + 1;
    current = index;
    previous.disabled = current === 0;
    next.disabled = allVisible || current === sheets.length - 1;
  }

  function jump(index) {
    if (!sheets[index]) return;
    view.scrollTop = sheets[index].offsetTop - sheets[0].offsetTop;
    updatePage();
  }

  // Keep the point between the fingers fixed on the same sheet, including
  // when the paper switches from centred to horizontally scrollable.
  function resize(target, point) {
    if (!view.clientWidth || !view.clientHeight) return;
    const inset = parseFloat(getComputedStyle(view).paddingLeft);
    const width = (view.clientWidth - 2 * inset) / naturalWidth;
    const height = (view.clientHeight - 2 * inset) / naturalHeight;
    const bounds = view.getBoundingClientRect();
    const x = point ? point.clientX - bounds.left : view.clientWidth / 2;
    const y = point ? point.clientY - bounds.top : inset;
    const sheet = (point && sheets.findLast((s) => s.offsetTop <= view.scrollTop + y)) || sheets[current];
    const rx = (view.scrollLeft + x - sheet.offsetLeft) / sheet.offsetWidth;
    const ry = (view.scrollTop + y - sheet.offsetTop) / sheet.offsetHeight;
    const fitChanged = target !== mode && typeof target === 'string';
    mode = target;
    scale =
      target === 'width'
        ? width
        : target === 'page'
          ? Math.min(width, height)
          : Math.min(4, Math.max(0.125, target));
    view.style.setProperty('--pv-width', naturalWidth * scale + 'px');
    view.scrollLeft = sheet.offsetLeft + rx * sheet.offsetWidth - x;
    view.scrollTop = sheet.offsetTop + (fitChanged ? 0 : ry * sheet.offsetHeight) - y;
    const label = Math.round(scale * 100) + '%';
    if (magnification.textContent !== label) {
      magnification.textContent = label;
      magnification.setAttribute('aria-label', 'Zoom ' + label + '. Reset to actual size');
    }
    get('less').disabled = scale <= 0.125;
    get('more').disabled = scale >= 4;
    const title = mode === 'page' ? 'Fit width' : 'Fit page';
    if (fit.title !== title) {
      fit.title = title;
      fit.setAttribute('aria-label', title);
      fit.innerHTML = icon(mode === 'page' ? 'width' : 'page');
    }
    updatePage();
  }

  function turnPage(direction) {
    jump(current + direction);
    view.focus({ preventScroll: true });
  }
  previous.onclick = () => turnPage(-1);
  next.onclick = () => turnPage(1);
  get('less').onclick = () => resize(scale / 1.25);
  get('more').onclick = () => resize(scale * 1.25);
  magnification.onclick = () => resize(1);
  fit.onclick = () => resize(mode === 'page' ? 'width' : 'page');
  view.onscroll = updatePage;

  // Chrome sends a ctrl-wheel gesture for a trackpad pinch. Leave ordinary
  // two-finger scrolling and browser keyboard zoom alone.
  view.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      resize(scale * Math.exp(-event.deltaY * 0.01), event);
    },
    { passive: false },
  );

  let pinch;
  function distance(a, b) {
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  view.addEventListener(
    'touchstart',
    ({ touches }) => {
      pinch = touches.length === 2 ? scale / Math.max(1, distance(touches[0], touches[1])) : null;
    },
    { passive: true },
  );
  view.addEventListener(
    'touchmove',
    (e) => {
      if (!pinch || e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      const [a, b] = e.touches;
      resize(pinch * distance(a, b), {
        clientX: (a.clientX + b.clientX) / 2,
        clientY: (a.clientY + b.clientY) / 2,
      });
    },
    { passive: false },
  );

  host.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    switch (event.key) {
      case '+':
      case '=':
        get('more').click();
        break;
      case '-':
        get('less').click();
        break;
      case '0':
        resize(1);
        break;
      case 'ArrowLeft':
        if (event.shiftKey) view.scrollLeft -= 48;
        else jump(current - 1);
        break;
      case 'ArrowRight':
        if (event.shiftKey) view.scrollLeft += 48;
        else jump(current + 1);
        break;
      case 'Home':
        view.scrollTop = 0;
        break;
      case 'End':
        view.scrollTop = view.scrollHeight;
        break;
      case 'ArrowUp':
        view.scrollTop -= 42;
        break;
      case 'ArrowDown':
        view.scrollTop += 42;
        break;
      case ' ':
      case 'Spacebar':
        if (event.target.closest('a, button')) return;
        view.scrollTop += (event.shiftKey ? -1 : 1) * view.clientHeight * 0.9;
        break;
      case 'PageUp':
      case 'PageDown':
        view.scrollTop += (event.key === 'PageUp' ? -1 : 1) * view.clientHeight * 0.9;
        break;
      default:
        return;
    }
    event.preventDefault();
  });
  new ResizeObserver(() => resize(mode)).observe(view);
  requestAnimationFrame(() => {
    if (host.closest('[data-window]:not(.mx-back):not([hidden])')) {
      view.classList.add('pv-initial');
      view.focus({ preventScroll: true });
      view.addEventListener('blur', () => view.classList.remove('pv-initial'), { once: true });
    }
  });
}

// Pages of selectable lines for the outlined SVGs. When replacing the PDF,
// export the new lines with pdftotext -bbox-layout (baseline = yMin + .74h,
// type size = .8h) and update link rectangles from the PDF annotations.
// Each row is [left, baseline, width, type size, text] in page points.
// prettier-ignore
const textLayers = [
  [
    [48, 68, 276.52, 37.16, "Mohamed Charfi"],
    [48, 94, 236.79, 19.67, "Forward Deployed Engineer"],
    [48, 118, 99.0, 10.71, "Lausanne, Switzerland"],
    [167.0, 118, 129.44, 10.71, "mohamedcharfi@icloud.com"],
    [316.44, 118, 82.08, 10.71, "+41 78 818 40 50"],
    [48, 136, 93.67, 10.71, "mohamedcharfi.com"],
    [161.67, 136, 146.07, 10.71, "linkedin.com/in/mohamedcharfi"],
    [327.74, 136, 127.28, 10.71, "github.com/charfimohamed"],
    [48, 164.3, 464.41, 12.35, "I’m an engineer in Lausanne with a master’s in Data Science from EPFL. I like starting with a"],
    [48, 180.3, 472.14, 12.35, "question from everyday life. If my bus is three minutes late, will I still catch my train? At EPFL,"],
    [48, 196.3, 286.65, 12.35, "my team used Swiss transit data to estimate those odds."],
    [48, 228, 161.13, 15.08, "Professional experience"],
    [48, 251, 161.81, 13.44, "Forward Deployed Engineer"],
    [463.98, 250.7, 83.29, 10.6, "Sep 2025 - Present"],
    [48, 267, 166.75, 11.8, "MAYA Private Capital Investments"],
    [214.75, 267, 113.95, 11.8, "  ·  Geneva, Switzerland"],
    [60, 285.0, 419.63, 12.02, "Build software for the investment team and work directly with the people who use it."],
    [48, 316, 225.04, 13.44, "Data Analyst / Software Engineer Intern"],
    [453.73, 315.7, 93.55, 10.6, "Feb 2025 - Aug 2025"],
    [48, 332, 252.84, 11.8, "Philip Morris International  ·  Neuchâtel, Switzerland"],
    [60, 350.0, 480.25, 12.02, "Built a production planning platform from the SQL database through the backend and frontend."],
    [60, 366.2, 359.86, 12.02, "It managed operator schedules, leave and production-line assignments."],
    [60, 386.4, 436.5, 12.02, "Added operational reporting and touchscreen views of assignments and training plans."],
    [48, 417, 110.84, 13.44, "Junior Data Analyst"],
    [459.43, 416.7, 87.84, 10.6, "Jul 2024 - Feb 2025"],
    [48, 433, 284.69, 11.8, "DNEXT Intelligence SA  ·  Morges, Switzerland  ·  Part-time"],
    [60, 451.0, 469.17, 12.02, "Worked on US crop forecasts using futures prices and state-level production costs. Combined"],
    [60, 467.2, 381.51, 12.02, "forecasts from multiple firms to predict figures in the USDA’s WASDE report."],
    [60, 487.4, 297.5, 12.02, "Collected new datasets using Beautiful Soup and Selenium."],
    [48, 518, 278.57, 13.44, "Teaching Assistant, Introduction to Programming"],
    [455.11, 517.7, 92.17, 10.6, "Sep 2023 - Feb 2024"],
    [48, 534, 146.94, 11.8, "EPFL  ·  Lausanne, Switzerland"],
    [60, 552.0, 481.67, 12.02, "Helped students practice object-oriented programming in Java and graded projects and exams."],
    [48, 583, 153.43, 13.44, "Full-stack Developer Intern"],
    [460.57, 582.7, 86.71, 10.6, "Jun 2023 - Jul 2023"],
    [48, 599, 101.2, 11.8, "ST2i  ·  Tunis, Tunisia"],
    [60, 617.0, 323.45, 12.02, "Worked on both the frontend and backend of a web application."],
    [48, 650, 115.82, 15.08, "Personal projects"],
    [48, 673, 63.18, 13.12, "Aura Home"],
    [467.22, 673, 80.05, 10.6, "Home automation"],
    [48, 691.0, 479.74, 12.02, "Built a 3D model of my apartment for a wall tablet and an iOS app. Tapping a lamp in the model"],
    [48, 707.2, 295.22, 12.02, "switches on the real light through a server I set up at home."],
    [48, 733, 48.59, 13.12, "Aura Bot"],
    [495.04, 733, 52.23, 10.6, "Automation"],
    [48, 751.0, 477.53, 12.02, "Built an assistant that runs scheduled tasks on my server. One agent checks resale listings for an"],
    [48, 767.2, 362.0, 12.02, "Echo Dot every day and only sends me a message when it finds a match."],
    [48, 812.89, 70.18, 9.84, "Mohamed Charfi"],
    [529.01, 812.89, 18.27, 9.84, "1 / 2"],
  ],
  [
    [48, 55, 116.97, 16.39, "Mohamed Charfi"],
    [409.15, 54, 138.13, 11.48, "Forward Deployed Engineer"],
    [48, 103, 67.12, 15.08, "Education"],
    [48, 126, 138.62, 13.44, "Master's in Data Science"],
    [455.11, 125.7, 92.17, 10.6, "Sep 2023 - Feb 2026"],
    [48, 142, 366.12, 11.8, "École polytechnique fédérale de Lausanne (EPFL)  ·  Lausanne, Switzerland"],
    [48, 160.0, 402.54, 12.02, "Studied machine learning, natural language processing and distributed systems."],
    [48, 191, 215.82, 13.44, "Bachelor's in Communication Systems"],
    [466.46, 190.7, 80.81, 10.6, "Awarded Jul 2023"],
    [48, 207, 366.12, 11.8, "École polytechnique fédérale de Lausanne (EPFL)  ·  Lausanne, Switzerland"],
    [48, 225.0, 389.29, 12.02, "Exchange at the Technical University of Denmark (DTU), Aug 2022 - Jun 2023."],
    [48, 262, 168.0, 15.08, "Selected projects at EPFL"],
    [48, 286, 62.9, 13.12, "ArgueMate"],
    [470.72, 286, 76.55, 10.6, "Started Sep 2024"],
    [48, 304.0, 441.96, 12.02, "Developed a chatbot interface to study how students revise their answers after a debate."],
    [48, 320.2, 439.97, 12.02, "Used retrieval-augmented generation and prompt engineering to ground its responses."],
    [48, 350, 212.17, 13.12, "Swiss public transport journey planner"],
    [456.24, 350, 91.03, 10.6, "Feb 2024 - Jun 2024"],
    [48, 368.0, 496.62, 12.02, "Used Spark and Spark Streaming to process historical SBB/CFF data. The planner suggested routes"],
    [48, 384.2, 357.0, 12.02, "and estimated the probability of making connections given past delays."],
    [48, 414, 232.97, 13.12, "Road segmentation from satellite imagery"],
    [456.7, 414, 90.58, 10.6, "Sep 2023 - Jan 2024"],
    [48, 432.0, 467.57, 12.02, "Helped collect and preprocess more than 5,000 satellite images. Led experiments comparing"],
    [48, 448.2, 418.54, 12.02, "neural network architectures, including a model reproduced from a research paper."],
    [48, 478, 71.4, 13.12, "Cellulo Pong"],
    [524.77, 478, 22.5, 10.6, "2022"],
    [48, 496.0, 445.42, 12.02, "Worked with classmates to turn a rehabilitation exercise into a table tennis game in Unity."],
    [48, 512.2, 382.41, 12.02, "Each player slides a small robot across a table to control a paddle on screen."],
    [48, 550, 77.85, 15.08, "Community"],
    [48, 573, 132.38, 13.44, "Content Team Member"],
    [464.99, 572.7, 82.29, 10.6, "Oct 2024 - Present"],
    [48, 589, 394.24, 11.8, "AMLD Africa (Applied Machine Learning Days in Africa)  ·  Lausanne, Switzerland"],
    [48, 626, 100.15, 15.08, "Technical skills"],
    [48, 649, 68.39, 11.7, "Programming"],
    [183, 650, 304.06, 12.02, "Python, SQL, Java, JavaScript, Scala, C, C#, R, HTML and CSS"],
    [48, 669, 63.14, 11.7, "Data and ML"],
    [183, 670, 360.38, 12.02, "pandas, NumPy, PyTorch, scikit-learn, MATLAB, Spark, Weights & Biases"],
    [48, 689, 94.63, 11.7, "Development tools"],
    [183, 690, 129.95, 12.02, "Git, GitHub, Docker, Unity"],
    [48, 728, 72.75, 15.08, "Languages"],
    [48, 752.0, 256.21, 12.02, "French (C2), Arabic (C2), English (C1), German (A2)"],
    [48, 812.89, 70.18, 9.84, "Mohamed Charfi"],
    [529.01, 812.89, 18.27, 9.84, "2 / 2"],
  ],
];
