/**
 * 词汇表版本弹窗：版本卡点开后弹出来，在弹窗里挑版本。
 *
 * 标题下先点一句「网站全局用的是 beta」，再一版一行（浅灰卡）：
 * 左边版本名 + 状态标签，选中的那一行右端挂一枚对勾；
 * 点某一行就切到那一版并关掉弹窗——列表与「下载 jsonl」一起跟着换。
 *
 * 关闭方式只有右上角的 ×：点遮罩、按 Esc 都不关（项目规范，见 .codebuddy/rules/site-nortu）；
 * 打开时锁住页面滚动。
 */
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { RiCheckLine, RiCloseLine } from "@remixicon/react";
import {
  VOCABULARY_VERSIONS,
  vocabularyVersionTag,
} from "../../data/vocabulary.ts";
import type { VocabularyVersionId } from "../../data/vocabulary.ts";
import styles from "./VocabularyVersionDialog.module.scss";

interface VocabularyVersionDialogProps {
  open: boolean;
  /** 当前选中的版本 */
  versionId: VocabularyVersionId;
  /** 选中某一版：父组件负责换数据并关掉弹窗 */
  onSelect: (id: VocabularyVersionId) => void;
  onClose: () => void;
}

const VocabularyVersionDialog = ({
  open,
  versionId,
  onSelect,
  onClose,
}: VocabularyVersionDialogProps) => {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    /* 遮罩不挂关闭事件：只有 ✕ 能关，点空白处不做任何事 */
    <div className={styles.overlay}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vocabulary-version-dialog-title"
      >
        <header className={styles.header}>
          <h2
            id="vocabulary-version-dialog-title"
            className={styles.title}
          >
            词汇表版本
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label="关闭"
          >
            <RiCloseLine size={20} />
          </button>
        </header>

        <p className={styles.subtitle}>注：网站全局使用的是beta版词汇表</p>

        <div className={styles.list}>
          {VOCABULARY_VERSIONS.map((version) => {
            const selected = version.id === versionId;

            return (
              <button
                key={version.id}
                type="button"
                className={styles.option}
                data-selected={selected}
                aria-pressed={selected}
                onClick={() => onSelect(version.id)}
              >
                <span className={styles.optionLabel}>{version.label}</span>
                <span className={styles.tag} data-channel={version.channel}>
                  {vocabularyVersionTag(version)}
                </span>
                {selected && <RiCheckLine size={16} className={styles.check} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default VocabularyVersionDialog;
