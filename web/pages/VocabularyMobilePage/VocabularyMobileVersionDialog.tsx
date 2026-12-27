/**
 * 移动版词汇表版本弹窗：内容与桌面版一致，版式收进手机屏内，
 * 所有长度走单位长度；关闭方式只有右上角 ×。
 */
import { RiCheckLine } from "@remixicon/react";
import {
  VOCABULARY_VERSIONS,
  vocabularyVersionTag,
} from "../../data/vocabulary.ts";
import type { VocabularyVersionId } from "../../data/vocabulary.ts";
import VocabularyMobileDialog from "./VocabularyMobileDialog.tsx";
import styles from "./VocabularyMobileVersionDialog.module.scss";

interface VocabularyMobileVersionDialogProps {
  /** 当前选中的版本 */
  versionId: VocabularyVersionId;
  /** 选中某一版：父组件负责换数据并关掉弹窗 */
  onSelect: (id: VocabularyVersionId) => void;
  onClose: () => void;
}

const VocabularyMobileVersionDialog = ({
  versionId,
  onSelect,
  onClose,
}: VocabularyMobileVersionDialogProps) => {
  return (
    <VocabularyMobileDialog
      onClose={onClose}
      title="版本"
      subtitle={
        "自由语官网（即本站）使用beta版词汇表\n预期应当在每月21号将20号的词汇表固定为一个正式版"
      }
    >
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
              {selected && <RiCheckLine className={styles.check} />}
            </button>
          );
        })}
      </div>
    </VocabularyMobileDialog>
  );
};

export default VocabularyMobileVersionDialog;
