/**
 * 全站词表：`id → 词条`。
 *
 * 数据就是站里那份可下载的 `nortu-vocabulary.jsonl`（首页「自由语词汇表」下载的同一个文件），
 * 走 `?url` 当静态资源发出去、进页面才拉——整份 700 多 KB，不该进 JS bundle。
 *
 * 每行只取渲染与词条卡用得到的字段：`rendered`（词形）、`type`（类型字母）、
 * `pronunciation`（读音）、`definition`（释义）、`detail`（用法块）。
 *
 * 拉取 / 解析 / 分发用一个模块级的小 store（`useSyncExternalStore`）：语法页里可能同时有
 * 几十枚语块，词汇表页则要一次摊开几千条，各自订阅同一份结果，拉到之后一起换字。
 *
 * 未就绪时按「未收录」处理（`#id` 占位），就绪后自动重渲染。
 */
import { useSyncExternalStore } from "react";
import vocabularyUrl from "../assets/downloads/nortu-vocabulary.jsonl?url";

/** 词表 JSONL 的静态资源地址：拉取与页面上的「下载」共用同一个 URL */
export { vocabularyUrl };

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

let vocabulary: Vocabulary = EMPTY;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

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

/** 拉取并解析整份词表（幂等：已就绪直接返回，进行中复用同一趟请求） */
export const loadVocabulary = (): Promise<void> => {
  if (vocabulary !== EMPTY) return Promise.resolve();
  if (inflight !== null) return inflight;

  inflight = fetch(vocabularyUrl)
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.text();
    })
    .then((text) => {
      vocabulary = parseVocabulary(text);
      emit();
    })
    .catch((error) => {
      // 失败就保持未就绪（词条显示 `#id`），下次进页面还能重试
      console.error("词表加载失败:", error);
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = (): Vocabulary => vocabulary;

/** 组件里读词表：拉到之后自动重渲染 */
export const useVocabulary = (): Vocabulary =>
  useSyncExternalStore(subscribe, getSnapshot);
