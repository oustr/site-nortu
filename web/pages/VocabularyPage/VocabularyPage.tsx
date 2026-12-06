/**
 * 词汇表页：左边一块「操作区」侧边栏，右边是从上到下的词条卡。
 *
 * 左列比语法页那一列（200px）宽一档（280px），因为它不是篇目导航，而是一整组控件：
 * 搜索框（左右嵌前缀 / 后缀）→ 词 / 释义 / 注解（匹配文本）→
 * 全部 / C / N / V / O / U（语块类型）→ 重置，竖着排。
 * 控件形态沿用词汇表原来的那几行（搜索 / 匹配文本 / 语块类型 / 重置），只是从横排改成竖排。
 *
 * 右列一摞词条卡，滚动、分页都在右列自己身上：一次只渲染 50 条，
 * 滑到底再加一批（五千多条全进 DOM 太重）。
 * 没输入时不是空着，而是随机抽 100 条铺上去，头上点一句「暂无输入，以下为随机 N 个词条」；
 * 真的一条都没命中才走空态（「呜呼，找不到词条」）。
 *
 * 页头右边那枚 i → ı 按钮控制「字符转换」：打开后搜索框里敲 `i` 落成 `ı`，
 * 与词表里的写法一致（搜索本身也会把 ı / i、ʒ / j 互相折平）。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  RiCloseLine,
  RiLoader2Line,
  RiSkipLeftFill,
  RiSkipRightFill,
} from "@remixicon/react";
import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import {
  createNortuZogiKeyDown,
  useNortuZogi,
} from "../../components/NortuZogi/nortuZogi.ts";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import type { ScrollAreaRef } from "../../components/ScrollArea/ScrollArea.tsx";
import SiteHeader from "../../components/SiteHeader/SiteHeader.tsx";
import { loadVocabulary, useVocabulary } from "../../data/vocabulary.ts";
import VocabularyWordCard from "./VocabularyWordCard.tsx";
import {
  buildVocabularyRows,
  DEFAULT_SCOPE_FLAGS,
  filterVocabularyRows,
  normalizeVocabularyText,
  pickRandomVocabularyRows,
} from "./vocabulary.search.ts";
import type { VocabularyScopeFlags } from "./vocabulary.search.ts";
import styles from "./VocabularyPage.module.scss";

/** 一次渲染多少条：五千多条全进 DOM 没必要，滑到底再追加一批 */
const PAGE_SIZE = 50;

/** 没在搜索时随机抽多少条：空检索不是「什么都没有」，而是给一屏样本 */
const RANDOM_SIZE = 100;

/** 词性：与词表里的 `type` 字母一一对应（数据里只有这五种） */
const TYPE_OPTIONS = ["c", "n", "v", "o", "u"] as const;

type TypeOption = (typeof TYPE_OPTIONS)[number];

/** 搜索范围那三枚标签 */
const SCOPE_ITEMS: readonly {
  flag: keyof VocabularyScopeFlags;
  label: string;
}[] = [
  { flag: "searchInWord", label: "词" },
  { flag: "searchInMeaning", label: "释义" },
  { flag: "searchInUsage", label: "注解" },
];

const VocabularyPage = () => {
  const vocabulary = useVocabulary();
  const nortuZogi = useNortuZogi();

  const [query, setQuery] = useState("");
  const [flags, setFlags] = useState<VocabularyScopeFlags>(
    DEFAULT_SCOPE_FLAGS,
  );
  const [types, setTypes] = useState<TypeOption[]>([...TYPE_OPTIONS]);
  /** 当前渲染到第几条，滑到底再追加一批 */
  const [shown, setShown] = useState(PAGE_SIZE);

  const inputRef = useRef<HTMLInputElement | null>(null);
  /** 右列滚动框：切换筛选时滚回顶部 */
  const listRef = useRef<ScrollAreaRef | null>(null);

  /** 词表与页面一起预热：拉到之后卡片自动铺开 */
  useEffect(() => {
    void loadVocabulary();
  }, []);

  /** 索引行：词表就绪后只归一化一次，后面每次敲字只做 `includes` */
  const rows = useMemo(() => buildVocabularyRows(vocabulary), [vocabulary]);

  /** 已归一化的关键词；空串 = 没在搜 */
  const needle = normalizeVocabularyText(query.trim());

  const filtered = useMemo(
    () => filterVocabularyRows(rows, needle, flags, types),
    [rows, needle, flags, types],
  );

  /*
   * 没在搜索时给一屏随机样本：词表按 id 排，不抽的话每次进页看到的都是同一个开头。
   * 抽样跟着 `filtered` 缓存，只在筛选条件变化时重掷——若每渲染一次都抽，
   * 追加下一批时前面看过的卡片会莫名换位。
   */
  const matches = useMemo(
    () =>
      needle === ""
        ? pickRandomVocabularyRows(filtered, RANDOM_SIZE)
        : filtered,
    [filtered, needle],
  );

  const total = matches.length;
  const visible = useMemo(() => matches.slice(0, shown), [matches, shown]);

  /*
   * 关键词或筛选一变就回顶部、并把分页收回第一批：
   * 否则换了搜索词还停在上一次滚到一半的位置，看不出结果从头开始了。
   */
  useEffect(() => {
    setShown(PAGE_SIZE);
    const viewport = listRef.current?.scrollElement();
    if (viewport) viewport.scrollTop = 0;
  }, [
    needle,
    flags.startsWith,
    flags.endsWith,
    flags.searchInWord,
    flags.searchInMeaning,
    flags.searchInUsage,
    types,
  ]);

  /* 滑到离底还有 400px 时再放一批进来，补满这一屏 */
  useEffect(() => {
    const viewport = listRef.current?.scrollElement();
    if (!viewport) return;

    const onScroll = () => {
      const remain =
        viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
      if (remain > 400) return;

      setShown((prev) =>
        prev >= total ? prev : Math.min(prev + PAGE_SIZE, total),
      );
    };

    viewport.addEventListener("scroll", onScroll, { passive: true });
    return () => viewport.removeEventListener("scroll", onScroll);
  }, [total]);

  const toggleFlag = useCallback((flag: keyof VocabularyScopeFlags) => {
    setFlags((prev) => ({ ...prev, [flag]: !prev[flag] }));
  }, []);

  const toggleType = useCallback((type: TypeOption) => {
    setTypes((prev) =>
      prev.includes(type)
        ? prev.filter((item) => item !== type)
        : [...prev, type],
    );
  }, []);

  /** 「全部」是派生值：五枚全亮时它才亮；点它则在「全选 / 全不选」之间来回 */
  const allTypesSelected = types.length === TYPE_OPTIONS.length;
  const toggleAllTypes = useCallback(() => {
    setTypes((prev) =>
      prev.length === TYPE_OPTIONS.length ? [] : [...TYPE_OPTIONS],
    );
  }, []);

  /** 重置：关键词、搜索范围、词性一起回到初值，右列滚回顶部 */
  const resetFilters = useCallback(() => {
    setQuery("");
    setFlags(DEFAULT_SCOPE_FLAGS);
    setTypes([...TYPE_OPTIONS]);
    setShown(PAGE_SIZE);

    const viewport = listRef.current?.scrollElement();
    if (viewport) viewport.scrollTop = 0;
  }, []);

  const clearQuery = useCallback(() => {
    setQuery("");
    inputRef.current?.focus();
  }, []);

  const convertKeyDown = useMemo(
    () => createNortuZogiKeyDown(nortuZogi),
    [nortuZogi],
  );

  /**
   * 搜索框按键：Esc 先清空、再按一次才收焦点；其余交给字符转换——
   * 开关打开时 `i` 落成 `ı`，没命中映射表的键照常输入。
   */
  const handleSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (query !== "") {
        setQuery("");
      } else {
        event.currentTarget.blur();
      }
      return;
    }

    convertKeyDown(event, query, setQuery);
  };

  const loading = vocabulary.size === 0;

  return (
    <div className={styles.page}>
      <DotBackground />
      <SiteHeader />

      <div className={styles.body}>
        {/* 左列：操作区。控件从上往下排，重置跟在最后一行 */}
        <aside className={styles.sidebar} aria-label="词汇表筛选">
          <div className={styles.panel}>
            {/*
             * 搜索框：白底胶囊压在深底上。
             * 左右各嵌一枚开关（前缀 / 后缀），贴边撑满高度，内侧那道分界把它们与输入区分开。
             */}
            <div className={styles.search}>
              <button
                type="button"
                className={`${styles.toggle} ${styles.toggleLeft}`}
                aria-pressed={flags.startsWith}
                aria-label="前缀匹配"
                onClick={() => toggleFlag("startsWith")}
              >
                <RiSkipLeftFill size={20} />
              </button>

              <input
                ref={inputRef}
                type="text"
                className={styles.searchInput}
                placeholder="检索词条"
                aria-label="检索词条"
                value={query}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
              />

              {query !== "" && (
                <button
                  type="button"
                  className={styles.clear}
                  aria-label="清空搜索"
                  onClick={clearQuery}
                >
                  <RiCloseLine size={16} />
                </button>
              )}

              <button
                type="button"
                className={`${styles.toggle} ${styles.toggleRight}`}
                aria-pressed={flags.endsWith}
                aria-label="后缀匹配"
                onClick={() => toggleFlag("endsWith")}
              >
                <RiSkipRightFill size={20} />
              </button>
            </div>

            <div className={styles.group}>
              <p className={styles.groupLabel}>匹配文本</p>
              <div className={styles.chips}>
                {SCOPE_ITEMS.map(({ flag, label }) => (
                  <button
                    key={flag}
                    type="button"
                    className={styles.chip}
                    aria-pressed={flags[flag]}
                    onClick={() => toggleFlag(flag)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.group}>
              <p className={styles.groupLabel}>语块类型</p>
              <div className={styles.chips}>
                <button
                  type="button"
                  className={styles.chip}
                  aria-pressed={allTypesSelected}
                  onClick={toggleAllTypes}
                >
                  全部
                </button>

                {TYPE_OPTIONS.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={styles.chip}
                    aria-pressed={types.includes(type)}
                    onClick={() => toggleType(type)}
                  >
                    {type.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* 最后一行：重置。与上面的控件多隔一档，宽度只包住字 */}
            <button
              type="button"
              className={styles.resetButton}
              onClick={resetFilters}
            >
              重置
            </button>
          </div>
        </aside>

        {/* 右列：一摞词条卡，自己滚，滑到底自动续批 */}
        <ScrollArea ref={listRef} className={styles.list}>
          <div className={styles.listTrack}>
            {loading ? (
              <p className={styles.state}>词表加载中…</p>
            ) : total === 0 ? (
              <div className={styles.noticeBox}>
                <RiLoader2Line className={styles.noticeLoader} />
                <strong className={styles.noticeTitle}>呜呼，找不到词条</strong>
                <span>试试换个写法或调整筛选项吧</span>
              </div>
            ) : (
              <>
                {/* 空检索：说明下面是随机抽样，别让人误以为只有这几十条 */}
                {needle === "" && (
                  <p className={styles.randomHint}>
                    暂无输入，以下为随机 {matches.length} 个词条
                  </p>
                )}

                {visible.map((row) => (
                  <VocabularyWordCard
                    key={row.item.id}
                    item={row.item}
                    needle={needle}
                  />
                ))}

                <p className={styles.listFoot}>
                  {shown < total
                    ? `继续下滑，加载更多（还剩 ${total - shown} 条）`
                    : `已到底部 · 共 ${total} 条`}
                </p>
              </>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default VocabularyPage;
