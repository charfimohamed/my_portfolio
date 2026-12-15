// Five small, self-contained ways to try the ideas. Answers, prompts, and
// concept groups are authored examples; there is no inference or external API.
export function mount({ panel, id, cue }) {
  const root = document.createElement('div');
  root.className = 'research-lab rl-' + id;
  panel.append(root);
  const $ = (sel) => root.querySelector(sel);
  const layout = (title, art, content) => {
    root.innerHTML =
      '<div class="rl-art" aria-hidden="true">' +
      art +
      '</div><div class="rl-content"><div class="rl-label">' +
      title +
      '</div>' +
      content +
      '</div>';
  };
  const heading = (text) => '<h3>' + text + '</h3>';
  const groups = (options) =>
    '<div class="rl-options">' +
    options.map((t, i) => '<button data-option="' + i + '">' + t + '</button>').join('') +
    '</div>';
  const svg = (body) => '<svg class="rl-drawing" viewBox="0 0 320 320">' + body + '</svg>';
  function action(sel, run) {
    $(sel).onclick = () => {
      cue();
      run();
    };
  }
  function choices(run) {
    root.querySelectorAll('[data-option]').forEach((button, i) => {
      button.onclick = () => {
        cue();
        run(i);
      };
    });
  }

  if (id === 'debate') {
    let first = null,
      last = null;
    const options = ['Less than 50%', 'Exactly 50%', 'More than 50%'];
    function render() {
      panel.scrollTop = 0;
      const chips = Array.from(
        { length: 5 },
        (_, i) => '<i>' + (i < 4 ? 'H' : last === null ? '?' : '½') + '</i>',
      ).join('');
      const reply = [
        'Tails might feel overdue. What would have to change in the coin for the odds to change?',
        'Imagine someone saw only the streak. How would you explain why it tells them nothing about the next toss?',
        'A streak can look like a pattern. If the coin is fair, what could carry over between throws?',
      ];
      const text =
        first === null ? 'A fair coin lands heads four times. What are the odds of heads next?' : reply[first];
      layout(
        'ArguMate &nbsp; / &nbsp; Scripted debate',
        '<div class="rl-coins">' + chips + '</div>',
        first === null
          ? heading('The fifth toss') + '<p>' + text + '</p>' + groups(options)
          : last === null
            ? heading('Your move') +
              '<p>' +
              text +
              '</p><small>Keep or change your answer</small>' +
              groups(options)
            : heading(last === 1 ? 'Exactly 50%' : 'Still 50%') +
              '<p>Independent tosses have no memory. Every sequence of four heads has two equally likely continuations.</p><small>First guess &nbsp; ' +
              options[first] +
              '<br>Final answer &nbsp; ' +
              options[last] +
              '</small><button class="rl-primary">Start again</button>',
      );
      if (last === null) {
        choices((i) => {
          if (first === null) first = i;
          else last = i;
          render();
        });
        if (first !== null) $('[data-option="' + first + '"]').setAttribute('aria-pressed', 'true');
      } else
        action('.rl-primary', () => {
          last = first = null;
          render();
        });
    }
    render();
    return;
  }

  if (id === 'course') {
    const questions = [
      [
        'Data science',
        'What is the median of these seven values?',
        [2, 4, 4, 6, 8, 9, 14],
        ['4', '6', '8'],
        1,
        'The sorted list has seven values. The fourth one divides the sample into two equal halves.',
      ],
      [
        'Signal processing',
        'How many complete cycles does this signal make?',
        null,
        ['1', '2', '3'],
        2,
        'One period is the distance between consecutive peaks. There are three whole periods in the plotted interval.',
      ],
      [
        'Algorithms',
        'Which curve grows fastest for large inputs?',
        null,
        ['Quadratic', 'Linear', 'Logarithmic'],
        0,
        'Squaring the input means that doubling it multiplies the result by four. The other curves grow more slowly.',
      ],
    ];
    const curve = (fn) =>
      Array.from(
        { length: 121 },
        (_, i) => (i ? 'L' : 'M') + (32 + i * 2.14) + ' ' + (269 - 228 * fn(i / 120)),
      ).join('');
    let q = 0;
    function draw() {
      panel.scrollTop = 0;
      const [topic, prompt, sample, options, correct, note] = questions[q];
      const lines =
        q === 1
          ? ['<path d="' + curve((t) => 0.5 + 0.38 * Math.sin(t * 6 * Math.PI)) + '"/>']
          : [
              '<path d="' + curve((t) => 0.43 * t) + '" opacity=".55"/>',
              '<path d="' + curve((t) => t * t) + '"/>',
              '<path d="' + curve((t) => Math.log(1 + 9 * t) / 10) + '" opacity=".4"/>',
            ];
      const chart = sample
        ? sample
            .map(
              (v, i) =>
                '<rect class="rl-bar" x="' +
                (31 + i * 38) +
                '" y="' +
                (269 - 15 * v) +
                '" width="28" height="' +
                15 * v +
                '" rx="5"/><text x="' +
                (45 + i * 38) +
                '" y="292" text-anchor="middle">' +
                v +
                '</text>',
            )
            .join('')
        : '<g fill="none" stroke="currentColor" stroke-width="4">' + lines.join('') + '</g>';
      layout(
        'Study set &nbsp; / &nbsp; ' + (q + 1) + ' of 3',
        svg('<path d="M32 38V269H290" fill="none" stroke="currentColor" opacity=".55"/>' + chart),
        heading(topic) +
          '<p>' +
          prompt +
          '</p>' +
          groups(options) +
          '<div class="rl-result" aria-live="polite"></div>',
      );
      choices((i) => {
        root.querySelectorAll('[data-option]').forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
        if (sample) root.querySelectorAll('.rl-bar')[3].style.fill = '#fca154';
        $('.rl-result').innerHTML =
          '<p><b>' +
          (i === correct ? 'Correct. ' : 'Answer — ' + options[correct] + '. ') +
          '</b>' +
          note +
          '</p><button class="rl-primary">' +
          (q === 2 ? 'Restart quiz' : 'Next question →') +
          '</button>';
        action('.rl-primary', () => {
          q = (q + 1) % 3;
          draw();
        });
        if (panel.scrollHeight > panel.clientHeight) panel.scrollTop = panel.scrollHeight;
      });
    }
    draw();
    return;
  }

  if (id === 'fingerprint') {
    // A walkthrough of the form states. Only fictional badges are offered.
    let step = 0,
      badge = 0;
    const samples = ['Visitor 01', 'Visitor 02'];
    const draw = () => {
      const icon = svg(
        '<rect x="39" y="76" width="242" height="168" rx="24" fill="currentColor" opacity=".13"/><circle cx="103" cy="138" r="24"/><path d="M64 196a39 30 0 0 1 78 0Z"/><path d="M170 124H252M170 145H226M170 197H246" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>' +
          (step === 2
            ? '<circle cx="248" cy="222" r="46" fill="#16413a"/><path d="m227 221 14 14 27-29" stroke="currentColor" stroke-width="9" fill="none"/>'
            : ''),
      );
      const text =
        step === 0
          ? heading('Choose a badge') +
            '<p>Select a fictional visitor to preview the Android form.</p>' +
            groups(samples)
          : step === 1
            ? heading(samples[badge]) +
              '<p>The next step would open the device prompt. This walkthrough uses an illustrated badge.</p><button class="rl-primary">Simulate approval</button><button class="rl-alt">Cancel</button>'
            : heading('Approved') +
              '<p>' +
              samples[badge] +
              ' has reached the confirmation screen.</p><button class="rl-primary">Start again</button>';
      layout('Form prototype', icon, text + '<small>Sample data only. No scan or storage.</small>');
      if (!step)
        choices((i) => {
          badge = i;
          step++;
          draw();
        });
      else {
        action('.rl-primary', () => {
          step = (step + 1) % 3;
          draw();
        });
        if (step === 1)
          action('.rl-alt', () => {
            step = 0;
            draw();
          });
      }
    };
    draw();
    return;
  }

  if (id === 'cipher') {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const ring = (r) =>
      Array.from(
        alphabet,
        (letter, i) =>
          '<text x="160" y="' +
          (160 - r) +
          '" dominant-baseline="middle" text-anchor="middle" transform="rotate(' +
          (360 * i) / 26 +
          ' 160 160)">' +
          letter +
          '</text>',
      ).join('');
    layout(
      'Caesar shift &nbsp; / &nbsp; A–Z',
      svg(
        '<circle cx="160" cy="160" r="154" fill="none" stroke="currentColor"/>' +
          ring(133) +
          '<circle cx="160" cy="160" r="112" opacity=".1"/><g class="rl-wheel">' +
          ring(94) +
          '</g><path d="M154 46h12l-6 7Z"/><text class="rl-map" x="160" y="171" text-anchor="middle"></text>',
      ),
      heading('Shift the alphabet') +
        '<label>Message<input type="text" autocomplete="off" value="Hello Lausanne" maxlength="100" spellcheck="false"></label><label class="rl-amount">Shift <b></b><input type="range" min="1" max="25" value="3"></label><output aria-live="polite"></output><button class="rl-primary">Reverse shift</button>',
    );
    const message = $('[type=text]'),
      slider = $('[type=range]');
    function apply() {
      const shift = Number(slider.value);
      $('.rl-amount b').textContent = shift;
      $('.rl-wheel').style.transform = 'rotate(' + (-shift * 360) / 26 + 'deg)';
      $('.rl-map').textContent = 'A → ' + alphabet[shift];
      $('output').textContent = message.value.replace(/[a-z]/gi, (c) => {
        const next = alphabet[(alphabet.indexOf(c.toUpperCase()) + shift) % 26];
        return c === c.toUpperCase() ? next : next.toLowerCase();
      });
    }
    message.oninput = slider.oninput = apply;
    action('.rl-primary', () => {
      message.value = $('output').textContent;
      slider.value = 26 - Number(slider.value);
      apply();
    });
    apply();
    return;
  }

  const docs = [
    'Swiss rail routes and transfer times',
    'Predicting late trains with railway timetable data',
    'Investor reports and market data',
    'Satellite imagery for road mapping',
    'Planning a trip through Switzerland',
  ];
  const tokens = (s) => s.toLowerCase().match(/[a-z]+/g) ?? [];
  const data = docs.map(tokens);
  const average = data.reduce((n, d) => n + d.length, 0) / data.length;
  // A small hand-authored vocabulary makes the difference between exact
  // words and shared concepts inspectable without downloading an encoder.
  const concepts = [
    'rail trains railway train',
    'late delay delays',
    'swiss switzerland',
    'trip routes planning journeys travel',
    'investor reports market',
    'road satellite imagery mapping',
  ].map(tokens);
  const vector = (words) => concepts.map((c) => +words.some((w) => c.includes(w)));
  const norm = (v) => Math.hypot(...v) || 1;
  function score(d, query, semantic) {
    if (semantic) {
      const a = vector(d),
        b = vector(query);
      return a.reduce((s, x, i) => s + x * b[i], 0) / (norm(a) * norm(b));
    }
    return query.reduce((s, word) => {
      const f = d.filter((w) => w === word).length;
      if (!f) return s;
      const matches = data.filter((doc) => doc.includes(word)).length;
      const idf = Math.log(1 + (docs.length - matches + 0.5) / (matches + 0.5));
      return s + (idf * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.length) / average));
    }, 0);
  }
  layout(
    'Information retrieval &nbsp; / &nbsp; Sample index',
    '',
    heading('Find a document') +
      '<input type="search" aria-label="Search documents" autocomplete="off" maxlength="60" value="rail delays">' +
      groups(['BM25', 'Concepts']) +
      '<div class="rl-ranked" aria-live="polite"></div><small></small>',
  );
  let mode = 0;
  const search = $('input');
  function rank() {
    const query = tokens(search.value);
    root.querySelectorAll('[data-option]').forEach((b, n) => b.setAttribute('aria-pressed', String(n === mode)));
    const rows = data
      .map((d, i) => ({ score: score(d, query, mode), label: docs[i] }))
      .sort((a, b) => b.score - a.score);
    $('.rl-ranked').innerHTML = rows
      .map(
        (r) =>
          '<div><span>' +
          r.label +
          '</span><b>' +
          r.score.toFixed(2) +
          '</b><i style="width:' +
          (100 * r.score) / (rows[0].score || 1) +
          '%"></i></div>',
      )
      .join('');
    $('small').textContent = mode
      ? 'Cosine similarity across six hand-tagged topics. Try “train”, “travel” or “satellite”.'
      : 'BM25 ranks exact words. Try the same query in Concepts to compare the order.';
  }
  choices((i) => {
    mode = i;
    rank();
  });
  search.oninput = rank;
  rank();
}
