/**
 * 词域：词汇表里可以分开勾选的几套词（官方本体 / 各模组词表）。
 *
 * - 第一个词域是「自由语本体」（`BASE_DOMAIN_ID`），数据仍走 `vocabulary.ts`
 *   的版本词表，这里只登记它的名字，不重复拉取。
 * - 其余词域每个一份 `nortu-vocabulary-domain-<词域id>.jsonl`，每行字段与本体词表相同；
 *   `id` 是 `词条id.词域id` 正浮点数（如 `1.1`），`type` 与本体词表同一套字母（`c` / `n` / `v` / `o` / `u`）。
 * - **全站默认只用官方本体词**：`vocabulary.ts` 的 `useVocabulary` 不碰这里；
 *   只有词汇表页勾选了某个词域后，才把对应词域的词表合并进词汇表的检索与渲染。
 * - 拉取 / 解析 / 分发同样用模块级 store（`useSyncExternalStore`）：勾到哪个词域才拉哪个，
 *   拉过的缓存着；勾选变化后把已就绪的词域词合进同一张 Map。
 */
import { useSyncExternalStore } from "react";
import { parseWordEntryLine } from "./vocabulary.ts";
import type {
  Vocabulary,
  VocabularyLine,
  VocabularyVersionId,
  WordEntry,
} from "./vocabulary.ts";
import domain1Url from "../assets/downloads/nortu-vocabulary-domain-1.jsonl?url";

/** 官方本体的词域编号（本体词 id 是正整数，没有小数后缀，单独占 0） */
export const BASE_DOMAIN_ID = 0;

/** 一个词域：词域编号 + 名称（本体没有 url，模组词域才有自己的 JSONL） */
export interface VocabularyDomain {
  /** 词域编号：与模组词条 id 的小数部分一致；本体为 0 */
  id: number;
  /** 词域名 */
  name: string;
  /**
   * 这个词域出现在哪些词表版本里；不填 = 每一版都有（官方本体就是每版都有）。
   * 正式快照是旧格式、只含本体词，所以模组词域目前只在 beta（`latest`）里。
   */
  versionIds?: readonly VocabularyVersionId[];
  /** 这份 JSONL 的静态资源地址；本体由版本词表提供，这里留空 */
  url?: string;
  /** 存盘文件名（仅模组词域有独立文件；本体跟版本走，用版本自己的存盘名） */
  downloadName?: string;
}

/** 所有词域：自由语本体放第一个，新的模组词域按编号往后加 */
export const VOCABULARY_DOMAINS: readonly VocabularyDomain[] = [
  { id: BASE_DOMAIN_ID, name: "自由语本体" },
  {
    id: 1,
    name: "统合教程",
    versionIds: ["latest"],
    url: domain1Url,
    downloadName: "Nortu Vocabulary Domain 1.jsonl",
  },
];

/** 这个词域在不在某一版词表里：本体每版都算，模组词域看登记的版本 */
export const domainAvailableInVersion = (
  domainId: number,
  versionId: VocabularyVersionId,
): boolean => {
  if (domainId === BASE_DOMAIN_ID) return true;
  const domain = VOCABULARY_DOMAINS.find((item) => item.id === domainId);
  if (!domain) return false;
  return domain.versionIds === undefined || domain.versionIds.includes(versionId);
};

/** 某一版词表里可选的词域：本体永远在前，模组词域只在所属版本里出现 */
export const domainsOfVersion = (
  versionId: VocabularyVersionId,
): VocabularyDomain[] =>
  VOCABULARY_DOMAINS.filter(
    (domain) =>
      domain.versionIds === undefined || domain.versionIds.includes(versionId),
  );

/**
 * 对外词条 id 是否模组词域编号：正的非整数（`词条id.词域id`），
 * 小数部分就是词域编号（如 `1.1` → 词域 1）。本体词是正整数，返回 null。
 */
export const domainIdOfWordId = (id: number): number | null => {
  if (!Number.isFinite(id) || id <= 0 || Number.isInteger(id)) return null;
  const fraction = String(id).split(".")[1] ?? "";
  const domainId = Number(fraction);
  return Number.isInteger(domainId) && domainId > 0 ? domainId : null;
};

const EMPTY: Vocabulary = new Map();

/** 已就绪的模组词域词表：词域编号 → 词条 Map */
const loaded = new Map<number, Vocabulary>();
/** 正在拉的请求：同一词域复用同一趟 */
const inflight = new Map<number, Promise<void>>();
const listeners = new Set<() => void>();
/** 每次有词域词表就绪就 +1：合并结果的缓存靠它失效 */
let revision = 0;

const emit = () => {
  revision += 1;
  for (const listener of listeners) listener();
};

/** 一行坏数据直接跳过，不让一条坏行拖垮整份词域词表 */
const parseDomainVocabulary = (text: string, domainId: number): Vocabulary => {
  const vocabulary = new Map<number, WordEntry>();

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === "") continue;

    try {
      const item = JSON.parse(trimmed) as VocabularyLine;
      if (typeof item.id !== "number" || domainIdOfWordId(item.id) !== domainId) {
        continue;
      }
      // 词域词表只读普通词条：墓碑行不进词域清单
      if (typeof item.deleteReason === "string") continue;

      const entry = parseWordEntryLine(item, domainId);
      if (entry) vocabulary.set(entry.id, entry);
    } catch {
      // 跳过坏了的那一行
    }
  }

  return vocabulary;
};

/** 拉取并解析某个模组词域的词表（幂等：已就绪直接返回，进行中复用同一趟请求） */
export const loadDomainVocabulary = (domainId: number): Promise<void> => {
  if (domainId === BASE_DOMAIN_ID) return Promise.resolve();
  if (loaded.has(domainId)) return Promise.resolve();

  const pending = inflight.get(domainId);
  if (pending) return pending;

  const domain = VOCABULARY_DOMAINS.find(
    (item) => item.id === domainId && item.url,
  );
  if (!domain?.url) return Promise.resolve();

  const url = domain.url;
  const task = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.text();
    })
    .then((text) => {
      loaded.set(domainId, parseDomainVocabulary(text, domainId));
      emit();
    })
    .catch((error) => {
      console.error(`词域 ${domainId} 词表加载失败:`, error);
    })
    .finally(() => {
      inflight.delete(domainId);
    });

  inflight.set(domainId, task);

  return task;
};

/** 合并结果缓存：勾选的词域没变、且没有新词域加载完时返回同一个 Map 引用 */
let mergedCache: {
  key: string;
  revision: number;
  vocabulary: Vocabulary;
} | null = null;

/** 把当前勾选的模组词域里已就绪的那些合成一张词条 Map（id 是浮点，不会和本体撞键） */
const mergedDomainVocabularyOf = (domainIds: readonly number[]): Vocabulary => {
  const ids = [...new Set(domainIds)]
    .filter((id) => id !== BASE_DOMAIN_ID)
    .sort((a, b) => a - b);
  const key = ids.join(",");

  if (
    mergedCache &&
    mergedCache.key === key &&
    mergedCache.revision === revision
  ) {
    return mergedCache.vocabulary;
  }

  let merged: Map<number, WordEntry> | null = null;
  for (const id of ids) {
    const vocabulary = loaded.get(id);
    if (!vocabulary) continue;
    if (!merged) merged = new Map();
    vocabulary.forEach((entry, wordId) => {
      merged?.set(wordId, entry);
    });
  }

  const vocabulary: Vocabulary = merged ?? EMPTY;
  mergedCache = { key, revision, vocabulary };
  return vocabulary;
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * 组件里读「勾选词域」的词表：只含已拉取就绪的模组词域，拉到之后自动重渲染。
 * 本体不在其中（走 `useVocabulary`）；未勾选 / 未就绪时返回空表。
 */
export const useDomainVocabulary = (domainIds: readonly number[]): Vocabulary =>
  useSyncExternalStore(subscribe, () => mergedDomainVocabularyOf(domainIds));
