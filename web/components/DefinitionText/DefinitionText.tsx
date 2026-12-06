import type { ReactNode } from "react";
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
  /** 释义原文 */
  text: string;
  /**
   * 可选：把原文交给调用方渲染（词汇表搜索时用来套 `<mark>`）。
   * 不传就原样输出，语法页那边不需要高亮。
   */
  renderText?: (text: string) => ReactNode;
}

/**
 * 释义文本：原文**一字不动**照常输出；释义里带颜色文本（`#xxxxxx`）时，
 * 释义末尾的**下一行**再补上一排色块（每个颜色一个），一眼能看出说的到底是什么颜色。
 * 没有颜色文本时输出与原样完全一致（不会多出一个空行）。
 *
 * 只在末尾补色块、不在原文里穿插，是为了不动释义本身。
 * 色块底色只能走行内样式：十六进制是运行时才知道的，写进类名扫不到。
 * 色块对读屏无意义（原文里已有那串颜色），故 `aria-hidden`。
 */
const DefinitionText = ({ text, renderText }: DefinitionTextProps) => {
  const colors = colorsIn(text);

  return (
    <>
      {renderText ? renderText(text) : text}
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
