import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const frontend = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(frontend, 'dist');
const output = resolve(frontend, '../artifacts/inventive-sports-preview.html');
const api = new URL(process.env.PREVIEW_API_URL || 'http://localhost:8000/api');
const html = await readFile(resolve(dist, 'index.html'), 'utf8');
const script = html.match(/<script type="module"[^>]*src="\/([^"]+)"><\/script>/);
const stylesheet = html.match(/<link rel="stylesheet"[^>]*href="\/([^"]+)">/);
if (!script || !stylesheet) throw new Error('Run the frontend production build first.');

const js = await readFile(resolve(dist, script[1]), 'utf8');
let css = await readFile(resolve(dist, stylesheet[1]), 'utf8');
for (const path of new Set(css.match(/\/fonts\/[\w.-]+\.woff2/g))) {
  const bytes = await readFile(resolve(dist, path.slice(1)));
  css = css.replaceAll(path, 'data:font/woff2;base64,' + bytes.toString('base64'));
}

const snapshot = {};
async function snapshotRoute(path) {
  const response = await fetch(api.href.replace(/\/$/, '') + path);
  if (!response.ok) throw new Error(path + ' returned HTTP ' + response.status);
  snapshot[path] = await response.json();
  return snapshot[path].data;
}

await Promise.all(['/settings', '/content/all', '/about', '/homepage-media', '/gallery',
  '/testimonials', '/faqs', '/sports/categories', '/events', '/events?period=past', '/events/categories'].map(snapshotRoute));
for (const {sports} of snapshot['/sports/categories'].data) {
  await Promise.all(sports.map(({slug}) => snapshotRoute('/sports/' + slug)));
}
for (const {slug} of [...snapshot['/events'].data, ...snapshot['/events?period=past'].data]) {
  await snapshotRoute('/events/' + slug);
}

const assets = {};
async function embed(value) {
  if (value && typeof value === 'object') {
    await Promise.all(Object.values(value).map(embed));
  } else if (typeof value === 'string' && value.startsWith('/storage/') && !(value in assets)) {
    assets[value] = null;
    const response = await fetch(new URL(value, api));
    if (!response.ok) throw new Error(value + ' returned HTTP ' + response.status);
    assets[value] = 'data:' + response.headers.get('content-type') + ';base64,' +
      Buffer.from(await response.arrayBuffer()).toString('base64');
  }
}
await embed(snapshot);
const safeJson = data => JSON.stringify(data).replaceAll('<', '\\u003c');
const head = '<style>' + css + '</style><script>window.inventivePreviewAssets=' + safeJson(assets) +
  ';window.inventivePreviewData=' + safeJson(snapshot) + ';</script>';
const preview = html.replace(script[0], '')
  .replace('</head>', '<meta name="robots" content="noindex, nofollow"/></head>')
  .replace(stylesheet[0], () => head)
  .replace('</body>', () => '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script></body>');
await mkdir(dirname(output), {recursive: true});
await writeFile(output, preview);
console.log(output);
