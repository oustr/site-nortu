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
 * - `definition` 有两种形态：字符串（标签格式 `本意;本意;;关键词`，见 `definition.ts`）
 *   或等价数组（`[已发布 id, ...]`）；
 * - `detail` 是富文本：普通文本（可含换行）+ `◣tokens◥` 语块（见 `detail.ts`）；
 * - 已删除词条的墓碑行只有 `id` / `lastRendered` / `deleteReason`，不进入词表查表
 *   （Scriptor 引用已删 id 的语块仍按未收录 `#id` 占位），另收进墓碑表；
 *   词汇表页可以通过搜索框里精确写 `#id` 查出来。
 *
 * 拉取 / 解析 / 分发用一个模块级的小 store（`useSyncExternalStore`）：
 * 语法页里可能同时有几十枚语块，词汇表页则要一次摊开几千条，各自按版本订阅同一份结果，
 * 拉到之后一起换字。
 *
 * 未就绪时按「未收录」处理（`#id` 占位），就绪后自动重渲染。
 */
import { useSyncExternalStore } from "react";
import type { DefinitionToken, WordDefinition } from "./definition.ts";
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
  /** 释义：标签格式字符串，或等价数组（数组里的数字是已发布 id） */
  definition: WordDefinition;
  /** 用法 / 备注：富文本（普通文本 + 可选的 `◣tokens◥` 语块），保留换行 */
  detail: string;
  /** 是否由已删除墓碑行转成（仅词汇表 `#id` 精确搜索时的展示用） */
  deleted?: boolean;
  /** 删除原因（仅墓碑行；与 detail 同一套富文本格式） */
  deleteReason?: string;
  /** 所属词域编号（仅非本体词域的词；本体词没有这个字段，全站查表也只读本体词表） */
  domainId?: number;
}

/** 词表：词条 id → 词条 */
export type Vocabulary = ReadonlyMap<number, WordEntry>;

/** 已删除词条的墓碑行（只留对外三个字段） */
export interface TombstoneEntry {
  id: number;
  /** 删除前夕的词形 */
  lastRendered: string;
  /** 删除原因：与 detail 同一套富文本（`◣tokens◥` 里是已发布 id） */
  deleteReason: string;
}

/** 墓碑表：词条 id → 墓碑行 */
export type TombstoneMap = ReadonlyMap<number, TombstoneEntry>;

/**
 * 墓碑行 → 词条卡可用的展示形状：词形用 `lastRendered`，
 * 删除原因单独放 `deleteReason`（卡片按 `deleted` 走墓碑版式）。
 */
export const tombstoneToWordEntry = (tombstone: TombstoneEntry): WordEntry => ({
  id: tombstone.id,
  entry: tombstone.lastRendered,
  rendered: tombstone.lastRendered,
  definition: "",
  detail: "",
  deleted: true,
  deleteReason: tombstone.deleteReason,
});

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
export interface VocabularyLine {
  id: number;
  entry?: string | DefinitionToken[];
  rendered?: string;
  type?: string;
  pronunciation?: string;
  definition?: WordDefinition;
  detail?: string;
  /** 墓碑行（已删除词条）才有 */
  deleteReason?: string;
  lastRendered?: string;
}

/** 释义字段只留合法形态：字符串原样；数组丢掉非整数 / 非字符串的脏段 */
const parseDefinitionValue = (value: unknown): WordDefinition => {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return "";

  const segments: DefinitionToken[] = [];
  for (const segment of value) {
    if (typeof segment === "string") {
      segments.push(segment);
    } else if (typeof segment === "number" && Number.isInteger(segment)) {
      segments.push(segment);
    }
  }
  return segments;
};

const EMPTY: Vocabulary = new Map();
const EMPTY_TOMBSTONES: TombstoneMap = new Map();

/** 一个版本解析后的结果：正常词表 + 墓碑表 */
interface LoadedVocabulary {
  vocabulary: Vocabulary;
  tombstones: TombstoneMap;
}

/** 已就绪的版本：拉过的留在里面，来回切不再重新请求 */
const loaded = new Map<VocabularyVersionId, LoadedVocabulary>();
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
  loaded.get(id)?.vocabulary ?? EMPTY;

/** 某个版本当前的墓碑行；同样在词表拉取就绪后一起可用 */
export const tombstonesOf = (id: VocabularyVersionId): TombstoneMap =>
  loaded.get(id)?.tombstones ?? EMPTY_TOMBSTONES;

/**
 * 一行普通词条（非墓碑）→ WordEntry；词域词传 `domainId` 标上所属词域。
 * 字段按同一套宽容口径归一化：缺省 / 脏字段回退到安全值，坏行返回 null。
 */
export const parseWordEntryLine = (
  item: VocabularyLine,
  domainId?: number,
): WordEntry | null => {
  if (typeof item.id !== "number" || !Number.isFinite(item.id)) return null;

  const entryText =
    typeof item.entry === "string" && item.entry !== "" ? item.entry : "";
  const rendered =
    (typeof item.rendered === "string" && item.rendered) ||
    entryText ||
    String(item.id);

  return {
    id: item.id,
    entry: entryText || rendered,
    rendered,
    type:
      typeof item.type === "string" && item.type !== ""
        ? item.type
        : undefined,
    pronunciation:
      typeof item.pronunciation === "string" && item.pronunciation !== ""
        ? item.pronunciation
        : undefined,
    definition: parseDefinitionValue(item.definition),
    detail: typeof item.detail === "string" ? item.detail : "",
    ...(domainId !== undefined ? { domainId } : {}),
  };
};

/** 一行坏数据不值得整页报错：跳过这一行，其余照常查表 */
const parseVocabulary = (
  text: string,
): { vocabulary: Map<number, WordEntry>; tombstones: Map<number, TombstoneEntry> } => {
  const vocabulary = new Map<number, WordEntry>();
  const tombstones = new Map<number, TombstoneEntry>();

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === "") continue;

    try {
      const item = JSON.parse(trimmed) as VocabularyLine;
      if (!Number.isInteger(item.id)) continue;

      // 已删除词条的墓碑行只有 id / lastRendered / deleteReason：不进词表查表，
      // 另放墓碑表，供搜索框里 `#id` 精确查找时展示
      if (typeof item.deleteReason === "string") {
        tombstones.set(item.id, {
          id: item.id,
          lastRendered:
            typeof item.lastRendered === "string" && item.lastRendered !== ""
              ? item.lastRendered
              : String(item.id),
          deleteReason: item.deleteReason,
        });
        continue;
      }

      const entry = parseWordEntryLine(item);
      if (entry) vocabulary.set(entry.id, entry);
    } catch {
      // 跳过坏了的那一行
    }
  }

  return { vocabulary, tombstones };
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

/** 组件里读某个版本的墓碑表：与词表一起就绪、一起触发重渲染 */
export const useTombstones = (
  id: VocabularyVersionId = DEFAULT_VOCABULARY_VERSION,
): TombstoneMap =>
  useSyncExternalStore(subscribe, () => tombstonesOf(id));
