import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { RiCheckLine, RiFileCopyLine } from "@remixicon/react";
import Dialog from "../Dialog/Dialog.tsx";
import styles from "./ContactDialog.module.scss";
import qqGroupQrUrl from "../../assets/images/qq-group-nortu.svg?url";
import qqChannelQrUrl from "../../assets/images/qq-channel-nortu.svg?url";
import qqGroupTextbookQrUrl from "../../assets/images/qq-group-textbook-nortu.svg?url";

/** 一张联系方式卡：平台名 + 浅灰副标题 + 一条主内容（点卡片复制这条） */
interface ContactCard {
  label: string;
  desc?: string;
  value: string;
}

/** 合并块里的一行：平台名 + 用户名 + 账号（点这一行只复制账号） */
interface ContactRowItem {
  label: string;
  /** 用户名；邮箱这类没有用户名的平台可缺省 */
  name?: string;
  value: string;
}

/** 合并块：同一个人的各平台联络方式归在一起，逐行复制 */
interface ContactBlock {
  heading: string;
  rows: ContactRowItem[];
}

/** 二维码联络卡：二维码 + 平台名 + 名称 + 号码收在同一张卡里，点卡复制号码 */
interface GroupCardInfo {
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
const groupInfo: GroupCardInfo = {
  label: "QQ群",
  name: "自由语（Nortu）讨论群",
  value: "1048896534",
  qrUrl: qqGroupQrUrl,
  caption: "扫码进群噢",
};

/** 自由语社区：腾讯频道 */
const tencentChannelInfo: GroupCardInfo = {
  label: "腾讯频道",
  name: "自由语",
  value: "pd37088142",
  qrUrl: qqChannelQrUrl,
  caption: "扫码加入频道",
  nameLabel: "频道名：",
  valueLabel: "频道号：",
};

/** 自由语社区：教材编写群 */
const textbookGroupInfo: GroupCardInfo = {
  label: "QQ群",
  name: "自由语教材编写群",
  value: "1138615663",
  qrUrl: qqGroupTextbookQrUrl,
  caption: "扫码进群噢",
};

const authorBlock: ContactBlock = {
  heading: "Nosto",
  rows: [
    { label: "X", name: "nosto", value: "nosto__" },
    { label: "B站", name: "nosto_", value: "3546889005828619" },
    { label: "小红书", name: "nosto", value: "nosto_" },
    { label: "抖音", name: "nosto", value: "nosto" },
  ],
};

const websiteCard: ContactCard = {
  label: "官网",
  value: "oustr.github.io/nortu",
};

const communityCard: ContactCard = {
  label: "QQ群",
  desc: "社区自由语讨论群 Onarige-soro ote Anoz'i Noruts",
  value: "1134401051",
};

const contributorBlocks: ContactBlock[] = [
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

const COPIED_HOLD_MS = 1400;

/*
 * 弹窗最大宽度跟着列数走，刚好包住内部内容，不额外留白：
 *   四列 300 + 28 + 300 + 28 + 300 + 28 + 200 + 56 + 2 = 1242
 *   三列 300 + 28 + 300 + 28 + 200 + 56 + 2 = 914
 *   两列 628 + 56 + 2 = 686
 *   单列 300 + 56 + 2 = 358
 * 数值与 ContactDialog.module.scss 的列宽 / 列间距对应。
 */
const EXTRA_WIDE_MAX_WIDTH = 1242;
const WIDE_MAX_WIDTH = 914;
const MEDIUM_MAX_WIDTH = 686;
const NARROW_MAX_WIDTH = 358;

/** 弹窗遮罩左右各 24px 的留白，可用宽度要扣掉 */
const OVERLAY_PADDING_X = 48;

const getDialogMaxWidth = () => {
  if (typeof window === "undefined") return EXTRA_WIDE_MAX_WIDTH;

  const available = window.innerWidth - OVERLAY_PADDING_X;
  if (available >= EXTRA_WIDE_MAX_WIDTH) return EXTRA_WIDE_MAX_WIDTH;
  if (available >= WIDE_MAX_WIDTH) return WIDE_MAX_WIDTH;
  if (available >= MEDIUM_MAX_WIDTH) return MEDIUM_MAX_WIDTH;
  return NARROW_MAX_WIDTH;
};

const subscribeViewport = (onStoreChange: () => void) => {
  window.addEventListener("resize", onStoreChange);
  return () => window.removeEventListener("resize", onStoreChange);
};

interface ContactDialogProps {
  open: boolean;
  onClose: () => void;
}

/*
 * 联系方式弹窗：遮罩 + 正中白卡。
 * 弹窗挂在 body 上（portal），不受首页排版与点阵层的影响；
 * 打开时锁住页面滚动。
 * 关闭方式只有右上角的 ×：点遮罩、按 Esc 都不关。
 */
const ContactDialog = ({ open, onClose }: ContactDialogProps) => {
  /** 刚复制过的那张卡的 key，用来把图标换成对勾 */
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const dialogMaxWidth = useSyncExternalStore(
    subscribeViewport,
    getDialogMaxWidth,
    () => EXTRA_WIDE_MAX_WIDTH
  );

  /* 关闭时把「已复制」的清掉，下次打开不会停在打勾状态 */
  useEffect(() => {
    if (open) return;

    window.clearTimeout(timerRef.current);
    setCopiedKey(null);
  }, [open]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleCopy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* 剪贴板不可用（非安全上下文等）：什么都不做，别报错打断 */
      return;
    }

    setCopiedKey(key);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(
      () => setCopiedKey(null),
      COPIED_HOLD_MS
    );
  };

  const renderCard = (card: ContactCard) => {
    const key = `${card.label}-${card.value}`;
    const copied = copiedKey === key;

    return (
      <button
        key={key}
        type="button"
        className={styles.card}
        onClick={() => handleCopy(card.value, key)}
        aria-label={`复制 ${card.label}：${card.value}`}
      >
        <span className={styles.cardText}>
          <span className={styles.cardLabel}>{card.label}</span>
          {card.desc && <span className={styles.cardDesc}>{card.desc}</span>}
          <span className={styles.cardValue}>{card.value}</span>
        </span>
        {copied ? (
          <RiCheckLine size={16} className={styles.copyActive} />
        ) : (
          <RiFileCopyLine size={16} className={styles.copy} />
        )}
      </button>
    );
  };

  /*
   * 二维码联络卡：卡头是平台名与复制图标，卡身左边二维码、右边名称与号码。
   * 整张卡仍是一个复制按钮，点哪儿都复制号码。
   */
  const renderGroupCard = (info: GroupCardInfo) => {
    const key = `${info.label}-${info.value}`;
    const copied = copiedKey === key;

    return (
      <button
        key={key}
        type="button"
        className={styles.groupCard}
        onClick={() => handleCopy(info.value, key)}
        aria-label={`复制 ${info.label}：${info.value}`}
      >
        <span className={styles.groupHead}>
          <span className={styles.groupLabel}>{info.label}</span>
          {copied ? (
            <RiCheckLine size={16} className={styles.groupCopyActive} />
          ) : (
            <RiFileCopyLine size={16} className={styles.groupCopy} />
          )}
        </span>
        <span className={styles.groupBody}>
          <span className={styles.qr}>
            <img
              className={styles.qrImage}
              src={info.qrUrl}
              alt={`${info.name} ${info.value} 二维码`}
              width={84}
              height={84}
              loading="lazy"
            />
            <span className={styles.qrCaption}>{info.caption}</span>
          </span>
          <span className={styles.groupInfo}>
            <span className={styles.groupName}>
              {info.nameLabel && (
                <span className={styles.groupFieldLabel}>
                  {info.nameLabel}
                </span>
              )}
              {info.name}
            </span>
            <span className={styles.groupValue}>
              {info.valueLabel && (
                <span className={styles.groupFieldLabel}>
                  {info.valueLabel}
                </span>
              )}
              {info.value}
            </span>
          </span>
        </span>
      </button>
    );
  };

  /* 合并块：一个名字带若干行平台号，点哪行复制哪行 */
  const renderBlock = (block: ContactBlock) => (
    <div key={block.heading} className={styles.block}>
      <span className={styles.blockHeading}>{block.heading}</span>
      <div className={styles.rows}>
        {block.rows.map((row) => {
          const key = `${block.heading}-${row.label}-${row.value}`;
          const copied = copiedKey === key;
          const namePart = row.name ? `${row.name} ` : "";

          return (
            <button
              key={row.label}
              type="button"
              className={styles.row}
              onClick={() => handleCopy(row.value, key)}
              aria-label={`复制 ${block.heading} 的 ${row.label}：${namePart}${row.value}`}
            >
              <span className={styles.rowText}>
                <span className={styles.rowLabel}>{row.label}</span>
                {row.name && <span className={styles.rowName}>{row.name}</span>}
                <span className={styles.rowValue}>{row.value}</span>
              </span>
              {copied ? (
                <RiCheckLine size={14} className={styles.rowIconActive} />
              ) : (
                <RiFileCopyLine size={14} className={styles.rowIcon} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="联系方式"
      maxWidth={dialogMaxWidth}
    >
      <div className={styles.contact}>
        <div className={styles.layout}>
          <section className={styles.col}>
            <h3 className={styles.sectionTitle}>自由语及作者</h3>
            <p className={styles.note}>Nosto直接维护的目前只有这些~</p>
            <div className={styles.grid}>
              {renderCard(websiteCard)}
              {/* 自由语讨论群：二维码与群号合并在同一张卡里 */}
              {renderGroupCard(groupInfo)}
              {renderBlock(authorBlock)}
            </div>
          </section>

          <div className={styles.colRest}>
            <div className={styles.colCommunity}>
              <section className={styles.col}>
                <h3 className={styles.sectionTitle}>自由语贡献者</h3>
                <div className={styles.grid}>
                  {contributorBlocks.map((block) => renderBlock(block))}
                </div>
              </section>

              <section className={`${styles.col} ${styles.subSection}`}>
                <h3 className={styles.sectionTitle}>自由语社区</h3>
                <p className={styles.note}>社区自发维护，感谢大家支持~</p>
                <div className={styles.grid}>
                  {renderGroupCard(tencentChannelInfo)}
                  {renderGroupCard(textbookGroupInfo)}
                </div>
              </section>
            </div>

            <section className={`${styles.col} ${styles.colDerived}`}>
              <h3 className={styles.sectionTitle}>社区衍生</h3>
              <p className={styles.note}>
                社区自由语，即社区对标准自由语进行改造后的衍生语言
              </p>
              <div className={styles.grid}>{renderCard(communityCard)}</div>
            </section>
          </div>
        </div>
      </div>
    </Dialog>
  );
};

export default ContactDialog;
