// Import the desktop concurrently with the typefaces. A failed font or
// texture must never prevent access to the portfolio or résumé.
const loader = document.querySelector('#loader');
const output = loader.querySelector('output');
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
function percent(n) {
  output.textContent = n + '%';
  loader.style.setProperty('--loaded', n / 100);
}
function fallback() {
  if (loader.hidden) return;
  loader.classList.add('unavailable');
  loader.innerHTML =
    '<a href="/resume.pdf">Read my résumé ↗</a><a href="mailto:mohamedcharfi@icloud.com">Contact me ↗</a><button>Try again</button>';
  loader.lastElementChild.onclick = () => location.reload();
}
const frame = () => new Promise(requestAnimationFrame);
async function start() {
  const impatient = setTimeout(fallback, 16000);
  let done = 0,
    loaded = false;
  percent(3);
  const fonts = ['32px Book', 'italic 32px Book', '14px Sans', '12px Mono'];
  const types = Promise.allSettled(
    fonts.map((font) =>
      document.fonts.load(font).then(() => {
        if (!loaded) percent((done += 7));
      }),
    ),
  );
  try {
    const app = await import('./os.js');
    percent((done += 47));
    await Promise.race([types, new Promise((resolve) => setTimeout(resolve, 1200))]);
    loaded = true;
    percent(78);
    app.prepare();
    percent(92);
    await frame();
    app.start();
    await frame();
    percent(100);
    document.body.classList.remove('booting');
    if (motion)
      await loader.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-out' }).finished;
    loader.hidden = true;
  } catch (error) {
    console.error('Could not start the portfolio.', error);
    fallback();
  } finally {
    clearTimeout(impatient);
  }
}
start();
