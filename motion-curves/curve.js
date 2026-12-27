function axis(t, a, b) {
  const s = 1 - t;
  return 3*s*s*t*a + 3*s*t*t*b + t*t*t;
}

function ease(x, [a,b,c,d]) {
  if (x <= 0 || x >= 1) return Math.min(1, Math.max(0,x));
  // CSS time lives on x. Solve for t before evaluating displacement.
  let lo = 0, hi = 1;
  for (let i=0; i<42; i++) {
    const t = (lo + hi)/2;
    const value = axis(t,a,c);
    if (value === x) return axis(t,b,d);
    if (value < x) lo = t;
    else hi = t;
  }
  return axis((lo+hi)/2,b,d);
}

function css(points, ms) {
  return 'transition: transform '+ms+'ms cubic-bezier('+points.join(', ')+');';
}

if (typeof module !== 'undefined') module.exports = {axis,ease,css};
