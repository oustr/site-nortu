/**
 * 语法正文当前是不是移动版：桌面页与移动页共用同一套渲染组件，
 * 正文容器与词条卡（portal 到 body、拿不到外层祖先类名）靠它决定要不要挂移动版样式。
 */
import { createContext, useContext } from "react";

export const GrammarMobileContext = createContext(false);

export const useGrammarMobile = (): boolean => useContext(GrammarMobileContext);
