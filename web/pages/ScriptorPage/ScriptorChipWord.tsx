/**
 * 语块化内容（第三步）里的一枚词：hover（或触屏点按）弹出一张词条卡。
 *
 * 沿用语法页 `GrammarWordToken` 的交互与版式（Popover + DefinitionText + DetailText），
 * 只是外面套一枚语块小方块；`merged` 形态用于 `o'` + `'d` 两格共用一枚 `'` 时，
 * 自己不再画框，框交给外层合并方块。
 */
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import DefinitionText from "../../components/DefinitionText/DefinitionText.tsx";
import DetailText from "../../components/DetailText/DetailText.tsx";
import Popover from "../../components/Popover/Popover.tsx";
import { definitionSegmentsOf } from "../../data/definition.ts";
import type { Vocabulary } from "../../data/vocabulary.ts";
import {
  LANG_TO_SCRIPTOR_PAGE_TEXT_MAP,
  ScriptorKey,
} from "../../i18n/scriptor.ts";
import { useLanguage } from "../../language.ts";
import type { ScriptorCell } from "./scriptor.tokens.ts";
import styles from "./ScriptorPage.module.scss";

type WordCell = Extract<ScriptorCell, { type: "word" }>;

interface ScriptorChipWordProps {
  /** 命中词条的那一格 */
  cell: WordCell;
  /** 格上显示的本格文本（粘连边界上的「·」、共享的 `'` 已按整串格算好） */
  text: string;
  /** 本格之后要不要留一个缝 */
  space: boolean;
  /** 并进一枚合并方块里的形态：自己不画框，只留字与词条卡 */
  merged?: boolean;
  /** 移动版：词条卡（portal 到 body）单独挂移动版尺寸 */
  mobile?: boolean;
  /** 词表：解析等价释义与详情里的 Nortu 语块用 */
  vocabulary: Vocabulary;
  /** 悬停态由父级持有：词格自己 hover，或下方对应的 token 被 hover 时都算 */
  hovered: boolean;
  /** 词格自己 hover 时通知父级（联动下方 token 下划线） */
  onHoverChange: (hovered: boolean) => void;
}

const ScriptorChipWord = ({
  cell,
  text,
  space,
  merged = false,
  mobile = false,
  vocabulary,
  hovered,
  onHoverChange,
}: ScriptorChipWordProps) => {
  const t = LANG_TO_SCRIPTOR_PAGE_TEXT_MAP[useLanguage()];
  const anchorRef = useRef<HTMLButtonElement>(null);
  const pointerTypeRef = useRef("mouse");
  const [pinned, setPinned] = useState(false);

  const open = hovered || pinned;
  const ddi = cell.ddi;
  const hasDefinition =
    definitionSegmentsOf(ddi.definition, vocabulary).length > 0;
  const detail = ddi.detail.trim();

  /** 固定打开时，按到别处就收起来；按在词自己身上不算「别处」 */
  useEffect(() => {
    if (!pinned) return;

    const handlePointerDown = (event: PointerEvent) => {
      const anchor = anchorRef.current;
      if (
        anchor !== null &&
        event.target instanceof Node &&
        anchor.contains(event.target)
      ) {
        return;
      }

      setPinned(false);
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", handlePointerDown, true);
  }, [pinned]);

  const handlePointerEnter = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse") onHoverChange(true);
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse") onHoverChange(false);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    pointerTypeRef.current = event.pointerType;
  };

  /** 鼠标悬停已经出来了，再点一下不再钉住；触屏 / 笔 / 键盘点按切换固定 */
  const handleClick = () => {
    if (pointerTypeRef.current === "mouse" && hovered) return;

    setPinned((prev) => !prev);
  };

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        data-tone={merged ? undefined : "word"}
        data-space={!merged && space ? "" : undefined}
        data-open={open ? "" : undefined}
        aria-expanded={open}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onBlur={() => setPinned(false)}
        className={merged ? styles.chipCellMergedPart : styles.chipCell}
      >
        {text}
      </button>

      <Popover
        anchorRef={anchorRef}
        open={open}
        arrow
        side="top"
        align="center"
        offset={11}
        className={`${styles.wordCard} ${
          mobile ? styles.wordCardMobile : ""
        }`.trim()}
      >
        {open && (
          <div>
            <div className={styles.wordHead}>
              <span className={styles.wordForm}>{ddi.rendered}</span>
              {ddi.type && <span className={styles.wordType}>{ddi.type}</span>}
              <span className={styles.wordId}>#{ddi.id}</span>
            </div>

            <div className={styles.wordBody}>
              {ddi.pronunciation && (
                <div className={styles.wordPronunciation}>
                  /{ddi.pronunciation}/
                </div>
              )}

              {hasDefinition ? (
                <div className={styles.wordDefinition}>
                  <DefinitionText
                    text={ddi.definition}
                    vocabulary={vocabulary}
                  />
                </div>
              ) : (
                <div className={`${styles.wordDefinition} ${styles.wordEmpty}`}>
                  {t[ScriptorKey.EmptyEntry]}
                </div>
              )}

              {detail && (
                <div className={styles.wordDetail}>
                  <DetailText text={detail} vocabulary={vocabulary} />
                </div>
              )}
            </div>
          </div>
        )}
      </Popover>
    </>
  );
};

export default ScriptorChipWord;
