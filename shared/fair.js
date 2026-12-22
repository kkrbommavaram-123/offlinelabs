// The fair test rule for the Young Scientists benches: change one thing, keep every other thing the same.
// No page code and no text: answers are returned as keys or names. Every bench for children uses this file.
(function (root) {
  /* The plan a child makes before testing. `marks` says for each thing 'change', 'same' or nothing yet; `change` is the
     thing the question asks about. Null when the plan is fair, otherwise the key of what to say. */
  function plan(things, change, marks) {
    if (things.some(v => !marks[v])) return 'fairEmpty';
    const moved = things.filter(v => marks[v] === 'change');
    if (!moved.length) return 'fairNone';
    if (moved.length > 1) return 'fairMany';
    return moved[0] === change ? null : 'fairWrong';
  }
  // The things that should have stayed as they were in the first test but did not. An empty list is a fair test.
  const slips = (keep, first, now) => (first ? keep.filter(v => first[v] !== now[v]) : []);

  const api = { plan, slips };
  root.OfflineFair = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
