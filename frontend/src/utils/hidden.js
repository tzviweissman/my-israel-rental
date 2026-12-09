/**
 * Features that are built but not open to owners yet (Tzvi, 8 Dec 2026: "in the front end i dont anyone to see
 * anything yet"). Admins see them, and so do local builds, unless localStorage 'mir-hidden-off' is set: that is how
 * scripts/check-hidden.mjs looks at a local build as an owner would see the live site. Every feature gated here is
 * listed in that script by its data-testid; when one opens to everyone, drop its gate and its line there.
 */
export function canSeeHidden(user) {
  if (user?.role === 'admin') return true;
  if (process.env.NODE_ENV !== 'development') return false;
  try { return !localStorage.getItem('mir-hidden-off'); } catch { return true; }
}
