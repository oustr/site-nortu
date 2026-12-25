import { useEffect, useId, useRef, useState } from "react";
import { RiCheckLine, RiCloseLine, RiFileCopyLine } from "@remixicon/react";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import {
  ContactKey,
  LANG_TO_CONTACT_TEXT_MAP,
  resolveContactText,
} from "../../i18n/contact.ts";
import { useLanguage } from "../../language.ts";
import {
  authorBlock,
  authorQQGroupBlock,
  communityQQGroupBlock,
  contributorBlocks,
  derivedQQGroupBlock,
  tencentChannelBlock,
  websiteCard,
} from "../../components/ContactDialog/contactData.ts";
import type {
  ContactBlock,
  ContactCard,
  QQGroupBlockInfo,
} from "../../components/ContactDialog/contactData.ts";
import styles from "./MobileContactDialog.module.scss";

const COPIED_HOLD_MS = 1400;

/**
 * 复制文本：优先用 Clipboard API，失败（如手机局域网 HTTP 非安全上下文）时
 * 退回隐藏 textarea + execCommand，保证复制后卡片能正常切到打勾状态。
 */
const copyText = async (value: string) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* 继续走下面的兜底 */
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, value.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

interface MobileContactDialogProps {
  onClose: () => void;
}

/**
 * 移动版联系方式弹窗：数据与桌面版共用 contactData，版式收成手机屏内的一列卡片，
 * 所有长度走单位长度。遮罩只压住 `.shell`，关闭方式只有右上角 ✕。
 */
const MobileContactDialog = ({ onClose }: MobileContactDialogProps) => {
  const t = LANG_TO_CONTACT_TEXT_MAP[useLanguage()];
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
    const copied = await copyText(value);
    if (!copied) return;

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
    const label = resolveContactText(card.label, t);
    const desc = card.desc ? resolveContactText(card.desc, t) : undefined;
    const key = `${label}-${card.value}`;
    const copied = copiedKey === key;

    return (
      <button
        key={key}
        type="button"
        className={styles.cardButton}
        onClick={() => handleCopy(card.value, key)}
        aria-label={t[ContactKey.Aria_CopyCard](label, card.value)}
      >
        <span className={styles.cardText}>
          <span className={styles.itemLabel}>{label}</span>
          {desc && <span className={styles.itemDesc}>{desc}</span>}
          <span className={styles.itemValue}>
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
        {renderCopyIcon(copied)}
      </button>
    );
  };

  const renderGroupBlock = (block: QQGroupBlockInfo) => {
    const blockLabel = resolveContactText(block.label, t);

    return (
    <div key={blockLabel} className={styles.groupBlock}>
      <span className={styles.blockHeading}>{blockLabel}</span>
      <div className={styles.groupItems}>
        {block.groups.map((group) => {
          const key = `${blockLabel}-${group.name}-${group.value}`;
          const copied = copiedKey === key;
          const nameLabel = group.nameLabel
            ? resolveContactText(group.nameLabel, t)
            : undefined;
          const valueLabel = group.valueLabel
            ? resolveContactText(group.valueLabel, t)
            : undefined;
          const note = group.note
            ? resolveContactText(group.note, t)
            : undefined;

          return (
            <button
              key={group.name}
              type="button"
              className={styles.groupItem}
              onClick={() => handleCopy(group.value, key)}
              aria-label={t[ContactKey.Aria_CopyGroupItem](
                blockLabel,
                group.name,
                group.value
              )}
            >
              {renderCopyIcon(copied)}
              {group.qrUrl ? (
                <span className={styles.groupBody}>
                  <span className={styles.qr}>
                    <img
                      className={styles.qrImage}
                      src={group.qrUrl}
                      alt={t[ContactKey.Aria_QrAlt](group.name, group.value)}
                      loading="lazy"
                    />
                    <span className={styles.qrCaption}>
                      {t[ContactKey.MobileLongPressSave]}
                    </span>
                  </span>
                  <span className={styles.groupInfo}>
                    <span className={styles.groupName}>
                      {nameLabel && (
                        <span className={styles.fieldLabel}>{nameLabel}</span>
                      )}
                      {group.name}
                    </span>
                    {note && <span className={styles.groupNote}>{note}</span>}
                    <span className={styles.groupValue}>
                      {valueLabel && (
                        <span className={styles.fieldLabel}>{valueLabel}</span>
                      )}
                      {group.value}
                    </span>
                  </span>
                </span>
              ) : (
                <span className={styles.groupText}>
                  <span className={styles.groupName}>
                    {nameLabel && (
                      <span className={styles.fieldLabel}>{nameLabel}</span>
                    )}
                    {group.name}
                  </span>
                  {note && <span className={styles.groupNote}>{note}</span>}
                  <span className={styles.groupValue}>
                    {valueLabel && (
                      <span className={styles.fieldLabel}>{valueLabel}</span>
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
  };

  const renderBlock = (block: ContactBlock) => (
    <div key={block.heading} className={styles.block}>
      <span className={styles.blockHeading}>{block.heading}</span>
      <div className={styles.rows}>
        {block.rows.map((row) => {
          const label = resolveContactText(row.label, t);
          const key = `${block.heading}-${label}-${row.value}`;
          const copied = copiedKey === key;
          const namePart = row.name ? `${row.name} ` : "";

          return (
            <button
              key={label}
              type="button"
              className={styles.row}
              onClick={() => handleCopy(row.value, key)}
              aria-label={t[ContactKey.Aria_CopyRow](
                block.heading,
                label,
                namePart,
                row.value
              )}
            >
              <span className={styles.rowText}>
                <span className={styles.rowLabel}>{label}</span>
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
            {t[ContactKey.DialogTitle]}
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label={t[ContactKey.Aria_Close]}
          >
            <RiCloseLine className={styles.iconClose} />
          </button>
        </header>

        <ScrollArea className={styles.bodyScroll}>
          <div className={styles.body}>
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>
              {t[ContactKey.SectionAuthor]}
            </h3>
            <p className={styles.note}>{t[ContactKey.SectionAuthorNote]}</p>
            <div className={styles.stack}>
              {renderCard(websiteCard)}
              {renderGroupBlock(authorQQGroupBlock)}
              {renderBlock(authorBlock)}
            </div>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>
              {t[ContactKey.SectionContributors]}
            </h3>
            <div className={styles.stack}>
              {contributorBlocks.map((block) => renderBlock(block))}
            </div>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>
              {t[ContactKey.SectionCommunity]}
            </h3>
            <p className={styles.note}>
              {t[ContactKey.SectionCommunityNote]}
            </p>
            <div className={styles.stack}>
              {renderGroupBlock(tencentChannelBlock)}
              {renderGroupBlock(communityQQGroupBlock)}
            </div>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>
              {t[ContactKey.SectionDerived]}
            </h3>
            <p className={styles.note}>{t[ContactKey.SectionDerivedNote]}</p>
            <div className={styles.stack}>
              {renderGroupBlock(derivedQQGroupBlock)}
            </div>
          </section>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default MobileContactDialog;
