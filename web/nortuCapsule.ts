/**
 * Nortu 文本显示形态（胶囊 / 正文）：页头那枚「胶囊」按钮控制。
 * 开着时正文里的 Nortu 语块外面包一枚浅灰胶囊（更显眼），关掉就是纯正文。
 * 影响词汇表词条详情与语法页正文里的 Nortu 语块（都走 `RenderChip`）。
 *
 * 模块级小 store（`useSyncExternalStore`），写法与 `viewMode.ts` 一致；
 * 值存 localStorage 的 `siteNortu:nortuCapsule`，没存过时默认开启。
 */
import { useSyncExternalStore } from "react";
import { StorageKey } from "./storageKeys";

const STORAGE_KEY = StorageKey.NortuCapsule;

/** 只有明确存了 "false" 才算关闭；没存过按默认（开启）处理 */
const readStored = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
};

let capsule = readStored();
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

export const setNortuCapsule = (value: boolean): void => {
  if (capsule === value) return;
  capsule = value;
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // 忽略持久化失败，内存状态仍生效
  }
  emit();
};

export const toggleNortuCapsule = (): void => setNortuCapsule(!capsule);

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = (): boolean => capsule;

export const useNortuCapsule = (): boolean =>
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

/* 其它标签页改了开关：同步到当前页 */
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    const value = event.newValue !== "false";
    if (value === capsule) return;
    capsule = value;
    emit();
  });
}
