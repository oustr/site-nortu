/**
 * 全站词表：`id → 词条`，按版本分开加载。
 *
 * 站里现在有三份可下载的词表：`nortu-vocabulary.jsonl`（beta，随开发更新）
 * 与 `nortu-vocabulary-20261221.jsonl`、`nortu-vocabulary-20261106.jsonl`
 * （两次定稿的快照）。
 * 三份都走 `?url` 当静态资源发出去、选到哪个版本才拉哪个——单份 700 多 KB，
 * 不该进 JS bundle；拉过的版本一直缓存着，来回切不再重新请求。
 *
 * 每行只取渲染与词条卡用得到的字段：`rendered`（词形）、`type`（类型字母）、
 * `pronunciation`（读音）、`definition`（释义）、`detail`（用法块）。
 *
 * 拉取 / 解析 / 分发用一个模块级的小 store（`useSyncExternalStore`）：
 * 语法页里可能同时有几十枚语块，词汇表页则要一次摊开几千条，各自按版本订阅同一份结果，
 * 拉到之后一起换字。
 *
 * 未就绪时按「未收录」处理（`#id` 占位），就绪后自动重渲染。
 */
import { useSyncExternalStore } from "react";
import latestUrl from "../assets/downloads/nortu-vocabulary.jsonl?url";
import v20261221Url from "../assets/downloads/nortu-vocabulary-20261221.jsonl?url";
import v20261106Url from "../assets/downloads/nortu-vocabulary-20261106.jsonl?url";

/** 一条词条：词卡上要展示的全部字段 */
export interface WordEntry {
  id: number;
  /** 词条的原词形（用于查表 / 兜底显示） */
  entry: string;
  /** 展示词形：正文与词卡标题都用它 */
  rendered: string;
  /** 词性 / 类型字母（`n` / `v` / `o`…），空则卡片上不画那枚小标签 */
  type?: string;
  /** 读音（不带斜杠，卡片自己补 `/…/`） */
  pronunciation?: string;
  /** 释义 */
  definition: string;
  /** 用法 / 备注：卡片里那块浅底小方块，保留换行 */
  detail: string;
}

/** 词表：词条 id → 词条 */
export type Vocabulary = ReadonlyMap<number, WordEntry>;

/** 版本标识：`latest` 是随开发更新的那一份，其余是定稿快照的日期号 */
export type VocabularyVersionId = "latest" | "20261221" | "20261106";

/** 版本状态：正式 = 定稿快照；开发中 = 会继续改的最新版 */
export type VocabularyChannel = "release" | "dev";

/** 一个词表版本：版本卡上要展示的全部信息 */
export interface VocabularyVersion {
  id: VocabularyVersionId;
  /** 版本卡「版本：」后面那串字 */
  label: string;
  /** 版本状态：具体挂哪枚标签由 `vocabularyVersionTag` 决定 */
  channel: VocabularyChannel;
  /** 这份 JSONL 的静态资源地址：拉取与「下载」共用 */
  url: string;
  /** 存盘文件名（与仓库里的文件名无关） */
  downloadName: string;
}

/** 状态标签文案：开发中的那份叫开发中，最新的定稿叫最新正式，更早的定稿只叫正式 */
export const CHANNEL_LABELS = {
  release: "正式",
  releaseLatest: "最新正式",
  dev: "开发中",
} as const;

/** 所有版本：新的在前，默认就用第一条 */
export const VOCABULARY_VERSIONS: readonly VocabularyVersion[] = [
  {
    id: "latest",
    label: "beta",
    channel: "dev",
    url: latestUrl,
    downloadName: "Nortu Vocabulary.jsonl",
  },
  {
    id: "20261221",
    label: "20261221",
    channel: "release",
    url: v20261221Url,
    downloadName: "Nortu Vocabulary 20261221.jsonl",
  },
  {
    id: "20261106",
    label: "20261106",
    channel: "release",
    url: v20261106Url,
    downloadName: "Nortu Vocabulary 20261106.jsonl",
  },
];

/** 没指定版本时用哪一份：beta（随开发更新的那一份） */
export const DEFAULT_VOCABULARY_VERSION: VocabularyVersionId =
  VOCABULARY_VERSIONS[0].id;

/** 按标识取版本；标识一定是上面表里的，兜底回默认那份 */
export const getVocabularyVersion = (
  id: VocabularyVersionId,
): VocabularyVersion =>
  VOCABULARY_VERSIONS.find((version) => version.id === id) ??
  VOCABULARY_VERSIONS[0];

/** 表里最新的那版定稿：只有它挂「最新正式」，更早的定稿只挂「正式」 */
const LATEST_RELEASE_ID = VOCABULARY_VERSIONS.find(
  (version) => version.channel === "release",
)?.id;

/** 某个版本该挂哪枚状态标签 */
export const vocabularyVersionTag = (version: VocabularyVersion): string => {
  if (version.channel === "dev") return CHANNEL_LABELS.dev;
  return version.id === LATEST_RELEASE_ID
    ? CHANNEL_LABELS.releaseLatest
    : CHANNEL_LABELS.release;
};

/** JSONL 里一行的最小字段集（其余字段渲染用不到） */
interface VocabularyLine {
  id: number;
  entry: string;
  rendered?: string;
  type?: string;
  pronunciation?: string;
  definition?: string;
  detail?: string;
}

const EMPTY: Vocabulary = new Map();

/** 已就绪的版本：拉过的留在里面，来回切不再重新请求 */
const loaded = new Map<VocabularyVersionId, Vocabulary>();
/** 正在拉的请求：同一版本复用同一趟 */
const inflight = new Map<VocabularyVersionId, Promise<void>>();
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

/**
 * 某个版本当前的词表；没拉过（或正在拉）时是空表，
 * 调用方按「未收录」处理。
 */
export const vocabularyOf = (id: VocabularyVersionId): Vocabulary =>
  loaded.get(id) ?? EMPTY;

/** 一行坏数据不值得整页报错：跳过这一行，其余照常查表 */
const parseVocabulary = (text: string): Map<number, WordEntry> => {
  const map = new Map<number, WordEntry>();

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === "") continue;

    try {
      const item = JSON.parse(trimmed) as VocabularyLine;
      if (!Number.isInteger(item.id)) continue;

      const rendered = item.rendered || item.entry || String(item.id);

      map.set(item.id, {
        id: item.id,
        entry: item.entry || rendered,
        rendered,
        type: item.type || undefined,
        pronunciation: item.pronunciation || undefined,
        definition: item.definition ?? "",
        detail: item.detail ?? "",
      });
    } catch {
      // 跳过坏了的那一行
    }
  }

  return map;
};

/** 拉取并解析某个版本的整份词表（幂等：已就绪直接返回，进行中复用同一趟请求） */
export const loadVocabulary = (
  id: VocabularyVersionId = DEFAULT_VOCABULARY_VERSION,
): Promise<void> => {
  if (loaded.has(id)) return Promise.resolve();

  const pending = inflight.get(id);
  if (pending) return pending;

  const task = fetch(getVocabularyVersion(id).url)
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.text();
    })
    .then((text) => {
      loaded.set(id, parseVocabulary(text));
      emit();
    })
    .catch((error) => {
      // 失败就保持未就绪（词条显示 `#id`），下次进页面 / 再切回来还能重试
      console.error("词表加载失败:", error);
    })
    .finally(() => {
      inflight.delete(id);
    });

  inflight.set(id, task);

  return task;
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** 组件里读某个版本的词表：拉到之后自动重渲染 */
export const useVocabulary = (
  id: VocabularyVersionId = DEFAULT_VOCABULARY_VERSION,
): Vocabulary => useSyncExternalStore(subscribe, () => vocabularyOf(id));
