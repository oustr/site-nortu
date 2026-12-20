import qqGroupQrUrl from "../../assets/images/qq-group-nortu.svg?url";
import qqChannelQrUrl from "../../assets/images/qq-channel-nortu.svg?url";
import qqGroupTextbookQrUrl from "../../assets/images/qq-group-textbook-nortu.svg?url";
/** 二维码原文：https://qm.qq.com/q/2ELrx5kbTy */
import qqGroupInguQrUrl from "../../assets/images/qq-group-ingu-nortu.svg?url";

/** 一张联系方式卡：平台名 + 浅灰副标题 + 一条主内容（点卡片复制这条） */
export interface ContactCard {
  label: string;
  desc?: string;
  value: string;
  /** 值开头的浅色前缀（如 https://）；复制时仍复制完整的 value */
  prefix?: string;
}

/** 合并块里的一行：平台名 + 用户名 + 账号（点这一行只复制账号） */
export interface ContactRowItem {
  label: string;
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
  caption?: string;
  /** 名称 / 号码前的字段名（如「频道名：」），缺省不显示 */
  nameLabel?: string;
  valueLabel?: string;
  /** 紧贴名称下方的浅色注释（如使用语言限制） */
  note?: string;
}

/** 联络大块：一个平台标题下拆成若干小块，每块独立复制自己的号码 */
export interface QQGroupBlockInfo {
  label: string;
  groups: QQGroupInfo[];
}

/** 自由语及作者：QQ群 */
export const authorQQGroupBlock: QQGroupBlockInfo = {
  label: "QQ群",
  groups: [
    {
      name: "自由语（Nortu）讨论群",
      value: "1048896534",
      qrUrl: qqGroupQrUrl,
      caption: "扫码进群噢",
    },
    {
      name: "Nortu ıngu",
      value: "1102437537",
      qrUrl: qqGroupInguQrUrl,
      caption: "扫码进群噢",
      note: "此群只使用自由语交流~",
    },
  ],
};

/** 自由语社区：腾讯频道 */
export const tencentChannelBlock: QQGroupBlockInfo = {
  label: "腾讯频道",
  groups: [
    {
      name: "自由语",
      value: "pd37088142",
      qrUrl: qqChannelQrUrl,
      caption: "扫码加入频道",
      nameLabel: "频道名：",
      valueLabel: "频道号：",
    },
  ],
};

/** 自由语社区：QQ群 */
export const communityQQGroupBlock: QQGroupBlockInfo = {
  label: "QQ群",
  groups: [
    {
      name: "自由语教材编写群",
      value: "1138615663",
      qrUrl: qqGroupTextbookQrUrl,
      caption: "扫码进群噢",
    },
  ],
};

export const authorBlock: ContactBlock = {
  heading: "Nosto",
  rows: [
    { label: "X", name: "nosto", value: "nosto__" },
    { label: "B站", name: "nosto_", value: "3546889005828619" },
    { label: "小红书", name: "nosto", value: "nosto_" },
    { label: "抖音", name: "nosto", value: "nosto" },
  ],
};

export const websiteCard: ContactCard = {
  label: "官网",
  prefix: "https://",
  value: "https://oustr.github.io/nortu",
};

/** 社区衍生：QQ群 */
export const derivedQQGroupBlock: QQGroupBlockInfo = {
  label: "QQ群",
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
    rows: [{ label: "B站", name: "酱的不卷", value: "3707006902864287" }],
  },
  {
    heading: "九列茉芙",
    rows: [{ label: "GitHub", name: "Myoslatal", value: "Myoslatal" }],
  },
  {
    heading: "Old_Ma_Studio",
    rows: [{ label: "B站", name: "Old_Ma_Studio", value: "3546891694377150" }],
  },
  {
    heading: "Uriel",
    rows: [{ label: "邮箱", value: "vjinit@163.com" }],
  },
];
