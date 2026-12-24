/**
 * 语法树关系图的排版：把一棵 `Syntanode` 摊成「根在上、叶子在下」的一张图。
 *
 * 与渲染无关——只吃「每张卡片量出来的宽高」，吐出每张卡片的坐标、每根连线的路径
 * 与整张图的外框。本站是固定 px 的桌面页，量到多少 px 就排多少 px，不做设计单位换算。
 */
import type { Syntanode } from "./grammar.type";

/** 卡片尺寸兜底值（内容还没量到的那一帧先按这个摆） */
export const GRAPH_NODE_FALLBACK_W = 64;
export const GRAPH_NODE_FALLBACK_H = 40;

/** 同一层两个兄弟之间的空隙 */
export const GRAPH_GAP_X = 18;

/** 上下两层之间留给连线的空隙 */
export const GRAPH_GAP_Y = 26;

/** 一枚卡片量出来的尺寸 */
export interface GraphSize {
  w: number;
  h: number;
}

/** 路径（`path.join(".")`，根是空串）→ 实测尺寸 */
export type GraphSizes = Readonly<Record<string, GraphSize>>;

export interface GraphRow {
  path: number[];
  node: Syntanode;
  /** 卡片左上角 */
  x: number;
  y: number;
  /** 量出来的宽高；还没量到时是兜底值 */
  width: number;
  height: number;
}

export interface GraphEdge {
  key: string;
  d: string;
}

export interface Graph {
  rows: GraphRow[];
  edges: GraphEdge[];
  width: number;
  height: number;
}

/** `path` 是不是落在 `ancestor` 这棵子树里（含它自己）：同层让位时要连孩子一起挪 */
const isUnderPath = (
  path: readonly number[],
  ancestor: readonly number[],
): boolean =>
  path.length >= ancestor.length &&
  ancestor.every((value, index) => path[index] === value);

/**
 * 把树摊成「根在上、叶子在下」的一张图：
 *
 * - 深度决定纵向位置：同一层对齐顶边，层与层的距离按**那一层最高的卡片**让开；
 * - 叶子从左往右依次占列（列宽按各自实测宽度），父节点落在首尾两个孩子的**中心**中间；
 * - 卡片比孩子那串宽时，居中会让它探出列宽、压到同一层的邻居：从左往右扫一遍，
 *   撞上了就把右边那棵**子树**整体右移（父子的相对位置不变，连线不歪）；
 * - 连线从父卡底边中点竖着下去，拐个弯接到子卡顶边中点上。
 */
export const layoutSynta = (
  root: Syntanode,
  sizes: GraphSizes,
  gapX: number = GRAPH_GAP_X,
  gapY: number = GRAPH_GAP_Y,
): Graph => {
  /** 每一层最高的那枚卡片：下一层的顶边按它往下让 */
  const levelHeights: number[] = [];
  const widths = new Map<string, number>();

  const scan = (node: Syntanode, path: number[], depth: number) => {
    const key = path.join(".");
    const size = sizes[key] ?? {
      w: GRAPH_NODE_FALLBACK_W,
      h: GRAPH_NODE_FALLBACK_H,
    };

    widths.set(key, size.w);
    levelHeights[depth] = Math.max(levelHeights[depth] ?? 0, size.h);

    node.subNodes.forEach((child, index) =>
      scan(child, [...path, index], depth + 1),
    );
  };

  scan(root, [], 0);

  /** 每一层的顶边 */
  const levelTops: number[] = [];
  let totalHeight = 0;
  for (let depth = 0; depth < levelHeights.length; depth += 1) {
    levelTops[depth] = totalHeight;
    totalHeight += levelHeights[depth] + gapY;
  }

  const rows: GraphRow[] = [];
  const rowByKey = new Map<string, GraphRow>();
  /** 下一张叶子卡片的左边缘 */
  let leafX = 0;

  const walk = (node: Syntanode, path: number[], depth: number): GraphRow => {
    const key = path.join(".");
    const width = widths.get(key) ?? GRAPH_NODE_FALLBACK_W;
    const height = sizes[key]?.h ?? GRAPH_NODE_FALLBACK_H;

    const children = node.subNodes.map((child, index) =>
      walk(child, [...path, index], depth + 1),
    );

    const x =
      children.length === 0
        ? (() => {
            const start = leafX;
            leafX += width + gapX;
            return start;
          })()
        : (children[0].x +
            children[0].width / 2 +
            children[children.length - 1].x +
            children[children.length - 1].width / 2) /
            2 -
          width / 2;

    const row: GraphRow = {
      path,
      node,
      x,
      y: levelTops[depth],
      width,
      height,
    };
    rows.push(row);
    rowByKey.set(key, row);

    return row;
  };

  walk(root, [], 0);

  /*
   * 同一层不许叠在一起：父卡比下面那串孩子宽时，居中会让它探出列宽、压到同层的邻居。
   * 每一层从左往右扫，撞上了就把右边**这棵子树整体**右移（父子的相对位置不动）。
   * 由浅到深处理：上面挪过的位置，下面再接着摊平。
   */
  const levels = new Map<number, GraphRow[]>();
  for (const row of rows) {
    const level = levels.get(row.path.length);
    if (level === undefined) levels.set(row.path.length, [row]);
    else level.push(row);
  }

  for (const depth of [...levels.keys()].sort((a, b) => a - b)) {
    const level = levels.get(depth) as GraphRow[];
    level.sort((a, b) => a.x - b.x);

    for (let index = 1; index < level.length; index += 1) {
      const prev = level[index - 1];
      const row = level[index];
      const overlap = prev.x + prev.width + gapX - row.x;
      if (overlap <= 0) continue;

      for (const other of rows) {
        if (isUnderPath(other.path, row.path)) other.x += overlap;
      }
    }
  }

  /*
   * 归一：宽父节点居中会把它顶到 0 左边去（`x` 成负的）。
   * 整张图平移回来、坐标从 0 起算，之后再算连线——连线就不用再跟着挪一遍。
   */
  let minX = 0;
  let maxRight = 0;
  for (const row of rows) {
    minX = Math.min(minX, row.x);
    maxRight = Math.max(maxRight, row.x + row.width);
  }

  const shift = minX < 0 ? -minX : 0;
  if (shift > 0) {
    for (const row of rows) row.x += shift;
  }

  const edges: GraphEdge[] = [];
  for (const row of rows) {
    const fromX = row.x + row.width / 2;
    const fromY = row.y + row.height;

    row.node.subNodes.forEach((_, index) => {
      const childKey = [...row.path, index].join(".");
      const child = rowByKey.get(childKey);
      if (child === undefined) return;

      edges.push({
        key: `${row.path.join(".")}>${childKey}`,
        d: `M ${fromX} ${fromY} V ${fromY + gapY / 2} H ${child.x + child.width / 2} V ${child.y}`,
      });
    });
  }

  return {
    rows,
    edges,
    width: maxRight + shift,
    // 最后一行没有「层间空隙」，减掉
    height: totalHeight - gapY,
  };
};

/** 两份实测尺寸是否一致（差个零点几像素不算变，免得量一次排一次来回抖） */
export const sameSizes = (prev: GraphSizes, next: GraphSizes): boolean => {
  const keys = Object.keys(next);
  if (keys.length !== Object.keys(prev).length) return false;

  return keys.every((key) => {
    const before = prev[key];
    const after = next[key];

    return (
      before !== undefined &&
      Math.abs(before.w - after.w) < 0.05 &&
      Math.abs(before.h - after.h) < 0.05
    );
  });
};
