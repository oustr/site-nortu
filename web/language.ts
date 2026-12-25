/**
 * 全站界面语言（中文 / English）：与 `viewMode.ts` 同一套模块级 store
 * （`useSyncExternalStore`），同步持久化在 localStorage 的
 * `siteNortu:language` 里，并顺手更新 `<html lang>`。
 *
 * 持久化在 localStorage 的 `siteNortu:language` 里：进站时先读它，有值就以它为准；
 * 没有才按浏览器语言（`navigator.languages` / `navigator.language`，有 zh* 就用中文，
 * 否则英文）猜一次并写回去。之后这个值一直跟着路由走，换页不重新检测。
 *
 * 首页右上角的语言切换钮直接改这份全局状态，换页与刷新都保持选择。
 */
import { useSyncExternalStore } from "react";
import { StorageKey } from "./storageKeys";

/** 界面语言：成员值直接用作 localStorage 持久化值与 `<html lang>` 判断 */
export const enum Lang {
  Zh = "zh",
  En = "en",
}

/** localStorage 里的键名；存储事件里也用它认自己这一项 */
const STORAGE_KEY = StorageKey.Language;

/** 写进 localStorage；不可用（隐私模式等）时忽略，内存状态照样生效 */
const writeStored = (value: Lang): void => {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // 忽略持久化失败
  }
};

/** 读 localStorage 里的语言；没有或不认识就返回 null */
const readStored = (): Lang | null => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === Lang.Zh || value === Lang.En ? value : null;
  } catch {
    return null;
  }
};

/** 按浏览器 / 系统语言列表猜一次：有中文项就中文，否则英文 */
const detectLanguage = (): Lang => {
  if (typeof navigator === "undefined") return Lang.Zh;
  const candidates =
    navigator.languages && navigator.languages.length > 0
      ? navigator.languages
      : navigator.language
        ? [navigator.language]
        : [];
  if (candidates.length === 0) return Lang.Zh;
  for (const lang of candidates) {
    if (lang.toLowerCase().startsWith("zh")) return Lang.Zh;
  }
  return Lang.En;
};

/** 进站：localStorage 有就用它，没有再重新判断并存一份 */
const initLanguage = (): Lang => {
  const stored = readStored();
  if (stored) return stored;
  const detected = detectLanguage();
  writeStored(detected);
  return detected;
};

/** 同步文档语言，读屏与浏览器翻译按它判断当前语言 */
const applyDocumentLang = (value: Lang): void => {
  if (typeof document === "undefined") return;
  document.documentElement.lang = value === Lang.Zh ? "zh-CN" : "en";
};

let language: Lang = initLanguage();
applyDocumentLang(language);

const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

/** 写语言：值没变就什么都不做 */
export const setLanguage = (value: Lang): void => {
  if (language === value) return;
  language = value;
  writeStored(value);
  applyDocumentLang(value);
  emit();
};

/** 在中文 / English 之间来回 */
export const toggleLanguage = (): void => {
  setLanguage(language === Lang.Zh ? Lang.En : Lang.Zh);
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = (): Lang => language;

/** 组件里读当前语言 */
export const useLanguage = (): Lang =>
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

/* 其它标签页改了语言：把新值同步到当前页（本页写入不会触发 storage 事件，不会回环） */
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    const value = event.newValue;
    if (value !== Lang.Zh && value !== Lang.En) return;
    if (language === value) return;
    language = value;
    applyDocumentLang(value);
    emit();
  });
}
