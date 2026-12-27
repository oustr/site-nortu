/**
 * 词汇表 JSONL 下载：把「当前版本 + 已勾选词域」整理成要下的一份或几份文件。
 *
 * - 每个词域一个文件：本体下当前版本那份，模组词域各下自己那份，直接走静态资源，
 *   一次触发多枚 `<a download>`；只有一份时两种模式都直接下这一份。
 * - 合并成一个文件：把选中的几份 JSONL 原文按行拼成一份，用 Blob 生成文件存盘；
 *   原文拉过一次就缓存，弹窗打开时预取，点确认基本即点即下。
 */
import { getVocabularyVersion } from "./vocabulary.ts";
import type { VocabularyVersionId } from "./vocabulary.ts";
import {
  BASE_DOMAIN_ID,
  VOCABULARY_DOMAINS,
  domainAvailableInVersion,
} from "./vocabulary.domain.ts";

/** 一份要单独存盘的 JSONL：存盘文件名 + 静态资源地址 */
export interface VocabularyDownloadFile {
  name: string;
  url: string;
}

/** 合并成一个文件时的存盘文件名 */
export const MERGED_DOWNLOAD_NAME = "Nortu Vocabulary Merged.jsonl";

const FALLBACK_DOMAIN_NAME = (id: number) =>
  `Nortu Vocabulary Domain ${id}.jsonl`;

/**
 * 「每个词域一个文件」时要的文件清单：本体在前（当前版本那份），
 * 模组词域按编号升序，每个词域一份自己的 JSONL。
 */
export const perDomainDownloadFiles = (
  versionId: VocabularyVersionId,
  domainIds: readonly number[],
): VocabularyDownloadFile[] => {
  const version = getVocabularyVersion(versionId);
  const ids = [...new Set(domainIds)].sort((a, b) => a - b);
  const files: VocabularyDownloadFile[] = [];

  for (const id of ids) {
    if (id === BASE_DOMAIN_ID) {
      files.push({ name: version.downloadName, url: version.url });
      continue;
    }

    const domain = VOCABULARY_DOMAINS.find(
      (item) => item.id === id && item.url,
    );
    if (!domain?.url) continue;
    /* 这一版词表里没有这个词域就不下（比如正式快照里没有 domain 1） */
    if (!domainAvailableInVersion(id, versionId)) continue;

    files.push({
      name: domain.downloadName ?? FALLBACK_DOMAIN_NAME(id),
      url: domain.url,
    });
  }

  return files;
};

/** 已拉取过的 JSONL 原文：同一地址只拉一次，失败后清掉以便重试 */
const rawTextCache = new Map<string, Promise<string>>();

const fetchJsonlText = (url: string): Promise<string> => {
  const cached = rawTextCache.get(url);
  if (cached) return cached;

  const task = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.text();
    })
    .catch((error) => {
      rawTextCache.delete(url);
      throw error;
    });

  rawTextCache.set(url, task);
  return task;
};

/** 预取所选词域的 JSONL 原文（结果留在缓存里，供合并下载用） */
export const preloadDownloadTexts = (
  versionId: VocabularyVersionId,
  domainIds: readonly number[],
): Promise<string[]> =>
  Promise.all(
    perDomainDownloadFiles(versionId, domainIds).map((file) =>
      fetchJsonlText(file.url),
    ),
  );

/** 把多份 JSONL 按行拼成一份：跳过空行，每份都以换行收尾 */
export const mergeJsonlTexts = (texts: readonly string[]): string => {
  const lines: string[] = [];

  for (const text of texts) {
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed !== "") lines.push(trimmed);
    }
  }

  return lines.length > 0 ? `${lines.join("\n")}\n` : "";
};

/** 拉取并合并所选词域的 JSONL 原文 */
export const mergedJsonlText = async (
  versionId: VocabularyVersionId,
  domainIds: readonly number[],
): Promise<string> =>
  mergeJsonlTexts(await preloadDownloadTexts(versionId, domainIds));

const clickAnchor = (href: string, name: string) => {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = name;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
};

/** 直接用静态资源地址存盘（原生 download，不做 Blob 中转） */
export const triggerUrlDownload = (url: string, name: string): void => {
  clickAnchor(url, name);
};

/** 把一段文本生成 Blob 存盘（合并后的 JSONL 用） */
export const triggerBlobDownload = (name: string, text: string): void => {
  const blob = new Blob([text], {
    type: "application/x-ndjson;charset=utf-8",
  });
  const objectUrl = URL.createObjectURL(blob);
  clickAnchor(objectUrl, name);

  // 立刻回收会让部分浏览器来不及取数据，留一小段时间再释放
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
};
