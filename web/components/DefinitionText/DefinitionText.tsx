import type { ReactNode } from "react";
import {
  definitionSegmentsOf,
  type DefinitionRefMap,
  type WordDefinition,
} from "../../data/definition.ts";
import styles from "./DefinitionText.module.scss";

/**
 * 释义里出现的颜色文本：`#rgb` / `#rrggbb`，大小写不限。
 *
 * 收尾的 `\b` 是「后面不能再跟十六进制字符」——否则更长的串（如 `#fffffff`）
 * 会被勉强切出前几位，色块就跟着显示错颜色。
 */
const HEX_COLOR_IN_TEXT = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g;

/**
 * 按出现顺序取出释义里的全部颜色（同一颜色出现多次就取多个色块）。
 *
 * 用 `matchAll` 而不是 `test` / `exec`：它不写上面那个正则的 `lastIndex`
 * （只在内部克隆一份来迭代），故同一张卡片反复渲染、多张卡片同时渲染都互不干扰。
 */
const colorsIn = (text: string): string[] =>
  [...text.matchAll(HEX_COLOR_IN_TEXT)].map((match) => match[0]);

interface DefinitionTextProps {
  /** 释义：标签格式字符串，或等价数组（数组里的数字是已发布 id） */
  text: WordDefinition;
  /** 等价数组查词条展示串用；字符串释义不需要 */
  vocabulary?: DefinitionRefMap;
  /**
   * 可选：把一段文本交给调用方渲染（词汇表搜索时用来套 `<mark>`）。
   * 不传就原样输出，语法页那边不需要高亮。
   */
  renderText?: (text: string) => ReactNode;
}

/**
 * 释义文本：按新格式解析后逐项渲染——
 * - 项与项之间显示单个 `;`（分隔符压暗一阶）；
 * - `;;` 后面的关键词另起一行、字号压小一档，渲染成一个个虚线边框标签；
 * - 等价数组渲染成 `= 等价短语`；
 * - 解析后没有任何项（空 / 空占位）时什么都不输出。
 *
 * 释义里带颜色文本（`#xxxxxx`）时，末尾的**下一行**再补上一排色块（每个颜色一个），
 * 一眼能看出说的到底是什么颜色。没有颜色文本时输出与原样完全一致（不会多出一个空行）。
 *
 * 只在末尾补色块、不在原文里穿插，是为了不动释义本身。
 * 色块底色只能走行内样式：十六进制是运行时才知道的，写进类名扫不到。
 * 色块对读屏无意义（原文里已有那串颜色），故 `aria-hidden`。
 */
const DefinitionText = ({
  text,
  vocabulary,
  renderText,
}: DefinitionTextProps) => {
  const segments = definitionSegmentsOf(text, vocabulary);
  const colors = colorsIn(typeof text === "string" ? text : "");
  const render = (value: string): ReactNode =>
    renderText ? renderText(value) : value;

  const nodes: ReactNode[] = [];
  let keywordTags: ReactNode[] = [];

  const flushKeywords = () => {
    if (keywordTags.length === 0) return;
    nodes.push(
      <span key={`keywords-${nodes.length}`} className={styles.keywords}>
        <span className={styles.keywordLabel}>可搜</span>
        {keywordTags}
      </span>,
    );
    keywordTags = [];
  };

  segments.forEach((segment, index) => {
    if (segment.kind === "keyword") {
      keywordTags.push(
        <span key={index} className={styles.keywordTag}>
          {render(segment.text)}
        </span>,
      );
      return;
    }

    flushKeywords();
    if (segment.kind === "separator") {
      nodes.push(
        <span key={index} className={styles.separator}>
          {segment.text}
        </span>,
      );
      return;
    }
    nodes.push(<span key={index}>{render(segment.text)}</span>);
  });
  flushKeywords();

  return (
    <>
      {nodes}
      {colors.length > 0 && (
        <span aria-hidden="true" className={styles.colors}>
          {colors.map((color, index) => (
            <span
              key={index}
              className={styles.swatch}
              style={{ backgroundColor: color }}
            />
          ))}
        </span>
      )}
    </>
  );
};

export default DefinitionText;
export type { DefinitionTextProps };
