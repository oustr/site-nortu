/**
 * 滚动区顶部阴影：只要没停在最顶上（留 1px 余量）就浮出来，
 * 提示上面还有内容；回到顶端时淡出。
 *
 * 挂在滚动区的相对定位外框里（外框自己 `position: relative`），阴影 absolute
 * 贴在外框上沿，不随内容滚动、也不吃指针。滚动位置统一从 ScrollArea 的
 * `scrollElement()` 取，桌面 OverlayScrollbars 与触屏原生滚动都适用。
 */
import { useEffect, useState } from "react";
import type { RefObject } from "react";
import type { ScrollAreaRef } from "../ScrollArea/ScrollArea.tsx";
import styles from "./ScrollTopShadow.module.scss";

interface ScrollTopShadowProps {
  /** 页面里那个 ScrollArea 的 ref：滚动位置都读它内部的滚动元素 */
  scrollRef: RefObject<ScrollAreaRef | null>;
  /** 覆盖尺寸等样式（移动端高度按单位长度缩放） */
  className?: string;
}

const ScrollTopShadow = ({ scrollRef, className }: ScrollTopShadowProps) => {
  /** 是否已经滚离最顶上：决定阴影出不出 */
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const viewport = scrollRef.current?.scrollElement();
    if (!viewport) return;

    const sync = () => {
      setScrolled(viewport.scrollTop > 1);
    };

    sync();
    viewport.addEventListener("scroll", sync, { passive: true });
    return () => viewport.removeEventListener("scroll", sync);
  }, [scrollRef]);

  return (
    <div
      aria-hidden="true"
      className={`${styles.shadow} ${className ?? ""}`.trim()}
      data-on={scrolled}
    />
  );
};

export default ScrollTopShadow;
