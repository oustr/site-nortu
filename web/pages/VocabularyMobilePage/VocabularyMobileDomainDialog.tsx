/**
 * 移动版词汇表词域弹窗：内容与桌面版一致（自由语本体排第一，其后只列当前
 * 词表版本里存在的模组词域，至少保留一个词域，模组词域带编号标签，选中那行挂对勾），
 * 版式收进手机屏内，所有长度走单位长度；关闭方式只有右上角 ×。
 */
import { RiCheckLine } from "@remixicon/react";
import type { VocabularyVersionId } from "../../data/vocabulary.ts";
import {
  BASE_DOMAIN_ID,
  domainsOfVersion,
} from "../../data/vocabulary.domain.ts";
import VocabularyMobileDialog from "./VocabularyMobileDialog.tsx";
import styles from "./VocabularyMobileDomainDialog.module.scss";

interface VocabularyMobileDomainDialogProps {
  /** 当前词表版本：只列出这一版里存在的词域 */
  versionId: VocabularyVersionId;
  /** 当前勾选的词域编号 */
  selectedDomainIds: readonly number[];
  /** 切换某个词域的勾选：父组件负责改状态 */
  onToggle: (domainId: number) => void;
  onClose: () => void;
}

const VocabularyMobileDomainDialog = ({
  versionId,
  selectedDomainIds,
  onToggle,
  onClose,
}: VocabularyMobileDomainDialogProps) => {
  const domains = domainsOfVersion(versionId);

  return (
    <VocabularyMobileDialog
      onClose={onClose}
      title="词域"
      subtitle={
        "一个词汇表中可能包括多个词域\n自由语官网（即本站）仅使用“自由语本体”词域\n勾选中的词域才能被搜索和下载，至少勾选一个"
      }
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
              {selected && <RiCheckLine className={styles.check} />}
            </button>
          );
        })}
      </div>
    </VocabularyMobileDialog>
  );
};

export default VocabularyMobileDomainDialog;
