// Builds the DSH plugin-market index (format 1) for this bundle from the npm registry.
//
//   npm run market             # regenerate market/index.json from published versions
//   npm run market:check       # validate the committed market/index.json, offline
//
// The index is what users paste into 插件 → 发现 → 添加索引源. It lists every published version,
// the plugin's icon and metadata; DSH validates it with @deepseek-ai/dsh-plugin-market-index.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const indexPath = path.join(root, 'market', 'index.json');
// Only used to resolve relative icon references; this bundle's icon is absolute, so any stable URL works.
const INDEX_URL = 'https://cdn.jsdelivr.net/gh/magic-tab-01/dsh-notes@main/market/index.json';
const registry = process.env.NPM_REGISTRY ?? 'https://registry.npmjs.org/';

/** The validator is an optional dev dependency: builds still work without it, checks require it. */
async function loadValidator() {
  try {
    return (await import('@deepseek-ai/dsh-plugin-market-index')).parseMarketIndex;
  } catch (error) {
    if (error?.code === 'ERR_MODULE_NOT_FOUND') return null;
    throw error;
  }
}

if (process.argv.includes('--check')) {
  const parse = await loadValidator();
  if (!parse) {
    console.error('market:check needs @deepseek-ai/dsh-plugin-market-index');
    process.exit(2);
  }
  const parsed = parse(JSON.parse(await readFile(indexPath, 'utf8')), INDEX_URL);
  const versions = parsed.plugins.reduce((n, plugin) => n + plugin.versions.length, 0);
  console.log(`market/index.json is valid format 1: ${parsed.plugins.length} plugin(s), ${versions} version(s)`);
  process.exit(0);
}

const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

const meta = {
  categories: {
    ui: { title: { en: 'Interface', zh: '界面' } },
  },
  labels: {
    notes: { title: { en: 'Notes', zh: '笔记' } },
    editor: { title: { en: 'Editor', zh: '编辑器' } },
    export: { title: { en: 'Export', zh: '导出' } },
  },
};

const response = await fetch(registry + encodeURIComponent(pkg.name).replace(/^%40/, '@'), {
  headers: { accept: 'application/json' },
});
if (!response.ok) throw new Error(`registry ${response.status} ${response.statusText}`);
const registryDoc = await response.json();

const semverKey = (version) =>
  version.split(/[.-]/).slice(0, 3).reduce((n, part) => n * 1000 + Number(part), 0);

const versions = Object.keys(registryDoc.versions ?? {})
  // 0.0.0-stage is the publishing placeholder, not a real release.
  .filter((version) => version !== '0.0.0-stage')
  .map((version) => {
    const publishedAt = registryDoc.time?.[version];
    if (!publishedAt) throw new Error(`no publish time for ${version}`);
    return {
      version,
      publishTimestamp: Math.floor(Date.parse(publishedAt) / 1000),
      source: { type: 'npm' },
      engines: { dsh: pkg.engines?.dsh ?? '*' },
    };
  })
  .sort((a, b) => semverKey(a.version) - semverKey(b.version));

if (versions.length === 0) throw new Error('registry returned no versions');
const latest = versions.at(-1).version;

const index = {
  format: 1,
  title: { en: 'magic_01 plugins', zh: 'magic_01 插件' },
  description: {
    en: 'DeepSeek Harness plugins by magic_01.',
    zh: 'magic_01 的 DeepSeek Harness 插件。',
  },
  metadata: meta,
  plugins: [
    {
      name: pkg.name,
      title: { en: 'Notes', zh: '笔记' },
      description: {
        en: pkg.description,
        zh: '富文本笔记：图片上传与标注、链接、符号面板、两级分类、页面背景、从会话摘录与 Markdown / HTML / JSON 导出。',
      },
      icon: `https://cdn.jsdelivr.net/npm/${pkg.name}@${latest}/icon.svg`,
      author: 'magic_01',
      homepage: 'https://github.com/magic-tab-01/dsh-notes',
      repository: { url: 'https://github.com/magic-tab-01/dsh-notes' },
      metadata: {
        category: 'ui',
        keywords: pkg.keywords ?? [],
        labels: ['notes', 'editor', 'export'],
      },
      versions,
    },
  ],
};

const text = JSON.stringify(index, null, 2) + '\n';
const parse = await loadValidator();
if (parse) parse(JSON.parse(text), INDEX_URL);
else console.warn('skipped validation: install @deepseek-ai/dsh-plugin-market-index to enable it');

const outFlag = process.argv.indexOf('--out');
const outFile = outFlag > -1 ? path.resolve(process.argv[outFlag + 1]) : indexPath;
await mkdir(path.dirname(outFile), { recursive: true });
await writeFile(outFile, text);
console.log(`wrote ${outFile}: ${versions.length} versions (latest ${latest})`);
