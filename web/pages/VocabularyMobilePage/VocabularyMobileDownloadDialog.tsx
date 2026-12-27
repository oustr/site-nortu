/**
 * 移动版词汇表下载弹窗：内容与桌面版一致（版本与词域只读确认，
 * 多个词域时词域标题行右边才出现「合并为一个文件」开关，默认关，底部下载按钮），
 * 版式收进手机屏内，所有长度走单位长度；关闭方式只有右上角 ×。
 */
import { useEffect, useMemo, useState } from "react";
import { RiDownloadLine } from "@remixicon/react";
import {
  getVocabularyVersion,
  vocabularyVersionTag,
} from "../../data/vocabulary.ts";
import type { VocabularyVersionId } from "../../data/vocabulary.ts";
import {
  BASE_DOMAIN_ID,
  domainsOfVersion,
} from "../../data/vocabulary.domain.ts";
import {
  MERGED_DOWNLOAD_NAME,
  mergedJsonlText,
  perDomainDownloadFiles,
  preloadDownloadTexts,
  triggerBlobDownload,
  triggerUrlDownload,
} from "../../data/vocabulary.download.ts";
import VocabularyMobileDialog from "./VocabularyMobileDialog.tsx";
import styles from "./VocabularyMobileDownloadDialog.module.scss";

interface VocabularyMobileDownloadDialogProps {
  /** 要下载的版本（跟列表当前版本一致） */
  versionId: VocabularyVersionId;
  /** 要下载的词域范围（跟词域弹窗里勾选的一致，至少一个） */
  selectedDomainIds: readonly number[];
  onClose: () => void;
}

const VocabularyMobileDownloadDialog = ({
  versionId,
  selectedDomainIds,
  onClose,
}: VocabularyMobileDownloadDialogProps) => {
  const version = getVocabularyVersion(versionId);
  /** 是否合并为一个文件：默认关（每个词域一个文件） */
  const [merge, setMerge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedDomains = useMemo(
    () =>
      domainsOfVersion(versionId).filter((domain) =>
        selectedDomainIds.includes(domain.id),
      ),
    [versionId, selectedDomainIds],
  );
  const files = useMemo(
    () => perDomainDownloadFiles(versionId, selectedDomainIds),
    [versionId, selectedDomainIds],
  );

  /** 打开就预取所选词域的 JSONL 原文（供合并下载用） */
  useEffect(() => {
    void preloadDownloadTexts(versionId, selectedDomainIds).catch(() => {});
  }, [versionId, selectedDomainIds]);

  /** 开了合并、而且确实有多份文件时才走合并；只有一份时直接下那份 */
  const merged = merge && files.length > 1;
  const resultText = merged
    ? `${MERGED_DOWNLOAD_NAME}（由 ${files.length} 份 JSONL 合并）`
    : files.map((file) => file.name).join("、");

  const handleDownload = async () => {
    if (busy || files.length === 0) return;

    if (!merged) {
      files.forEach((file) => triggerUrlDownload(file.url, file.name));
      onClose();
      return;
    }

    try {
      setBusy(true);
      setError(null);
      const text = await mergedJsonlText(versionId, selectedDomainIds);
      triggerBlobDownload(MERGED_DOWNLOAD_NAME, text);
      setBusy(false);
      onClose();
    } catch (downloadError) {
      console.error("词表下载失败:", downloadError);
      setBusy(false);
      setError("下载失败，请重试");
    }
  };

  return (
    <VocabularyMobileDialog onClose={onClose} title="下载 jsonl">
      <div className={styles.content}>
        <section className={styles.section}>
          <p className={styles.sectionLabel}>版本</p>
          <div className={styles.summaryRow}>
            <span className={styles.optionLabel}>{version.label}</span>
            <span className={styles.tag} data-channel={version.channel}>
              {vocabularyVersionTag(version)}
            </span>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <p className={styles.sectionLabel}>词域</p>
            {files.length > 1 && (
              <button
                type="button"
                className={styles.mergeToggle}
                role="switch"
                aria-checked={merge}
                onClick={() => setMerge((prev) => !prev)}
              >
                合并为一个文件
                <span className={styles.switchTrack} data-on={merge}>
                  <span className={styles.switchThumb} />
                </span>
              </button>
            )}
          </div>
          <div className={styles.list}>
            {selectedDomains.map((domain) => (
              <div key={domain.id} className={styles.summaryRow}>
                <span className={styles.optionLabel}>{domain.name}</span>
                {domain.id !== BASE_DOMAIN_ID && (
                  <span className={styles.domainTag}>词域 {domain.id}</span>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className={styles.footer}>
          <p className={styles.result}>将下载：{resultText}</p>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <button
            type="button"
            className={styles.confirm}
            onClick={handleDownload}
            disabled={busy}
          >
            <RiDownloadLine className={styles.iconDownload} aria-hidden="true" />
            {busy ? "正在准备…" : "下载"}
          </button>
        </div>
      </div>
    </VocabularyMobileDialog>
  );
};

export default VocabularyMobileDownloadDialog;
