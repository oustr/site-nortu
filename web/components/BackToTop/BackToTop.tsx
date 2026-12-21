/**
 * 回到顶部：固定在视口右下角的一枚小方钮。
 * 挂在页面的滚动框上：滚过视口高度的八成（大约一屏）才浮出来，
 * 点一下直接归零（不走 smooth，一下就回到顶上）；
 * 收起时透明且不吃指针，也不进 Tab 焦点。
 */
import { useEffect, useState } from "react";
import type { RefObject } from "react";
import { RiContractLeftLine } from "@remixicon/react";
import type { ScrollAreaRef } from "../ScrollArea/ScrollArea.tsx";
import styles from "./BackToTop.module.scss";

/** 滚过视口高度的这个比例才算「长列表」：大约一屏 */
const SHOW_RATIO = 0.8;

interface BackToTopProps {
  /** 页面里那个 ScrollArea 的 ref：滚动位置都读它内部的滚动元素 */
  scrollRef: RefObject<ScrollAreaRef | null>;
  /** 移动版等场景下覆盖定位与尺寸（桌面默认固定在视口右下角） */
  className?: string;
}

const BackToTop = ({ scrollRef, className }: BackToTopProps) => {
  /** 是否已经滚过一屏：决定按钮出不出 */
  const [visible, setVisible] = useState(false);

  /*
   * 跟随滚动位置：桌面是 OverlayScrollbars 的视口、触屏是 ScrollArea 宿主，
   * 统一用 `scrollElement()` 取；页面本身不滚，window 上收不到这件事。
   */
  useEffect(() => {
    const viewport = scrollRef.current?.scrollElement();
    if (!viewport) return;

    const sync = () => {
      setVisible(viewport.scrollTop > viewport.clientHeight * SHOW_RATIO);
    };

    sync();
    viewport.addEventListener("scroll", sync, { passive: true });
    return () => viewport.removeEventListener("scroll", sync);
  }, [scrollRef]);

  const scrollToTop = () => {
    const viewport = scrollRef.current?.scrollElement();
    if (viewport) viewport.scrollTop = 0;
  };

  return (
    <button
      type="button"
      aria-label="回到顶部"
      tabIndex={visible ? 0 : -1}
      onClick={scrollToTop}
      className={`${styles.toTop} ${className ?? ""}`.trim()}
      data-on={visible}
    >
      <RiContractLeftLine className={styles.iconUp} size={20} />
    </button>
  );
};

export default BackToTop;
