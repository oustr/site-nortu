import nozuSansTtfUrl from "../assets/fonts/Nozu Sans for Nortu 1.002.ttf?url";
import nozuSansWoff2Url from "../assets/fonts/Nozu Sans for Nortu 1.002.woff2?url";
import { HomeKey } from "../i18n/home.ts";
import type { LocalizedText } from "../i18n/home.ts";

/** 一种可下载的字体格式：格式名、说明与打包后的资源地址 */
export interface FontDownload {
  /** 格式短名，如 TTF / WOFF2 */
  format: string;
  /** 格式说明：翻译 key，弹窗里按当前语言显示在格式名下方 */
  description: HomeKey;
  /** 打包后的资源地址 */
  href: string;
  /** 存盘时用的文件名 */
  filename: string;
}

/** 首页字体下载弹窗里的两种格式 */
export const fontDownloads: FontDownload[] = [
  {
    format: "TTF",
    description: HomeKey.FontTtfDesc,
    href: nozuSansTtfUrl,
    filename: "Nozu Sans for Nortu 1.002.ttf",
  },
  {
    format: "WOFF2",
    description: HomeKey.FontWoff2Desc,
    href: nozuSansWoff2Url,
    filename: "Nozu Sans for Nortu 1.002.woff2",
  },
];

/** 一张首页资源卡：桌面版与移动版共用同一份数据 */
export interface ResourceLink {
  /** 卡片第一行：资源类别，缺省时这一行不渲染 */
  label?: LocalizedText;
  /** 卡片第二行：资源名称 */
  title: LocalizedText;
  /** 卡片第三行：作者，渲染为「by xxx」 */
  author: string;
  /** 直接跳转（或下载）的地址；站内页面没有这一项 */
  href?: string;
  /**
   * 站内路由：整张卡跳到本站另一个页面（如 `/grammar`）。
   * 与 `href` 二选一，走 `<Link>` 而不是新标签页。
   */
  to?: string;
  /**
   * 有值表示这是本地文件下载：`href` 是打包后的资源地址，
   * `download` 是存盘时用的文件名，卡片改用下载图标、不在新标签页打开。
   */
  download?: string;
  /**
   * 弹窗入口：点击打开站内弹窗，目前只有字体下载（ttf / woff2 二选一）。
   * 与 `href` / `to` 互斥，卡片同样用下载图标。
   */
  dialog?: "font";
}

/** 首页一个资源大类：一个 Nortu 语词标题加若干行卡片 */
export interface ResourceSection {
  /** 大类标题里的 Nortu 语词，字号比中文大一档 */
  word: string;
  /** 大类标题：翻译 key，译文在 `i18n/home.ts` 里按语言取 */
  title: HomeKey;
  /** 按行分组的卡片；每一行单独居中，行数自由 */
  rows: ResourceLink[][];
}

/*
 * 首页资源只写一份（链接、作者、分组都在这里），
 * 会随语言变化的标题 / 类别只存 HomeKey，渲染时按当前语言查词条表。
 */
export const homeSections: ResourceSection[] = [
  {
    word: "zoxıg",
    title: HomeKey.SectionInfrastructure,
    rows: [
      [
        {
          title: { key: HomeKey.CardVocabulary },
          author: "Nosto",
          /* 站内词汇表页：搜索、筛选、下载 JSONL 都在那一页 */
          to: "/vocabulary",
        },
        {
          title: { key: HomeKey.CardGrammar },
          author: "Nosto",
          /* 站内语法页：左列篇目、右侧成品稿 */
          to: "/grammar",
        },
        {
          title: { key: HomeKey.CardTutorial },
          author: "酱的不卷",
          href: "https://nortu-tutorial.app.workbuddy.host/?sharecode=TJF5HBUTRG&shareId=ced02542112346ba9f608cf212de9a82",
        },
        {
          title: { key: HomeKey.CardScriptor },
          author: "Nosto",
          /* 站内打字机页：原始文本三步语块化 */
          to: "/scriptor",
        },
        {
          label: { key: HomeKey.CardFontLabel },
          title: { key: HomeKey.CardFontTitle },
          author: "Nosto",
          /* 点开弹窗选 TTF / WOFF2 下载 */
          dialog: "font",
        },
      ],
    ],
  },
  {
    word: "vıuz",
    title: HomeKey.SectionTools,
    rows: [
      [
        {
          title: { key: HomeKey.CardLexicon },
          author: "Uriel",
          href: "https://nortu-lexicon.github.io/cidian/",
        },
      ],
    ],
  },
  {
    word: "uzgo",
    title: HomeKey.SectionGames,
    /* 游戏卡不再手动分行，铺满一行四个后自动折到下一行 */
    rows: [
      [
        {
          label: { key: HomeKey.CardDuolingoLabel },
          title: { key: HomeKey.CardDuolingoTitle },
          author: "酱的不卷",
          href: "https://nortu-free-language-l1-2.app.workbuddy.host/?sharecode=TNWRVMOI4N&shareId=b9a912e4a4844f22ac2017fd7985e543",
        },
        {
          label: { key: HomeKey.CardLanguageForgeLabel },
          title: { text: "LanguageForge" },
          author: "九列茉芙",
          href: "https://github.com/Myoslatal/language_forge/releases",
        },
        {
          title: { key: HomeKey.CardGarden },
          author: "酱的不卷",
          href: "https://nortu-garden.app.workbuddy.host/?sharecode=SNL77WKJI3&shareId=f9b6a709919941c4b2a524a1b0d07c5b",
        },
        {
          label: { key: HomeKey.CardPotatoFarmLabel },
          title: { text: "orgoz su-nonz" },
          author: "Nosto",
          href: "https://workbuddy.link/p/7HgSXDrvI9h9jGaqaNhYMK?source=2",
        },
        {
          label: { key: HomeKey.CardWordFindLabel },
          title: { key: HomeKey.CardWordFindTitle },
          author: "酱的不卷",
          href: "https://nortu-word-find.app.workbuddy.host/?sharecode=S2HCBO7P27&shareId=79041b90b0ac4c29a1750288bc9c6209",
        },
        {
          title: { key: HomeKey.CardWordleTitle },
          author: "酱的不卷",
          href: "https://nortu-wordle.app.workbuddy.host/?sharecode=OEYO2KWBSU&shareId=0f411ac358d24ba5a53e5e4c361a1e6e",
        },
      ],
    ],
  },
  {
    word: "uoxro",
    title: HomeKey.SectionVideos,
    /* 目前只有一条：站外 B站视频，点开新标签页 */
    rows: [
      [
        {
          title: { text: "Invor Ux'uv Uxonı" },
          author: "Old_Ma_Studio",
          href: "https://www.bilibili.com/video/BV1eeC2zmEkz",
        },
      ],
    ],
  },
];
