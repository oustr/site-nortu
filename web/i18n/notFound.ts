import type { Lang } from "../language.ts";

/** 404 页用到的文案 key（按钮文案与语言切换无障碍名复用首页的翻译表） */
export const enum NotFoundKey {
  Title = "title",
  BackHome = "backHome",
}

export interface NotFoundText {
  [NotFoundKey.Title]: string;
  [NotFoundKey.BackHome]: string;
}

export const LANG_TO_NOT_FOUND_TEXT_MAP: Record<Lang, NotFoundText> = {
  zh: {
    [NotFoundKey.Title]: "页面不存在",
    [NotFoundKey.BackHome]: "返回首页",
  },
  en: {
    [NotFoundKey.Title]: "Page not found",
    [NotFoundKey.BackHome]: "Back to home",
  },
};
