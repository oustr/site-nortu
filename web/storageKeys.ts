/**
 * 全站 localStorage 键名统一维护在这里，各 store 读写与 storage 事件同步都从这里取，
 * 避免散落的字符串写错或改漏。
 */
export const enum StorageKey {
  Language = "siteNortu:language",
  ViewMode = "siteNortu:viewMode",
  NortuZogi = "siteNortu:nortuZogi",
  NortuCapsule = "siteNortu:nortuCapsule",
}
