/**
 * nobject 文件的最小模型：只覆盖「渲染」用得到的三种块与两种段。
 *
 * 只留只读渲染需要的部分：编辑态的 segId / 光标 / 选区 / 历史全都不在这里——
 * 本站只负责把 `*.nobject` 摊成成品样子（行式原文经 `grammar.parser.ts` 解析）。
 *
 * 解析归一化后保证：text 块里没有换行（换行 = 换块）、
 * 字段顺序固定、空的 `meaning` / `isCore` / `nodeType` 会被省略。
 */

/** 语块里的一格：正整数 = 词条 id，负整数 = 标点预设，字符串 = 字面量 */
export type NortuToken = number | string;

export interface PlaintextSegmentData {
  value: string;
}

export interface NortuSegmentData {
  tokens: NortuToken[];
}

export interface PlaintextSegment {
  type: "plaintext";
  data: PlaintextSegmentData;
}

export interface NortuSegment {
  type: "nortu";
  data: NortuSegmentData;
}

export type Segment = PlaintextSegment | NortuSegment;

export interface TextBlock {
  type: "text";
  data: { segments: Segment[] };
}

/** 段落模式的语块：整块就是一格语块 */
export interface NortuBlock {
  type: "nortu";
  data: { tokens: NortuToken[] };
}

/**
 * 语法树节点：`nodeType` / `meaning` 缺省即不画；`isCore` 只可能是 true；
 * 自己有 `textSegments` 时子节点不参与拼字，缺省则把子节点的字依次接起来。
 */
export interface Syntanode {
  nodeType?: string;
  meaning?: string;
  isCore?: boolean;
  textSegments?: Segment[];
  subNodes: Syntanode[];
}

export interface SyntanodeBlock {
  type: "syntanode";
  data: { node: Syntanode };
}

export type Block = TextBlock | NortuBlock | SyntanodeBlock;

/** 一份稿子的完整文件：`{ type: "nobject", data: { blocks } }` */
export interface NobjectFile {
  type: "nobject";
  data: { blocks: Block[] };
}
