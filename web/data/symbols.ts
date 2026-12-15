/**
 * 自由语的标点符号预设：负 id → 符号信息（展示文本 + 空格规则）。
 *
 * 全站唯一的标点符号预设：符号 id、展示文本、四类空格规则
 * （左空 / 右空 / 左右都空 / 左右都不空）以及 `paddedOnly` 变体都在这里。
 * 语法页的排版与词汇表页的「符号表」弹窗都从这里取，改表只改这一处。
 *
 * 负 id 只用于语块 tokens，与词典的正 id 空间互不冲突。
 */

/** 符号的空格规则：左空 / 右空 / 左右都空 / 左右都不空 */
export type SymbolSpace = "left" | "right" | "both" | "none";

export interface SymbolInfo {
  /** 符号文本：展示用，也是反向索引的键 */
  value: string;
  /** 该符号属于四种空格规则中的哪一类 */
  space: SymbolSpace;
  /**
   * 「带空格写法」变体：同一字形、原文两侧都被空白包着时才认这个 id
   * （如 ` / `）。这类条目不进 `SEP_TEXT_TO_ID`，由 `PADDED_SEP_TEXT_TO_ID` 按空格上下文取。
   */
  paddedOnly?: boolean;
}

/** 四类规则的中文名（面板 / 读屏用） */
export const SYMBOL_SPACE_LABEL: Record<SymbolSpace, string> = {
  left: "左空",
  right: "右空",
  both: "左右都空",
  none: "左右都不空",
};

/** 符号左侧（前面）是否补空格：左空 / 左右都空 */
export const symbolHasSpaceLeft = (space: SymbolSpace): boolean =>
  space === "left" || space === "both";

/** 符号右侧（后面）是否补空格：右空 / 左右都空 */
export const symbolHasSpaceRight = (space: SymbolSpace): boolean =>
  space === "right" || space === "both";

export const SYMBOL_ID_TO_INFO: Record<number, SymbolInfo> = {
  [-101]: { value: ",", space: "right" },
  [-102]: { value: ".", space: "right" },
  [-103]: { value: "!", space: "right" },
  [-104]: { value: "?", space: "right" },
  [-105]: { value: ";", space: "right" },
  [-106]: { value: ":", space: "right" },
  [-108]: { value: "“", space: "left" },
  [-109]: { value: "”", space: "right" },
  [-110]: { value: "—", space: "both" },
  // 斜杠：两侧都紧贴（`a/b`）。
  [-111]: { value: "/", space: "none" },
  [-112]: { value: "\\", space: "none" },
  // 同样两个字形，但两侧带空格的写法（`a / b`、`x \ y`），各占一个 id。
  [-113]: { value: "/", space: "both", paddedOnly: true },
  [-114]: { value: "\\", space: "both", paddedOnly: true },
  // 圆括号 / 方括号：开 / 闭各占一侧。
  [-115]: { value: "(", space: "left" },
  [-116]: { value: ")", space: "right" },
  [-117]: { value: "[", space: "left" },
  [-118]: { value: "]", space: "right" },
  [-119]: { value: "...", space: "right" },
  // 范围号：与拉丁句读同形——右空（`3~ 5`）。
  [-120]: { value: "~", space: "right" },
  [-121]: { value: "｢", space: "left" },
  [-122]: { value: "｣", space: "right" },
  [-123]: { value: "‹", space: "left" },
  [-124]: { value: "›", space: "right" },
};

/** 反向索引：符号文本 → 负 id（`paddedOnly` 不进来，避免同字形互相顶掉） */
export const SEP_TEXT_TO_ID: Record<string, number> = Object.fromEntries(
  Object.entries(SYMBOL_ID_TO_INFO)
    .filter(([, info]) => !info.paddedOnly)
    .map(([id, info]) => [info.value, Number(id)]),
);

/** 反向索引（带空格写法）：字形 → 负 id */
export const PADDED_SEP_TEXT_TO_ID: Record<string, number> = Object.fromEntries(
  Object.entries(SYMBOL_ID_TO_INFO)
    .filter(([, info]) => info.paddedOnly)
    .map(([id, info]) => [info.value, Number(id)]),
);

/** 分隔符预设的列表形式，便于渲染选择项（含展示文本与四类空格规则） */
export const SEP_ID_LIST = Object.entries(SYMBOL_ID_TO_INFO).map(
  ([id, info]) => ({
    id: Number(id),
    text: info.value,
    space: info.space,
  }),
);

/** 粘合标记：连上两侧就紧贴，且字符本身不显示（`nuo` + `·s` → `nuos`） */
export const JOIN_MARK = "·";

/** 边界上两格共用同一枚的 `'`（`o'` + `'d` → `o'd`） */
export const SHARED_APOSTROPHE = "'";
