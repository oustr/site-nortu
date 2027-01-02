/**
 * 把一份稿子摊成正文（只读）。
 *
 * - 语块不画成「浅灰小圆角块」，而是按 `tokens` 一格一格摊进正文里——词条取词形、
 *   标点取预设、字符串当字面量，格与格之间的缝照规则落成**真正的空格字符**，
 *   整句话读起来和纯文本一样；
 * - 词那一格可 hover / 点按，弹出词条卡（见 `GrammarWordToken`）；
 *   分隔符、字面量、未收录的原文就只是字，没什么可查的，不挂交互；
 * - 散字（plaintext）比语块浅一档、小一档；
 * - 语法树块画成一张关系图（见 `SyntaGraph`）。
 */
import { Fragment, memo, useMemo } from "react";
import styles from "./GrammarDesktopPage.module.scss";
import {
  cellText,
  cellsOfTokens,
  hasSpaceBehind,
  isChipEmpty,
  renderedTextOfCell,
  syntaSegmentsOf,
} from "./grammar.tokens";
import { useVocabulary } from "../../data/vocabulary.ts";
import type { Vocabulary } from "../../data/vocabulary.ts";
import { useNortuCapsule } from "../../nortuCapsule.ts";
import type { NortuToken, Segment, Syntanode } from "./grammar.type";
import GrammarWordToken from "./GrammarWordToken";

/** 空语块 / 空节点的占位词：一个字都没有时用它撑住卡片 */
export const CHIP_LABEL = "ungn";

/**
 * 一枚语块的正文形态：一格一格摊开，格与格之间的空格落在格**外面**。
 *
 * 默认查全站当前词表（语法页）；词汇表卡片的详情里传当前选中的那一版词表，
 * 语块里的 id 才会按那一版解析。
 */
export const RenderChip = ({
  tokens,
  vocabulary: vocabularyOverride,
}: {
  tokens: readonly NortuToken[];
  vocabulary?: Vocabulary;
}) => {
  const latestVocabulary = useVocabulary();
  const vocabulary = vocabularyOverride ?? latestVocabulary;
  const capsule = useNortuCapsule();
  const cells = useMemo(
    () => cellsOfTokens(tokens, vocabulary),
    [tokens, vocabulary],
  );

  const content = cells.map((cell, index) => {
    const space = hasSpaceBehind(index, cells);

    /*
     * 词那一格：缝补在**按钮外面**（空格是正文里的字，不是这一格的内容）——
     * 悬停时那条下划线只跟着按钮里的字走，不会连空格一起画出来。
     */
    if (cell.type === "word") {
      return (
        <Fragment key={index}>
          <GrammarWordToken
            ddi={cell.ddi}
            text={renderedTextOfCell(index, cells)}
            vocabulary={vocabulary}
          />
          {space ? " " : ""}
        </Fragment>
      );
    }

    /* 分隔符 / 字面量 / 未收录：就是正文里的字，不留任何外形 */
    return (
      <span key={index}>
        {cellText(cell)}
        {space ? " " : ""}
      </span>
    );
  });

  /* 胶囊模式：整枚 Nortu 语块包在一枚胶囊里；关掉时直接摊成正文 */
  return capsule ? (
    <span className={styles.nortuCapsule}>{content}</span>
  ) : (
    <>{content}</>
  );
};

/**
 * 一段里的东西挨个摊开：语块交给 `RenderChip`，散字画得浅一档、小一档。
 *
 * 相邻两项之间的间距分两种：散字挨着语块时补一点外边距；两枚语块直接相邻时补一个
 * **真正的空格字符**（缝宽要等于语块里格与格之间那个空格，只有同一条排版路径上的
 * 空格才与它逐像素一致）。语块本身不带外边距。
 */
export const RenderSegments = ({
  segments,
}: {
  segments: readonly Segment[];
}) => (
  <>
    {segments.map((segment, segmentIndex) => {
      const prevIsChip =
        segmentIndex > 0 && segments[segmentIndex - 1].type === "nortu";
      const nextIsChip =
        segmentIndex < segments.length - 1 &&
        segments[segmentIndex + 1].type === "nortu";

      if (segment.type === "nortu") {
        return (
          <Fragment key={segmentIndex}>
            {prevIsChip ? " " : null}
            <RenderChip tokens={segment.data.tokens} />
          </Fragment>
        );
      }

      return (
        <span
          key={segmentIndex}
          className={[
            styles.plain,
            prevIsChip ? styles.plainAfterChip : "",
            nextIsChip ? styles.plainBeforeChip : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {segment.data.value}
        </span>
      );
    })}
  </>
);

/**
 * 语法树节点上那句「这个节点渲染出来的字」：与正文同一套摊法。
 * 摊开之后一个字都没有就换成压灰的占位词——空卡片才不至于看着像坏了。
 */
export const SyntaNodePreview = memo(
  ({ node }: { node: Syntanode }) => {
    const vocabulary = useVocabulary();
    const segments = syntaSegmentsOf(node);

    /** 摊成正文之后还有没有字：空 plaintext 与空语块都不算 */
    const hasContent = segments.some((segment) =>
      segment.type === "nortu"
        ? !isChipEmpty(segment.data.tokens, vocabulary)
        : segment.data.value !== "",
    );

    return hasContent ? (
      <RenderSegments segments={segments} />
    ) : (
      <span className={styles.syntaEmpty}>{CHIP_LABEL}</span>
    );
  },
);

SyntaNodePreview.displayName = "SyntaNodePreview";
