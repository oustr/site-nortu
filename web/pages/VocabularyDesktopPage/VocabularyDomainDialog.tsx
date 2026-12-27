/**
 * 词汇表词域弹窗：点「词域」按钮后弹出来，勾选词汇表要搜哪些词域。
 *
 * 第一行固定是「自由语本体」，其后是当前词表版本里存在的模组词域
 * （目前只有 beta 版有「统合教程」domain 1，正式快照只有本体）；
 * 至少保留一个词域：只剩最后一个已选词域时点它不会取消勾选。
 * 选中的词域里的词条会一并出现在词汇表检索里；站点其它页面仍只用官方本体词表。
 *
 * 关闭方式只有右上角的 ×：点遮罩、按 Esc 都不关；
 * 打开时锁住页面滚动。
 */
import { RiCheckLine } from "@remixicon/react";
import Dialog from "../../components/Dialog/Dialog.tsx";
import type { VocabularyVersionId } from "../../data/vocabulary.ts";
import {
  BASE_DOMAIN_ID,
  domainsOfVersion,
} from "../../data/vocabulary.domain.ts";
import styles from "./VocabularyDomainDialog.module.scss";

interface VocabularyDomainDialogProps {
  open: boolean;
  /** 当前词表版本：只列出这一版里存在的词域 */
  versionId: VocabularyVersionId;
  /** 当前勾选的词域编号 */
  selectedDomainIds: readonly number[];
  /** 切换某个词域的勾选：父组件负责改状态 */
  onToggle: (domainId: number) => void;
  onClose: () => void;
}

const VocabularyDomainDialog = ({
  open,
  versionId,
  selectedDomainIds,
  onToggle,
  onClose,
}: VocabularyDomainDialogProps) => {
  const domains = domainsOfVersion(versionId);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="词域"
      subtitle={
        "一个词汇表中可能包括多个词域\n自由语官网（即本站）仅使用“自由语本体”词域\n勾选中的词域才能被搜索和下载，至少勾选一个"
      }
      maxWidth={400}
    >
      <div className={styles.list}>
        {domains.map((domain) => {
          const selected = selectedDomainIds.includes(domain.id);
          const locked = selected && selectedDomainIds.length === 1;

          return (
            <button
              key={domain.id}
              type="button"
              className={styles.option}
              data-selected={selected}
              aria-pressed={selected}
              aria-disabled={locked}
              onClick={() => onToggle(domain.id)}
            >
              <span className={styles.optionLabel}>{domain.name}</span>
              {domain.id !== BASE_DOMAIN_ID && (
                <span className={styles.domainTag}>词域 {domain.id}</span>
              )}
              {selected && <RiCheckLine size={16} className={styles.check} />}
            </button>
          );
        })}
      </div>
    </Dialog>
  );
};

export default VocabularyDomainDialog;
