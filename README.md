# 笔记 · DeepSeek Harness 插件

在 AI 对话旁边随手记的富文本笔记：**会话里选中就能存**，图片能标注，写完直接导出 Markdown。

[![npm](https://img.shields.io/npm/v/@magic_01/dsh-notes?label=npm)](https://www.npmjs.com/package/@magic_01/dsh-notes)
[![license](https://img.shields.io/npm/l/@magic_01/dsh-notes)](LICENSE)
[![dsh](https://img.shields.io/badge/dsh-%3E%3D0.2.0-247bbf)](https://www.npmjs.com/package/@magic_01/dsh-notes)

![笔记面板：左侧分类、笔记列表、富文本正文、带标注的图片与页面背景色板](docs/preview.svg)

## 安装

```sh
dsh plugin --profile <profile> add @magic_01/dsh-notes
```

`<profile>` 换成你的 profile 名（桌面版通常是 `desktop`，网页版通常是 `web`）。也可以在插件页 **添加插件** 里搜索包名安装。需要 DSH >= 0.2.0 的 web 客户端。

### 在「发现」里找到它

DSH 不内置插件市场。启用可选的 **自定义插件索引** 组合包后，在 插件 → 发现 → 添加索引源 里填：

```
https://cdn.jsdelivr.net/gh/magic-tab-01/dsh-notes@main/market/index.json
```

这份索引由 [`market/index.json`](market/index.json) 提供，格式是 plugin-market index format 1，同时收录 magic_01 的 dsh-notes、dsh-study、dsh-sidebar-todo、webclip 四个插件，并用 npm 周下载量 / GitHub star 作为排序键。发版后运行 `npm run market` 重新生成（`npm run market:check` 只校验不写文件）。

## 一分钟上手

1. 左侧栏点 **笔记**，点 **新建笔记** 开始写
2. 任意会话里选中一段文字 → 右键 → **添加到笔记**，会自动新建一条带「🔗 会话标题」链接的笔记
3. 图片直接粘贴进笔记 → 点图片 → **标注**，画框、画圈或加文字
4. 点 **导出** 存成 Markdown / HTML / JSON

## 功能一览

| 模块 | 能力 |
| --- | --- |
| 编辑 | 加粗、斜体、下划线、删除线；H1–H3、正文、引用、有序/无序列表；撤销重做、一键清除格式 |
| 列表 | 在空列表项按 Enter 退出列表；在列表项最开头按退格去掉列表标记并留在当前行（不并到上一行末尾） |
| 文字样式 | 字号 12–72（12 档）、24 种字体颜色、10 种高亮色；Tab 插入 4 格空格 |
| 长文阅读 | 标题前的小箭头可折叠该标题下的内容 |
| 图片 | 上传或粘贴（宽度超过 1280px 自动压成 JPEG 0.85）；25% / 50% / 75% / 100% / 原始宽度；菜单里可「剪切」「复制」（含标注的合成图进剪贴板，粘回笔记保留矢量标注） |
| 图片标注 | 矩形框、圆圈、文字，7 种颜色、1–8px 线宽，可逐步撤销或清空；标注随笔记保存，可再次编辑；调整图片显示比例时标注同步缩放 |
| 插入 | 链接（可省略 `https://`）、符号面板 7 组分类 + 最近使用 8 个 |
| 组织 | 左侧分类下拉框筛选（全部 / 未分类 / 两级分类）；点「+」新建分类，选中分类后可新建子分类、重命名、删除；笔记列表右键可直接移动到某个分类；列表显示标题、摘要、相对时间和来源；顶栏按钮可隐藏 / 显示左侧列表（状态记住） |
| 外观 | 29 种页面背景（纯色、渐变、纸张纹理、深色）+ 自定义 HEX，文字颜色按背景亮度自动切换 |
| 会话联动 | 右键「添加到笔记」摘录原文，附「🔗 会话标题」链接，点一下跳回原会话 |
| 保存与导出 | 编辑后 800ms 自动保存，关闭页面前再存一次；顶栏显示「已保存 HH:MM」 |

## 数据与备份

- 笔记、分类、页面背景存在浏览器 `localStorage` 的 `dsh-notes:v1`；符号最近使用另有键
- 图片以 data URL 内嵌在笔记 HTML 里，受 localStorage 配额（通常约 5MB）限制
- 不做多端同步：清除站点数据、换浏览器、或网页服务端口变化（origin 不同）都会读不到旧笔记。重要内容建议用 **JSON 导出**备份

## 已知限制

- 分类最多两级，子分类下不能再建子分类
- 会话摘录只取纯文本，不保留格式和图片
- 富文本基于浏览器 `execCommand`：撤销历史不跨刷新，复杂跨块选区的字号调整可能不生效
- 标注是编辑区内的 SVG 覆盖层，导出 Markdown 时保留有限（JSON 会原样保留 HTML 与标注数据）
- 没有搜索、回收站、导入、协作和多端同步

## 反馈

- 邮箱：`magic_01@139.com`
- Issue：<https://github.com/magic-tab-01/dsh-notes/issues>
- 插件顶栏的 **反馈** 按钮里也写着这两种联系方式

## License

MIT
