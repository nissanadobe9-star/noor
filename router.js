// Minimal hash router. Routes are patterns like '/quran/:surah'.
const routes = [];
let current = null;
let onChange = () => {};

export function route(pattern, loader) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ pattern, re, keys, loader });
}
export function parse(hash = location.hash) {
  const path = (hash.replace(/^#/, '') || '/').split('?')[0] || '/';
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) return { pattern: r.pattern, path, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])), loader: r.loader };
  }
  return null;
}
export const navigate = (path) => { location.hash = '#' + path; };
export const currentRoute = () => current;
export function startRouter(cb) {
  onChange = cb;
  const go = () => { current = parse() || parse('#/home'); onChange(current); };
  addEventListener('hashchange', go);
  go();
}
export function refresh() { onChange(current); }
