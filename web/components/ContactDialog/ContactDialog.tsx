import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { RiCheckLine, RiFileCopyLine } from "@remixicon/react";
import Dialog from "../Dialog/Dialog.tsx";
import styles from "./ContactDialog.module.scss";
import {
  authorBlock,
  authorQQGroupBlock,
  communityQQGroupBlock,
  contributorBlocks,
  derivedQQGroupBlock,
  tencentChannelBlock,
  websiteCard,
} from "./contactData.ts";
import type {
  ContactBlock,
  ContactCard,
  QQGroupBlockInfo,
} from "./contactData.ts";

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
          <span className={styles.cardValue}>
            {card.prefix && card.value.startsWith(card.prefix) ? (
              <>
                <span className={styles.cardValuePrefix}>{card.prefix}</span>
                {card.value.slice(card.prefix.length)}
              </>
            ) : (
              card.value
            )}
          </span>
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
   * 联络大块：标题下拆成若干小块，每块独立复制自己的号码。
   * 有二维码的左二维码右文字，没有二维码的只排文字。
   */
  const renderGroupBlock = (block: QQGroupBlockInfo) => (
    <div key={block.label} className={styles.groupBlock}>
      <span className={styles.groupBlockLabel}>{block.label}</span>
      <div className={styles.groupItems}>
        {block.groups.map((group) => {
          const key = `${block.label}-${group.name}-${group.value}`;
          const copied = copiedKey === key;

          return (
            <button
              key={group.name}
              type="button"
              className={styles.groupItem}
              onClick={() => handleCopy(group.value, key)}
              aria-label={`复制 ${block.label} ${group.name}：${group.value}`}
            >
              {copied ? (
                <RiCheckLine size={16} className={styles.groupCopyActive} />
              ) : (
                <RiFileCopyLine size={16} className={styles.groupCopy} />
              )}
              {group.qrUrl ? (
                <span className={styles.groupBody}>
                  <span className={styles.qr}>
                    <img
                      className={styles.qrImage}
                      src={group.qrUrl}
                      alt={`${group.name} ${group.value} 二维码`}
                      width={84}
                      height={84}
                      loading="lazy"
                    />
                    {group.caption && (
                      <span className={styles.qrCaption}>{group.caption}</span>
                    )}
                  </span>
                  <span className={styles.groupInfo}>
                    <span className={styles.groupName}>
                      {group.nameLabel && (
                        <span className={styles.groupFieldLabel}>
                          {group.nameLabel}
                        </span>
                      )}
                      {group.name}
                    </span>
                    {group.note && (
                      <span className={styles.groupNote}>{group.note}</span>
                    )}
                    <span className={styles.groupValue}>
                      {group.valueLabel && (
                        <span className={styles.groupFieldLabel}>
                          {group.valueLabel}
                        </span>
                      )}
                      {group.value}
                    </span>
                  </span>
                </span>
              ) : (
                <span className={styles.groupText}>
                  <span className={styles.groupName}>
                    {group.nameLabel && (
                      <span className={styles.groupFieldLabel}>
                        {group.nameLabel}
                      </span>
                    )}
                    {group.name}
                  </span>
                  {group.note && (
                    <span className={styles.groupNote}>{group.note}</span>
                  )}
                  <span className={styles.groupValue}>
                    {group.valueLabel && (
                      <span className={styles.groupFieldLabel}>
                        {group.valueLabel}
                      </span>
                    )}
                    {group.value}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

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
              {/* 自由语讨论群：QQ群大块里放两个群小块 */}
              {renderGroupBlock(authorQQGroupBlock)}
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
                  {renderGroupBlock(tencentChannelBlock)}
                  {renderGroupBlock(communityQQGroupBlock)}
                </div>
              </section>
            </div>

            <section className={`${styles.col} ${styles.colDerived}`}>
              <h3 className={styles.sectionTitle}>社区衍生</h3>
              <p className={styles.note}>
                社区自由语，即社区对标准自由语进行改造后的衍生语言
              </p>
              <div className={styles.grid}>
                {renderGroupBlock(derivedQQGroupBlock)}
              </div>
            </section>
          </div>
        </div>
      </div>
    </Dialog>
  );
};

export default ContactDialog;
