// The SVGs are vector page renders of /resume.pdf. Keep its link rectangles
// in page points (measured from the top left) so they scale with the paper.
const pageWidth = 595.2756;
const pageHeight = 841.8898;
const pages = [
  {
    description: 'Mohamed Charfi, Forward Deployed Engineer. Contact details and professional experience.',
    links: [
      ['Email Mohamed', '#contact', 167, 108, 129.44, 12],
      ['Call Mohamed', 'tel:+41788184050', 316.44, 108, 82.08, 12],
      ['Mohamed’s website', '#intro', 48, 126, 93.67, 12],
      ['LinkedIn profile', 'https://www.linkedin.com/in/mohamedcharfi/', 161.67, 126, 146.07, 12],
      ['GitHub profile', 'https://github.com/charfimohamed', 327.74, 126, 127.28, 12],
      ['MAYA Private Capital Investments', 'https://maya-pci.com/', 48, 256.2, 166.75, 13.8],
    ],
  },
  {
    description: 'Education, academic projects, community, technical skills and languages.',
    links: [
      [
        'Swiss public transport journey planner',
        'https://github.com/charfimohamed/Robust_Journey_Planner',
        48,
        403.4,
        212.17,
        15,
      ],
      [
        'Road segmentation from satellite imagery',
        'https://github.com/charfimohamed/road_segmentation_project',
        48,
        462.8,
        232.97,
        15,
      ],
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
    [48.0, 68.37, 276.52, 37.16, "Mohamed Charfi"],
    [48.0, 94.2, 236.79, 19.67, "Forward Deployed Engineer"],
    [48.0, 118.11, 99.0, 10.71, "Lausanne, Switzerland"],
    [167.0, 118.11, 129.44, 10.71, "mohamedcharfi@icloud.com"],
    [316.44, 118.11, 82.08, 10.71, "+41 78 818 40 50"],
    [48.0, 136.11, 93.67, 10.71, "mohamedcharfi.com"],
    [161.67, 136.11, 146.07, 10.71, "linkedin.com/in/mohamedcharfi"],
    [327.74, 136.11, 127.28, 10.71, "github.com/charfimohamed"],
    [48.0, 164.42, 477.59, 12.35, "At MAYA, I built both the investor platform and the data room from scratch. I also created the"],
    [48.0, 180.42, 499.04, 12.35, "public website and developed tools the investment team uses to track opportunities and prepare"],
    [48.0, 196.42, 266.99, 12.35, "reports. I hold a master’s in Data Science from EPFL."],
    [48.0, 228.15, 161.13, 15.08, "Professional experience"],
    [48.0, 251.13, 161.81, 13.44, "Forward Deployed Engineer"],
    [463.98, 250.81, 83.29, 10.6, "Sep 2025 - Present"],
    [48.0, 267.12, 280.7, 11.8, "MAYA Private Capital Investments · Geneva, Switzerland"],
    [48.0, 281.12, 132.05, 11.69, "Selected projects at MAYA"],
    [60.0, 299.12, 459.63, 12.02, "Built MAYA’s investor platform from scratch so investors can review their portfolios and read"],
    [60.0, 315.32, 199.09, 12.02, "investment reports on the web and iOS."],
    [60.0, 335.52, 475.74, 12.02, "Built the investment data room from scratch, including a document viewer and controls for who"],
    [60.0, 351.72, 100.95, 12.02, "can access each file."],
    [60.0, 371.92, 480.37, 12.02, "Created MAYA’s public website, including the news, careers and contact pages. Built publishing"],
    [60.0, 388.12, 267.18, 12.02, "tools so colleagues could update the site themselves."],
    [60.0, 408.32, 481.16, 12.02, "Developed CRM features for tracking investment opportunities and follow-up tasks. Contributed"],
    [60.0, 424.52, 297.91, 12.02, "to notifications and reporting tools for the investment team."],
    [60.0, 444.72, 465.6, 12.02, "Developed tools for an AI assistant as part of my master’s thesis at MAYA. They let colleagues"],
    [60.0, 460.92, 481.1, 12.02, "query company data, generate reports and documents from templates, and draft related emails."],
    [48.0, 491.13, 225.04, 13.44, "Data Analyst / Software Engineer Intern"],
    [453.73, 490.81, 93.55, 10.6, "Feb 2025 - Aug 2025"],
    [48.0, 507.12, 252.84, 11.8, "Philip Morris International · Neuchâtel, Switzerland"],
    [60.0, 525.12, 480.25, 12.02, "Built a production planning platform from the SQL database through the backend and frontend."],
    [60.0, 541.32, 359.87, 12.02, "It managed operator schedules, leave and production-line assignments."],
    [60.0, 561.52, 436.5, 12.02, "Added operational reporting and touchscreen views of assignments and training plans."],
    [48.0, 591.73, 110.84, 13.44, "Junior Data Analyst"],
    [459.43, 591.41, 87.84, 10.6, "Jul 2024 - Feb 2025"],
    [48.0, 607.72, 284.69, 11.8, "DNEXT Intelligence SA · Morges, Switzerland · Part-time"],
    [60.0, 625.72, 469.17, 12.02, "Worked on US crop forecasts using futures prices and state-level production costs. Combined"],
    [60.0, 641.92, 381.51, 12.02, "forecasts from multiple firms to predict figures in the USDA’s WASDE report."],
    [60.0, 662.12, 297.5, 12.02, "Collected new datasets using Beautiful Soup and Selenium."],
    [48.0, 692.33, 278.57, 13.44, "Teaching Assistant, Introduction to Programming"],
    [455.11, 692.01, 92.17, 10.6, "Sep 2023 - Feb 2024"],
    [48.0, 708.32, 146.94, 11.8, "EPFL · Lausanne, Switzerland"],
    [60.0, 726.32, 481.67, 12.02, "Helped students practice object-oriented programming in Java and graded projects and exams."],
    [48.0, 756.53, 153.43, 13.44, "Full-stack Developer Intern"],
    [460.57, 756.21, 86.71, 10.6, "Jun 2023 - Jul 2023"],
    [48.0, 772.52, 101.2, 11.8, "ST2i · Tunis, Tunisia"],
    [48.0, 812.99, 70.18, 9.84, "Mohamed Charfi"],
    [529.01, 812.99, 18.27, 9.84, "1 / 2"],
  ],
  [
    [48.0, 55.16, 116.97, 16.39, "Mohamed Charfi"],
    [409.15, 54.11, 138.13, 11.47, "Forward Deployed Engineer"],
    [48.0, 103.15, 67.12, 15.08, "Education"],
    [48.0, 126.13, 138.62, 13.44, "Master's in Data Science"],
    [455.11, 125.81, 92.17, 10.6, "Sep 2023 - Feb 2026"],
    [48.0, 142.12, 366.12, 11.8, "École polytechnique fédérale de Lausanne (EPFL) · Lausanne, Switzerland"],
    [48.0, 160.12, 469.99, 12.02, "Selected coursework included machine learning, natural language processing and distributed"],
    [48.0, 176.32, 42.37, 12.02, "systems."],
    [48.0, 205.53, 215.82, 13.44, "Bachelor's in Communication Systems"],
    [466.46, 205.21, 80.81, 10.6, "Awarded Jul 2023"],
    [48.0, 221.52, 366.12, 11.8, "École polytechnique fédérale de Lausanne (EPFL) · Lausanne, Switzerland"],
    [48.0, 239.52, 389.29, 12.02, "Exchange at the Technical University of Denmark (DTU), Aug 2022 - Jun 2023."],
    [48.0, 273.75, 182.84, 15.08, "Selected academic projects"],
    [48.0, 296.73, 242.56, 13.11, "Learning by arguing with a language model"],
    [470.72, 296.71, 76.55, 10.6, "Started Sep 2024"],
    [48.0, 314.72, 440.26, 12.02, "Developed a debate chatbot interface for research on learning through argument. Used"],
    [48.0, 330.92, 411.22, 12.02, "retrieval-augmented generation and prompt engineering to ground its responses."],
    [48.0, 356.13, 179.38, 13.11, "EPFL course question answering"],
    [456.24, 356.11, 91.03, 10.6, "Feb 2024 - Jun 2024"],
    [48.0, 374.12, 475.78, 12.02, "Collected EPFL course materials and fine-tuned Mistral 7B for exam questions using supervised"],
    [48.0, 390.32, 249.01, 12.02, "fine-tuning, preference optimization and retrieval."],
    [48.0, 415.53, 212.17, 13.11, "Swiss public transport journey planner"],
    [456.24, 415.51, 91.03, 10.6, "Feb 2024 - Jun 2024"],
    [48.0, 433.52, 496.62, 12.02, "Used Spark and Spark Streaming to process historical SBB/CFF data. The planner suggested routes"],
    [48.0, 449.72, 357.0, 12.02, "and estimated the probability of making connections given past delays."],
    [48.0, 474.93, 232.97, 13.11, "Road segmentation from satellite imagery"],
    [456.7, 474.91, 90.58, 10.6, "Sep 2023 - Jan 2024"],
    [48.0, 492.92, 467.57, 12.02, "Helped collect and preprocess more than 5,000 satellite images. Led experiments comparing"],
    [48.0, 509.12, 418.54, 12.02, "neural network architectures, including a model reproduced from a research paper."],
    [48.0, 546.35, 77.85, 15.08, "Community"],
    [48.0, 569.33, 132.38, 13.44, "Content Team Member"],
    [464.99, 569.01, 82.29, 10.6, "Oct 2024 - Present"],
    [48.0, 585.32, 394.24, 11.8, "AMLD Africa (Applied Machine Learning Days in Africa) · Lausanne, Switzerland"],
    [48.0, 619.35, 100.15, 15.08, "Technical skills"],
    [48.0, 642.32, 68.39, 11.69, "Programming"],
    [183.0, 643.32, 304.06, 12.02, "Python, SQL, Java, JavaScript, Scala, C, C#, R, HTML and CSS"],
    [48.0, 662.32, 63.14, 11.69, "Data and ML"],
    [183.0, 663.32, 360.38, 12.02, "pandas, NumPy, PyTorch, scikit-learn, MATLAB, Spark, Weights & Biases"],
    [48.0, 682.32, 94.63, 11.69, "Development tools"],
    [183.0, 683.32, 129.95, 12.02, "Git, GitHub, Docker, Unity"],
    [48.0, 716.35, 72.75, 15.08, "Languages"],
    [48.0, 740.32, 256.21, 12.02, "French (C2), Arabic (C2), English (C1), German (A2)"],
    [48.0, 812.99, 70.18, 9.84, "Mohamed Charfi"],
    [529.01, 812.99, 18.27, 9.84, "2 / 2"],
  ]
];
