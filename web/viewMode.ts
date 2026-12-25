/**
 * 全站视图模式（移动版 / 桌面版）：模块级的小 store（`useSyncExternalStore`），
 * 与字符转换、词表数据同一套写法。
 *
 * 持久化在 localStorage 的 `siteNortu:viewMode` 里：进站时先读它，有值就以它为准；
 * 没有才按页面宽度猜一次（窄于阈值先用移动版，否则桌面版）并写回去。
 * 之后这个值一直跟着路由走，换页不重新检测；只有跳到没有移动版的页面
 * 才由 `App.tsx` 退回桌面版并把全局变量改掉。
 * 页面上原有的「桌面版 / 移动版」切换钮直接改这份全局状态。
 */
import { useSyncExternalStore } from "react";
import { StorageKey } from "./storageKeys";

export type ViewMode = "mobile" | "desktop";

/** localStorage 里的键名；存储事件里也用它认自己这一项 */
const STORAGE_KEY = StorageKey.ViewMode;

/** 进站时视口窄于这个宽度就猜成移动端 */
const MOBILE_MAX_WIDTH = 768;

/** 写进 localStorage；不可用（隐私模式等）时忽略，内存状态照样生效 */
const writeStored = (value: ViewMode): void => {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // 忽略持久化失败
  }
};

/** 读 localStorage 里的模式；没有或不认识就返回 null */
const readStored = (): ViewMode | null => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "mobile" || value === "desktop" ? value : null;
  } catch {
    return null;
  }
};

/** 按页面宽度猜一次 */
const detectMode = (): ViewMode => {
  if (typeof window === "undefined") return "desktop";
  return window.innerWidth < MOBILE_MAX_WIDTH ? "mobile" : "desktop";
};

/** 进站：localStorage 有就用它，没有再重新判断并存一份 */
const initMode = (): ViewMode => {
  const stored = readStored();
  if (stored) return stored;
  const detected = detectMode();
  writeStored(detected);
  return detected;
};

let mode: ViewMode = initMode();
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

/** 写模式：值没变就什么都不做 */
export const setViewMode = (value: ViewMode): void => {
  if (mode === value) return;
  mode = value;
  writeStored(value);
  emit();
};

/** 在移动版 / 桌面版之间来回 */
export const toggleViewMode = (): void => {
  setViewMode(mode === "mobile" ? "desktop" : "mobile");
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = (): ViewMode => mode;

/** 组件里读当前模式：地址变化不重测，只跟着上面的全局变量走 */
export const useViewMode = (): ViewMode =>
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

/* 其它标签页改了模式：把新值同步到当前页（本页写入不会触发 storage 事件，不会回环） */
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    const value = event.newValue;
    if (value !== "mobile" && value !== "desktop") return;
    if (mode === value) return;
    mode = value;
    emit();
  });
}
