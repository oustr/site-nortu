/**
 * 词条详情（detail）的富文本格式：普通文本（可含换行 `\n`）+ 行内 Nortu 语块 + 发音块。
 *
 * 与语法稿 `.nobject` 的语块同一套标记，只是整个详情是一个字符串：
 * - 普通文本：原样存，换行就是真正的 `\n`；
 * - 语块：`◣tokens◥`，里面是 JSON 数组元素的写法：
 *   整数 = 词条**已发布 id**，负数 = 符号预设，字符串 = 字面量。
 * - 发音块：`⧄内容⧄`，内容与词条 `pronunciation` 字段同一套写法，
 *   渲染时显示成 `/内容/`。
 *
 * 解析**宽容**：不合法 / 未配对的 `◣...◥` / `⧄...⧄` 一律退化成普通文本原样保留，不丢内容、不抛错。
 */

/** 详情语块的一格：与语法稿 token 同形（正整数 id / 负整数标点预设 / 字符串字面量） */
export type DetailToken = number | string;

export const DETAIL_SEGMENT_TYPE = {
  PLAINTEXT: "plaintext",
  NORTU: "nortu",
  PRONUNCIATION: "pronunciation",
} as const;

export type DetailSegmentType =
  (typeof DETAIL_SEGMENT_TYPE)[keyof typeof DETAIL_SEGMENT_TYPE];

export interface DetailPlaintextSegment {
  type: typeof DETAIL_SEGMENT_TYPE.PLAINTEXT;
  /** 普通文本，可含 `\n` */
  text: string;
}

export interface DetailNortuSegment {
  type: typeof DETAIL_SEGMENT_TYPE.NORTU;
  tokens: DetailToken[];
}

export interface DetailPronunciationSegment {
  type: typeof DETAIL_SEGMENT_TYPE.PRONUNCIATION;
  /** 发音文本（音节间用单个空格分隔），渲染时外包 `/.../` */
  text: string;
}

export type DetailSegment =
  | DetailPlaintextSegment
  | DetailNortuSegment
  | DetailPronunciationSegment;

const isDetailToken = (value: unknown): value is DetailToken =>
  typeof value === "number"
    ? Number.isInteger(value)
    : typeof value === "string";

/**
 * 从 `◣` 之后找配对的 `◥`：JSON 字符串里可以出现 `◥`（引号状态内不算结束），
 * 字符串外的 `◣`（嵌套）或找不到配对一律返回 -1（交给调用方降级成普通文本）。
 */
const findMarkerEnd = (text: string, start: number): number => {
  let inString = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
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
    if (char === "◥") return index;
    if (char === "◣") return -1;
  }

  return -1;
};

/** `◣...◥` 里的 tokens 按 JSON 数组元素解析；非法返回 null（调用方降级） */
const parseTokens = (inner: string): DetailToken[] | null => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(`[${inner}]`);
  } catch {
    return null;
  }

  if (!Array.isArray(parsed) || !parsed.every(isDetailToken)) return null;
  return parsed as DetailToken[];
};

/**
 * 详情字符串 → 段序列。连续普通文本合并成一段；非法语块标记当普通文本原样保留。
 */
export const parseDetail = (detail: string): DetailSegment[] => {
  const segments: DetailSegment[] = [];
  let plain = "";
  let index = 0;

  const flushPlain = () => {
    if (plain === "") return;
    segments.push({ type: DETAIL_SEGMENT_TYPE.PLAINTEXT, text: plain });
    plain = "";
  };

  while (index < detail.length) {
    const char = detail[index];

    if (char === "⧄") {
      const end = detail.indexOf("⧄", index + 1);
      if (end === -1) {
        plain += char;
        index += 1;
        continue;
      }

      flushPlain();
      segments.push({
        type: DETAIL_SEGMENT_TYPE.PRONUNCIATION,
        text: detail.slice(index + 1, end),
      });
      index = end + 1;
      continue;
    }

    if (char !== "◣") {
      plain += char;
      index += 1;
      continue;
    }

    const end = findMarkerEnd(detail, index + 1);
    if (end === -1) {
      plain += char;
      index += 1;
      continue;
    }

    const tokens = parseTokens(detail.slice(index + 1, end));
    if (tokens === null) {
      plain += char;
      index += 1;
      continue;
    }

    flushPlain();
    segments.push({ type: DETAIL_SEGMENT_TYPE.NORTU, tokens });
    index = end + 1;
  }

  flushPlain();
  return segments;
};
