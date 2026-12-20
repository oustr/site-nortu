import nozuSansUrl from "../assets/fonts/nozu-sans-nortu.woff2?url";

/** 一张首页资源卡：桌面版与移动版共用同一份数据 */
export interface ResourceLink {
  /** 卡片第一行：资源类别，缺省时这一行不渲染 */
  label?: string;
  /** 卡片第二行：资源名称 */
  title: string;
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
}

/** 首页一个资源大类：一个 Nortu 语词标题加若干行卡片 */
export interface ResourceSection {
  /** 大类标题里的 Nortu 语词，字号比中文大一档 */
  word: string;
  /** 大类标题 */
  title: string;
  /** 按行分组的卡片；每一行单独居中，行数自由 */
  rows: ResourceLink[][];
}

export const homeSections: ResourceSection[] = [
  {
    word: "zoxıg",
    title: "基建",
    rows: [
      [
        {
          title: "自由语词汇表",
          author: "Nosto",
          /* 站内词汇表页：搜索、筛选、下载 JSONL 都在那一页 */
          to: "/vocabulary",
        },
        {
          title: "自由语语法",
          author: "Nosto",
          /* 站内语法页：左列篇目、右侧成品稿 */
          to: "/grammar",
        },
        {
          title: "自由语统合教程",
          author: "酱的不卷",
          href: "https://nortu-tutorial.app.workbuddy.host/?sharecode=TJF5HBUTRG&shareId=ced02542112346ba9f608cf212de9a82",
        },
        {
          label: "WOFF2自由语字体",
          title: "Nozu硬黑体",
          author: "Nosto",
          href: nozuSansUrl,
          download: "Nozu Sans for Nortu.woff2",
        },
      ],
    ],
  },
  {
    word: "vıuz",
    title: "工具",
    rows: [
      [
        {
          title: "Nortu 词匠",
          author: "Uriel",
          href: "https://nortu-lexicon.github.io/cidian/",
        },
      ],
    ],
  },
  {
    word: "uzgo",
    title: "游戏",
    rows: [
      /* 第一行：两个「多邻国」 */
      [
        {
          label: "自由语“多邻国”",
          title: "『诺斯通』",
          author: "酱的不卷",
          href: "https://nortu-free-language-l1-2.app.workbuddy.host/?sharecode=TNWRVMOI4N&shareId=b9a912e4a4844f22ac2017fd7985e543",
        },
        {
          label: "“安卓版多邻国”",
          title: "LanguageForge",
          author: "九列茉芙",
          href: "https://github.com/Myoslatal/language_forge/releases",
        },
      ],
      /* 第二行：其余三款 */
      [
        {
          title: "Nortu花园",
          author: "酱的不卷",
          href: "https://nortu-garden.app.workbuddy.host/?sharecode=SNL77WKJI3&shareId=f9b6a709919941c4b2a524a1b0d07c5b",
        },
        {
          label: "土豆农场",
          title: "orgoz su-nonz",
          author: "Nosto",
          href: "https://workbuddy.link/p/7HgSXDrvI9h9jGaqaNhYMK?source=2",
        },
        {
          label: "文字游戏",
          title: "寻字 · Nortu",
          author: "酱的不卷",
          href: "https://nortu-word-find.app.workbuddy.host/?sharecode=S2HCBO7P27&shareId=79041b90b0ac4c29a1750288bc9c6209",
        },
      ],
    ],
  },
  {
    word: "uoxro",
    title: "媒体",
    /* 目前只有一条：站外 B站视频，点开新标签页 */
    rows: [
      [
        {
          title: "Invor Ux'uv Uxonı",
          author: "Old_Ma_Studio",
          href: "https://www.bilibili.com/video/BV1eeC2zmEkz",
        },
      ],
    ],
  },
];
