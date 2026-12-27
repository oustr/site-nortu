/**
 * 词汇表的搜索逻辑（与渲染无关，页面与词条卡共用这一份口径）。
 *
 * - 归一化：土耳其语小写（I→ı、İ→i）再把 ı 折成 i、ʒ 折成 j，
 *   于是 ı / i / I 互通、ʒ / j / J 互通——词表里两种写法并存，搜哪种都该命中。
 *   每个替换都是 1 字符换 1 字符，归一化串与原文等长（高亮切分靠这一点）。
 * - 过滤：词性先过（多选，落在其中任一即可），再在开启的范围里取或
 *   （词形 / 释义 / 注解任一中命中即可）。
 * - 词性允许「一个都没选」：那不是「不筛」，而是没有词性通过，整页空掉。
 * - 输入框里精确写 `#id` 时按 id 直查（含已删除墓碑行），不走上面的文本筛选。
 */
import { definitionItemsOf } from "../../data/definition.ts";
import { DETAIL_SEGMENT_TYPE, parseDetail } from "../../data/detail.ts";
import type { Vocabulary, WordEntry } from "../../data/vocabulary.ts";
import {
  cellsOfTokens,
  displayTextOfCells,
} from "../GrammarDesktopPage/grammar.tokens.ts";

/** 搜索范围：匹配文本的三个开关（词形 / 释义 / 注解）+ 前缀 / 后缀 */
export interface VocabularyScopeFlags {
  /** 前缀：只匹配词首；与 `endsWith` 同开 = 全等 */
  startsWith: boolean;
  /** 后缀：只匹配词尾 */
  endsWith: boolean;
  searchInWord: boolean;
  searchInMeaning: boolean;
  searchInUsage: boolean;
}

/** 默认开「词 + 释义」、关「注解」，不分前后缀，与词汇表的默认筛选一致 */
export const DEFAULT_SCOPE_FLAGS: VocabularyScopeFlags = {
  startsWith: false,
  endsWith: false,
  searchInWord: true,
  searchInMeaning: true,
  searchInUsage: false,
};

/** 一条归一化后的索引行：搜索时词形 / 释义 / 注解各比一次，折叠只做一次 */
export interface VocabularyRow {
  item: WordEntry;
  word: string;
  /** 释义按项归一化后的列表（每个本意 / 关键词一项，等价释义还会展开被引用词条） */
  meaning: string[];
  usage: string;
}

/** 详情富文本 → 纯文本：语块按当前词表摊开、发音块按展示形态 `/…/`，普通文本原样（供「注解」范围搜索） */
export const detailPlainTextOf = (
  detail: string,
  vocabulary: Vocabulary,
): string =>
  parseDetail(detail)
    .map((segment) => {
      if (segment.type === DETAIL_SEGMENT_TYPE.NORTU) {
        return displayTextOfCells(cellsOfTokens(segment.tokens, vocabulary));
      }
      if (segment.type === DETAIL_SEGMENT_TYPE.PRONUNCIATION) {
        return `/${segment.text}/`;
      }
      return segment.text;
    })
    .join("");

/** 搜索归一化（见文件头）；逐字符同长，原文与归一化串的位置可以互相换算 */
export const normalizeVocabularyText = (text: string): string =>
  text
    .toLocaleLowerCase("tr")
    .replace(/\u0131/g, "i")
    .replace(/\u0292/g, "j");

/** 单个词条 → 索引行 */
export const buildVocabularyRow = (
  item: WordEntry,
  vocabulary: Vocabulary,
): VocabularyRow => ({
  item,
  word: normalizeVocabularyText(item.rendered),
  meaning: definitionItemsOf(item.definition, vocabulary).map(
    normalizeVocabularyText,
  ),
  usage: normalizeVocabularyText(detailPlainTextOf(item.detail, vocabulary)),
});

/** 词表 → 索引行：本体词排前面，模组词域的词排后面；两组内部各自按 id 升序 */
export const buildVocabularyRows = (
  vocabulary: Vocabulary,
): VocabularyRow[] =>
  Array.from(vocabulary.values())
    .sort((a, b) => {
      const aDomain = a.domainId !== undefined ? 1 : 0;
      const bDomain = b.domainId !== undefined ? 1 : 0;
      return aDomain - bDomain || a.id - b.id;
    })
    .map((item) => buildVocabularyRow(item, vocabulary));

/**
 * 搜索框里是否精确写了 `#id`（本体 `#1061` / 模组 `#1.1`）：是则返回 id，否则返回 null。
 * 用于按 id 直查词条（墓碑行不在普通索引里，只能靠这条路径查出来）。
 */
export const parseExactIdQuery = (query: string): number | null => {
  const match = /^#([1-9]\d{0,5}(?:\.\d{0,5}[1-9])?)$/.exec(query.trim());
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isFinite(id) && id > 0 ? id : null;
};

/**
 * 空检索时随机抽 `count` 条（不足就全给）。
 * 先复制再洗牌，不动传进来的数组；采用部分 Fisher–Yates，只洗到够数为止。
 */
export const pickRandomVocabularyRows = (
  rows: readonly VocabularyRow[],
  count: number,
): VocabularyRow[] => {
  const picked = rows.slice();

  for (let i = 0; i < count && i < picked.length; i += 1) {
    const j = i + Math.floor(Math.random() * (picked.length - i));
    const temp = picked[i];
    picked[i] = picked[j];
    picked[j] = temp;
  }

  return picked.slice(0, count);
};

/**
 * 按当前条件过滤。`needle` 必须是已归一化的串（见 `normalizeVocabularyText`），
 * 高亮也用同一份，否则会出现「筛出来了但不高亮」。
 */
export const filterVocabularyRows = (
  rows: readonly VocabularyRow[],
  needle: string,
  flags: VocabularyScopeFlags,
  types: readonly string[],
): VocabularyRow[] => {
  const allowed = new Set(types);
  /* 前后缀同时开 = 全等，否则按前缀 / 后缀 / 子串 */
  const both = flags.startsWith && flags.endsWith;

  const hit = (hay: string): boolean => {
    if (both) return hay === needle;
    if (flags.startsWith) return hay.startsWith(needle);
    if (flags.endsWith) return hay.endsWith(needle);
    return hay.includes(needle);
  };

  return rows.filter((row) => {
    if (!allowed.has(row.item.type ?? "")) return false;

    if (needle === "") return true;

    return (
      (flags.searchInWord && hit(row.word)) ||
      (flags.searchInMeaning && row.meaning.some(hit)) ||
      (flags.searchInUsage && hit(row.usage))
    );
  });
};
