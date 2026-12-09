import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type {
  HTMLAttributes,
  MouseEvent as ReactMouseEvent,
  ReactNode,
} from "react";
import styles from "./HoverFill.module.scss";

/*
 * 参考某组件库的 hover fill 做法：底色不是画在每一项自己身上，
 * 而是容器里单独两块绝对定位的「浮底」——
 * - 选中底：跟着 `activeIndex` 在各项之间滑过去，换选中项时不再是硬切；
 * - 悬停底：指针进项时从指针那一点放大冒出来，划过相邻项是同一个底滑过去，
 *   离开 100ms 后从指针处缩回去、淡掉。
 *
 * 写法上只量矩形、不依赖 flex 顺序：项的宽高（篇名折行）、容器的内边距
 * 怎么变都不会算歪；容器与每一项都挂 ResizeObserver，滚动也重算一次。
 * 项本身要 `position: relative; z-index: 1` 才压得住这两块底（见各页样式）。
 *
 * 用法：一个容器 = 一组两两互斥的项（平铺、不嵌套树）。项自己带
 * `data-hover-fill-item` 声明身份，中间夹标题、分组的 wrapper 都不影响——
 * 容器只量带标记的那些元素，别的子元素不参与选中 / 悬停底。
 */

/** 冒出 / 缩回去时那一档缩放：够看出是从哪个点长出来的，又不显得夸张 */
const SCALE_START = 0.94;
/** 指针离开后等这么久再缩回去：划过项与项之间的缝时不会闪一下 */
const LEAVE_DELAY = 100;
/**
 * 「项」由自己声明：一个容器就是一组两两互斥的项，谁带这个属性谁是项，层级不限。
 * 分组标题、分组容器、装饰块不标，就自然不参与选中 / 悬停底；
 * `querySelectorAll` 按文档顺序返回，号与视觉顺序一致。
 */
const ITEM_QUERY = "[data-hover-fill-item]";

const DEFAULT_ACTIVE_COLOR = "rgba(255, 255, 255, 0.14)";
const DEFAULT_HOVER_COLOR = "rgba(255, 255, 255, 0.08)";
const DEFAULT_PRESS_COLOR = "rgba(255, 255, 255, 0.2)";

interface HoverFillProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "color"> {
  /**
   * 当前选中项在 DOM 里的序号（0 起）；`-1` 表示这一组里没有选中项，
   * 选中底直接隐藏（比如左列切到下面那张旧入口时）。
   */
  activeIndex?: number;
  /** 选中底的底色 */
  activeColor?: string;
  /** 悬停底的底色 */
  hoverColor?: string;
  /** 按住时的底色（松手回到悬停色） */
  pressColor?: string;
  children: ReactNode;
}

/** 一项相对容器左上角的位置与自身尺寸 */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const HoverFill = (props: HoverFillProps) => {
  const {
    activeIndex = -1,
    activeColor = DEFAULT_ACTIVE_COLOR,
    hoverColor = DEFAULT_HOVER_COLOR,
    pressColor = DEFAULT_PRESS_COLOR,
    className = "",
    children,
    ...rest
  } = props;

  const rootRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLElement>(null);
  const hoverRef = useRef<HTMLElement>(null);
  /** 指针离开后缩回去的定时器 */
  const leaveTimer = useRef(0);
  /** 悬停底是否亮着：亮着再换项是「滑过去」，不亮才是「从指针冒出来」 */
  const hovered = useRef(false);
  /** 悬停底此刻贴着的项：尺寸 / 滚动变化时按它重新落位 */
  const hoverItem = useRef<HTMLElement | null>(null);
  /** 指针落在项内的位置：缩回去时拿它当缩放原点 */
  const hoverOrigin = useRef({ x: 0, y: 0 });
  /** 指针在视口里的坐标：滚动时指针不动，靠它重新命中「现在底下是哪一项」 */
  const pointer = useRef<{ x: number; y: number } | null>(null);
  /** 选中底是不是已经落过位：首帧直接摆好，不播动画 */
  const placed = useRef(false);

  const items = useCallback(
    () =>
      rootRef.current
        ? Array.from(rootRef.current.querySelectorAll<HTMLElement>(ITEM_QUERY))
        : [],
    [],
  );

  const boxOf = useCallback((el: HTMLElement): Box | null => {
    const root = rootRef.current;
    if (!root) return null;
    const rect = el.getBoundingClientRect();
    const base = root.getBoundingClientRect();
    return {
      x: rect.left - base.left,
      y: rect.top - base.top,
      w: rect.width,
      h: rect.height,
    };
  }, []);

  /** 把选中底摆到 `activeIndex` 那一项上；`animate` 为假时直接落位 */
  const placeActive = useCallback(
    (animate: boolean) => {
      const layer = activeRef.current;
      if (!layer) return;
      const el = items()[activeIndex];
      const box = el ? boxOf(el) : null;
      if (!box) {
        layer.style.opacity = "0";
        return;
      }
      if (!animate) layer.style.transition = "none";
      layer.style.width = `${box.w}px`;
      layer.style.height = `${box.h}px`;
      layer.style.transform = `translate3d(${box.x}px, ${box.y}px, 0)`;
      layer.style.opacity = "1";
      if (!animate) {
        // 读一次布局让上面这组值立即生效，再恢复 CSS 里的过渡
        void layer.offsetWidth;
        layer.style.transition = "";
      }
    },
    [activeIndex, boxOf, items],
  );

  /** 把悬停底摆到某一项上；`animate` 为假时直接落位（尺寸变化、滚动时） */
  const placeHover = useCallback(
    (el: HTMLElement, animate: boolean) => {
      const layer = hoverRef.current;
      const box = boxOf(el);
      if (!layer || !box) return;
      if (!animate) layer.style.transition = "none";
      layer.style.width = `${box.w}px`;
      layer.style.height = `${box.h}px`;
      layer.style.transformOrigin = `${hoverOrigin.current.x}px ${hoverOrigin.current.y}px`;
      layer.style.transform = `translate3d(${box.x}px, ${box.y}px, 0) scale(1)`;
      layer.style.background = hoverColor;
      if (!animate) {
        void layer.offsetWidth;
        layer.style.transition = "";
      }
    },
    [boxOf, hoverColor],
  );

  /** 取消「缩回去」的等待 */
  const cancelLeave = useCallback(() => {
    if (!leaveTimer.current) return;
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = 0;
  }, []);

  /** 指针进项：灭了就从指针处冒出，亮着就滑过去 */
  const showHover = useCallback(
    (el: HTMLElement, origin: { x: number; y: number }) => {
      const layer = hoverRef.current;
      const box = boxOf(el);
      if (!layer || !box) return;

      hoverItem.current = el;
      hoverOrigin.current = origin;

      if (hovered.current) {
        placeHover(el, true);
        return;
      }

      hovered.current = true;
      // 先以缩小态、无过渡地落在指针处，再放开过渡推到原尺寸
      layer.style.transition = "none";
      layer.style.width = `${box.w}px`;
      layer.style.height = `${box.h}px`;
      layer.style.transformOrigin = `${origin.x}px ${origin.y}px`;
      layer.style.transform = `translate3d(${box.x}px, ${box.y}px, 0) scale(${SCALE_START})`;
      layer.style.background = hoverColor;
      void layer.offsetWidth;
      layer.style.transition = "";
      layer.style.transform = `translate3d(${box.x}px, ${box.y}px, 0) scale(1)`;
    },
    [boxOf, hoverColor, placeHover],
  );

  /** 指针离开整组：等一小会儿再从指针处缩回去 */
  const hideHover = useCallback(() => {
    cancelLeave();
    leaveTimer.current = window.setTimeout(() => {
      leaveTimer.current = 0;
      const layer = hoverRef.current;
      const el = hoverItem.current;
      const box = el ? boxOf(el) : null;
      if (!layer || !box) return;
      hovered.current = false;
      hoverItem.current = null;
      layer.style.transformOrigin = `${hoverOrigin.current.x}px ${hoverOrigin.current.y}px`;
      layer.style.background = "transparent";
      layer.style.transform = `translate3d(${box.x}px, ${box.y}px, 0) scale(${SCALE_START})`;
    }, LEAVE_DELAY);
  }, [boxOf, cancelLeave]);

  /**
   * 事件目标属于容器里的哪一项（项里还可能有 span 之类）。
   * 项自己带标记，向上取最近的一个即可，不关心它在容器下第几层。
   */
  const itemFrom = useCallback((target: EventTarget | null): HTMLElement | null => {
    const root = rootRef.current;
    if (!root || !(target instanceof Element)) return null;
    const el = target.closest<HTMLElement>(ITEM_QUERY);
    return el && el !== root && root.contains(el) ? el : null;
  }, []);

  /** 指针位置换算成「项内的坐标」，缩回去时的那一档缩放原点用得上 */
  const originIn = useCallback((el: HTMLElement, x: number, y: number) => {
    const rect = el.getBoundingClientRect();
    return {
      x: Math.min(Math.max(x - rect.left, 0), rect.width),
      y: Math.min(Math.max(y - rect.top, 0), rect.height),
    };
  }, []);

  const handleMouseOver = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = itemFrom(e.target);
    if (!el) return;
    // 触屏没有真正的悬停，点一下会合成 mouseover 却没有 mouseout，干脆不冒这块底
    if (window.matchMedia("(hover: none)").matches) return;
    // 项内部的移动（项里还有子元素）不算换项
    if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return;

    pointer.current = { x: e.clientX, y: e.clientY };
    cancelLeave();
    showHover(el, originIn(el, e.clientX, e.clientY));
  };

  const handleMouseOut = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = itemFrom(e.target);
    if (!el) return;
    const next = e.relatedTarget;
    if (next instanceof Node) {
      // 项内部移动，或者换个项：都交给 over 去处理，不缩回去
      if (el.contains(next) || itemFrom(next)) return;
    }
    hideHover();
  };

  /** 记下指针位置：滚动时指针常常一动也不动，只能靠它重新命中 */
  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    pointer.current = { x: e.clientX, y: e.clientY };
  };

  /*
   * 指针离开整组后位置就失效了：不清掉的话，别的容器滚动时
   * 会拿旧坐标去命中，误以为指针还压在这组上。
   */
  const handleMouseLeave = () => {
    pointer.current = null;
  };

  const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    const layer = hoverRef.current;
    if (!itemFrom(e.target) || !layer || !hovered.current) return;
    layer.style.background = pressColor;
  };

  // 选中项落位：首帧不播动画，之后换项滑过去
  useLayoutEffect(() => {
    placeActive(placed.current);
    placed.current = true;
  }, [placeActive]);

  // 尺寸、字体、滚动条变化都会挪动各项，跟着重新落位
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;

    const relayout = () => {
      placeActive(false);
      const el = hoverItem.current;
      if (el) placeHover(el, false);
    };

    const observer = new ResizeObserver(relayout);
    observer.observe(root);
    items().forEach((item) => observer.observe(item));
    window.addEventListener("resize", relayout);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", relayout);
    };
  }, [items, placeActive, placeHover]);

  /*
   * 滚动容器里指针不动、滚轮把别的项送到指针底下：浏览器要等滚动停下来才补发
   * mouseover，这段空窗里悬停底会赖在已经被滚走的那一项上。这里在滚动时按指针
   * 位置自己命中一次——命中谁就滑到谁，不用等浏览器那一下。
   * （滚动不会改变各项相对容器的位置，所以这里只处理悬停底，选中底不用动。）
   */
  useEffect(() => {
    const follow = () => {
      const pt = pointer.current;
      if (!pt) return;

      const hit = itemFrom(document.elementFromPoint(pt.x, pt.y));
      if (!hit) {
        // 指针底下已经不是这一组里的项了：亮着就收回去
        if (hovered.current && !leaveTimer.current) hideHover();
        return;
      }
      if (hit === hoverItem.current) return;

      cancelLeave();
      showHover(hit, originIn(hit, pt.x, pt.y));
    };

    window.addEventListener("scroll", follow, true);
    return () => window.removeEventListener("scroll", follow, true);
  }, [cancelLeave, hideHover, itemFrom, originIn, showHover]);

  // 松手回到悬停色：按压色只在按着的那一下用
  useEffect(() => {
    const handleUp = () => {
      const layer = hoverRef.current;
      if (layer && hovered.current) layer.style.background = hoverColor;
    };
    window.addEventListener("mouseup", handleUp);
    return () => window.removeEventListener("mouseup", handleUp);
  }, [hoverColor]);

  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);

  return (
    <div
      {...rest}
      ref={rootRef}
      className={`${styles.root} ${className}`.trim()}
      onMouseOver={handleMouseOver}
      onMouseOut={handleMouseOut}
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseLeave={handleMouseLeave}
    >
      {/* 两块浮底都垫在项下面：先选中底，再悬停底 */}
      <i
        ref={activeRef}
        data-hover-fill-layer=""
        aria-hidden="true"
        className={`${styles.layer} ${styles.active}`}
        style={{ backgroundColor: activeColor }}
      />
      <i
        ref={hoverRef}
        data-hover-fill-layer=""
        aria-hidden="true"
        className={styles.layer}
      />

      {children}
    </div>
  );
};

export default HoverFill;
export type { HoverFillProps };
