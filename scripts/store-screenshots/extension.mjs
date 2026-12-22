import { cp, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const build = new URL('../../.output/chrome-mv3/', import.meta.url);

// A copy of the build made for the captures. The build itself does not change.
export async function prepareExtension(folder) {
  await cp(build, folder, { recursive: true });

  // Nobody clicks on the toolbar here, so activeTab is never given.
  const manifestPath = join(folder, 'manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  manifest.host_permissions = ['<all_urls>'];
  await writeFile(manifestPath, JSON.stringify(manifest));

  // The same person in every language, instead of a name drawn at random.
  const names = /givenNames:\[[^\]]*\],familyNames:\[[^\]]*\]/g;
  let found = false;
  for (const name of await readdir(folder, { recursive: true })) {
    if (!name.endsWith('.js')) {
      continue;
    }
    const path = join(folder, name);
    const code = await readFile(path, 'utf8');
    const changed = code.replace(names, 'givenNames:["John"],familyNames:["Doe"]');
    if (changed !== code) {
      found = true;
      await writeFile(path, changed);
    }
  }
  if (!found) {
    throw new Error('The names of the form filler were not found in the build.');
  }
}
