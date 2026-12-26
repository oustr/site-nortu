/**
 * 正文里的一枚**词**：hover（或触屏点按）弹出一张词条卡。
 *
 * 只有「正文里的一枚词」这一种形态（没有编辑态那些小方块）：
 * - `hovered` 只认鼠标（`pointerType === "mouse"`）：触屏没有 hover，指针事件会把卡
 *   卡在打开态、再也关不掉；
 * - `pinned` 给触屏 / 笔 / 键盘：点按下钉，点到别处（或失焦）即收；
 * - 鼠标已经悬停出来时，再点一下不钉住——否则接着去悬停下一枚词会两张卡同开。
 *
 * 浮层走 `components/Popover`（portal 到 body、贴边自动翻转、带一枚指回本词的箭头），
 * 卡片的 `pointer-events` 在样式里关掉了：鼠标从词划向卡片时不该被卡片顶住。
 *
 * 词形取 `rendered` 原样（粘连边界上的「·」照留——卡片里展示的是词条本身），
 * 与正文里这一格的字可能差一个「·」。
 */
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import DefinitionText from "../../components/DefinitionText/DefinitionText.tsx";
import DetailText from "../../components/DetailText/DetailText.tsx";
import Popover from "../../components/Popover/Popover.tsx";
import styles from "./GrammarDesktopPage.module.scss";
import { useGrammarMobile } from "./grammarMobile";
import { definitionSegmentsOf } from "../../data/definition.ts";
import type { Vocabulary, WordEntry } from "../../data/vocabulary.ts";

interface GrammarWordTokenProps {
  /** 这一格命中的词条 */
  ddi: WordEntry;
  /** 屏幕上这一格的字（与邻格共用的 `'` 已经并回来） */
  text: string;
  /** 词条所在的词表：解析等价释义与详情里的 Nortu 语块用 */
  vocabulary: Vocabulary;
}

const GrammarWordToken = ({ ddi, text, vocabulary }: GrammarWordTokenProps) => {
  const mobile = useGrammarMobile();
  const anchorRef = useRef<HTMLButtonElement>(null);
  /** 最后一次按下时用的指针类型：`click` 自己不带这个信息，只能由 pointerdown 记下来 */
  const pointerTypeRef = useRef("mouse");
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);

  const open = hovered || pinned;

  const hasDefinition =
    definitionSegmentsOf(ddi.definition, vocabulary).length > 0;
  const detail = ddi.detail.trim();

  /**
   * 固定打开时，按到别处就收起来。
   * 指针落在词自己身上不算「别处」：否则按下与抬起之间卡片先关了、click 又把它打开，
   * 看着像闪了一下。
   */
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
    if (event.pointerType === "mouse") setHovered(true);
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse") setHovered(false);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    pointerTypeRef.current = event.pointerType;
  };

  /** 点按 / 键盘：只给没有 hover 的手当入口；鼠标这一路直接放过（见文件头） */
  const handleClick = () => {
    if (pointerTypeRef.current === "mouse" && hovered) return;

    setPinned((prev) => !prev);
  };

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        data-open={open ? "" : undefined}
        aria-expanded={open}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onBlur={() => setPinned(false)}
        className={styles.word}
      >
        {text}
      </button>

      <Popover
        anchorRef={anchorRef}
        open={open}
        /*
         * 箭头指回这一枚词：浮层离词很近、又是从下往上弹，没有箭头容易看成
         * 「屏幕上飘着一张卡」。箭头底色 / 描边靠 `inherit` 取浮层自己的
         * （见 `.wordCard`），所以配色仍写在那条类名上。
         */
        arrow
        side="top"
        align="center"
        // 箭头向外露出约 7px，这里给它留出余量，卡片与词之间只留一条细缝
        offset={11}
        className={`${styles.wordCard} ${
          mobile ? styles.wordCardMobile : ""
        }`.trim()}
      >
        {/* 只在展开时构建内容，避免整串格每次都重造一份卡片 */}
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
                  空置词条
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

export default GrammarWordToken;
