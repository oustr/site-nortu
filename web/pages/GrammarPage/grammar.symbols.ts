/**
 * 语块里那些负数 token 的预设：标点字形 + 前后要不要空格。
 *
 * 底层数据来自 `web/data/symbols.ts`，
 * 这里只把四类空格规则折算成语法排版用的「本格之后 / 之前是否补空格」布尔值，
 * 避免两处各维护一张表。
 */
import {
  SEP_ID_LIST,
  symbolHasSpaceLeft,
  symbolHasSpaceRight,
} from "../../data/symbols.ts";

export interface SymbolInfo {
  /** 这个符号之后补不补空格（右侧空） */
  hasSpaceBehind: boolean;
  /** 这个符号之前补不补空格（左侧空） */
  hasSpaceAhead: boolean;
  value: string;
}

export const SYMBOL_ID_TO_INFO: Record<number, SymbolInfo> = Object.fromEntries(
  SEP_ID_LIST.map(({ id, text, space }) => [
    id,
    {
      value: text,
      hasSpaceBehind: symbolHasSpaceRight(space),
      hasSpaceAhead: symbolHasSpaceLeft(space),
    },
  ]),
);

export { JOIN_MARK, SHARED_APOSTROPHE } from "../../data/symbols.ts";
