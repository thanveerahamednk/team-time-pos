import { mkdir, writeFile } from 'node:fs/promises';
const photos = {
  tea: '1571934811356-5cc061b6821f',
  coffee: '1461023058943-07fcbe16d735',
  samosa: '1601050690597-df0568f70950',
  wrap: '1626700051175-6818013e1d4f',
  fries: '1573080496219-bb080dd4f877',
  burger: '1568901346375-23c9450c58cd',
  lemon: '1513558161293-cdaf765edfd7',
  brownie: '1606313564200-e75d5e30476c',
  restaurant: '1552566626-52f8b828add9',
};
await mkdir('public/images', { recursive: true });
await Promise.all(
  Object.entries(photos).map(async ([name, id]) => {
    let response = await fetch(
      `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=700&q=85`,
    );
    if (!response.ok && name === 'lemon')
      response = await fetch(
        'https://images.unsplash.com/photo-1513558161293-cdaf765edfd7?auto=format&fit=crop&w=700&q=85',
      );
    if (!response.ok && name === 'lemon')
      response = await fetch(
        'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=700&q=85',
      );
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    await writeFile(`public/images/${name}.jpg`, Buffer.from(await response.arrayBuffer()));
    console.log(`Saved ${name}.jpg`);
  }),
);
const fonts = await fetch(
  'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;550;600;650;700&family=DM+Serif+Display:ital@0;1&display=swap',
  { headers: { 'User-Agent': 'Mozilla/5.0' } },
);
let css = await fonts.text();
let n = 0;
for (const match of [...new Set(css.match(/https:\/\/fonts.gstatic.com\/[^)\s]+/g) || [])]) {
  const response = await fetch(match);
  if (!response.ok) throw new Error('Font download failed');
  const file = `font-${n++}.${match.split('.').pop()}`;
  await writeFile(`public/images/${file}`, Buffer.from(await response.arrayBuffer()));
  css = css.replaceAll(match, `/images/${file}`);
}
await writeFile('src/fonts.css', css);
console.log('Saved local font styles.');
