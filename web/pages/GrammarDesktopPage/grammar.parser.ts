/**
 * `.nobject` 行式文件格式的只读解析器。
 *
 * 一行一个块：
 *
 *   #text 测试◣1,2,"3"◥测试
 *   #text 
 *   #nortu ◣1,2,"3"◥
 *   #syntanode [v][释义]
 *   #syntanode.0 [o] ◣4369◥
 *   #syntanode.1 [c*][注解] 自身文本
 *
 * - `#text ` 后原样是这一行内容（不 trim）；裸 `#text` 宽容当空块。
 * - `◣...◥` 里是 JSON 数组去掉外层方括号的 tokens 写法。
 * - `#syntanode` 根 + `#syntanode.0` / `.0.1` 子节点：0 基、父节点必须已出现、
 *   同级从 0 连续编号、最多 32 层；第一个 `[...]` 写类型与 `*`，第二个 `[...]`
 *   是可选释义（`\[` `\]` `\\` 转义），后面空一格再写节点自身文本。
 * - 解析后按文件格式的归一化规则收一遍：相邻纯文本合并、空段丢掉，
 *   语法树去掉非法核心标记、叶子补空文本等。
 */
import type { Block, NortuToken, Segment, Syntanode } from "./grammar.type";

const SYNTA_NODE_TYPES = new Set(["n", "v", "o", "u", "x", "z", "c"]);
const SYNTA_MAX_DEPTH = 32;

class GrammarFileError extends Error {
  constructor(
    readonly line: number,
    message: string,
  ) {
    super(message);
    this.name = "GrammarFileError";
  }
}

export type GrammarParseResult =
  | { ok: true; blocks: Block[] }
  | { ok: false; error: string };

const isNortuToken = (value: unknown): value is NortuToken =>
  typeof value === "number"
    ? Number.isInteger(value)
    : typeof value === "string";

const plaintext = (value: string): Segment => ({
  type: "plaintext",
  data: { value },
});

const nortu = (tokens: NortuToken[]): Segment => ({
  type: "nortu",
  data: { tokens },
});

/** 合并相邻纯文本、丢掉空段 */
const normalizeSegments = (segments: Segment[]): Segment[] => {
  const result: Segment[] = [];

  for (const segment of segments) {
    if (segment.type === "nortu") {
      result.push(segment);
      continue;
    }

    if (segment.data.value === "") continue;

    const last = result[result.length - 1];
    if (last?.type === "plaintext") {
      result[result.length - 1] = plaintext(last.data.value + segment.data.value);
      continue;
    }

    result.push(segment);
  }

  return result;
};

/** 归一化后「一块至少一段」：空了补一枚 `plaintext("")` 占位 */
const nonEmptySegments = (segments: Segment[]): Segment[] => {
  const kept = normalizeSegments(segments);
  return kept.length === 0 ? [plaintext("")] : kept;
};

/** 释义空着（空串 / 全是空白）就摘掉字段 */
const keptSyntaMeaning = (meaning: string | undefined): string | undefined =>
  meaning !== undefined && meaning.trim() !== "" ? meaning : undefined;

/** 按固定次序拼一个节点；空的 `meaning` / `isCore` / `nodeType` 摘掉 */
const syntaNodeOf = (
  nodeType: string | undefined,
  fields: {
    meaning?: string | undefined;
    isCore?: boolean | undefined;
    textSegments?: Segment[] | undefined;
    subNodes: Syntanode[];
  },
): Syntanode => {
  const meaning = keptSyntaMeaning(fields.meaning);

  return {
    ...(nodeType === undefined ? {} : { nodeType }),
    ...(meaning === undefined ? {} : { meaning }),
    ...(fields.isCore === true ? { isCore: true } : {}),
    ...(fields.textSegments === undefined
      ? {}
      : { textSegments: fields.textSegments }),
    subNodes: fields.subNodes,
  };
};

const withoutSyntaCore = (node: Syntanode): Syntanode =>
  node.isCore === true
    ? syntaNodeOf(node.nodeType, {
        meaning: node.meaning,
        textSegments: node.textSegments,
        subNodes: node.subNodes,
      })
    : node;

/** 同层最多一枚核心（留最左那枚）；只有一枚节点时一律不是核心 */
const normalizeSyntaSiblings = (siblings: Syntanode[]): Syntanode[] => {
  if (siblings.length < 2) return siblings.map(withoutSyntaCore);

  let seenCore = false;

  return siblings.map((child) => {
    if (child.isCore !== true) return child;
    if (!seenCore) {
      seenCore = true;
      return child;
    }

    return syntaNodeOf(child.nodeType, {
      meaning: child.meaning,
      textSegments: child.textSegments,
      subNodes: child.subNodes,
    });
  });
};

const normalizeSyntaNode = (node: Syntanode, isRoot: boolean): Syntanode => {
  const subNodes = normalizeSyntaSiblings(
    node.subNodes.map((child) => normalizeSyntaNode(child, false)),
  );
  const own = node.textSegments;

  let textSegments: Segment[] | undefined;
  if (own !== undefined && own.length > 0) {
    const kept = normalizeSegments(own);
    textSegments = kept.length === 0 ? [plaintext("")] : kept;
  }

  return syntaNodeOf(node.nodeType, {
    meaning: node.meaning,
    isCore: isRoot ? undefined : node.isCore,
    textSegments:
      textSegments === undefined && subNodes.length === 0
        ? [plaintext("")]
        : textSegments,
    subNodes,
  });
};

const normalizeSyntanode = (node: Syntanode): Syntanode =>
  normalizeSyntaNode(node, true);

/** `◣...◥` 里的 tokens 按 JSON 数组元素解析（外层方括号是这里补的） */
const parseFileTokens = (inner: string, line: number): NortuToken[] => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(`[${inner}]`);
  } catch {
    throw new GrammarFileError(
      line,
      "◣…◥ 里的 tokens 不是合法的 JSON 数组元素写法",
    );
  }

  if (!Array.isArray(parsed) || !parsed.every(isNortuToken)) {
    throw new GrammarFileError(line, "◣…◥ 里的 tokens 只允许整数或字符串");
  }

  return parsed as NortuToken[];
};

/**
 * 从 `◣` 之后找配对的 `◥`：JSON 字符串里的 `◥` 不算结束，
 * 字符串外的 `◣` 是嵌套 / 多余标记。
 */
const findFileMarkerEnd = (
  text: string,
  start: number,
  line: number,
): number => {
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
    if (char === "◣") {
      throw new GrammarFileError(line, "多余的 ◣：语块标记不能嵌套");
    }
  }

  throw new GrammarFileError(line, "◣ 没有配对的 ◥");
};

/** 一行行内内容（`#text ` 之后 / 节点自身文本）→ 段序列 */
const parseFileSegments = (content: string, line: number): Segment[] => {
  const segments: Segment[] = [];
  let plain = "";
  let index = 0;

  const flushPlain = (): void => {
    if (plain === "") return;
    segments.push(plaintext(plain));
    plain = "";
  };

  while (index < content.length) {
    const char = content[index];

    if (char === "◥") {
      throw new GrammarFileError(line, "多余的 ◥：没有对应的 ◣");
    }
    if (char !== "◣") {
      plain += char;
      index += 1;
      continue;
    }

    flushPlain();
    const end = findFileMarkerEnd(content, index + 1, line);
    const tokens = parseFileTokens(content.slice(index + 1, end), line);
    segments.push(nortu(tokens));
    index = end + 1;
  }

  flushPlain();
  return segments;
};

/** 释义方括号的内容：只认 `\[` `\]` `\\` 三种转义 */
const parseFileMeaning = (
  text: string,
  start: number,
  line: number,
): { value: string; next: number } => {
  let value = "";
  let index = start;

  while (index < text.length) {
    const char = text[index];

    if (char === "\\") {
      const next = text[index + 1];
      if (next !== "\\" && next !== "[" && next !== "]") {
        throw new GrammarFileError(
          line,
          "释义里的反斜杠只能写成 \\\\、\\[ 或 \\]",
        );
      }
      value += next;
      index += 2;
      continue;
    }

    if (char === "[") {
      throw new GrammarFileError(line, "释义里的 [ 要写成 \\[");
    }
    if (char === "]") return { value, next: index + 1 };

    value += char;
    index += 1;
  }

  throw new GrammarFileError(line, "释义缺少结尾的 ]");
};

/** 去掉路径之后的那截：`[属性][释义] 自身文本` */
const parseFileSyntaNode = (rest: string, line: number): Syntanode => {
  if (!rest.startsWith("[")) {
    throw new GrammarFileError(
      line,
      "语法树节点必须以 [属性] 开头（没有类型就写 []）",
    );
  }

  const attrEnd = rest.indexOf("]", 1);
  if (attrEnd === -1) {
    throw new GrammarFileError(line, "属性方括号缺少结尾的 ]");
  }

  const attr = rest.slice(1, attrEnd);
  let nodeType: string | undefined;
  let isCore = false;

  if (attr === "") {
    // `[]`：没有类型也没有核心
  } else if (attr === "*") {
    isCore = true;
  } else {
    const core = attr.endsWith("*");
    const typePart = core ? attr.slice(0, -1) : attr;
    if (!SYNTA_NODE_TYPES.has(typePart)) {
      throw new GrammarFileError(
        line,
        `未知的语法树节点类型：${typePart}（可用 n/v/o/u/x/z/c）`,
      );
    }
    nodeType = typePart;
    isCore = core;
  }

  let index = attrEnd + 1;
  let meaning: string | undefined;

  if (rest[index] === "[") {
    const parsed = parseFileMeaning(rest, index + 1, line);
    meaning = parsed.value;
    index = parsed.next;
  }

  let textSegments: Segment[] | undefined;
  if (index < rest.length) {
    if (rest[index] !== " ") {
      throw new GrammarFileError(
        line,
        "属性 / 释义方括号后面要么结束，要么空一格再写节点自身文本",
      );
    }

    const segments = parseFileSegments(rest.slice(index + 1), line);
    textSegments = segments.length === 0 ? [plaintext("")] : segments;
  }

  return {
    ...(nodeType === undefined ? {} : { nodeType }),
    ...(meaning === undefined ? {} : { meaning }),
    ...(isCore ? { isCore: true } : {}),
    ...(textSegments === undefined ? {} : { textSegments }),
    subNodes: [],
  };
};

const isSyntaFileLine = (line: string): boolean =>
  line === "#syntanode" ||
  line.startsWith("#syntanode ") ||
  line.startsWith("#syntanode.");

/** `.nobject` 文本 → 块列表；解析失败带行号返回 */
export const parseGrammarFile = (text: string): GrammarParseResult => {
  const source = text.startsWith("\uFEFF") ? text.slice(1) : text;

  try {
    const normalized = source.replace(/\r\n?/g, "\n");
    if (normalized === "") {
      return {
        ok: true,
        blocks: [{ type: "text", data: { segments: [plaintext("")] } }],
      };
    }

    const lines = normalized.split("\n");
    if (lines[lines.length - 1] === "") lines.pop();

    const blocks: Block[] = [];
    let currentTreeRoot: Syntanode | null = null;
    let pathNodes = new Map<string, Syntanode>();

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      const lineNo = index + 1;

      if (line === "") {
        throw new GrammarFileError(
          lineNo,
          '空行不是合法块（空文本块写成 "#text "）',
        );
      }

      if (line === "#text" || line.startsWith("#text ")) {
        currentTreeRoot = null;
        pathNodes = new Map();
        const content = line === "#text" ? "" : line.slice("#text ".length);
        const segments = parseFileSegments(content, lineNo);
        blocks.push({
          type: "text",
          data: { segments: segments.length === 0 ? [plaintext("")] : segments },
        });
        continue;
      }

      if (line === "#nortu" || line.startsWith("#nortu ")) {
        currentTreeRoot = null;
        pathNodes = new Map();

        if (!line.startsWith("#nortu ")) {
          throw new GrammarFileError(
            lineNo,
            "语块块缺少 ◣…◥（写成 #nortu ◣tokens◥）",
          );
        }

        const content = line.slice("#nortu ".length);
        if (!content.startsWith("◣") || !content.endsWith("◥")) {
          throw new GrammarFileError(
            lineNo,
            "语块块必须整行写成 #nortu ◣tokens◥",
          );
        }

        const tokens = parseFileTokens(content.slice(1, -1), lineNo);
        blocks.push({ type: "nortu", data: { tokens } });
        continue;
      }

      if (isSyntaFileLine(line)) {
        const isRoot = line === "#syntanode" || line.startsWith("#syntanode ");

        if (isRoot) {
          if (!line.startsWith("#syntanode ")) {
            throw new GrammarFileError(
              lineNo,
              "语法树根节点缺少 [属性]（没有类型就写 #syntanode []）",
            );
          }

          const node = parseFileSyntaNode(
            line.slice("#syntanode ".length),
            lineNo,
          );
          if (node.isCore === true) {
            throw new GrammarFileError(lineNo, "语法树根节点不能标 *");
          }

          currentTreeRoot = node;
          pathNodes = new Map([["", node]]);
          blocks.push({ type: "syntanode", data: { node } });
          continue;
        }

        if (currentTreeRoot === null) {
          throw new GrammarFileError(
            lineNo,
            "语法树子节点行前没有根节点（先写 #syntanode [...]）",
          );
        }

        const after = line.slice("#syntanode.".length);
        const spaceAt = after.indexOf(" ");
        if (spaceAt <= 0) {
          throw new GrammarFileError(
            lineNo,
            "语法树子节点行缺少路径或 [属性]（形如 #syntanode.0 [c]）",
          );
        }

        const pathText = after.slice(0, spaceAt);
        if (!/^(0|[1-9]\d*)(\.(0|[1-9]\d*))*$/.test(pathText)) {
          throw new GrammarFileError(
            lineNo,
            `语法树路径不合法：${pathText}（从 0 开始的数字路径，如 #syntanode.0 / #syntanode.0.1）`,
          );
        }

        const path = pathText.split(".").map(Number);
        if (path.length > SYNTA_MAX_DEPTH) {
          throw new GrammarFileError(lineNo, `语法树超过 ${SYNTA_MAX_DEPTH} 层`);
        }

        const parentKey = path.slice(0, -1).join(".");
        const parent = pathNodes.get(parentKey);
        if (parent === undefined) {
          throw new GrammarFileError(
            lineNo,
            `语法树路径 ${pathText} 的父节点不存在`,
          );
        }

        const expected = parent.subNodes.length;
        const childIndex = path[path.length - 1];
        if (childIndex !== expected) {
          throw new GrammarFileError(
            lineNo,
            `语法树路径 ${pathText} 的同级编号应为 ${expected}（从 0 连续编号）`,
          );
        }

        const node = parseFileSyntaNode(after.slice(spaceAt + 1), lineNo);
        parent.subNodes.push(node);
        pathNodes.set(pathText, node);
        continue;
      }

      throw new GrammarFileError(
        lineNo,
        "未知的行：每块必须以 #text / #nortu / #syntanode 开头",
      );
    }

    const normalizedBlocks: Block[] = blocks.map((block) => {
      if (block.type === "syntanode") {
        return {
          type: "syntanode",
          data: { node: normalizeSyntanode(block.data.node) },
        };
      }

      if (block.type === "text") {
        return {
          type: "text",
          data: { segments: nonEmptySegments(block.data.segments) },
        };
      }

      return block;
    });

    return {
      ok: true,
      blocks:
        normalizedBlocks.length === 0
          ? [{ type: "text", data: { segments: [plaintext("")] } }]
          : normalizedBlocks,
    };
  } catch (error) {
    if (error instanceof GrammarFileError) {
      return { ok: false, error: `第 ${error.line} 行：${error.message}` };
    }
    throw error;
  }
};
