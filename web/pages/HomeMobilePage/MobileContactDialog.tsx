import { useEffect, useId, useRef, useState } from "react";
import { RiCheckLine, RiCloseLine, RiFileCopyLine } from "@remixicon/react";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import {
  authorBlock,
  communityCard,
  contributorBlocks,
  groupInfo,
  tencentChannelInfo,
  textbookGroupInfo,
  websiteCard,
} from "../../components/ContactDialog/contactData.ts";
import type {
  ContactBlock,
  ContactCard,
  GroupCardInfo,
} from "../../components/ContactDialog/contactData.ts";
import styles from "./MobileContactDialog.module.scss";

const COPIED_HOLD_MS = 1400;

interface MobileContactDialogProps {
  onClose: () => void;
}

/**
 * 移动版联系方式弹窗：数据与桌面版共用 contactData，版式收成手机屏内的一列卡片，
 * 所有长度走单位长度。遮罩只压住 `.shell`，关闭方式只有右上角 ✕。
 */
const MobileContactDialog = ({ onClose }: MobileContactDialogProps) => {
  const titleId = useId();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }

    setCopiedKey(key);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(
      () => setCopiedKey(null),
      COPIED_HOLD_MS
    );
  };

  const renderCopyIcon = (copied: boolean) =>
    copied ? (
      <RiCheckLine
        className={`${styles.copyIcon} ${styles.copiedIcon}`}
        aria-hidden="true"
      />
    ) : (
      <RiFileCopyLine className={styles.copyIcon} aria-hidden="true" />
    );

  const renderCard = (card: ContactCard) => {
    const key = `${card.label}-${card.value}`;
    const copied = copiedKey === key;

    return (
      <button
        key={key}
        type="button"
        className={styles.cardButton}
        onClick={() => handleCopy(card.value, key)}
        aria-label={`复制 ${card.label}：${card.value}`}
      >
        <span className={styles.cardHead}>
          <span className={styles.itemLabel}>{card.label}</span>
          {renderCopyIcon(copied)}
        </span>
        {card.desc && <span className={styles.itemDesc}>{card.desc}</span>}
        <span className={styles.itemValue}>{card.value}</span>
      </button>
    );
  };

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
        <span className={styles.cardHead}>
          <span className={styles.itemLabel}>{info.label}</span>
          {renderCopyIcon(copied)}
        </span>
        <span className={styles.groupBody}>
          <span className={styles.qr}>
            <img
              className={styles.qrImage}
              src={info.qrUrl}
              alt={`${info.name} ${info.value} 二维码`}
              loading="lazy"
            />
            <span className={styles.qrCaption}>{info.caption}</span>
          </span>
          <span className={styles.groupInfo}>
            <span className={styles.groupName}>
              {info.nameLabel && (
                <span className={styles.fieldLabel}>{info.nameLabel}</span>
              )}
              {info.name}
            </span>
            <span className={styles.groupValue}>
              {info.valueLabel && (
                <span className={styles.fieldLabel}>{info.valueLabel}</span>
              )}
              {info.value}
            </span>
          </span>
        </span>
      </button>
    );
  };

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
              {renderCopyIcon(copied)}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className={styles.scrim}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.panel}
      >
        <header className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            联系方式
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label="关闭"
          >
            <RiCloseLine className={styles.iconClose} />
          </button>
        </header>

        <ScrollArea className={styles.bodyScroll}>
          <div className={styles.body}>
          <p className={styles.lead}>点一下卡片，把里面的号复制走</p>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>自由语及作者</h3>
            <p className={styles.note}>Nosto直接维护的目前只有这些~</p>
            <div className={styles.stack}>
              {renderCard(websiteCard)}
              {renderGroupCard(groupInfo)}
              {renderBlock(authorBlock)}
            </div>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>自由语贡献者</h3>
            <div className={styles.stack}>
              {contributorBlocks.map((block) => renderBlock(block))}
            </div>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>自由语社区</h3>
            <p className={styles.note}>社区自发维护，感谢大家支持~</p>
            <div className={styles.stack}>
              {renderGroupCard(tencentChannelInfo)}
              {renderGroupCard(textbookGroupInfo)}
            </div>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>社区衍生</h3>
            <p className={styles.note}>
              社区自由语，即社区对标准自由语进行改造后的衍生语言
            </p>
            <div className={styles.stack}>{renderCard(communityCard)}</div>
          </section>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default MobileContactDialog;
