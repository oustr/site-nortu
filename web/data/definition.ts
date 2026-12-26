/**
 * 释义（definition）的解析与渲染片段。
 *
 * 两种形态（与对外词汇清单导出一致）：
 * - **字符串（标签模式）**：`本意1;本意2;;关键词1;关键词2`
 *   - 同类项之间用单个 `;` 分隔；`;;` 是本意与关键词之间的分界（没有关键词也保留）。
 *   - 项内字面 `;` 写成 `\;`，字面 `\` 写成 `\\`；解析时按同一套反转义。
 *   - 解析宽容：空项直接丢掉，不会产出空标签。
 * - **数组（等价模式）**：`[id, ...]` / `["字面量", id, ...]`（这里数字是**已发布 id**，
 *   与词表的键同一套）。渲染时按被引用词条的 `rendered` 拼成 `= 等价短语`。
 */
import { JOIN_MARK, SHARED_APOSTROPHE } from "./symbols";

/** 等价数组里的一段：数字 = 已发布词条 id，字符串 = 字面量 */
export type DefinitionToken = number | string;

/** 释义：字符串 = 标签格式；数组 = 等价模式 */
export type WordDefinition = string | DefinitionToken[];

export interface DefinitionParts {
  /** `;;` 之前的本意项 */
  main: string[];
  /** `;;` 之后的关键词项 */
  keywords: string[];
}

/** 释义的一段渲染片段：本意项、分隔符 `; `、关键词项或等价模式整句 */
export interface DefinitionSegment {
  text: string;
  kind: "main" | "separator" | "keyword" | "equivalence";
}

/** 解析等价引用时最少要拿到的词条信息：展示串 + 自己的释义（搜索时继续展开） */
export interface DefinitionRefItem {
  rendered: string;
  definition: WordDefinition;
}

/** 词条 id → 词条；词表本身就是这张映射 */
export type DefinitionRefMap = ReadonlyMap<number, DefinitionRefItem>;

export const parseDefinition = (definition: string): DefinitionParts => {
  const main: string[] = [];
  const keywords: string[] = [];

  if (definition === "") return { main, keywords };

  let current = "";
  let inKeywords = false;

  const pushCurrent = () => {
    const item = current.trim();
    if (item !== "") (inKeywords ? keywords : main).push(item);
    current = "";
  };

  for (let index = 0; index < definition.length; index += 1) {
    const char = definition[index];

    if (char === "\\") {
      const next = definition[index + 1];
      if (next === ";" || next === "\\") {
        current += next;
        index += 1;
      } else {
        current += char;
      }
      continue;
    }

    if (char === ";") {
      if (!inKeywords && definition[index + 1] === ";") {
        pushCurrent();
        inKeywords = true;
        index += 1;
      } else {
        pushCurrent();
      }
      continue;
    }

    current += char;
  }

  pushCurrent();
  return { main, keywords };
};

/** 连接符：出现在词内时只让两侧紧贴，字符本身照常显示 */
const GLUE_CHARS = "'-";

const isGlueChar = (char: string): boolean =>
  char !== "" && GLUE_CHARS.includes(char);

const isGlueBoundary = (left: string, right: string): boolean =>
  isGlueChar(left.slice(-1)) ||
  left.endsWith(JOIN_MARK) ||
  isGlueChar(right.slice(0, 1)) ||
  right.startsWith(JOIN_MARK);

/**
 * 逐段拼成品串：连接符 / 粘合标记（`·`）落在边界上时紧贴，
 * `·` 在连接成立时不显示，两侧各带一枚 `'` 时并成一枚。
 */
const joinRendered = (parts: readonly string[]): string =>
  parts.reduce((text, part, index) => {
    if (index === 0) return part;
    if (!isGlueBoundary(text, part)) return `${text} ${part}`;

    const left = text.endsWith(JOIN_MARK) ? text.slice(0, -1) : text;
    const right = part.startsWith(JOIN_MARK) ? part.slice(1) : part;

    return left.endsWith(SHARED_APOSTROPHE) &&
      right.startsWith(SHARED_APOSTROPHE)
      ? left + right.slice(1)
      : left + right;
  }, "");

/** 等价数组 → 展示短语；查不到的 id 以 `#id` 占位 */
const renderedOfDefinition = (
  definition: readonly DefinitionToken[],
  refMap: DefinitionRefMap,
): string =>
  joinRendered(
    definition.map((segment) => {
      if (typeof segment === "string") return segment;
      const ref = refMap.get(segment);
      return ref ? ref.rendered : `#${segment}`;
    }),
  );

const collectDefinitionItems = (
  definition: WordDefinition,
  refMap: DefinitionRefMap | undefined,
  visited: Set<number>,
): string[] => {
  if (typeof definition === "string") {
    const { main, keywords } = parseDefinition(definition);
    return [...main, ...keywords];
  }

  const items: string[] = [];
  definition.forEach((segment) => {
    if (typeof segment === "string") {
      const text = segment.trim();
      if (text !== "") items.push(text);
      return;
    }

    const ref = refMap?.get(segment);
    if (!ref || visited.has(segment)) return;
    // 同一被引用词条在递归展开里只走一次，避免等价互指时打转
    visited.add(segment);
    if (ref.rendered.trim() !== "") items.push(ref.rendered);
    items.push(...collectDefinitionItems(ref.definition, refMap, visited));
  });
  return items;
};

/**
 * 释义里的全部可搜索项：
 * - 字符串：本意 + 关键词（已反转义）；
 * - 等价数组：字面量段、被引用词条的展示串 `rendered`，并递归带上它的释义项
 *   （`zon` ≡ `zo ust` 时搜 `ust` 也能命中 `zon`）。映射缺失 / 成环时安全跳过。
 */
export const definitionItemsOf = (
  definition: WordDefinition,
  refMap?: DefinitionRefMap,
): string[] => collectDefinitionItems(definition, refMap, new Set());

/** 释义 → 渲染片段序列 */
export const definitionSegmentsOf = (
  definition: WordDefinition,
  refMap?: DefinitionRefMap,
): DefinitionSegment[] => {
  if (Array.isArray(definition)) {
    const phrase = renderedOfDefinition(definition, refMap ?? new Map());
    return phrase.trim() === ""
      ? []
      : [{ text: `= ${phrase}`, kind: "equivalence" }];
  }

  const { main, keywords } = parseDefinition(definition);
  const segments: DefinitionSegment[] = [];

  main.forEach((item) => {
    if (segments.length > 0) {
      segments.push({ text: "; ", kind: "separator" });
    }
    segments.push({ text: item, kind: "main" });
  });

  // `;;` 后的关键词各占一个片段，渲染时另起一行排成虚线标签
  keywords.forEach((item) => {
    segments.push({ text: item, kind: "keyword" });
  });

  return segments;
};
