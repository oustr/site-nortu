/**
 * 正文里那块「语块系」：直接画成一张关系图，塞进一块圆角矩形里。
 *
 * 根在上、叶子在下；卡片宽高跟着内容走（先量再排）；连线从父卡底边中点竖着下去、
 * 拐个弯接到子卡顶边中点；类型角标压在每个节点的左上角，核心节点铺一层斜线。
 *
 * 本站是固定 px 的桌面页，没有设计单位缩放：量到多少 px 就排多少 px。
 * 图比正文列宽时**框内横向滚动**，不缩字（缩了就看不清了）。
 */
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import styles from "./GrammarDesktopPage.module.scss";
import { syntaNodeLabel } from "./grammar.tokens";
import { SyntaNodePreview } from "./GrammarRender";
import type { Syntanode } from "./grammar.type";
import {
  layoutSynta,
  sameSizes,
  type GraphSize,
} from "./SyntaLayout";

/**
 * 圆角矩形的内边距：左上角那枚类型角标是**骑在卡片角上**的（一半探在卡外），
 * 内边距小于它就把它裁掉一角。
 */
const GRAPH_VIEW_PAD_X = 16;
const GRAPH_VIEW_PAD_Y = 14;

/** 同层兄弟间隙 / 层间间隙：卡片小、角上还挂着角标，比编辑画布松一档 */
const GRAPH_VIEW_GAP_X = 20;
const GRAPH_VIEW_GAP_Y = 30;

const SyntaGraph = ({ node }: { node: Syntanode }) => {
  const planeRef = useRef<HTMLDivElement>(null);

  /** 每枚卡片量出来的宽高（路径 → 尺寸）：排位置与连线都要按实际大小算 */
  const [sizes, setSizes] = useState<Record<string, GraphSize>>({});

  const graph = useMemo(
    () => layoutSynta(node, sizes, GRAPH_VIEW_GAP_X, GRAPH_VIEW_GAP_Y),
    [node, sizes],
  );

  /**
   * 量一遍卡片：宽高由 CSS 按内容给，JS 不猜，直接读 `offsetWidth / offsetHeight`。
   * 字体晚到会让词面换一次、卡片宽高跟着变，所以量完还挂一个 `ResizeObserver` 盯住。
   */
  useLayoutEffect(() => {
    const plane = planeRef.current;
    if (plane === null) return;

    const measure = () => {
      const next: Record<string, GraphSize> = {};

      plane.querySelectorAll<HTMLElement>("[data-synta-key]").forEach((card) => {
        next[card.dataset.syntaKey ?? ""] = {
          w: card.offsetWidth,
          h: card.offsetHeight,
        };
      });

      setSizes((prev) => (sameSizes(prev, next) ? prev : next));
    };

    measure();

    const observer = new ResizeObserver(measure);
    plane
      .querySelectorAll<HTMLElement>("[data-synta-key]")
      .forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [node]);

  return (
    <ScrollArea
      role="group"
      aria-label="语法结构图"
      className={styles.graph}
      /* 横向可滚、纵向裁掉：高度本来就等于图的真实高度，不该冒出竖条 */
      options={{ overflow: { y: "hidden" } }}
    >
      <div
        className={styles.graphPad}
        style={{
          width: graph.width + GRAPH_VIEW_PAD_X * 2,
          height: graph.height + GRAPH_VIEW_PAD_Y * 2,
        }}
      >
        <div
          ref={planeRef}
          className={styles.graphPlane}
          style={{
            left: GRAPH_VIEW_PAD_X,
            top: GRAPH_VIEW_PAD_Y,
            width: graph.width,
            height: graph.height,
          }}
        >
          {/* 连线铺满整张纸：viewBox 用与卡片同一套 px 坐标 */}
          <svg
            className={styles.graphEdges}
            viewBox={`0 0 ${graph.width} ${graph.height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {graph.edges.map((edge) => (
              <path
                key={edge.key}
                d={edge.d}
                fill="none"
                className={styles.graphEdge}
              />
            ))}
          </svg>

          {graph.rows.map((row) => (
            <div
              key={row.path.join(".") || "root"}
              data-synta-key={row.path.join(".")}
              data-core={row.node.isCore === true ? "true" : undefined}
              className={styles.syntaNode}
              style={{ left: row.x, top: row.y }}
            >
              {/* 斜线说不出话，读屏软件得另有一句（视觉上收成 1×1） */}
              {row.node.isCore === true && (
                <span className={styles.syntaCoreTag}>核心节点</span>
              )}

              {/* 类型：不占一行，压在左上角那个角上；没有类型的节点不画 */}
              {row.node.nodeType !== undefined && (
                <span className={styles.syntaType}>
                  {syntaNodeLabel(row.node.nodeType)}
                </span>
              )}

              <span className={styles.syntaText}>
                <SyntaNodePreview node={row.node} />
              </span>

              {row.node.meaning !== undefined && (
                <span className={styles.syntaMeaning}>{row.node.meaning}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </ScrollArea>
  );
};

export default SyntaGraph;
