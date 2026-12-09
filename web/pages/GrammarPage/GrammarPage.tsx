/**
 * 语法页：顶一条带导航的深色页头，下面左边一列篇目卡，右边把选中的那篇摊成成品正文。
 *
 * 稿子的来源见 `grammar.data.ts`：把 `*.nobject.json` 原样放进
 * `web/assets/grammar/` 就会自动变成一张卡，标题由文件名推出来，
 * 分组与顺序则由那张表里的 `GROUPS` 定。
 * 这里只管交互（选哪篇、切篇时把正文滚回顶部）与版面，渲染细节分别在
 * `GrammarDocView` / `GrammarRender` / `SyntaGraph` 里。
 *
 * 左列最后一张「WorkBuddy链接版」是旧入口的收容所：首页那张合并卡现在直接跳这里，
 * 当年那十条 WorkBuddy 链接原样收在这一页里（见 `grammar.links.ts`），点开右边
 * 就排成十张跳转卡。
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { RiArrowRightLine } from "@remixicon/react";
import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import HoverFill from "../../components/HoverFill/HoverFill.tsx";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import type { ScrollAreaRef } from "../../components/ScrollArea/ScrollArea.tsx";
import SiteHeader from "../../components/SiteHeader/SiteHeader.tsx";
import GrammarDocView from "./GrammarDocView";
import { grammarDocs, grammarGroups } from "./grammar.data";
import { grammarLinkItems } from "./grammar.links";
import { loadVocabulary } from "../../data/vocabulary.ts";
import styles from "./GrammarPage.module.scss";

/** 左列那张「WorkBuddy链接版」的 key：和稿子文件路径不会撞 */
const WORKBUDDY_KEY = "workbuddy";

/**
 * 篇目 → 扁平列表里的序号（HoverFill 的 activeIndex 只数带
 * `data-hover-fill-item` 的卡片，分组标题与分组容器都不占号）
 */
const DOC_INDEX = new Map(grammarDocs.map((doc, index) => [doc.key, index]));

/** 旧入口的十张跳转卡：点任意一条在新标签页打开 */
const WorkBuddyLinks = () => (
  <article className={styles.article}>
    <p className={styles.linkNote}>
      这十篇仍挂在 WorkBuddy 上，与上面渲染出来的稿子内容一致；点任意一条在新标签页打开。
    </p>

    <div className={styles.linkGrid}>
      {grammarLinkItems.map((item) => (
        <a
          key={item.href}
          className={styles.linkCard}
          href={item.href}
          target="_blank"
          rel="noreferrer"
        >
          <span className={styles.linkTitle}>{item.title}</span>
          <RiArrowRightLine size={18} className={styles.linkIcon} />
        </a>
      ))}
    </div>
  </article>
);

const GrammarPage = () => {
  /** 当前选中的篇目（默认第一篇） */
  const [activeKey, setActiveKey] = useState(grammarDocs[0]?.key ?? "");
  /** 稿纸那层滚动框：切篇要把它滚回顶部 */
  const paperRef = useRef<ScrollAreaRef | null>(null);

  /** 词表与页面一起预热：拉到之后各枚语块自己换字 */
  useEffect(() => {
    void loadVocabulary();
  }, []);

  /** 切篇：换正文，并把右边那块滚回顶部（上一片可能已经滚到中间了） */
  const selectDoc = useCallback((key: string) => {
    setActiveKey(key);
    /*
     * 桌面是 OverlayScrollbars 的视口、触屏是宿主自己，组件内部统一成
     * `scrollElement()`，这里不用关心是哪一种。
     */
    const viewport = paperRef.current?.scrollElement();
    if (viewport) viewport.scrollTop = 0;
  }, []);

  const isWorkbuddy = activeKey === WORKBUDDY_KEY;
  const activeDoc = isWorkbuddy
    ? undefined
    : (grammarDocs.find((doc) => doc.key === activeKey) ?? grammarDocs[0]);
  /** 正文卡上方那张标题卡的字：旧入口用固定标题，其余取当前篇名 */
  const title = isWorkbuddy ? "WorkBuddy链接版" : activeDoc?.title;

  /** 左列篇目里选中那一项的序号；切到旧入口时为 -1（那一条没有底色） */
  const docActiveIndex = grammarDocs.findIndex(
    (doc) => doc.key === activeDoc?.key,
  );

  return (
    <div className={styles.page}>
      <DotBackground />

      {/* 页头：全站共用，导航选中态与联系方式弹窗都在组件内部处理 */}
      <SiteHeader />

      <div className={styles.body}>
        {/* 左列：上面篇目自己滚，下面的旧入口卡钉在左下角 */}
        <div className={styles.sidebar}>
          <ScrollArea className={styles.sidebarScroll}>
            {/* 篇目列：选中底与悬停底都由 HoverFill 画，切篇时滑过去 */}
            <HoverFill
              className={styles.sidebarList}
              role="navigation"
              aria-label="语法篇目"
              activeIndex={docActiveIndex}
            >
              {grammarGroups.map((group) => (
                /* 一段 = 一个分组容器：段间距由列表的 flex gap 给，标题不带外边距 */
                <div key={group.title} className={styles.group}>
                  {/* 分组标题只是路标：没带 `data-hover-fill-item`，浮底不会落到它上面 */}
                  <h3 className={styles.groupTitle}>{group.title}</h3>
                  {group.docs.map((doc) => {
                    const index = DOC_INDEX.get(doc.key) ?? -1;
                    const active = index === docActiveIndex;
                    return (
                      <button
                        key={doc.key}
                        type="button"
                        className={`${styles.card} ${active ? styles.cardActive : ""}`}
                        aria-current={active ? "true" : undefined}
                        data-hover-fill-item=""
                        onClick={() => selectDoc(doc.key)}
                      >
                        <span className={styles.cardTitle}>{doc.title}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </HoverFill>
          </ScrollArea>

          {/* 旧入口只是一行文字：没有按钮外观，也没有选中态 */}
          <div className={styles.sidebarFoot}>
            <button
              type="button"
              className={styles.auxLink}
              aria-current={isWorkbuddy ? "true" : undefined}
              onClick={() => selectDoc(WORKBUDDY_KEY)}
            >
              WorkBuddy链接版
            </button>
          </div>
        </div>

        {/* 右栏也自己滚：页头与左列固定，读长文时始终知道自己在哪一篇 */}
        <ScrollArea ref={paperRef} className={styles.paper}>
          {/* 800px 的一列在剩余宽度里居中；放不下就由右栏横向滚 */}
          <div className={styles.paperTrack}>
            {/* 正文卡上方的横条卡：第一行面包屑（只做定位提示，不可点），第二行本篇标题 */}
            {title && (
              <header className={styles.docHead}>
                <p className={styles.breadcrumb}>
                  自由语
                  <span className={styles.crumbSep} aria-hidden="true">
                    &gt;
                  </span>
                  语法
                </p>
                <h2 className={styles.docTitle}>{title}</h2>
              </header>
            )}

            <main className={styles.paperMain}>
              {isWorkbuddy ? (
                <WorkBuddyLinks />
              ) : activeDoc ? (
                /* key 换篇即重挂：正文里的关系图不必自己处理「换了一棵树」 */
                <GrammarDocView key={activeDoc.key} doc={activeDoc} />
              ) : (
                <div className={styles.empty}>
                  <p className={styles.emptyTitle}>还没有语法稿</p>
                  <p className={styles.emptyNote}>
                    把
                    <code className={styles.code}>nobject</code>
                    稿子原样放进
                    <code className={styles.code}>web/assets/grammar/</code>
                    {"，刷新后就会出现在左边。"}
                  </p>
                  <p className={styles.emptyFile}>
                    自由语语法 — xxx.nobject.json
                  </p>
                </div>
              )}
            </main>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default GrammarPage;
