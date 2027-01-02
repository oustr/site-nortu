import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { installNortuZogiHotkey } from "./components/NortuZogi/nortuZogi.ts";
import ScrollArea from "./components/ScrollArea/ScrollArea.tsx";
import HomeDesktopPage from "./pages/HomeDesktopPage/HomeDesktopPage.tsx";
import HomeMobilePage from "./pages/HomeMobilePage/HomeMobilePage.tsx";
import NotFoundPage from "./pages/NotFoundPage/NotFoundPage.tsx";
import { setViewMode, useViewMode } from "./viewMode.ts";
import styles from "./App.module.scss";

/**
 * 子页面按需加载：每个路由切出独立 chunk，进站只下载当前页的代码。
 * 首页不走 lazy：它就是入口，动态导入只会平白多一次请求。
 */
const TestPage = lazy(() => import("./pages/TestPage/TestPage.tsx"));
const GrammarDesktopPage = lazy(
  () => import("./pages/GrammarDesktopPage/GrammarDesktopPage.tsx")
);
const GrammarMobilePage = lazy(
  () => import("./pages/GrammarMobilePage/GrammarMobilePage.tsx")
);
const VocabularyDesktopPage = lazy(
  () => import("./pages/VocabularyDesktopPage/VocabularyDesktopPage.tsx")
);
const VocabularyMobilePage = lazy(
  () => import("./pages/VocabularyMobilePage/VocabularyMobilePage.tsx")
);
const ScriptorPage = lazy(
  () => import("./pages/ScriptorPage/ScriptorPage.tsx")
);
const ScriptorMobilePage = lazy(
  () => import("./pages/ScriptorMobilePage/ScriptorMobilePage.tsx")
);
/* 文库：后续再加，先注释掉路由占位 */
// const CorpusPage = lazy(() => import("./pages/CorpusPage/CorpusPage.tsx"));

/**
 * 站点挂在 GitHub Pages 项目页 /nortu/ 下：构建时 base 是 /nortu/，dev/preview 是 /。
 * basename 必须跟着 base 走，否则会出现本地好使、线上整站 404。
 */
const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";

/** 目前有移动版的路由：首页、词汇表、语法与打字机 */
const MOBILE_ROUTES = new Set(["/", "/vocabulary", "/grammar", "/scriptor"]);

/** 已注册的路由：其余路径一律渲染 404 页（404 也区分桌面版 / 移动版） */
const KNOWN_ROUTES = new Set([
  "/",
  "/vocabulary",
  "/grammar",
  "/scriptor",
  "/test",
]);

/**
 * 当前是否显示移动版：全局模式是移动端、且当前路由有移动版才算。
 * 跳到没有移动版的页面时先用桌面版渲染，并把全局模式改成桌面版，
 * 之后再去别的页面也沿用桌面版；404 页自带移动版，不强制切回桌面版。
 */
const useIsMobileView = () => {
  const { pathname } = useLocation();
  const mode = useViewMode();
  const isNotFoundPath = !KNOWN_ROUTES.has(pathname);
  const hasMobile = MOBILE_ROUTES.has(pathname) || isNotFoundPath;
  const mobile = mode === "mobile" && hasMobile;

  useEffect(() => {
    if (mode === "mobile" && !hasMobile) setViewMode("desktop");
  }, [mode, hasMobile]);

  return {
    isMobileHome: pathname === "/" && mobile,
    isMobileVocabulary: pathname === "/vocabulary" && mobile,
    isMobileGrammar: pathname === "/grammar" && mobile,
    isMobileScriptor: pathname === "/scriptor" && mobile,
    isMobileNotFound: isNotFoundPath && mobile,
  };
};

/** 放在 BrowserRouter 里：滚动框与路由共用同一层，才能按当前路由切换内容层宽度 */
const AppViewport = () => {
  const {
    isMobileHome,
    isMobileVocabulary,
    isMobileGrammar,
    isMobileScriptor,
    isMobileNotFound,
  } = useIsMobileView();
  const isMobileView =
    isMobileHome ||
    isMobileVocabulary ||
    isMobileGrammar ||
    isMobileScriptor ||
    isMobileNotFound;

  return (
    /*
     * 整页滚动框：高度钉在视口上，页面在里面滚——这样文档自己不滚，
     * 整页那条滚动条（横竖两条都是）也是站里统一的那一条
     * （见 App.module.scss 的 `.viewport` / `.viewportContent`）。
     */
    <ScrollArea className={styles.viewport}>
      {/* 整页内容至少 1000px 宽：窄窗时由这层横向滚，而不是让文档出原生横条；
          移动版首页自己就是一块手机屏，不能再被 1000px 下限撑出横条，故去掉该下限 */}
      <div
        className={`${styles.viewportContent} ${
          isMobileView ? styles.viewportContentMobile : ""
        }`.trim()}
      >
        {/* 懒加载子页面时先铺一块纸色底，避免白屏闪烁 */}
        <Suspense fallback={<div className={styles.fallback} />}>
          <Routes>
            <Route
              path="/"
              element={isMobileHome ? <HomeMobilePage /> : <HomeDesktopPage />}
            />
            <Route
              path="/grammar"
              element={
                isMobileGrammar ? <GrammarMobilePage /> : <GrammarDesktopPage />
              }
            />
            <Route
              path="/vocabulary"
              element={
                isMobileVocabulary ? (
                  <VocabularyMobilePage />
                ) : (
                  <VocabularyDesktopPage />
                )
              }
            />
            <Route
              path="/scriptor"
              element={
                isMobileScriptor ? <ScriptorMobilePage /> : <ScriptorPage />
              }
            />
            {/* 文库：后续再加，先隐藏该路由 */}
            {/* <Route path="/corpus" element={<CorpusPage />} /> */}
            <Route path="/test" element={<TestPage />} />
            <Route
              path="*"
              element={<NotFoundPage mobile={isMobileNotFound} />}
            />
          </Routes>
        </Suspense>
      </div>
    </ScrollArea>
  );
};

const App = () => {
  /* 全站 Tab 切换字符转换：挂在这一层，首页（没有页头）也照样生效 */
  useEffect(() => installNortuZogiHotkey(), []);

  return (
    /*
     * 路由间的共享状态放这里：Provider 包在 BrowserRouter 外层（或紧贴 Routes 外层），
     * 切页时只换 element，Provider 不会重新挂载，状态自然保持。
     */
    <BrowserRouter basename={basename}>
      <AppViewport />
    </BrowserRouter>
  );
};

export default App;
