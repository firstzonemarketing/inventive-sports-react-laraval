import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadEnv} from 'vite';

const frontend = fileURLToPath(new URL('..', import.meta.url));
const output = resolve(frontend, 'dist');
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const pages = await readJson(resolve(frontend, 'src/page-metadata.json'));
const siteCopy = await readJson(resolve(frontend, '../backend/database/data/site-copy.json'));
const env = loadEnv('production', frontend);
const origin = new URL(env.VITE_SITE_URL || 'http://localhost:5173').origin;
const brand = 'Inventive Sports & Performing Arts';
const shareImage = new URL('/site-share-image', origin).href;
const html = await readFile(resolve(output, 'index.html'), 'utf8');
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

for (const [slug, content] of Object.entries(siteCopy.sports)) {
  pages['/sports/' + slug] = [slug.charAt(0).toUpperCase() + slug.slice(1), content[0]];
}
for (const [route, [label, description]] of Object.entries(pages)) {
  if (route.startsWith('/shop') || route === '/school-programmes') continue;
  const title = escape(label + ' | ' + brand);
  const summary = escape(description);
  const url = escape(new URL(route, origin).href);
  const shell = html.replace(/<title>[^<]*<\/title>/, () => '<title>' + title + '</title>')
    .replace(/(<meta name="description" content=")[^"]*/, (_, start) => start + summary)
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, start) => start + title)
    .replace('</head>', () => '<link rel="canonical" href="' + url + '"/><meta property="og:url" content="' + url
      + '"/><meta property="og:image" content="' + escape(shareImage) + '"/><meta property="og:description" content="' + summary + '"/><meta property="og:type" content="website"/></head>');
  const target = resolve(output, route.slice(1), 'index.html');
  await mkdir(dirname(target), {recursive: true});
  await writeFile(target, shell);
}
const robotsPath = resolve(output, 'robots.txt');
const robots = await readFile(robotsPath, 'utf8');
await writeFile(robotsPath, robots.trimEnd() + '\nSitemap: ' + new URL('/sitemap.xml', origin).href + '\n');
console.log('Generated HTML metadata shells for the built-in public routes.');
