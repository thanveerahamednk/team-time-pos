import { mkdir, writeFile } from 'node:fs/promises';
const ids = [12, 11, 13, 14, 47, 15, 33, 59, 53, 60];
await mkdir('public/images/employees', { recursive: true });
await Promise.all(
  ids.map(async (id, index) => {
    const response = await fetch(`https://i.pravatar.cc/120?img=${id}`);
    if (!response.ok) throw new Error(`Avatar ${id}: ${response.status}`);
    const file = `public/images/employees/employee-${String(index + 1).padStart(2, '0')}.jpg`;
    await writeFile(file, Buffer.from(await response.arrayBuffer()));
    console.log(`Saved ${file}`);
  }),
);
