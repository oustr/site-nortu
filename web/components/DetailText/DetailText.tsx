/**
 * 词条详情（detail）的只读展示：解析 `文本 + ◣tokens◥ + ⧄发音⧄` 富文本，普通文本原样渲染
 * （换行由父级的 `white-space: pre-wrap` 保留），语块按传进来的 `renderNortu` 展开，
 * 发音块渲染成 `/发音/`。
 *
 * 不传 `renderNortu` 时语块直接摊成纯文本（与语法稿同一套摊法，供词条卡浮层使用）。
 */
import { Fragment, useMemo, type ReactNode } from "react";
import {
  DETAIL_SEGMENT_TYPE,
  parseDetail,
  type DetailToken,
} from "../../data/detail.ts";
import type { Vocabulary } from "../../data/vocabulary.ts";
import {
  cellsOfTokens,
  displayTextOfCells,
} from "../../pages/GrammarDesktopPage/grammar.tokens.ts";

export interface DetailTextProps {
  text: string;
  /** 与这份 detail 同一版本的词表：解析语块里的正整数 id */
  vocabulary: Vocabulary;
  /** 普通文本段的展示钩子（词汇表搜索高亮用） */
  highlight?: (text: string) => ReactNode;
  /** 语块段的展开方式：不传 = 摊成纯文本 */
  renderNortu?: (tokens: readonly DetailToken[]) => ReactNode;
}

const DetailText = ({
  text,
  vocabulary,
  highlight,
  renderNortu,
}: DetailTextProps) => {
  const segments = useMemo(() => parseDetail(text), [text]);

  if (segments.length === 0) return null;

  return (
    <>
      {segments.map((segment, index) => {
        if (segment.type === DETAIL_SEGMENT_TYPE.PLAINTEXT) {
          return (
            <Fragment key={index}>
              {highlight ? highlight(segment.text) : segment.text}
            </Fragment>
          );
        }

        if (segment.type === DETAIL_SEGMENT_TYPE.PRONUNCIATION) {
          const text = `/${segment.text}/`;
          return (
            <Fragment key={index}>
              {highlight ? highlight(text) : text}
            </Fragment>
          );
        }

        return (
          <Fragment key={index}>
            {renderNortu
              ? renderNortu(segment.tokens)
              : displayTextOfCells(cellsOfTokens(segment.tokens, vocabulary))}
          </Fragment>
        );
      })}
    </>
  );
};

export default DetailText;
