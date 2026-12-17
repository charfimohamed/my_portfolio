// Measure only consecutive, active frames of the studio. A tab change, a
// window resize, the 30 Hz idle loop and the zoom are not performance data.
export function deskBudget() {
  let previous = 0,
    count = 0,
    missed = 0,
    slow = 0,
    smooth = 0,
    level = 0;
  let settle = 3;
  function pause(keepProgress = false) {
    previous = count = missed = slow = 0;
    if (!keepProgress) smooth = 0;
    settle = 3;
  }
  function sample(now) {
    if (!previous) {
      previous = now;
      return false;
    }
    const dt = now - previous;
    previous = now;
    if (dt <= 0 || dt > 800) {
      pause();
      previous = now;
      return false;
    }
    if (settle > 0) {
      settle--;
      return false;
    }

    count++;
    if (dt > 23) missed++;
    slow = dt > 45 ? slow + 1 : 0;
    // A single dropped frame should not cancel several seconds of recovery.
    smooth = dt < 19 ? smooth + 1 : Math.max(0, smooth - 12);

    // Respond quickly if the GPU is badly behind. Otherwise require
    // sustained missed frames, then give the new buffers time to settle.
    const old = level;
    if (slow >= 5) level = Math.min(3, level + 2);
    else if (count >= 20 && missed >= 6) level = Math.min(3, level + 1);
    else if (level && smooth >= (level > 1 ? 150 : 240)) level--;
    if (count >= 20) count = missed = 0;
    if (old === level) return false;
    pause();
    return true;
  }
  return {
    sample,
    pause,
    get level() {
      return level;
    },
    get scale() {
      return [1, 0.85, 0.67, 0.5][level];
    },
  };
}
