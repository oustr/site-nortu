/**
 * 移动端语法页：与桌面版同一份稿子与分组，排版收成手机屏的一列。
 *
 * 页头沿用移动端词汇表的第一行（品牌 logo + 站内导航 + 菜单浮窗：
 * 移动版 / 字符转换 / 联系方式）；下面只留一行当前篇名，点它从左边滑出
 * 深色篇目列（同桌面左栏），选中一篇即切换并收起。没有底栏。
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { RiArrowLeftRightFill } from "@remixicon/react";
import BackToTop from "../../components/BackToTop/BackToTop.tsx";
import HoverFill from "../../components/HoverFill/HoverFill.tsx";
import MobileHeader from "../../components/MobileHeader/MobileHeader.tsx";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import type { ScrollAreaRef } from "../../components/ScrollArea/ScrollArea.tsx";
import ScrollTopShadow from "../../components/ScrollTopShadow/ScrollTopShadow.tsx";
import { loadVocabulary } from "../../data/vocabulary.ts";
import GrammarDocView from "../GrammarPage/GrammarDocView";
import {
  grammarDocs,
  grammarGroups,
  grammarGroupTitleOf,
} from "../GrammarPage/grammar.data";
import styles from "./GrammarMobilePage.module.scss";

/** 篇目 → 扁平列表里的序号（与桌面左列同一份顺序） */
const DOC_INDEX = new Map(grammarDocs.map((doc, index) => [doc.key, index]));

const GrammarMobilePage = () => {
  /** 当前选中的篇目（默认第一篇） */
  const [activeKey, setActiveKey] = useState(grammarDocs[0]?.key ?? "");
  /** 左侧篇目列是否展开 */
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const paperRef = useRef<ScrollAreaRef | null>(null);
  const sidebarRef = useRef<ScrollAreaRef | null>(null);
  const activeCardRef = useRef<HTMLButtonElement | null>(null);
  const sidebarTailRef = useRef<HTMLDivElement | null>(null);
  const sidebarId = useId();

  /** 词表与页面一起预热：拉到之后各枚语块自己换字 */
  useEffect(() => {
    void loadVocabulary();
  }, []);

  /** 打开篇目列时把当前篇目滚到可视区约 1/3 高度处（滚动位置跟着列表内容走） */
  useEffect(() => {
    if (!sidebarOpen) return;

    const frame = window.requestAnimationFrame(() => {
      const viewport = sidebarRef.current?.scrollElement();
      const card = activeCardRef.current;
      const tail = sidebarTailRef.current;
      if (!viewport || !card || !tail) return;

      /* 先清掉上次留的余量；当前篇目靠后的情况下，临时补一段底部空白让目标位置滚得到 */
      tail.style.height = "0px";

      const viewportRect = viewport.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const cardOffset = viewport.scrollTop + cardRect.top - viewportRect.top;
      const target = Math.max(
        0,
        cardOffset - viewport.clientHeight / 3 + cardRect.height / 2,
      );
      const maxScroll = Math.max(
        0,
        viewport.scrollHeight - viewport.clientHeight,
      );

      if (target > maxScroll) {
        tail.style.height = `${target - maxScroll}px`;
      }

      viewport.scrollTop = target;
    });

    return () => window.cancelAnimationFrame(frame);
  }, [sidebarOpen]);

  /** 切篇：换正文，并把正文区滚回顶部；篇目列收起来把位置让给正文 */
  const selectDoc = useCallback((key: string) => {
    setActiveKey(key);
    setSidebarOpen(false);

    const viewport = paperRef.current?.scrollElement();
    if (viewport) viewport.scrollTop = 0;
  }, []);

  const activeDoc =
    grammarDocs.find((doc) => doc.key === activeKey) ?? grammarDocs[0];
  const title = activeDoc?.title;
  const groupTitle = grammarGroupTitleOf(activeDoc?.key);

  /** 左列篇目里选中那一项的序号 */
  const docActiveIndex = grammarDocs.findIndex(
    (doc) => doc.key === activeDoc?.key,
  );

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <MobileHeader>
          {/* 页头下面只有一行标题「分组名 > 篇名」，整行可点，点开左边篇目列 */}
          <div className={styles.titleRow}>
            <button
              type="button"
              className={styles.titleButton}
              onClick={() => setSidebarOpen((open) => !open)}
              aria-expanded={sidebarOpen}
              aria-controls={sidebarId}
              aria-label={`切换语法篇目，当前：${title ?? "语法"}`}
            >
              <span className={styles.titleText}>
                {groupTitle && (
                  <>
                    <span className={styles.titleGroup}>{groupTitle}</span>
                    <span className={styles.titleCrumbSep} aria-hidden="true">
                      /
                    </span>
                  </>
                )}
                <span className={styles.titleDoc}>{title ?? "语法"}</span>
              </span>
              <RiArrowLeftRightFill
                className={styles.titleIcon}
                aria-hidden="true"
              />
            </button>
          </div>
        </MobileHeader>

        <div className={styles.stage}>
          <ScrollArea ref={paperRef} className={styles.paper}>
            <div className={styles.paperTrack}>
              {activeDoc ? (
                /* key 换篇即重挂：正文里的关系图不必自己处理「换了一棵树」 */
                <main className={styles.paperCard}>
                  <GrammarDocView key={activeDoc.key} doc={activeDoc} mobile />
                </main>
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
            </div>
          </ScrollArea>

          <ScrollTopShadow
            scrollRef={paperRef}
            className={styles.paperShadow}
          />

          <BackToTop scrollRef={paperRef} className={styles.backToTop} />

          {sidebarOpen && (
            <>
              {/* 遮罩只压暗正文，点一下收起篇目列 */}
              <div
                className={styles.scrim}
                aria-hidden="true"
                onClick={() => setSidebarOpen(false)}
              />

              <aside id={sidebarId} className={styles.sidebar}>
                <ScrollArea ref={sidebarRef} className={styles.sidebarScroll}>
                  {/* 篇目列：选中底与悬停底都由 HoverFill 画 */}
                  <HoverFill
                    className={styles.sidebarList}
                    role="navigation"
                    aria-label="语法篇目"
                    activeIndex={docActiveIndex}
                  >
                    {grammarGroups.map((group) => (
                      <div key={group.title} className={styles.group}>
                        <h3 className={styles.groupTitle}>{group.title}</h3>
                        {group.docs.map((doc) => {
                          const active = doc.key === activeDoc?.key;
                          return (
                            <button
                              key={doc.key}
                              ref={active ? activeCardRef : undefined}
                              type="button"
                              className={`${styles.card} ${
                                active ? styles.cardActive : ""
                              }`}
                              aria-current={active ? "true" : undefined}
                              data-hover-fill-item=""
                              onClick={() => selectDoc(doc.key)}
                            >
                              <span className={styles.cardTitle}>
                                {doc.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </HoverFill>

                  {/* 底部留白：由打开篇目列时的滚动逻辑按需撑开，让靠后的当前篇目也能停在约 1/3 处 */}
                  <div
                    ref={sidebarTailRef}
                    className={styles.sidebarTail}
                    aria-hidden="true"
                  />
                </ScrollArea>
              </aside>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default GrammarMobilePage;
