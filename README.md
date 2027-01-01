# site-nortu

仓库名：`site-nortu`（前端站点，结构参照 `site-home`）

## 技术栈

- Vite 5 + `@vitejs/plugin-react`
- React 18 + TypeScript（源码根目录为 `web/`，入口 `web/index.tsx`）
- Tailwind CSS v4（`@tailwindcss/vite` 插件；无 `tailwind.config.js`）：`web/index.css` 只留 `@import "tailwindcss"` 与 base
- Sass（`sass`，Vite 内置编译）：页面样式写 `*.module.scss`，灰阶 token 在 `web/styles/_tokens.scss`
- 字体：全站默认 Nozu Sans for Nortu，自托管在 `web/assets/fonts/Nozu Sans for Nortu 1.002.woff2`，`@font-face` 与 `--font-sans` 写在 `web/index.css`
- 可下载资源：词汇表 `web/assets/downloads/nortu-vocabulary.jsonl`（beta，开发中）、`web/assets/downloads/nortu-vocabulary-20261221.jsonl`（2026-12-21 定稿快照，最新正式）与 `web/assets/downloads/nortu-vocabulary-20261106.jsonl`（2026-11-06 定稿快照）、字体 `web/assets/fonts/Nozu Sans for Nortu 1.002.ttf` 与 `web/assets/fonts/Nozu Sans for Nortu 1.002.woff2`；首页「基建」里用 `?url` 导入地址，以 `<a download>` 直接存盘（存盘文件名写在 `download` 属性里，与仓库内文件名无关），字体卡点开弹窗选 TTF / WOFF2 下载。词汇表页筛选板内的版本条点开 `VocabularyVersionDialog` 选版本，列表与「下载 jsonl」一起跟着换；筛选板下方的「符号表」细横条点开 `VocabularySymbolDialog` 查看符号与负 id（符号数据统一写在 `web/data/symbols.ts`）；版本表写在 `web/data/vocabulary.ts` 的 `VOCABULARY_VERSIONS`，最新那一版定稿自动挂「最新正式」；版本条右边是「词域」按钮，点开 `VocabularyDomainDialog` 勾选要搜的词域（`web/data/vocabulary.domain.ts`，自由语本体排第一、模组词域如 `nortu-vocabulary-domain-1.jsonl`「统合教程」，至少保留一个），模组词域只影响词汇表页，全站其它页面仍只用官方本体词表；点「jsonl」弹出 `VocabularyDownloadDialog` 二次确认，列出要下的版本与词域，并在词域行右侧提供「合并为一个文件」开关（默认关，即每个词域一个文件；打开则把多份 jsonl 合并为 `Nortu Vocabulary Merged.jsonl`，见 `web/data/vocabulary.download.ts`）
- 语法稿：`web/assets/grammar/*.nobject`（行式 nobject 格式，原样放进来即可，构建时随语法页 chunk 打包，读取时由 `GrammarDesktopPage/grammar.parser.ts` 解析）；正文里的词 hover 会弹词条卡，数据复用上面那份词汇表
- 滚动条：`overlayscrollbars` + `overlayscrollbars-react`，全站只有 `web/components/ScrollArea/` 这一份皮肤；整页、语法页左右两栏、关系图、弹窗都用它，新写滚动区请改用 `<ScrollArea>`，别再写原生 `overflow: auto`。整页那层钉在 `App.tsx` 的 `.viewport`（`100dvh`），文档本身不再滚动；窄窗的横向滚动也走这一层（内容层 `.viewportContent` 保留 1000px 宽度下限，`html/body` 不再写 `min-width`，否则会冒出原生横条）；触屏设备（`hover: none` + `pointer: coarse`）不初始化 OverlayScrollbars，组件退化成 `overflow: auto` 的外壳，滚动条交给系统
- 图标：`@remixicon/react`
- 弹窗：壳统一走 `web/components/Dialog/`（遮罩、portal、锁页面滚动、白卡、标题行、关闭钮、副标题），各弹窗只写内容排版与最大宽度；关闭方式只有右上角的 ×，点遮罩、按 Esc 都不关
- 路由：`react-router-dom` v7，`BrowserRouter`（真实路径，无 `#`），入口 `web/App.tsx`

## 路由

| 路径 | 组件 | 说明 |
| --- | --- | --- |
| `/` | `web/pages/HomeDesktopPage/`、`web/pages/HomeMobilePage/` | 首页：视图模式存 `localStorage` 的 `siteNortu:viewMode`（`web/viewMode.ts`），有值就用它，没有再按页面宽度猜一次；界面语言（中 / En）存 `siteNortu:language`（`web/language.ts`），右上角 `LanguageSwitch` 滑块在版本切换钮左边，桌面版与移动版共用；移动版为手机屏（宽屏居中 480 封顶，窄屏铺满），两版均静态 import（入口页不做懒加载） |
| `/grammar` | `web/pages/GrammarDesktopPage/`、`web/pages/GrammarMobilePage/` | 语法页：左列篇目卡，右侧渲染成品稿（首页「自由语语法」卡直达） |
| `/scriptor` | `web/pages/ScriptorPage/`、`web/pages/ScriptorMobilePage/` | 打字机：原始纯文本 → 分词配置 → 语块化内容三步，目前只到输出语块化内容为止；桌面 / 移动共用三步编辑器，文案按界面语言（中 / En）取（见 `web/i18n/scriptor.ts`） |
| `/test` | `web/pages/TestPage/` | 测试页，`React.lazy` 按需加载，仅用于验证路由 |
| `*` | `App.tsx` 内 `NotFound` | 兜底提示 + 回首页 |

- `basename` 取 `import.meta.env.BASE_URL`（构建 `/nortu`、dev/preview `/`），新增路由不用关心部署路径
- 除首页外的新页面一律 `lazy(() => import("./pages/XxxPage/XxxPage.tsx"))`，保证进站只下载当前页的 chunk
- 路由间共享状态：Provider 包在 `<Routes>` 外层（见 `App.tsx` 注释），切页不会重挂
- **GitHub Pages 没有 SPA fallback**：深链接/刷新靠 `public/404.html` 把 `/nortu/xxx` 改写为 `/nortu/?/xxx` 跳回 `index.html`，再由 `index.html` 里的内联脚本 `replaceState` 还原成 `/nortu/xxx`。`public/404.html` 必须随 `dist/` 一起发布到目标仓库根目录，且脚本里的 `pathSegmentsToKeep` 固定为 `1`（对应 `/nortu/` 这一级子路径）

## 本地开发

```bash
pnpm install
pnpm dev      # dev 实例：http://localhost:220，热更新
pnpm build    # 类型检查 + 构建到 dist/
pnpm preview  # 预览构建产物：http://localhost:222/nortu/
```

`preview` 脚本固定带 `--base=/nortu/`：preview 的 `command` 是 `serve`，`vite.config.ts` 里只能给 dev 用根路径，而 `dist/` 的资源 URL 是 `/nortu/assets/...`，不传 base 会白屏。

两个端口都开了 `strictPort`，端口被占会直接报错而不是自动 +1。

## 发布

与 `site-home` 一致：本仓库只放源码，**不配 GitHub Actions、不写 workflow**，发布由本地手动构建后把 `dist/` 内容搬到目标 Pages 仓库。

- 目标仓库：`nortu`（GitHub Pages 项目页，线上地址 `https://oustr.github.io/nortu/`）
- 因为挂在 `/nortu/` 子路径下，`vite.config.ts` 里 `build` 时 `base` 固定为 `/nortu/`；dev 走根路径，preview 由脚本传 `--base=/nortu/` 与线上对齐
- 发布步骤：

```bash
pnpm build
# 把 dist/ 里的内容（含 index.html、assets/）连同 .nojekyll 覆盖到 ../nortu
```
