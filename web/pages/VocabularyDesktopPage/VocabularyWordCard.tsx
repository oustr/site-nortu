/**
 * 词汇表里的一条词条卡：词形 / 词性 / #id 一行，下面读音、释义、用法块。
 *
 * 卡片在整页里是「从上下排」的一摞，所以不再像语法页的浮层那样限宽 260px，
 * 字号也放大到正文可读的尺寸；配色、圆角与全站其它卡片同一套。
 *
 * 搜索命中时把命中的那段字包进 `<mark>`——归一化（ı→i、ʒ→j、折叠大小写）
 * 是逐字符 1:1 的，所以归一化串上的位置可以直接拿去切原文。
 *
 * 词域词（`item.domainId` 有值）的卡片底色压一档浅灰，词形右边多挂一枚词域编号小标；
 * 其余字段与本体词条同一套版式。
 */
import type { ReactNode } from "react";
import DefinitionText from "../../components/DefinitionText/DefinitionText.tsx";
import DetailRichText from "../../components/DetailText/DetailRichText.tsx";
import { definitionSegmentsOf } from "../../data/definition.ts";
import type { Vocabulary, WordEntry } from "../../data/vocabulary.ts";
import { normalizeVocabularyText } from "./vocabulary.search.ts";
import styles from "./VocabularyDesktopPage.module.scss";

/** 把一段原文按已归一化的搜索串切成「命中 / 未命中」若干段 */
const highlight = (text: string, needle: string): ReactNode => {
  if (needle === "" || text === "") return text;

  const flat = normalizeVocabularyText(text);
  /*
   * 折叠大小写偶尔会改变长度（极端字符），这时切出来的位置对不上原文，
   * 宁可整段不高亮，也不能切错字。
   */
  if (flat.length !== text.length) return text;

  const pieces: ReactNode[] = [];
  let from = 0;

  for (;;) {
    const at = flat.indexOf(needle, from);
    if (at === -1) break;

    if (at > from) pieces.push(text.slice(from, at));
    pieces.push(
      <mark key={at} className={styles.mark}>
        {text.slice(at, at + needle.length)}
      </mark>,
    );
    from = at + needle.length;
  }

  if (from === 0) return text;
  if (from < text.length) pieces.push(text.slice(from));
  return pieces;
};

interface VocabularyWordCardProps {
  item: WordEntry;
  /** 已归一化的搜索串；空串表示没在搜，整张卡都不高亮 */
  needle: string;
  /** 当前版本的词表：解析等价释义与详情语块用 */
  vocabulary: Vocabulary;
}

const VocabularyWordCard = ({
  item,
  needle,
  vocabulary,
}: VocabularyWordCardProps) => {
  /** 墓碑行（`#id` 精确搜索出来的已删除词条）：只展示词形、已删除标签与删除原因 */
  const isDeleted = item.deleted === true;
  const domainId = item.domainId;
  const hasDefinition =
    !isDeleted && definitionSegmentsOf(item.definition, vocabulary).length > 0;
  const detail = (isDeleted ? (item.deleteReason ?? "") : item.detail).trim();

  return (
    <article
      className={`${styles.wordCard} ${
        domainId !== undefined ? styles.wordCardDomain : ""
      }`.trim()}
    >
      <header className={styles.wordHead}>
        <h3
          className={`${styles.wordForm} ${
            isDeleted ? styles.wordFormDeleted : ""
          }`.trim()}
        >
          {highlight(item.rendered, needle)}
        </h3>

        {domainId !== undefined && (
          <span className={styles.domainBadge} aria-label={`词域 ${domainId}`}>
            {domainId}
          </span>
        )}

        {isDeleted ? (
          <span className={styles.wordType}>已删除</span>
        ) : (
          item.type && <span className={styles.wordType}>{item.type}</span>
        )}

        <span className={styles.wordId}>#{item.id}</span>
      </header>

      <div className={styles.wordBody}>
        {!isDeleted && item.pronunciation && (
          <p className={styles.wordPronunciation}>/{item.pronunciation}/</p>
        )}

        {!isDeleted && (
          <p className={styles.wordDefinition}>
            {hasDefinition ? (
              /* 解构后的释义逐项交给 DefinitionText 输出（它会补颜色块），命中段顺手套上高亮 */
              <DefinitionText
                text={item.definition}
                vocabulary={vocabulary}
                renderText={(value) => highlight(value, needle)}
              />
            ) : (
              <span className={styles.wordEmpty}>空置词条</span>
            )}
          </p>
        )}

        {detail && (
          <p className={styles.wordDetail}>
            <DetailRichText
              text={detail}
              vocabulary={vocabulary}
              highlight={(value) => highlight(value, needle)}
            />
          </p>
        )}
      </div>
    </article>
  );
};

export default VocabularyWordCard;
