import qqGroupQrUrl from "../../assets/images/qq-group-nortu.svg?url";
import qqChannelQrUrl from "../../assets/images/qq-channel-nortu.svg?url";
import qqGroupTextbookQrUrl from "../../assets/images/qq-group-textbook-nortu.svg?url";
/** 二维码原文：https://qm.qq.com/q/2ELrx5kbTy */
import qqGroupInguQrUrl from "../../assets/images/qq-group-ingu-nortu.svg?url";
import { ContactKey } from "../../i18n/contact.ts";
import type { LocalizedContactText } from "../../i18n/contact.ts";

/** 一张联系方式卡：平台名 + 浅灰副标题 + 一条主内容（点卡片复制这条） */
export interface ContactCard {
  label: LocalizedContactText;
  desc?: LocalizedContactText;
  value: string;
  /** 值开头的浅色前缀（如 https://）；复制时仍复制完整的 value */
  prefix?: string;
}

/** 合并块里的一行：平台名 + 用户名 + 账号（点这一行只复制账号） */
export interface ContactRowItem {
  label: LocalizedContactText;
  /** 用户名；邮箱这类没有用户名的平台可缺省 */
  name?: string;
  value: string;
}

/** 合并块：同一个人的各平台联络方式归在一起，逐行复制 */
export interface ContactBlock {
  heading: string;
  rows: ContactRowItem[];
}

/** 联络大块里的单个条目：有二维码的左二维码右文字，没二维码的只排文字 */
export interface QQGroupInfo {
  name: string;
  value: string;
  qrUrl?: string;
  caption?: LocalizedContactText;
  /** 名称 / 号码前的字段名（如「频道名：」），缺省不显示 */
  nameLabel?: LocalizedContactText;
  valueLabel?: LocalizedContactText;
  /** 紧贴名称下方的浅色注释（如使用语言限制） */
  note?: LocalizedContactText;
}

/** 联络大块：一个平台标题下拆成若干小块，每块独立复制自己的号码 */
export interface QQGroupBlockInfo {
  label: LocalizedContactText;
  groups: QQGroupInfo[];
}

/** 自由语及作者：QQ群 */
export const authorQQGroupBlock: QQGroupBlockInfo = {
  label: { key: ContactKey.BlockQQGroup },
  groups: [
    {
      name: "自由语（Nortu）讨论群",
      value: "1048896534",
      qrUrl: qqGroupQrUrl,
      caption: { key: ContactKey.CaptionScanGroup },
    },
    {
      name: "Nortu ıngu",
      value: "1102437537",
      qrUrl: qqGroupInguQrUrl,
      caption: { key: ContactKey.CaptionScanGroup },
      note: { key: ContactKey.NoteInguGroup },
    },
  ],
};

/** 自由语社区：腾讯频道 */
export const tencentChannelBlock: QQGroupBlockInfo = {
  label: { key: ContactKey.BlockTencentChannel },
  groups: [
    {
      name: "自由语",
      value: "pd37088142",
      qrUrl: qqChannelQrUrl,
      caption: { key: ContactKey.CaptionScanChannel },
      nameLabel: { key: ContactKey.FieldChannelName },
      valueLabel: { key: ContactKey.FieldChannelId },
    },
  ],
};

/** 自由语社区：QQ群 */
export const communityQQGroupBlock: QQGroupBlockInfo = {
  label: { key: ContactKey.BlockQQGroup },
  groups: [
    {
      name: "自由语教材编写群",
      value: "1138615663",
      qrUrl: qqGroupTextbookQrUrl,
      caption: { key: ContactKey.CaptionScanGroup },
    },
  ],
};

export const authorBlock: ContactBlock = {
  heading: "Nosto",
  rows: [
    { label: { text: "X" }, name: "nosto", value: "nosto__" },
    {
      label: { key: ContactKey.PlatformBilibili },
      name: "nosto_",
      value: "3546889005828619",
    },
    {
      label: { key: ContactKey.PlatformXiaohongshu },
      name: "nosto",
      value: "nosto_",
    },
    {
      label: { key: ContactKey.PlatformDouyin },
      name: "nosto",
      value: "nosto",
    },
  ],
};

export const websiteCard: ContactCard = {
  label: { key: ContactKey.CardWebsite },
  prefix: "https://",
  value: "https://oustr.github.io/nortu",
};

/** 社区衍生：QQ群 */
export const derivedQQGroupBlock: QQGroupBlockInfo = {
  label: { key: ContactKey.BlockQQGroup },
  groups: [
    {
      name: "社区自由语讨论群 Onarige-soro ote Anoz'i Noruts",
      value: "1134401051",
    },
    {
      name: "奶蛙自由语",
      value: "1138682380",
    },
  ],
};

export const contributorBlocks: ContactBlock[] = [
  {
    heading: "酱的不卷",
    rows: [
      {
        label: { key: ContactKey.PlatformBilibili },
        name: "酱的不卷",
        value: "3707006902864287",
      },
    ],
  },
  {
    heading: "九列茉芙",
    rows: [{ label: { text: "GitHub" }, name: "Myoslatal", value: "Myoslatal" }],
  },
  {
    heading: "Old_Ma_Studio",
    rows: [
      {
        label: { key: ContactKey.PlatformBilibili },
        name: "Old_Ma_Studio",
        value: "3546891694377150",
      },
    ],
  },
  {
    heading: "Uriel",
    rows: [{ label: { key: ContactKey.PlatformEmail }, value: "vjinit@163.com" }],
  },
];
