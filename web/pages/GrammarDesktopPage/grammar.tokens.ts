/**
 * 语块里那串 `tokens` → 渲染格 → 屏幕上的字。
 *
 * 目标只有一个：**语块摊成正文后必须和原稿一字不差**——词与词之间的缝、
 * 标点前后的空格、`·` 粘连吃不吃掉、两格共用一枚 `'`，全都有既定规则，不能靠
 * 「span 之间补个空格」凑。
 *
 * 词那一格带着整条词条（`ddi`），正文里摊成字、悬停时飘出来的词条卡都从它取。
 */
import { JOIN_MARK, SHARED_APOSTROPHE, SYMBOL_ID_TO_INFO } from "./grammar.symbols";
import type { NortuToken, Segment, Syntanode } from "./grammar.type";
import type { Vocabulary, WordEntry } from "../../data/vocabulary.ts";

/** 词条 id → 展示词形 */
export type { Vocabulary };

/** 一格：词 / 标点 / 字面量 / 未收录（`#id` 占位） */
export type Cell =
  | { type: "word"; id: number; text: string; ddi: WordEntry }
  | { type: "symbol"; id: number }
  | { type: "literal"; text: string }
  | { type: "missing"; text: string };

/** 这一格自己的文本（不补空格、不吃粘连） */
export const cellText = (cell: Cell): string => {
  switch (cell.type) {
    case "word":
      return cell.text;
    case "symbol":
      return SYMBOL_ID_TO_INFO[cell.id].value;
    case "literal":
      return cell.text;
    case "missing":
      return cell.text;
  }
};

/**
 * `tokens` → 格：字符串是字面量、负数是标点预设、正数查词表；
 * 查不到的 id 落成 `#id` 占位（词表还没拉回来时也走这一支，拉到后自动换真词）。
 */
export const cellsOfTokens = (
  tokens: readonly NortuToken[],
  vocabulary: Vocabulary,
): Cell[] =>
  tokens.map((token): Cell => {
    if (typeof token === "string") {
      return { type: "literal", text: token };
    }

    if (token < 0) {
      return SYMBOL_ID_TO_INFO[token]
        ? { type: "symbol", id: token }
        : { type: "missing", text: `#${token}` };
    }

    const ddi = vocabulary.get(token);
    return ddi === undefined
      ? { type: "missing", text: `#${token}` }
      : { type: "word", id: token, text: ddi.rendered, ddi };
  });

/** 连接符：出现在词内时只让两侧紧贴，字符本身照常显示 */
const GLUE_CHARS = "'-";

/** 连接符（`'` `-`）与粘合标记（`·`）落在段首 / 段尾 ⇒ 两侧紧贴 */
const isGlueChar = (char: string): boolean =>
  char !== "" && GLUE_CHARS.includes(char);

const endsWithGlue = (text: string): boolean =>
  isGlueChar(text.slice(-1)) || text.endsWith(JOIN_MARK);

const startsWithGlue = (text: string): boolean =>
  isGlueChar(text.slice(0, 1)) || text.startsWith(JOIN_MARK);

/** 格只分「词侧」与「分隔符」两类：粘连只发生在词与词之间 */
const isWordSideCell = (cell: Cell): boolean => cell.type !== "symbol";

/**
 * 相邻两格是否在边界上共用同一枚 `'`（`o'` + `'d` → 展示成 `o'd`）。
 * 只认两侧都是词条：字面量 / 未收录的原文原样展示。
 */
const sharesApostrophe = (left: Cell, right: Cell): boolean =>
  left.type === "word" &&
  right.type === "word" &&
  cellText(left).endsWith(SHARED_APOSTROPHE) &&
  cellText(right).startsWith(SHARED_APOSTROPHE);

const hasSharedApostropheBefore = (
  index: number,
  cells: readonly Cell[],
): boolean => {
  const prev = cells[index - 1];
  const cell = cells[index];
  return prev !== undefined && cell !== undefined && sharesApostrophe(prev, cell);
};

/**
 * 本格在词流里的那段文字：连上的 `·` 不显示（它只让两侧紧贴），
 * 与邻格共用的 `'` 让出自己这一侧。字面量 / 未收录原样返回。
 */
const flowTextOfCell = (index: number, cells: readonly Cell[]): string => {
  const cell = cells[index];
  if (cell === undefined) return "";

  const text = cellText(cell);
  if (cell.type !== "word") return text;

  const next = cells[index + 1];
  const prev = cells[index - 1];

  let out = text;
  if (next !== undefined && isWordSideCell(next) && out.endsWith(JOIN_MARK)) {
    out = out.slice(0, -1);
  }
  if (next !== undefined && sharesApostrophe(cell, next)) {
    out = out.slice(0, -1);
  }
  if (prev !== undefined && sharesApostrophe(prev, cell)) {
    out = out.slice(1);
  }
  if (prev !== undefined && isWordSideCell(prev) && out.startsWith(JOIN_MARK)) {
    out = out.slice(1);
  }

  return out;
};

/** 屏幕上这一格的字：把与前一格共用的 `'` 并回本格（`o'` + `'d` → `o'd`） */
export const renderedTextOfCell = (
  index: number,
  cells: readonly Cell[],
): string =>
  hasSharedApostropheBefore(index, cells)
    ? SHARED_APOSTROPHE + flowTextOfCell(index, cells)
    : flowTextOfCell(index, cells);

/**
 * 本格之后要不要补一个空格（由左侧一格持有，缝画在格与格之间）：
 *
 * - 分隔符：后面还是分隔符就紧贴（`,,`），否则查这个符号自己的 `hasSpaceBehind`；
 * - 词：以连接符 / 粘合标记收尾就紧贴（`bb-yyy`）；后面是分隔符则查它的
 *   `hasSpaceAhead`；后面也是词就看它是否以连接符开头（`-xx`、`'s`），都不是才补空格。
 */
export const hasSpaceBehind = (
  index: number,
  cells: readonly Cell[],
): boolean => {
  const cell = cells[index];
  const next = cells[index + 1];
  if (cell === undefined || next === undefined) return false;

  if (cell.type === "symbol") {
    if (next.type === "symbol") return false;
    return SYMBOL_ID_TO_INFO[cell.id].hasSpaceBehind;
  }

  if (endsWithGlue(cellText(cell))) return false;

  if (next.type === "symbol") {
    return SYMBOL_ID_TO_INFO[next.id].hasSpaceAhead;
  }

  return !startsWithGlue(cellText(next));
};

/** 整串格摊成一段文字（空语块就是空串，占位词由调用方补） */
export const displayTextOfCells = (cells: readonly Cell[]): string =>
  cells
    .map(
      (_, index) =>
        renderedTextOfCell(index, cells) +
        (hasSpaceBehind(index, cells) ? " " : ""),
    )
    .join("");

/** 语块摊开之后一个字都没有：没数据，或数据算出来是空串 */
export const isChipEmpty = (
  tokens: readonly NortuToken[],
  vocabulary: Vocabulary,
): boolean => displayTextOfCells(cellsOfTokens(tokens, vocabulary)) === "";

/**
 * 拼接相邻的语块：两段语块直接接在一起时并成一枚（`tokens` 顺序接上），
 * 而不是并排放两枚——`RenderSegments` 会在两枚相邻语块之间补一个空格，
 * 而「由下级拼接」是接着往下写，不该凭空多出一个缝。
 *
 * 只用于拼接出来的序列：节点自己的 `textSegments` 原样返回。
 */
const mergeAdjacentChips = (segments: readonly Segment[]): Segment[] => {
  const merged: Segment[] = [];

  for (const segment of segments) {
    const prev = merged[merged.length - 1];

    if (segment.type === "nortu" && prev !== undefined && prev.type === "nortu") {
      merged[merged.length - 1] = {
        type: "nortu",
        data: { tokens: [...prev.data.tokens, ...segment.data.tokens] },
      };
      continue;
    }

    merged.push(segment);
  }

  return merged;
};

/** 一个语法树节点渲染出来的字：自己的 `textSegments`，或把子节点的字依次接起来 */
export const syntaSegmentsOf = (node: Syntanode): Segment[] =>
  node.textSegments !== undefined && node.textSegments.length > 0
    ? node.textSegments
    : mergeAdjacentChips(node.subNodes.flatMap(syntaSegmentsOf));

/** 节点类型徽标上的那个字母（`v` → `V`）；没有类型就不画 */
export const syntaNodeLabel = (nodeType: string): string =>
  nodeType.toUpperCase();
