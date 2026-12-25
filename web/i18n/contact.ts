import type { Lang } from "../language.ts";

/**
 * 联系方式弹窗用到的翻译 key。
 * 弹窗在首页与各子页面都会出现，所以单独成表，不并进首页的 `home.ts`。
 */
export const enum ContactKey {
  DialogTitle = "dialogTitle",
  SectionAuthor = "sectionAuthor",
  SectionAuthorNote = "sectionAuthorNote",
  SectionContributors = "sectionContributors",
  SectionCommunity = "sectionCommunity",
  SectionCommunityNote = "sectionCommunityNote",
  SectionDerived = "sectionDerived",
  SectionDerivedNote = "sectionDerivedNote",
  CardWebsite = "cardWebsite",
  BlockQQGroup = "blockQQGroup",
  BlockTencentChannel = "blockTencentChannel",
  CaptionScanGroup = "captionScanGroup",
  CaptionScanChannel = "captionScanChannel",
  NoteInguGroup = "noteInguGroup",
  FieldChannelName = "fieldChannelName",
  FieldChannelId = "fieldChannelId",
  PlatformBilibili = "platformBilibili",
  PlatformXiaohongshu = "platformXiaohongshu",
  PlatformDouyin = "platformDouyin",
  PlatformEmail = "platformEmail",
  MobileLongPressSave = "mobileLongPressSave",
  Aria_Close = "ariaClose",
  Aria_CopyCard = "ariaCopyCard",
  Aria_CopyGroupItem = "ariaCopyGroupItem",
  Aria_CopyRow = "ariaCopyRow",
  Aria_QrAlt = "ariaQrAlt",
}

/** 联系方式弹窗文案表：每个 key 都必须在每种语言里给出译文，漏写会直接报类型错误 */
export interface ContactText {
  [ContactKey.DialogTitle]: string;
  [ContactKey.SectionAuthor]: string;
  [ContactKey.SectionAuthorNote]: string;
  [ContactKey.SectionContributors]: string;
  [ContactKey.SectionCommunity]: string;
  [ContactKey.SectionCommunityNote]: string;
  [ContactKey.SectionDerived]: string;
  [ContactKey.SectionDerivedNote]: string;
  [ContactKey.CardWebsite]: string;
  [ContactKey.BlockQQGroup]: string;
  [ContactKey.BlockTencentChannel]: string;
  [ContactKey.CaptionScanGroup]: string;
  [ContactKey.CaptionScanChannel]: string;
  [ContactKey.NoteInguGroup]: string;
  [ContactKey.FieldChannelName]: string;
  [ContactKey.FieldChannelId]: string;
  [ContactKey.PlatformBilibili]: string;
  [ContactKey.PlatformXiaohongshu]: string;
  [ContactKey.PlatformDouyin]: string;
  [ContactKey.PlatformEmail]: string;
  [ContactKey.MobileLongPressSave]: string;
  [ContactKey.Aria_Close]: string;
  [ContactKey.Aria_CopyCard]: (label: string, value: string) => string;
  [ContactKey.Aria_CopyGroupItem]: (
    blockLabel: string,
    groupName: string,
    value: string
  ) => string;
  [ContactKey.Aria_CopyRow]: (
    heading: string,
    label: string,
    namePart: string,
    value: string
  ) => string;
  [ContactKey.Aria_QrAlt]: (name: string, value: string) => string;
}

/** 联系方式弹窗各语言的翻译表 */
export const LANG_TO_CONTACT_TEXT_MAP: Record<Lang, ContactText> = {
  zh: {
    [ContactKey.DialogTitle]: "联系方式",
    [ContactKey.SectionAuthor]: "自由语及作者",
    [ContactKey.SectionAuthorNote]: "Nosto直接维护的目前只有这些~",
    [ContactKey.SectionContributors]: "自由语贡献者",
    [ContactKey.SectionCommunity]: "自由语社区",
    [ContactKey.SectionCommunityNote]: "社区自发维护，感谢大家支持~",
    [ContactKey.SectionDerived]: "社区衍生",
    [ContactKey.SectionDerivedNote]: "社区对标准自由语改造后的衍生语言",
    [ContactKey.CardWebsite]: "官网",
    [ContactKey.BlockQQGroup]: "QQ群",
    [ContactKey.BlockTencentChannel]: "腾讯频道",
    [ContactKey.CaptionScanGroup]: "扫码进群噢",
    [ContactKey.CaptionScanChannel]: "扫码加入频道",
    [ContactKey.NoteInguGroup]: "此群只使用自由语交流~",
    [ContactKey.FieldChannelName]: "频道名：",
    [ContactKey.FieldChannelId]: "频道号：",
    [ContactKey.PlatformBilibili]: "B站",
    [ContactKey.PlatformXiaohongshu]: "小红书",
    [ContactKey.PlatformDouyin]: "抖音",
    [ContactKey.PlatformEmail]: "邮箱",
    [ContactKey.MobileLongPressSave]: "长按可保存",
    [ContactKey.Aria_Close]: "关闭",
    [ContactKey.Aria_CopyCard]: (label, value) => `复制 ${label}：${value}`,
    [ContactKey.Aria_CopyGroupItem]: (blockLabel, groupName, value) =>
      `复制 ${blockLabel} ${groupName}：${value}`,
    [ContactKey.Aria_CopyRow]: (heading, label, namePart, value) =>
      `复制 ${heading} 的 ${label}：${namePart}${value}`,
    [ContactKey.Aria_QrAlt]: (name, value) => `${name} ${value} 二维码`,
  },
  en: {
    [ContactKey.DialogTitle]: "Contact",
    [ContactKey.SectionAuthor]: "Nortu & Author",
    [ContactKey.SectionAuthorNote]:
      "The following are currently the only ones directly maintained by Nosto",
    [ContactKey.SectionContributors]: "Nortu Contributors",
    [ContactKey.SectionCommunity]: "Nortu Community",
    [ContactKey.SectionCommunityNote]:
      "Maintained by the community — thanks to everyone for your support",
    [ContactKey.SectionDerived]: "Community Derivatives",
    [ContactKey.SectionDerivedNote]:
      "Derivative languages adapted from Standard Nortu by the community",
    [ContactKey.CardWebsite]: "Website",
    [ContactKey.BlockQQGroup]: "QQ Group",
    [ContactKey.BlockTencentChannel]: "Tencent Channel",
    [ContactKey.CaptionScanGroup]: "Scan to join",
    [ContactKey.CaptionScanChannel]: "Scan to join",
    [ContactKey.NoteInguGroup]: "Uses Nortu only",
    [ContactKey.FieldChannelName]: "Channel name: ",
    [ContactKey.FieldChannelId]: "Channel ID: ",
    [ContactKey.PlatformBilibili]: "Bilibili",
    [ContactKey.PlatformXiaohongshu]: "Xiaohongshu",
    [ContactKey.PlatformDouyin]: "Douyin",
    [ContactKey.PlatformEmail]: "Email",
    [ContactKey.MobileLongPressSave]: "Long-press\nto save",
    [ContactKey.Aria_Close]: "Close",
    [ContactKey.Aria_CopyCard]: (label, value) => `Copy ${label}: ${value}`,
    [ContactKey.Aria_CopyGroupItem]: (blockLabel, groupName, value) =>
      `Copy ${blockLabel} ${groupName}: ${value}`,
    [ContactKey.Aria_CopyRow]: (heading, label, namePart, value) =>
      `Copy ${label} of ${heading}: ${namePart}${value}`,
    [ContactKey.Aria_QrAlt]: (name, value) => `QR code for ${name} ${value}`,
  },
};

/** 纯字符串译文对应的 key（排除带参数的 aria 模板函数） */
type ContactStringKey = Exclude<
  ContactKey,
  | ContactKey.Aria_CopyCard
  | ContactKey.Aria_CopyGroupItem
  | ContactKey.Aria_CopyRow
  | ContactKey.Aria_QrAlt
>;

/**
 * 多语言文本引用：给 key 走词条表取当前语言译文，给 text 则原样显示
 * （人名、专名、群名等不随界面语言变化的文本）。
 */
export type LocalizedContactText =
  | { key: ContactStringKey }
  | { text: string };

/** 按当前语言的词条表把文本引用解析成展示字符串 */
export const resolveContactText = (
  value: LocalizedContactText,
  texts: ContactText
): string => ("key" in value ? texts[value.key] : value.text);
