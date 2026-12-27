import type { ReactNode } from "react";
import DefinitionText from "../../components/DefinitionText/DefinitionText.tsx";
import DetailRichText from "../../components/DetailText/DetailRichText.tsx";
import { definitionSegmentsOf } from "../../data/definition.ts";
import type { Vocabulary, WordEntry } from "../../data/vocabulary.ts";
import { normalizeVocabularyText } from "../VocabularyDesktopPage/vocabulary.search.ts";
import styles from "./VocabularyMobileCard.module.scss";

/** 把一段原文按已归一化的搜索串切成「命中 / 未命中」若干段 */
const highlight = (text: string, needle: string): ReactNode => {
  if (needle === "" || text === "") return text;

  const flat = normalizeVocabularyText(text);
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

interface VocabularyMobileCardProps {
  item: WordEntry;
  /** 已归一化的搜索串；空串表示没在搜，整张卡都不高亮 */
  needle: string;
  /** 当前版本的词表：解析等价释义与详情语块用 */
  vocabulary: Vocabulary;
}

/** 移动端词条卡：与桌面版同一份字段，长度全部走单位长度 */
const VocabularyMobileCard = ({
  item,
  needle,
  vocabulary,
}: VocabularyMobileCardProps) => {
  /** 墓碑行（`#id` 精确搜索出来的已删除词条）：只展示词形、已删除标签与删除原因 */
  const isDeleted = item.deleted === true;
  const domainId = item.domainId;
  const hasDefinition =
    !isDeleted && definitionSegmentsOf(item.definition, vocabulary).length > 0;
  const detail = (isDeleted ? (item.deleteReason ?? "") : item.detail).trim();

  return (
    <article
      className={`${styles.card} ${
        domainId !== undefined ? styles.cardDomain : ""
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

export default VocabularyMobileCard;
