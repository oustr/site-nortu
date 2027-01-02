/**
 * 移动端语法页：与桌面版同一份稿子与分组，排版收成手机屏的一列。
 *
 * 页头沿用移动端词汇表的第一行（品牌 logo + 站内导航 + 菜单浮窗：
 * 移动版 / 字符转换 / 联系方式）；下面只留一行当前篇名，点它从左边滑出
 * 深色篇目列（同桌面左栏），选中一篇即切换并收起。没有底栏。
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RiArrowLeftRightFill, RiCheckLine, RiShareForwardFill } from "@remixicon/react";
import BackToTop from "../../components/BackToTop/BackToTop.tsx";
import HoverFill from "../../components/HoverFill/HoverFill.tsx";
import MobileHeader from "../../components/MobileHeader/MobileHeader.tsx";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import type { ScrollAreaRef } from "../../components/ScrollArea/ScrollArea.tsx";
import ScrollTopShadow from "../../components/ScrollTopShadow/ScrollTopShadow.tsx";
import { loadVocabulary } from "../../data/vocabulary.ts";
import GrammarDocView from "../GrammarDesktopPage/GrammarDocView";
import {
  grammarDocs,
  grammarGroups,
  grammarGroupTitleOf,
  grammarDocById,
} from "../GrammarDesktopPage/grammar.data";
import styles from "./GrammarMobilePage.module.scss";

/** 篇目 → 扁平列表里的序号（与桌面左列同一份顺序） */
const DOC_INDEX = new Map(grammarDocs.map((doc, index) => [doc.key, index]));

const GrammarMobilePage = () => {
  /** 链接里的 `?id=`：进来时直接定位到对应篇目，切篇时写回地址栏 */
  const [searchParams, setSearchParams] = useSearchParams();
  const idParam = searchParams.get("id");
  /** 当前选中的篇目（链接带有效 id 就用它，否则默认第一篇） */
  const [activeKey, setActiveKey] = useState(
    () => (grammarDocById(idParam) ?? grammarDocs[0])?.key ?? "",
  );
  /** 左侧篇目列是否展开 */
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const paperRef = useRef<ScrollAreaRef | null>(null);
  const sidebarRef = useRef<ScrollAreaRef | null>(null);
  const activeCardRef = useRef<HTMLButtonElement | null>(null);
  const sidebarId = useId();
  /** 刚复制过链接：图标短暂换成对勾 */
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  /** 词表与页面一起预热：拉到之后各枚语块自己换字 */
  useEffect(() => {
    void loadVocabulary();
  }, []);

  /* 卸载时清掉复制提示的定时器 */
  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );

  /*
   * 地址栏里的 id 变了（前进后退、手动改链接）：有效就跟着切到对应篇目；
   * 没有 id 或 id 不存在（比如直接打开 `/grammar`）就补成最小 id 那一篇。
   */
  useEffect(() => {
    const doc = grammarDocById(idParam);
    if (doc) {
      setActiveKey(doc.key);
      return;
    }
    const fallback = grammarDocs[0];
    if (!fallback) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("id", String(fallback.id));
        return next;
      },
      { replace: true },
    );
  }, [idParam, setSearchParams]);

  /** 打开篇目列时把当前篇目滚到可视区约 1/3 高度处（滚动位置跟着列表内容走） */
  useEffect(() => {
    if (!sidebarOpen) return;

    const frame = window.requestAnimationFrame(() => {
      const viewport = sidebarRef.current?.scrollElement();
      const card = activeCardRef.current;
      if (!viewport || !card) return;

      const viewportRect = viewport.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const cardOffset = viewport.scrollTop + cardRect.top - viewportRect.top;
      const target = Math.max(
        0,
        cardOffset - viewport.clientHeight / 3 + cardRect.height / 2,
      );
      /* 能停在 1/3 就停在 1/3；靠后篇目滚不到时按实际最大滚动位置停下，不额外补空白 */
      const maxScroll = Math.max(
        0,
        viewport.scrollHeight - viewport.clientHeight,
      );
      viewport.scrollTop = Math.min(target, maxScroll);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [sidebarOpen]);

  /** 切篇：换正文、把 id 写回链接，并把正文区滚回顶部；篇目列收起来把位置让给正文 */
  const selectDoc = useCallback(
    (key: string) => {
      setActiveKey(key);
      setCopied(false);
      setSidebarOpen(false);
      const doc = grammarDocs.find((item) => item.key === key);
      if (doc) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set("id", String(doc.id));
            return next;
          },
          { replace: true },
        );
      }

      const viewport = paperRef.current?.scrollElement();
      if (viewport) viewport.scrollTop = 0;
    },
    [setSearchParams],
  );

  const activeDoc =
    grammarDocs.find((doc) => doc.key === activeKey) ?? grammarDocs[0];

  /** 复制当前篇目的链接（带 ?id=），图标短暂换对勾提示复制成功 */
  const copyLink = useCallback(async () => {
    if (!activeDoc) return;
    const url = `${window.location.origin}${window.location.pathname}?id=${activeDoc.id}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      return;
    }
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
  }, [activeDoc]);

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
                {activeDoc && (
                  <span className={styles.titleId}>#{activeDoc.id}</span>
                )}
              </span>
              <RiArrowLeftRightFill
                className={styles.titleIcon}
                aria-hidden="true"
              />
            </button>
            {activeDoc && (
              <button
                type="button"
                className={styles.titleCopyButton}
                onClick={copyLink}
                aria-label={copied ? "已复制本篇链接" : "复制本篇链接"}
              >
                {copied ? (
                  <RiCheckLine aria-hidden="true" />
                ) : (
                  <RiShareForwardFill aria-hidden="true" />
                )}
              </button>
            )}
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
                  <p className={styles.emptyFile}>xxx.nobject</p>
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
