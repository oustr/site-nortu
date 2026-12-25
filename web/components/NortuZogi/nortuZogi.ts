/**
 * 字符转换（Nortu zogı）开关：页头那枚 i → ı 按钮控制，全站按一下裸 `Tab` 也能切。
 * 词汇表的搜索框按它换字。
 *
 * 键盘上照原样敲的是 ASCII（`i`），落地词形要的却是 `ı`——开关打开后，每敲下这几个键
 * 都先换成 Nortu 的写法再落进输入框：`i→ı`、`j→ʒ`、`[→｢`、`]→｣`、`<→‹`、`>→›`、`` `→· ``。
 *
 * 状态是模块级的小 store（`useSyncExternalStore`），和词表那份数据一个写法：
 * 页头的按钮与页面里的输入框各订阅同一份，读到的是同一个值。值写进 localStorage，
 * 刷新、换页都还在；别的标签页改了也能同步过来。
 */
import { useSyncExternalStore } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { StorageKey } from "../../storageKeys";

/** localStorage key；存储事件里也用它认自己这一项 */
const STORAGE_KEY = StorageKey.NortuZogi;

/** 键盘原样敲下的字符 → 落地字符 */
export const NORTU_ZOGI_KEY_MAP: Readonly<Record<string, string>> = {
  i: "ı",
  j: "ʒ",
  "[": "｢",
  "]": "｣",
  "<": "‹",
  ">": "›",
  "`": "·",
};

/** 读持久化的开关值；localStorage 不可用（隐私模式等）时按关闭处理 */
const readStored = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

let nortuZogi = readStored();
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

/** 写开关：值没变就什么都不做（避免无谓的重渲染与写盘） */
export const setNortuZogi = (value: boolean): void => {
  if (nortuZogi === value) return;
  nortuZogi = value;
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // 忽略持久化失败，内存状态仍然生效
  }
  emit();
};

/** 页头按钮用：在开 / 关之间来回 */
export const toggleNortuZogi = (): void => setNortuZogi(!nortuZogi);

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = (): boolean => nortuZogi;

/** 组件里读开关：按钮与输入框都靠它响应 */
export const useNortuZogi = (): boolean =>
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

/* 其它标签页改了开关：把新值同步到当前页（本页写入不会触发 storage 事件，不会回环） */
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    nortuZogi = event.newValue === "true";
    emit();
  });
}

/**
 * 全站 Tab 快捷键：按一下裸 `Tab` 就在开 / 关之间来回。
 *
 * 由 `App` 挂一次（首页没有页头、不会引入本模块，光靠页头组件挂不住）；
 * 监听挂在 window 上，任何页面、焦点在哪儿都生效（搜索框里也一样）。
 * 只认裸 Tab——带 Ctrl / Alt / Meta 的组合留给系统，Shift+Tab 仍按原样反向走焦点；
 * 输入法组字中的 Tab 不拦。裸 Tab 默认会移焦点，这里 preventDefault 掉，
 * 让这一下只做开关。返回卸载函数：热更 / 严格模式重复挂载都不会攒出多个监听。
 */
export const installNortuZogiHotkey = (): (() => void) => {
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Tab") return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (event.isComposing) return;
    event.preventDefault();
    toggleNortuZogi();
  };

  window.addEventListener("keydown", onKeyDown);
  return () => window.removeEventListener("keydown", onKeyDown);
};

/** 没有真实按键事件的场合（回填、粘贴）用：把一段 ASCII 直接换成落地字符 */
export const toNortuZogi = (text: string): string =>
  Array.from(text, (char) => NORTU_ZOGI_KEY_MAP[char] ?? char).join("");

/**
 * 受控输入框上的字符替换：返回一个 onKeyDown 处理器。
 *
 * 命中映射表的那一下 `preventDefault`，按当前光标 / 选区自己拼出新值——
 * 这样中文输入法的组字、删除键、方向键都不受影响；替换后把光标放回替换字之后。
 */
export const createNortuZogiKeyDown =
  (enabled: boolean) =>
  (
    event: ReactKeyboardEvent<HTMLInputElement>,
    value: string,
    onChange: (next: string) => void,
  ): void => {
    if (!enabled) return;
    /* 输入法组字中、或按着修饰键（复制 / 撤销等快捷键）时不替换，别抢系统的键 */
    if (event.nativeEvent.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const replacement = NORTU_ZOGI_KEY_MAP[event.key];
    if (replacement === undefined) return;

    event.preventDefault();

    const target = event.currentTarget;
    const start = target.selectionStart ?? 0;
    const end = target.selectionEnd ?? 0;

    onChange(value.slice(0, start) + replacement + value.slice(end));

    /*
     * 受控值要等 React 重渲染才进 DOM，这一帧里 selection 还停在旧文本上；
     * 推迟到下一个任务再落光标，否则会被 React 写回的光标位置盖掉。
     */
    window.setTimeout(() => {
      target.selectionStart = start + replacement.length;
      target.selectionEnd = start + replacement.length;
    }, 0);
  };
