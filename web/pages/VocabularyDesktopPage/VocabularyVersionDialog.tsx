/**
 * 词汇表版本弹窗：版本卡点开后弹出来，在弹窗里挑版本。
 *
 * 标题下先点一句「网站全局用的是 beta」，再一版一行（浅灰卡）：
 * 左边版本名 + 状态标签，选中的那一行右端挂一枚对勾；
 * 点某一行就切到那一版并关掉弹窗——列表与「下载 jsonl」一起跟着换。
 *
 * 关闭方式只有右上角的 ×：点遮罩、按 Esc 都不关；
 * 打开时锁住页面滚动。
 */
import { RiCheckLine } from "@remixicon/react";
import Dialog from "../../components/Dialog/Dialog.tsx";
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
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="版本"
      subtitle={
        "自由语官网（即本站）使用beta版词汇表\n预期应当在每月21号将20号的词汇表固定为一个正式版"
      }
      maxWidth={400}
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
              {selected && <RiCheckLine size={16} className={styles.check} />}
            </button>
          );
        })}
      </div>
    </Dialog>
  );
};

export default VocabularyVersionDialog;
