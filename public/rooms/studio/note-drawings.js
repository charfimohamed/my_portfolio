// Blue ballpoint, a yellow highlighter and a second, lighter pass for construction lines.
function pen(paths) {
  return `<svg class="mc-note-sketch" viewBox="0 0 288 110" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
  </svg>`;
}

export const sketch = {
  lamp: pen(`
    <g transform="rotate(-4 69 55)">
      <path d="M9 54Q60 26 76 18l61 32-69 44L9 56v7l60 38 68-45v-6M69 95v5M18 54l58-31 50 27-58 38z"/>
      <path d="M42 41l32 17 19-11m-48 9 16 9-8 10m26-5 12-7 10 3M61 35l13-7 9 5-13 7z" opacity=".66"/>
      <path d="M94 45l10 5-9 6-11-6z" fill="#ffc24c" stroke="#daa031"/>
      <path d="M14 58l22 14m12 8 18 11m34-13 22-14M57 23 86 8M22 37l-9 4m51 44 37-21" opacity=".45" stroke-width="1"/>
    </g>
    <path d="M104 45q22-26 51-24c22 2 7 22-5 12s11-20 36 3l-12-3m12 3-4-13"/>
    <path d="M144 91q91 4 130-2m-67 6 36-1" opacity=".48"/>
    <g transform="rotate(5 228 51)">
      <path d="M202 81c-37-29 4-84 44-59 32 20 13 70-22 68q-12 0-22-9ZM218 47c-12 14 9 29 18 16 9-13-11-25-18-16Z" fill="#ffd666" fill-rule="evenodd" stroke="#efa819" stroke-width="6" opacity=".78"/>
      <path d="M242 20c42 22 14 86-30 67-41-18-18-87 30-67Zm-10 22c-19-6-25 24-5 25 15 1 20-19 5-25ZM201 33q11-17 30-14m27 38q-5 24-22 28M218 48q-3 8 4 14"/>
      <path d="M191 21l-6-5m10 0-2-6m57 3 4-9m3 15 9-8m-5 15 12-5m-7 44 15 6m-17 0 9 8"/>
    </g>`),
  ping: pen(`
    <g transform="rotate(-8 57 61)">
      <path d="M13 51Q8 15 51 23l33 2q13 2 13 17v21q0 17-16 18l-25-1-20 14 4-15q-28 3-27-17Zm10-24q17-7 51-2"/>
      <path d="M29 42q9-13 23-10c16 2 17 25-1 29-9 2-27-5-22-19Zm6 4q5-8 15-7m-5 8-2-12m1 12 10 6M68 45l17 1m-17 9 9 1"/>
      <path d="M22 39l10-13m-15 18 7-14M41 87l5-6m-4 8 11-9M84 74l9-8" opacity=".38"/>
    </g>
    <path d="M104 55q27-31 62 2m-15 0h15l-4-12m-60 21q16 14 30 9" stroke-dasharray="5 4"/>
    <g transform="rotate(6 219 54)">
      <path d="M204 11q-16-1-16 12l-1 60q1 13 12 13l28 1q12 0 12-13l1-60q1-12-12-13Zm-16 11-2 58m47-65q5 4 4 13m-36-12h22M205 91h16"/>
      <path d="M183 35q-5 0-5 7v17q0 8 8 8l62-1q7 0 7-8V43q0-9-9-9Z" fill="#ffcc50" stroke="#eca42e"/>
      <path d="M188 54q4 0 4-7 1-9 9-4 2 2 2 6l3 6-17-1m6 3q3 3 5-1m12-10 34-1m-34 9 26-2" stroke="#493829"/>
      <path d="M247 23q12 0 14 8m-13-15q19 1 22 13M177 70l-4 6m9-3-2 9"/>
    </g>`),
  speaker: pen(`
    <path d="M10 88Q75 82 111 88m-89 6 61-1m50-6 129 1" stroke-width="1.1" opacity=".34"/>
    <path d="M20 55C21 11 80 4 96 43q10 22-11 39c-4 5-48 7-54-1q-11-12-11-26ZM34 35q22-24 47-6m-50 45q28 8 60 0M42 28l12 6m4-1 6-6m11 10-4 2"/>
    <path d="M32 78q26 8 55-1" stroke="#efa819" stroke-width="3.5"/>
    <path d="M25 48l7 23-6-31 11 33-5-34 9 20m47-7 5 18-1-24m-1 26-8-17m-2 13 3 4" opacity=".46"/>
    <path d="M105 50q11 1 6-14t10 4q7 20 10-7t11 16q2 8 12 4m-6-9 8 10-12 4"/>
    <path d="M165 42C160 22 230 18 232 39c3 19-65 20-67 3Zm0 1 1 25q2 14 35 12c22-1 33-8 32-14l-1-26m-64-2q11-14 41-9m-9 38 30-6M201 72l29-6"/>
    <path d="M178 62q-4-4-5 0t5 0m11-1q-6-4-6 1t6-1M238 35l7-7m-5 14 11-3m-8 8 9 4"/>
    <path d="M250 23q3-15 15-11c14 6-2 15-3 21l1 4m-1 8 1 2" stroke-width="2.4"/>
    <path d="M25 96Q123 108 232 96m-10-3 12 3-8 6" stroke-width="1.15" opacity=".62"/>`),
  pong: pen(`
    <g transform="rotate(-6 54 52)">
      <path d="M11 17q27-2 100 1l1 61q-60 4-99 1Z M17 22l89 1-1 50-88 2Zm32 61-1 9-13 4 49-1-11-5-2-9"/>
      <path d="M60 25v48" stroke-dasharray="3 5" opacity=".6"/>
      <path d="M26 47v16m69-29 1 17M69 50h1" stroke-width="5"/>
      <path d="M13 21l2 48m60 9 33-1m-58 8 17 2-16 1 15 3-19 1M22 32l6-7" stroke-width="1.1" opacity=".46"/>
    </g>
    <path d="M121 40q18-19 42 0l-12-1m12 1-4-11"/>
    <g transform="rotate(5 220 58)">
      <path d="M167 52l25-28 39-3 36 24-16 32-54 6-30-31v10l29 33 56-7 16-31-1-12m-70 38v12m54-18 1 11"/>
      <path d="M175 52l21-23 35-2 28 19-12 26-47 5-25-25Z" fill="#ffce65" stroke="#efa819"/>
      <path d="M200 38q8-5 13-2m14-1 10 5m3 19 3-9m-20 17 11-2m-25 4-10-4m-9-17-1 8M209 49q9-10 16-2t-8 11q-12-1-8-9" stroke="#614822"/>
      <path d="M170 58l17 19m14 9 41-6m-36 10 38-7m18-22-9 20" opacity=".52" stroke-width="1.2"/>
    </g>`),
};
