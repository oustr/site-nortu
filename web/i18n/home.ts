import type { Lang } from "../language.ts";

/**
 * 首页用到的所有翻译 key。
 * 页面上的多语言文案统一从这里取，data 文件里也只放 key，不再按语言复制整份数据。
 * 无障碍名称统一用 `Aria_` 前缀，排在最后。
 */
export const enum HomeKey {
  VersionDesktop = "versionDesktop",
  VersionMobile = "versionMobile",
  HeadingSub = "headingSub",
  SectionInfrastructure = "sectionInfrastructure",
  SectionTools = "sectionTools",
  SectionGames = "sectionGames",
  SectionVideos = "sectionVideos",
  CardVocabulary = "cardVocabulary",
  CardGrammar = "cardGrammar",
  CardTutorial = "cardTutorial",
  CardScriptor = "cardScriptor",
  CardFontLabel = "cardFontLabel",
  CardFontTitle = "cardFontTitle",
  FontDialogTitle = "fontDialogTitle",
  FontTtfDesc = "fontTtfDesc",
  FontWoff2Desc = "fontWoff2Desc",
  CardLexicon = "cardLexicon",
  CardDuolingoLabel = "cardDuolingoLabel",
  CardDuolingoTitle = "cardDuolingoTitle",
  CardLanguageForgeLabel = "cardLanguageForgeLabel",
  CardGarden = "cardGarden",
  CardPotatoFarmLabel = "cardPotatoFarmLabel",
  CardWordFindLabel = "cardWordFindLabel",
  CardWordFindTitle = "cardWordFindTitle",
  CardWordleTitle = "cardWordleTitle",
  Aria_SwitchToMobile = "ariaSwitchToMobile",
  Aria_SwitchToDesktop = "ariaSwitchToDesktop",
  Aria_LanguageSwitch = "ariaLanguageSwitch",
  Aria_Logo = "ariaLogo",
  Aria_Contact = "ariaContact",
  Aria_Close = "ariaClose",
}

/** 首页文案表：每个 key 都必须在每种语言里给出译文，漏写会直接报类型错误 */
export interface HomePageText {
  [HomeKey.VersionDesktop]: string;
  [HomeKey.VersionMobile]: string;
  [HomeKey.HeadingSub]: string;
  [HomeKey.SectionInfrastructure]: string;
  [HomeKey.SectionTools]: string;
  [HomeKey.SectionGames]: string;
  [HomeKey.SectionVideos]: string;
  [HomeKey.CardVocabulary]: string;
  [HomeKey.CardGrammar]: string;
  [HomeKey.CardTutorial]: string;
  [HomeKey.CardScriptor]: string;
  [HomeKey.CardFontLabel]: string;
  [HomeKey.CardFontTitle]: string;
  [HomeKey.FontDialogTitle]: string;
  [HomeKey.FontTtfDesc]: string;
  [HomeKey.FontWoff2Desc]: string;
  [HomeKey.CardLexicon]: string;
  [HomeKey.CardDuolingoLabel]: string;
  [HomeKey.CardDuolingoTitle]: string;
  [HomeKey.CardLanguageForgeLabel]: string;
  [HomeKey.CardGarden]: string;
  [HomeKey.CardPotatoFarmLabel]: string;
  [HomeKey.CardWordFindLabel]: string;
  [HomeKey.CardWordFindTitle]: string;
  [HomeKey.CardWordleTitle]: string;
  [HomeKey.Aria_SwitchToMobile]: string;
  [HomeKey.Aria_SwitchToDesktop]: string;
  [HomeKey.Aria_LanguageSwitch]: string;
  [HomeKey.Aria_Logo]: string;
  [HomeKey.Aria_Contact]: string;
  [HomeKey.Aria_Close]: string;
}

/** 首页各语言的翻译表 */
export const LANG_TO_HOME_PAGE_TEXT_MAP: Record<Lang, HomePageText> = {
  zh: {
    [HomeKey.VersionDesktop]: "桌面版",
    [HomeKey.VersionMobile]: "移动版",
    /* 标题下的语言名：中文版显示「自由语」，英文版显示发音 */
    [HomeKey.HeadingSub]: "自由语",
    [HomeKey.SectionInfrastructure]: "基建",
    [HomeKey.SectionTools]: "工具",
    [HomeKey.SectionGames]: "游戏",
    [HomeKey.SectionVideos]: "视频",
    [HomeKey.CardVocabulary]: "自由语词汇表",
    [HomeKey.CardGrammar]: "自由语语法",
    [HomeKey.CardTutorial]: "自由语统合教程",
    [HomeKey.CardScriptor]: "自由语打字机",
    [HomeKey.CardFontLabel]: "自由语字体",
    [HomeKey.CardFontTitle]: "Nozu硬黑体",
    [HomeKey.FontDialogTitle]: "下载字体",
    [HomeKey.FontTtfDesc]: "TrueType 字体 · 可安装到系统",
    [HomeKey.FontWoff2Desc]: "Web 字体 · 体积更小，适合网页使用",
    [HomeKey.CardLexicon]: "Nortu 词匠",
    [HomeKey.CardDuolingoLabel]: "自由语“多邻国”",
    [HomeKey.CardDuolingoTitle]: "『诺斯通』",
    [HomeKey.CardLanguageForgeLabel]: "“安卓版多邻国”",
    [HomeKey.CardGarden]: "Nortu花园",
    [HomeKey.CardPotatoFarmLabel]: "土豆农场",
    [HomeKey.CardWordFindLabel]: "文字游戏",
    [HomeKey.CardWordFindTitle]: "寻字 · Nortu",
    [HomeKey.CardWordleTitle]: "自由语 Wordle",
    [HomeKey.Aria_SwitchToMobile]: "切换到移动版",
    [HomeKey.Aria_SwitchToDesktop]: "切换到桌面版",
    [HomeKey.Aria_LanguageSwitch]: "语言切换",
    [HomeKey.Aria_Logo]: "查看自由语 logo 比例",
    [HomeKey.Aria_Contact]: "联系方式",
    [HomeKey.Aria_Close]: "关闭",
  },
  en: {
    [HomeKey.VersionDesktop]: "Desktop",
    [HomeKey.VersionMobile]: "Mobile",
    [HomeKey.HeadingSub]: "/ˈnoluts/",
    [HomeKey.SectionInfrastructure]: "Infra",
    [HomeKey.SectionTools]: "Tools",
    [HomeKey.SectionGames]: "Games",
    [HomeKey.SectionVideos]: "Videos",
    [HomeKey.CardVocabulary]: "Nortu Vocab",
    [HomeKey.CardGrammar]: "Nortu Grammar",
    [HomeKey.CardTutorial]: "Nortu Tutorial",
    [HomeKey.CardScriptor]: "Nortu Typewriter",
    [HomeKey.CardFontLabel]: "Nortu font",
    [HomeKey.CardFontTitle]: "Nozu Sans",
    [HomeKey.FontDialogTitle]: "Download font",
    [HomeKey.FontTtfDesc]: "TrueType font · install on desktop",
    [HomeKey.FontWoff2Desc]: "Web font · smaller, for web use",
    [HomeKey.CardLexicon]: "Nortu 词匠",
    [HomeKey.CardDuolingoLabel]: "Nortu “Duolingo”",
    [HomeKey.CardDuolingoTitle]: "『诺斯通』",
    [HomeKey.CardLanguageForgeLabel]: "“Android Duolingo”",
    [HomeKey.CardGarden]: "Nortu Garden",
    [HomeKey.CardPotatoFarmLabel]: "Potato Farm",
    [HomeKey.CardWordFindLabel]: "Word Game",
    [HomeKey.CardWordFindTitle]: "寻字 · Nortu",
    [HomeKey.CardWordleTitle]: "Nortu Wordle",
    [HomeKey.Aria_SwitchToMobile]: "Switch to mobile layout",
    [HomeKey.Aria_SwitchToDesktop]: "Switch to desktop layout",
    [HomeKey.Aria_LanguageSwitch]: "Language",
    [HomeKey.Aria_Logo]: "View Nortu logo proportions",
    [HomeKey.Aria_Contact]: "Contact",
    [HomeKey.Aria_Close]: "Close",
  },
};

/**
 * 多语言文本引用：给 key 走词条表取当前语言译文，给 text 则原样显示
 * （人名、专名、语言名等不随界面语言变化的文本）。
 */
export type LocalizedText = { key: HomeKey } | { text: string };

/** 按当前语言的词条表把文本引用解析成展示字符串 */
export const resolveText = (value: LocalizedText, texts: HomePageText): string =>
  "key" in value ? texts[value.key] : value.text;
