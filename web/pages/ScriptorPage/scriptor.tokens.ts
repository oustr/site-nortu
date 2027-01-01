/**
 * 打字机三步所需的纯逻辑：原始文本 → LRT → 渲染格。
 *
 * 三步口径：
 * - 第一步 `splitRaw`：按 `WORD_REGEX` 切词，含 `'` `-` `·` 的词再按缩略词预设拆开；
 *   纯空白不进 LRT，标点逐个成段（`...` 保持整体，两侧带空格的 `/` `\` 保留空格）；
 * - 第二步：`【...】` 一格一个片段，`【"..."】` 是字面量（不查表）；
 * - 第三步：词查词表（已发布 id → 词条，严格区分大小写、一个词形至多一条），
 *   标点查 `web/data/symbols.ts` 的负 id 预设，两边都查不到落到 missing。
 *
 * 词表直接复用全站的 `web/data/vocabulary.ts`（`rendered` 即查表键）。
 */
import {
  JOIN_MARK,
  PADDED_SEP_TEXT_TO_ID,
  SEP_TEXT_TO_ID,
  SHARED_APOSTROPHE,
  SYMBOL_ID_TO_INFO,
  symbolHasSpaceLeft,
  symbolHasSpaceRight,
} from "../../data/symbols.ts";
import type { Vocabulary, WordEntry } from "../../data/vocabulary.ts";

/** 单词由字母（含 Nortu 的 ı 等扩展字符）与内部的 · - ' 组成 */
const WORD_REGEX = /[\p{L}\p{M}\d·'-]+/gu;
const WORD_CHAR_REGEX = new RegExp(WORD_REGEX.source, "u");

/** 一段文本是否按「单词」处理（词还是分隔符） */
export const isWordText = (text: string): boolean => WORD_CHAR_REGEX.test(text);

/** 拆词标记：连接符（' -）加粘合标记（·） */
const GLUE_CHARS = "'-";
const SPLIT_MARK_LIST = [...GLUE_CHARS, JOIN_MARK];

/** 预设缩略词：同标记内长的排前面（先命中先取） */
const CONTRACTION_SUFFIXES = [
  "'st",
  "'uv",
  "'ou",
  "'ın",
  "'s",
  "'e",
  "'u",
  "'v",
  "'z",
  "-ur",
  "-ız",
  "-ud",
  "-uz",
  "·zh",
  "·ur",
  "·z",
];
const CONTRACTION_PREFIXES = ["o'", "nı-", "un-"];

const isGlueChar = (char: string): boolean =>
  char !== "" && GLUE_CHARS.includes(char);

export const endsWithGlue = (text: string): boolean =>
  isGlueChar(text.slice(-1)) || text.endsWith(JOIN_MARK);

export const startsWithGlue = (text: string): boolean =>
  isGlueChar(text.slice(0, 1)) || text.startsWith(JOIN_MARK);

/** 取一个分隔符文本的预定义 id；未预定义返回 undefined */
const getSepId = (sep: string): number | undefined =>
  Object.prototype.hasOwnProperty.call(SEP_TEXT_TO_ID, sep)
    ? SEP_TEXT_TO_ID[sep]
    : undefined;

/**
 * 单元格文本的分隔符 id：裸字形走 `SEP_TEXT_TO_ID`；
 * 两侧都被空白包着的写法（` / `、` \ `）走 `PADDED_SEP_TEXT_TO_ID`。
 */
const getSepIdOfCellText = (text: string): number | undefined => {
  const exact = getSepId(text);
  if (exact !== undefined) return exact;
  const padded = /^\s+(\S+)\s+$/.exec(text);
  return padded ? PADDED_SEP_TEXT_TO_ID[padded[1]] : undefined;
};

/**
 * 把含拆词标记（' / - / ·）的单词按预设缩略词拆开：
 * aa's -> ["aa", "'s"]；o'aa's -> ["o'", "aa", "'s"]；nuo·zh -> ["nuo", "·zh"]。
 * 严格区分大小写；未匹配时原样返回。
 */
const splitContractions = (word: string): string[] => {
  if (!SPLIT_MARK_LIST.some((char) => word.includes(char))) return [word];

  const result: string[] = [];
  let rest = word;

  for (;;) {
    const prefix = CONTRACTION_PREFIXES.find(
      (p) => rest.length > p.length && rest.startsWith(p),
    );
    if (!prefix) break;
    result.push(rest.slice(0, prefix.length));
    rest = rest.slice(prefix.length);
  }

  const suffixes: string[] = [];
  for (;;) {
    const suffix = CONTRACTION_SUFFIXES.find(
      (s) => rest.length > s.length && rest.endsWith(s),
    );
    if (!suffix) break;
    suffixes.unshift(rest.slice(rest.length - suffix.length));
    rest = rest.slice(0, rest.length - suffix.length);
  }

  if (rest !== "") result.push(rest);
  result.push(...suffixes);

  return result.length > 0 ? result : [word];
};

/** LRT：一个 `【...】` 格子对应的片段（可索引 / 字面量） */
export type LRT =
  | { type: "indexable"; value: string }
  | { type: "literal"; value: string };

/** 第一步 → 第二步：原始文本 → LRT（全是 indexable） */
export const splitRaw = (text: string): LRT[] => {
  const raw: { value: string; isWord: boolean }[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  WORD_REGEX.lastIndex = 0;
  while ((match = WORD_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      raw.push({ value: text.slice(lastIndex, match.index), isWord: false });
    }
    raw.push({ value: match[0], isWord: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    raw.push({ value: text.slice(lastIndex), isWord: false });
  }

  const LRT: LRT[] = [];
  for (const piece of raw) {
    if (piece.isWord) {
      LRT.push(
        ...splitContractions(piece.value).map(
          (value): LRT => ({ type: "indexable", value }),
        ),
      );
      continue;
    }

    const trimmed = piece.value.replace(/^\s+|\s+$/g, "");
    if (trimmed === "") continue;

    // 空白夹着一个带空格写法（` / `、` \ `）：把这对空格留在片段里
    if (
      PADDED_SEP_TEXT_TO_ID[trimmed] !== undefined &&
      /^\s+\S+\s+$/.test(piece.value)
    ) {
      LRT.push({ type: "indexable", value: ` ${trimmed} ` });
      continue;
    }

    // 已知符号逐个成段（`??` → `?` `?`），`...` 保持一个整体；
    // 连续的未识别字符并成一段，符号串内部的空白忽略。
    const tokens: string[] = [];
    let unknown = "";
    const flushUnknown = () => {
      if (unknown !== "") {
        tokens.push(unknown);
        unknown = "";
      }
    };
    for (let i = 0; i < trimmed.length; ) {
      if (trimmed.startsWith("...", i)) {
        flushUnknown();
        tokens.push("...");
        i += 3;
        continue;
      }
      const char = trimmed[i];
      if (/\s/.test(char)) {
        flushUnknown();
        i += 1;
        continue;
      }
      if (getSepId(char) !== undefined) {
        flushUnknown();
        tokens.push(char);
        i += 1;
        continue;
      }
      unknown += char;
      i += 1;
    }
    flushUnknown();
    LRT.push(...tokens.map((value): LRT => ({ type: "indexable", value })));
  }

  return LRT;
};

/** lrtText 的外壳：一个 LRT 对应一个 `【...】` 格子 */
const lrtTextOpen = "【";
const lrtTextClose = "】";
const LITERAL_QUOTE = '"';

/** 字面量写法：整格被一对双引号包住 ⇒ `【"..."】`（空引号不算） */
const literalTextOf = (text: string): string | null => {
  if (text.length < 3) return null;
  if (!text.startsWith(LITERAL_QUOTE) || !text.endsWith(LITERAL_QUOTE)) {
    return null;
  }
  const inner = text.slice(1, -1);
  return inner.trim() === "" ? null : inner;
};

const innerOfLRTText = (lrtText: string): string =>
  lrtText.startsWith(lrtTextOpen) && lrtText.endsWith(lrtTextClose)
    ? lrtText.slice(lrtTextOpen.length, -lrtTextClose.length)
    : lrtText;

const convertLRTToLRTText = (lrt: LRT): string =>
  lrt.type === "literal"
    ? `${lrtTextOpen}${LITERAL_QUOTE}${lrt.value}${LITERAL_QUOTE}${lrtTextClose}`
    : `${lrtTextOpen}${lrt.value}${lrtTextClose}`;

/** lrtText → LRT：引号写法优先判 literal，其余一律 indexable */
const convertLRTTextToLRT = (lrtText: string): LRT => {
  const inner = innerOfLRTText(lrtText);
  const literal = literalTextOf(inner);
  return literal !== null
    ? { type: "literal", value: literal }
    : { type: "indexable", value: inner };
};

const joinLRTTexts = (LRT: readonly LRT[]): string =>
  LRT.map(convertLRTToLRTText).join("");

/** joinedLRTTexts → lrtText 列表：一个 `【...】` 一格 */
const splitJoinedLRTTexts = (joinedLRTTexts: string): string[] => {
  const lrtTexts: string[] = [];
  const regex = /【[\s\S]*?】/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(joinedLRTTexts)) !== null) {
    lrtTexts.push(match[0]);
  }
  return lrtTexts;
};

/** 第一步 → 第二步的写法：`splitRaw` 之后拼回 `【...】` 一行 */
export const lrtTextsOfRawText = (raw: string): string =>
  joinLRTTexts(splitRaw(raw));

/**
 * 渲染格：命中词条（word）/ 命中符号预设（symbol）/ 字面量（literal）/
 * 两边都查不到（missing，`data` 为所填原文原样不加工）。
 */
export type ScriptorCell =
  | { type: "word"; id: number; ddi: WordEntry }
  | { type: "symbol"; id: number; data: null }
  | { type: "literal"; id: null; data: string }
  | { type: "missing"; id: null; data: string };

/** 词条按词形（`rendered`）建索引：严格区分大小写，一个词形至多一条（先到先得） */
const indexVocabularyByForm = (vocabulary: Vocabulary): Map<string, WordEntry> => {
  const formToEntryMap = new Map<string, WordEntry>();

  vocabulary.forEach((entry) => {
    if (!formToEntryMap.has(entry.rendered)) {
      formToEntryMap.set(entry.rendered, entry);
    }
  });

  return formToEntryMap;
};

/** 可索引的文本 → 一格：词查词表，其余查符号预设，都没命中就是 missing */
const cellFromIndexable = (
  value: string,
  formToEntryMap: Map<string, WordEntry>,
): ScriptorCell => {
  if (isWordText(value)) {
    const ddi = formToEntryMap.get(value);
    return ddi
      ? { type: "word", id: ddi.id, ddi }
      : { type: "missing", id: null, data: value };
  }

  const id = getSepIdOfCellText(value);
  return id === undefined
    ? { type: "missing", id: null, data: value }
    : { type: "symbol", id, data: null };
};

/** 第二步的写法 → 渲染格（全同步，词表已在内存里） */
export const cellsOfLRTTexts = (
  joinedLRTTexts: string,
  vocabulary: Vocabulary,
): ScriptorCell[] => {
  if (joinedLRTTexts.trim() === "") return [];

  const formToEntryMap = indexVocabularyByForm(vocabulary);
  const LRT = splitJoinedLRTTexts(joinedLRTTexts).map(convertLRTTextToLRT);

  return LRT.map((lrt): ScriptorCell =>
    lrt.type === "literal"
      ? { type: "literal", id: null, data: lrt.value }
      : cellFromIndexable(lrt.value, formToEntryMap),
  );
};

/** 原始文本 → 渲染格：第一步 + 第二步一口气走完 */
export const cellsOfRawText = (
  raw: string,
  vocabulary: Vocabulary,
): ScriptorCell[] => cellsOfLRTTexts(lrtTextsOfRawText(raw), vocabulary);

/* ── ◣tokens◥ 文本（第一步的另一种输入格式，也是第三步的复制内容） ──────── */

/** 语块 token：正整数 = 词条已发布 id，负整数 = 符号预设，字符串 = 字面量 / 未收录原文 */
export type ScriptorToken = number | string;

const isScriptorToken = (value: unknown): value is ScriptorToken =>
  typeof value === "string" ||
  (typeof value === "number" && Number.isInteger(value));

/** 格 → tokens：词 / 符号取 id，字面量与未收录取原文 */
export const tokensOfCells = (cells: readonly ScriptorCell[]): ScriptorToken[] =>
  cells.map((cell) =>
    cell.type === "word" || cell.type === "symbol" ? cell.id : cell.data,
  );

/** tokens → 格：与渲染侧同一条还原路径（正数查词表、负数查符号预设、字符串是字面量） */
export const cellsOfTokens = (
  tokens: readonly ScriptorToken[],
  vocabulary: Vocabulary,
): ScriptorCell[] =>
  tokens.map((token): ScriptorCell => {
    if (typeof token === "string") {
      return { type: "literal", id: null, data: token };
    }

    if (token < 0) {
      return SYMBOL_ID_TO_INFO[token]
        ? { type: "symbol", id: token, data: null }
        : { type: "missing", id: null, data: `#${token}` };
    }

    const ddi = vocabulary.get(token);
    return ddi
      ? { type: "word", id: token, ddi }
      : { type: "missing", id: null, data: `#${token}` };
  });

/** 单个 token 写进 ◣...◥ 里的样子（字符串里的标记转成 unicode 转义） */
const serializeToken = (token: ScriptorToken): string =>
  typeof token === "number"
    ? String(token)
    : JSON.stringify(token)
        .replace(/◣/g, "\\u25e3")
        .replace(/◥/g, "\\u25e5");

/** 格 → 每一格在 `◣...◥` 里的那段文字（第三步下方按格拆开高亮用） */
export const tokenTextsOfCells = (cells: readonly ScriptorCell[]): string[] =>
  tokensOfCells(cells).map(serializeToken);

/** tokens → `◣1,-101,"字面量"◥` 整串 */
export const tokenMarkTextOfTokens = (
  tokens: readonly ScriptorToken[],
): string => `◣${tokens.map(serializeToken).join(",")}◥`;

/** 格 → `◣...◥` 整串（第三步白块里展示、复制的就是它） */
export const tokenMarkTextOfCells = (
  cells: readonly ScriptorCell[],
): string => tokenMarkTextOfTokens(tokensOfCells(cells));

/** N文本解析失败的原因：文案由页面按当前语言查词条表，这里只给编号 */
export type ParseTokenMarkError =
  | "noMark"
  | "nestedMark"
  | "unclosedMark"
  | "invalidJson"
  | "invalidTokens";

export type ParseTokenMarkResult =
  | { ok: true; tokens: ScriptorToken[] }
  | { ok: false; error: ParseTokenMarkError };

/**
 * 从文本里找出第一个 `◣...◥` 语块标记的位置。
 * 标记里的引号 / 转义按 JSON 字符串口径扫描，字符串内的 `◥` 不算收尾；
 * 找不到 → null，嵌套的 `◣` → "nested"，只有 `◣` 没有配对 → end 为 -1。
 */
const locateTokenMark = (
  text: string,
): { start: number; end: number } | "nested" | null => {
  const start = text.indexOf("◣");
  if (start === -1) return null;

  let inString = false;
  let escaped = false;
  for (let index = start + 1; index < text.length; index += 1) {
    const char = text[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "◣") return "nested";
    if (char === "◥") return { start, end: index };
  }

  return { start, end: -1 };
};

/**
 * 从文本里找出第一个 `◣...◥` 语块标记并解析成 tokens。
 *
 * 只解读 `◣◥` 里面的内容：标记之外的文字（例如复制出来的第一行渲染文本 `no's Nortu ucur`）
 * 一律忽略。口径与语法稿 / detail 一致：里面是 JSON 数组元素写法（外层方括号由这里补上）。
 */
export const parseTokenMarkText = (text: string): ParseTokenMarkResult => {
  const located = locateTokenMark(text);

  if (located === null) {
    return { ok: false, error: "noMark" };
  }
  if (located === "nested") {
    return { ok: false, error: "nestedMark" };
  }
  if (located.end === -1) {
    return { ok: false, error: "unclosedMark" };
  }

  const inner = text.slice(located.start + 1, located.end);

  let parsed: unknown;
  try {
    parsed = JSON.parse(`[${inner}]`);
  } catch {
    return { ok: false, error: "invalidJson" };
  }

  if (!Array.isArray(parsed) || !parsed.every(isScriptorToken)) {
    return { ok: false, error: "invalidTokens" };
  }

  return { ok: true, tokens: parsed };
};

/**
 * 把文本里第一个 `◣...◥` 标记替换成新的 `◣...◥` 串，标记之外的文字原样保留
 * （例如粘贴的两行文本，更新时不动第一行渲染文本）；找不到合法标记就返回新串本身。
 */
export const replaceTokenMarkText = (text: string, mark: string): string => {
  const located = locateTokenMark(text);
  if (located === null || located === "nested" || located.end === -1) {
    return mark;
  }

  return `${text.slice(0, located.start)}${mark}${text.slice(located.end + 1)}`;
};

/** 格 → 第二步的写法（`【aa】【·s】【"x y"】`）：从 ◣◥ 文本反推分词配置用 */
export const lrtTextsOfCells = (cells: readonly ScriptorCell[]): string =>
  joinLRTTexts(
    cells.map((cell) => {
      if (cell.type === "literal") {
        return { type: "literal" as const, value: cell.data };
      }
      const text = cellText(cell);
      const padded =
        cell.type === "symbol" &&
        SYMBOL_ID_TO_INFO[cell.id].paddedOnly === true;
      return {
        type: "indexable" as const,
        value: padded ? ` ${text} ` : text,
      };
    }),
  );

/** 一格自己的文本（不补空格、不吃粘连） */
export const cellText = (cell: ScriptorCell): string => {
  switch (cell.type) {
    case "word":
      return cell.ddi.rendered;
    case "symbol":
      return SYMBOL_ID_TO_INFO[cell.id].value;
    case "literal":
      return cell.data;
    case "missing":
      return cell.data;
  }
};

/** 格只分「词侧」与「分隔符」两类：粘连只发生在词与词之间 */
const isWordSideCell = (cell: ScriptorCell): boolean => cell.type !== "symbol";

/** 相邻两格是否在边界上共用同一枚 `'`（o' + 'd → o'd） */
const sharesApostrophe = (left: ScriptorCell, right: ScriptorCell): boolean =>
  left.type === "word" &&
  right.type === "word" &&
  cellText(left).endsWith(SHARED_APOSTROPHE) &&
  cellText(right).startsWith(SHARED_APOSTROPHE);

export const hasSharedApostropheBefore = (
  index: number,
  cells: readonly ScriptorCell[],
): boolean => {
  const prev = cells[index - 1];
  const cell = cells[index];
  return !!prev && !!cell && sharesApostrophe(prev, cell);
};

/**
 * 词流里本格的那段文字：连上的「·」不显示；与邻格共用的 `'` 让出自己这一侧。
 * 字面量 / 未收录的原文原样返回。
 */
export const flowTextOfCell = (
  index: number,
  cells: readonly ScriptorCell[],
): string => {
  const cell = cells[index];
  if (!cell) return "";

  const text = cellText(cell);
  if (cell.type !== "word") return text;

  const next = cells[index + 1];
  const prev = cells[index - 1];

  const withoutTailJoinMark =
    next && isWordSideCell(next) && text.endsWith(JOIN_MARK)
      ? text.slice(0, -1)
      : text;

  const withoutOwnApostrophe =
    next && sharesApostrophe(cell, next)
      ? withoutTailJoinMark.slice(0, -1)
      : withoutTailJoinMark;
  const head =
    prev && sharesApostrophe(prev, cell)
      ? withoutOwnApostrophe.slice(1)
      : withoutOwnApostrophe;

  return prev && isWordSideCell(prev) && head.startsWith(JOIN_MARK)
    ? head.slice(1)
    : head;
};

/** 屏幕上这一格的字：把与前一格共用的 `'` 并回本格（o' + 'd → o'd） */
export const renderedTextOfCell = (
  index: number,
  cells: readonly ScriptorCell[],
): string =>
  hasSharedApostropheBefore(index, cells)
    ? SHARED_APOSTROPHE + flowTextOfCell(index, cells)
    : flowTextOfCell(index, cells);

/**
 * 本格之后要不要补一个空格：
 * - 分隔符：后面还是分隔符就紧贴，否则看该符号的右侧规则；
 * - 词：以连接符 / 粘合标记收尾就紧贴；后面是分隔符看其左侧规则；
 *   后面也是词，就看它是否以连接符 / 粘合标记开头。
 */
export const hasSpaceBehind = (
  index: number,
  cells: readonly ScriptorCell[],
): boolean => {
  const cell = cells[index];
  const next = cells[index + 1];
  if (!cell || !next) return false;

  if (cell.type === "symbol") {
    if (next.type === "symbol") return false;
    return symbolHasSpaceRight(SYMBOL_ID_TO_INFO[cell.id].space);
  }

  if (endsWithGlue(cellText(cell))) return false;

  if (next.type === "symbol") {
    return symbolHasSpaceLeft(SYMBOL_ID_TO_INFO[next.id].space);
  }

  return !startsWithGlue(cellText(next));
};

/** 一串格摊成显示文本（与屏幕上一字不差：粘连边界的「·」吃掉、共享 `'` 并成一枚） */
export const displayTextOfCells = (cells: readonly ScriptorCell[]): string =>
  cells
    .map(
      (_, index) =>
        renderedTextOfCell(index, cells) +
        (hasSpaceBehind(index, cells) ? " " : ""),
    )
    .join("");
