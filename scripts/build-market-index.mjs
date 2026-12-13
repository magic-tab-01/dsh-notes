// Builds the DSH plugin-market index (format 1) for this bundle from the npm registry.
//
//   node scripts/build-market-index.mjs            # -> market/index.json
//   node scripts/build-market-index.mjs --check    # validate the written file, write nothing on failure
//
// The index is what users paste into 插件 → 发现 → 添加索引源. It lists every published version,
// the plugin's icon and metadata; DSH validates it with @deepseek-ai/dsh-plugin-market-index.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const registry = process.env.NPM_REGISTRY ?? 'https://registry.npmjs.org/';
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
  });

if (versions.length === 0) throw new Error('registry returned no versions');

const latest = versions.map((v) => v.version).sort((a, b) =>
  // good-enough order for a flat SemVer list: numeric compare on the release triple
  (a.split(/[.-]/).slice(0, 3).reduce((n, p) => n * 1000 + Number(p), 0)) -
  (b.split(/[.-]/).slice(0, 3).reduce((n, p) => n * 1000 + Number(p), 0))).at(-1);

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

const outFlag = process.argv.indexOf('--out');
const outFile = outFlag > -1
  ? path.resolve(process.argv[outFlag + 1])
  : path.join(root, 'market', 'index.json');
const text = JSON.stringify(index, null, 2) + '\n';

if (process.argv.includes('--check')) {
  const { parseMarketIndex } = await import('@deepseek-ai/dsh-plugin-market-index');
  parseMarketIndex(JSON.parse(text), 'https://example.com/market/index.json');
  console.log('index is valid format 1');
} else {
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, text);
  console.log(`wrote ${outFile}: ${versions.length} versions (latest ${latest})`);
}
