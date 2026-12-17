// Builds the DSH plugin-market index (format 1) for magic_01's bundles from the npm registry.
//
//   npm run market             # regenerate market/index.json from published versions
//   npm run market:check       # validate the committed market/index.json, offline
//
// The index is what users paste into 插件 → 发现 → 添加索引源. It lists every published version
// of all magic_01 bundles, plus the standard sort keys npm_weekly_downloads and github_stars
// (the conventions the DSH reference generator uses).

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const indexPath = path.join(root, 'market', 'index.json');
// Only used to resolve relative icon references; all icons in this index are absolute URLs.
const INDEX_URL = 'https://cdn.jsdelivr.net/gh/magic-tab-01/dsh-notes@main/market/index.json';
const registry = process.env.NPM_REGISTRY ?? 'https://registry.npmjs.org/';

/** The bundles listed in the shared magic_01 index. */
const PLUGINS = [
  {
    name: '@magic_01/dsh-notes',
    title: { en: 'Notes', zh: '笔记' },
    description: {
      en: 'Rich-text notes with image annotation, link/symbol insertion, two-level categories, page backgrounds, session capture and export.',
      zh: '富文本笔记：图片上传与标注、链接与符号插入、两级分类、页面背景、会话摘录，支持 Markdown / HTML / JSON 导出。',
    },
    homepage: 'https://github.com/magic-tab-01/dsh-notes',
    repository: 'https://github.com/magic-tab-01/dsh-notes',
    labels: ['notes', 'editor', 'export'],
  },
  {
    name: '@magic_01/dsh-study',
    title: { en: 'Study', zh: '学习' },
    description: {
      en: 'DSH study panel: watch Bilibili and local videos, take timestamped notes beside the video, turn any frame into a note with one click, read PDFs and slides with highlights and annotations.',
      zh: '学习面板：B 站 / 本地视频边看边记、一键把画面变成笔记，PDF 与幻灯片高亮批注。',
    },
    homepage: 'https://www.npmjs.com/package/@magic_01/dsh-study',
    labels: ['study', 'video', 'pdf', 'notes'],
  },
  {
    name: '@magic_01/dsh-sidebar-todo',
    title: { en: 'To-dos', zh: '待办' },
    description: {
      en: 'DeepSeek Harness sidebar to-dos: lists, tags, subtasks, reminders and recurring tasks, with kanban/calendar/quadrant/statistics views; the agent can read and write the same data.',
      zh: 'DeepSeek Harness 侧栏待办：清单/标签/子任务、提醒与重复任务、看板/月周日历/四象限/统计，Agent 可读写同一份数据。',
    },
    homepage: 'https://github.com/magic-tab-01/dsh-sidebar-todo',
    repository: 'https://github.com/magic-tab-01/dsh-sidebar-todo',
    labels: ['todo', 'calendar', 'reminder'],
  },
  {
    name: '@magic_01/webclip',
    title: { en: 'Web Clip', zh: '剪藏' },
    description: {
      en: "DeepSeek Harness web clip: save a page's title, summary and full HTML snapshot from a URL, reopen it anytime, and let the agent read the full text.",
      zh: '网页剪藏：粘贴网址即可保存标题、简介和完整 HTML 快照，随时打开原文，Agent 可读取全文。',
    },
    homepage: 'https://github.com/magic-tab-01/dsh-webclip',
    repository: 'https://github.com/magic-tab-01/dsh-webclip',
    labels: ['webclip', 'webpage', 'archive'],
  },
];

const meta = {
  categories: {
    ui: { title: { en: 'Interface', zh: '界面' } },
  },
  labels: {
    notes: { title: { en: 'Notes', zh: '笔记' } },
    editor: { title: { en: 'Editor', zh: '编辑器' } },
    export: { title: { en: 'Export', zh: '导出' } },
    todo: { title: { en: 'To-do', zh: '待办' } },
    calendar: { title: { en: 'Calendar', zh: '日历' } },
    reminder: { title: { en: 'Reminder', zh: '提醒' } },
    study: { title: { en: 'Study', zh: '学习' } },
    video: { title: { en: 'Video', zh: '视频' } },
    pdf: { title: { en: 'PDF', zh: 'PDF' } },
    webclip: { title: { en: 'Web Clip', zh: '剪藏' } },
    webpage: { title: { en: 'Web Page', zh: '网页' } },
    archive: { title: { en: 'Archive', zh: '归档' } },
  },
  sortKeys: {
    npm_weekly_downloads: {
      title: { en: 'Weekly downloads', zh: '周下载量' },
      order: 'desc',
    },
    github_stars: {
      title: { en: 'GitHub stars', zh: 'GitHub 星标' },
      order: 'desc',
    },
  },
};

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

async function getJson(url, headers = {}) {
  const response = await fetch(url, { headers: { accept: 'application/json', ...headers } });
  if (!response.ok) throw new Error(`${url} -> ${response.status} ${response.statusText}`);
  return response.json();
}

async function tryJson(url, headers) {
  try {
    return await getJson(url, headers);
  } catch (error) {
    console.warn(`warning: ${error.message}`);
    return null;
  }
}

async function weeklyDownloads(name) {
  const doc = await tryJson(`https://api.npmjs.org/downloads/point/last-week/${name}`);
  return Number.isFinite(doc?.downloads) ? doc.downloads : null;
}

function githubSlug(url) {
  const match = /^https?:\/\/github\.com\/([^/]+)\/([^/#?]+)/.exec(url ?? '');
  return match ? `${match[1]}/${match[2].replace(/\.git$/, '')}` : null;
}

async function githubStars(url) {
  const slug = githubSlug(url);
  if (!slug) return null;
  const headers = {
    accept: 'application/vnd.github+json',
    'user-agent': 'magic-01-dsh-market-index',
  };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const doc = await tryJson(`https://api.github.com/repos/${slug}`, headers);
  return Number.isFinite(doc?.stargazers_count) ? doc.stargazers_count : null;
}

function versionParts(version) {
  const [core, pre = ''] = version.split(/-(.*)/s);
  const [major = 0, minor = 0, patch = 0] = core.split('.').map(Number);
  return { major, minor, patch, pre };
}

function compareVersions(a, b) {
  const va = versionParts(a);
  const vb = versionParts(b);
  for (const key of ['major', 'minor', 'patch']) {
    if (va[key] !== vb[key]) return va[key] - vb[key];
  }
  if (va.pre === vb.pre) return 0;
  if (!va.pre) return 1;
  if (!vb.pre) return -1;
  return va.pre.localeCompare(vb.pre, 'en');
}

async function buildPlugin(plugin) {
  const doc = await getJson(registry + encodeURIComponent(plugin.name).replace(/^%40/, '@'));
  const versions = Object.entries(doc.versions ?? {})
    // 0.0.0-stage is the publishing placeholder; skip deprecated/private/non-bundle versions.
    .filter(([version, manifest]) => version !== '0.0.0-stage' && !manifest.deprecated && !manifest.private && manifest.dsh?.bundle)
    .map(([version, manifest]) => {
      const publishedAt = doc.time?.[version];
      if (!publishedAt) throw new Error(`no publish time for ${plugin.name}@${version}`);
      const entry = {
        version,
        publishTimestamp: Math.floor(Date.parse(publishedAt) / 1000),
        source: { type: 'npm' },
      };
      const range = manifest.engines?.dsh;
      if (range) entry.engines = { dsh: range };
      return entry;
    })
    .sort((a, b) => compareVersions(a.version, b.version));

  if (versions.length === 0) throw new Error(`registry returned no versions for ${plugin.name}`);
  const latest = versions.at(-1).version;
  const [downloads, stars] = await Promise.all([
    weeklyDownloads(plugin.name),
    githubStars(plugin.repository ?? plugin.homepage),
  ]);
  // Omit unavailable values rather than writing null: older validators reject null here,
  // while a missing sort value is always accepted and sorts last.
  const sortKeys = {};
  if (Number.isFinite(downloads)) sortKeys.npm_weekly_downloads = downloads;
  if (Number.isFinite(stars)) sortKeys.github_stars = stars;

  return {
    name: plugin.name,
    title: plugin.title,
    description: plugin.description,
    icon: `https://cdn.jsdelivr.net/npm/${plugin.name}@${latest}/icon.svg`,
    author: 'magic_01',
    homepage: plugin.homepage,
    ...(plugin.repository ? { repository: { url: plugin.repository } } : {}),
    metadata: {
      category: 'ui',
      keywords: doc.keywords ?? [],
      labels: plugin.labels,
      ...(Object.keys(sortKeys).length > 0 ? { sortKeys } : {}),
    },
    versions,
  };
}

const plugins = [];
for (const plugin of PLUGINS) {
  plugins.push(await buildPlugin(plugin));
}

const index = {
  format: 1,
  title: { en: 'magic_01 plugins', zh: 'magic_01 插件' },
  description: {
    en: 'DeepSeek Harness plugins by magic_01.',
    zh: 'magic_01 的 DeepSeek Harness 插件。',
  },
  metadata: meta,
  plugins,
};

const text = JSON.stringify(index, null, 2) + '\n';
const parse = await loadValidator();
if (parse) parse(JSON.parse(text), INDEX_URL);
else console.warn('skipped validation: install @deepseek-ai/dsh-plugin-market-index to enable it');

const outFlag = process.argv.indexOf('--out');
const outFile = outFlag > -1 ? path.resolve(process.argv[outFlag + 1]) : indexPath;
await mkdir(path.dirname(outFile), { recursive: true });
await writeFile(outFile, text);
const totalVersions = plugins.reduce((n, plugin) => n + plugin.versions.length, 0);
console.log(`wrote ${outFile}: ${plugins.length} plugin(s), ${totalVersions} version(s)`);
