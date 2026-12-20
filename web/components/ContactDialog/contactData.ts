import qqGroupQrUrl from "../../assets/images/qq-group-nortu.svg?url";
import qqChannelQrUrl from "../../assets/images/qq-channel-nortu.svg?url";
import qqGroupTextbookQrUrl from "../../assets/images/qq-group-textbook-nortu.svg?url";

/** 一张联系方式卡：平台名 + 浅灰副标题 + 一条主内容（点卡片复制这条） */
export interface ContactCard {
  label: string;
  desc?: string;
  value: string;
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

/** 二维码联络卡：二维码 + 平台名 + 名称 + 号码收在同一张卡里，点卡复制号码 */
export interface GroupCardInfo {
  label: string;
  name: string;
  value: string;
  qrUrl: string;
  caption: string;
  /** 名称 / 号码前的字段名（如「频道名：」），缺省不显示 */
  nameLabel?: string;
  valueLabel?: string;
}

/** 自由语讨论群 */
export const groupInfo: GroupCardInfo = {
  label: "QQ群",
  name: "自由语（Nortu）讨论群",
  value: "1048896534",
  qrUrl: qqGroupQrUrl,
  caption: "扫码进群噢",
};

/** 自由语社区：腾讯频道 */
export const tencentChannelInfo: GroupCardInfo = {
  label: "腾讯频道",
  name: "自由语",
  value: "pd37088142",
  qrUrl: qqChannelQrUrl,
  caption: "扫码加入频道",
  nameLabel: "频道名：",
  valueLabel: "频道号：",
};

/** 自由语社区：教材编写群 */
export const textbookGroupInfo: GroupCardInfo = {
  label: "QQ群",
  name: "自由语教材编写群",
  value: "1138615663",
  qrUrl: qqGroupTextbookQrUrl,
  caption: "扫码进群噢",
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
  value: "oustr.github.io/nortu",
};

export const communityCard: ContactCard = {
  label: "QQ群",
  desc: "社区自由语讨论群 Onarige-soro ote Anoz'i Noruts",
  value: "1134401051",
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
