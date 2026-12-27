/**
 * 词汇表页：页头以下整块区域都是列表的滚动视口，筛选板 absolute 浮在它左边。
 * 筛选板与词条列作为一组，整体在页面里居中。
 *
 * 筛选板（圆角深底）之下是一条同样深底的「符号表」细横条，点一下弹出
 * `VocabularySymbolDialog` 看自由语标点及其负 id。
 *
 * 筛选板第一行是「检索词条」+ 右侧「重置 / 下载 jsonl」，紧挨着的第二行是版本条：
 * 左边「版本：…」+ 状态标签，右边一枚左右箭头，点一下弹出 `VocabularyVersionDialog`
 * 在里面挑版本（beta ↔ 20261221 ↔ 20261106）；切到哪一版，列表读哪一份词表、「下载 jsonl」也换哪一份。
 * 点「jsonl」弹出 `VocabularyDownloadDialog` 二次确认：列出要下的版本与词域，
 * 默认每个词域一个文件，选了多个词域时可在词域行右侧打开「合并为一个文件」。
 * 版本条按内容自适应宽度，右边挨着一枚「词域」按钮：点开 `VocabularyDomainDialog`
 * 勾选要搜的词域（官方本体 + 各模组词域，至少选一个；站点其它页面仍只用官方本体词表）。
 *
 * 下面依次是检索框（左右嵌前缀 / 后缀）、
 * 词 / 释义 / 注解（匹配文本）、全部 / C / N / V / O / U（语块类型），竖着排；
 * 一列词条卡，滚动、分页都在列表自己身上：一次只渲染 50 条，
 * 滑到底再加一批（五千多条全进 DOM 太重）。
 * 没输入时不是空着，而是随机抽 100 条铺上去（输入框占位文案会说明这一点）；
 * 真的一条都没命中才走空态（「呜呼，找不到词条」）。
 *
 * 页头右边那枚 i → ı 按钮控制「字符转换」：打开后搜索框里敲 `i` 落成 `ı`，
 * 与词表里的写法一致（搜索本身也会把 ı / i、ʒ / j 互相折平）。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  WheelEvent as ReactWheelEvent,
} from "react";
import {
  RiArrowLeftRightFill,
  RiArrowRightLine,
  RiCloseLine,
  RiDownloadLine,
  RiLoader2Line,
  RiSkipLeftFill,
  RiSkipRightFill,
} from "@remixicon/react";
import BackToTop from "../../components/BackToTop/BackToTop.tsx";
import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import {
  createNortuZogiKeyDown,
  useNortuZogi,
} from "../../components/NortuZogi/nortuZogi.ts";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import type { ScrollAreaRef } from "../../components/ScrollArea/ScrollArea.tsx";
import SiteHeader from "../../components/SiteHeader/SiteHeader.tsx";
import {
  DEFAULT_VOCABULARY_VERSION,
  getVocabularyVersion,
  loadVocabulary,
  tombstoneToWordEntry,
  useTombstones,
  useVocabulary,
  vocabularyVersionTag,
} from "../../data/vocabulary.ts";
import type { Vocabulary, VocabularyVersionId } from "../../data/vocabulary.ts";
import {
  BASE_DOMAIN_ID,
  domainAvailableInVersion,
  loadDomainVocabulary,
  useDomainVocabulary,
} from "../../data/vocabulary.domain.ts";
import VocabularyDomainDialog from "./VocabularyDomainDialog.tsx";
import VocabularyDownloadDialog from "./VocabularyDownloadDialog.tsx";
import VocabularySymbolDialog from "./VocabularySymbolDialog.tsx";
import VocabularyVersionDialog from "./VocabularyVersionDialog.tsx";
import VocabularyWordCard from "./VocabularyWordCard.tsx";
import {
  buildVocabularyRow,
  buildVocabularyRows,
  DEFAULT_SCOPE_FLAGS,
  filterVocabularyRows,
  normalizeVocabularyText,
  parseExactIdQuery,
  pickRandomVocabularyRows,
} from "./vocabulary.search.ts";
import type { VocabularyScopeFlags } from "./vocabulary.search.ts";
import styles from "./VocabularyDesktopPage.module.scss";

/** 一次渲染多少条：五千多条全进 DOM 没必要，滑到底再追加一批 */
const PAGE_SIZE = 50;

/** 没在搜索时随机抽多少条：空检索不是「什么都没有」，而是给一屏样本 */
const RANDOM_SIZE = 100;

/** 词性：本体词表里的 `type` 字母只有这五种 */
const TYPE_OPTIONS = ["c", "n", "v", "o", "u"] as const;

/** `p`（短语）只出现在模组词域里：勾了模组词域才多出这一枚筛选项 */
type TypeOption = (typeof TYPE_OPTIONS)[number] | "p";

const BASE_TYPE_OPTIONS: readonly TypeOption[] = TYPE_OPTIONS;
const MOD_TYPE_OPTIONS: readonly TypeOption[] = [...TYPE_OPTIONS, "p"];

/** 搜索范围那三枚标签 */
const SCOPE_ITEMS: readonly {
  flag: keyof VocabularyScopeFlags;
  label: string;
}[] = [
  { flag: "searchInWord", label: "词" },
  { flag: "searchInMeaning", label: "释义" },
  { flag: "searchInUsage", label: "注解" },
];

const VocabularyDesktopPage = () => {
  /** 当前看哪一版词表：在版本弹窗里挑，挑到哪版读哪版，拉过的版本留在缓存里 */
  const [versionId, setVersionId] = useState<VocabularyVersionId>(
    DEFAULT_VOCABULARY_VERSION,
  );
  const version = getVocabularyVersion(versionId);
  /** 官方本体词表：全站默认那份，词域弹窗里的「自由语本体」就是它 */
  const baseVocabulary = useVocabulary(versionId);
  /** 已勾选的词域编号：默认只勾官方本体，至少保留一个 */
  const [selectedDomainIds, setSelectedDomainIds] = useState<number[]>([
    BASE_DOMAIN_ID,
  ]);
  const domainVocabulary = useDomainVocabulary(selectedDomainIds);
  const baseDomainSelected = selectedDomainIds.includes(BASE_DOMAIN_ID);
  /** 卡片渲染 / 释义引用用的查词表：本体 + 勾选且已加载完的模组词域 */
  const lookupVocabulary = useMemo<Vocabulary>(() => {
    if (domainVocabulary.size === 0) return baseVocabulary;
    const merged = new Map(baseVocabulary);
    domainVocabulary.forEach((entry, id) => merged.set(id, entry));
    return merged;
  }, [baseVocabulary, domainVocabulary]);
  /** 词汇表实际检索的词表：只取已勾选的词域 */
  const vocabulary = useMemo<Vocabulary>(
    () => (baseDomainSelected ? lookupVocabulary : domainVocabulary),
    [baseDomainSelected, lookupVocabulary, domainVocabulary],
  );
  /** 已删除墓碑表：只供本体 `#id` 精确搜索展示 */
  const tombstones = useTombstones(versionId);
  /** 版本弹窗开着没有：版本卡只负责打开它，切换都在弹窗里做 */
  const [versionDialogOpen, setVersionDialogOpen] = useState(false);
  /** 词域弹窗开着没有 */
  const [domainDialogOpen, setDomainDialogOpen] = useState(false);
  /** 下载确认弹窗开着没有 */
  const [downloadDialogOpen, setDownloadDialogOpen] = useState(false);
  /** 符号表弹窗开着没有 */
  const [symbolDialogOpen, setSymbolDialogOpen] = useState(false);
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

  /** 词表与页面一起预热：拉到之后卡片自动铺开；切版本时拉另一份 */
  useEffect(() => {
    void loadVocabulary(versionId);
  }, [versionId]);

  /** 勾到哪个模组词域才拉哪个词表；拉过的留在缓存里（本体无需拉） */
  useEffect(() => {
    selectedDomainIds.forEach((domainId) => {
      void loadDomainVocabulary(domainId);
    });
  }, [selectedDomainIds]);

  const hasModDomains = selectedDomainIds.some((id) => id !== BASE_DOMAIN_ID);
  /** 词性筛选项：勾了模组词域才把 `p`（短语）放进来 */
  const typeOptions = hasModDomains ? MOD_TYPE_OPTIONS : BASE_TYPE_OPTIONS;
  /** 当前实际生效的词性（取消勾选模组词域后残留的 `p` 不算数） */
  const activeTypes = useMemo(
    () => types.filter((type) => typeOptions.includes(type)),
    [types, typeOptions],
  );
  const domainSelectionKey = selectedDomainIds.join(",");

  /** 索引行：词表就绪后只归一化一次，后面每次敲字只做 `includes` */
  const rows = useMemo(() => buildVocabularyRows(vocabulary), [vocabulary]);

  /** 已归一化的关键词；空串 = 没在搜 */
  const needle = normalizeVocabularyText(query.trim());

  /** 输入框里精确写 `#id` 时直查：正常词条与已删除墓碑行都认，不受范围 / 词性筛选影响 */
  const exactId = parseExactIdQuery(query);
  const exactRow = useMemo(() => {
    if (exactId === null) return null;

    const live = vocabulary.get(exactId);
    if (live) return buildVocabularyRow(live, lookupVocabulary);

    /* 墓碑行属于官方本体：官方本体没勾选时不搜出来 */
    if (!baseDomainSelected) return null;
    const tombstone = tombstones.get(exactId);
    return tombstone
      ? buildVocabularyRow(tombstoneToWordEntry(tombstone), lookupVocabulary)
      : null;
  }, [exactId, vocabulary, lookupVocabulary, tombstones, baseDomainSelected]);

  const filtered = useMemo(
    () =>
      exactId !== null
        ? exactRow
          ? [exactRow]
          : []
        : filterVocabularyRows(rows, needle, flags, activeTypes),
    [exactId, exactRow, rows, needle, flags, activeTypes],
  );

  /*
   * 没在搜索时给一屏随机样本：词表按 id 排，不抽的话每次进页看到的都是同一个开头。
   * 抽样跟着 `filtered` 缓存，只在筛选条件变化时重掷——若每渲染一次都抽，
   * 追加下一批时前面看过的卡片会莫名换位。`#id` 精确搜索固定只给那一条。
   */
  const matches = useMemo(
    () =>
      exactId === null && needle === ""
        ? pickRandomVocabularyRows(filtered, RANDOM_SIZE)
        : filtered,
    [filtered, needle, exactId],
  );

  const total = matches.length;
  const visible = useMemo(() => matches.slice(0, shown), [matches, shown]);

  /*
   * 关键词、筛选或版本一变就回顶部、并把分页收回第一批：
   * 否则换了搜索词 / 换了词表还停在上一次滚到一半的位置，看不出结果从头开始了。
   */
  useEffect(() => {
    setShown(PAGE_SIZE);
    const viewport = listRef.current?.scrollElement();
    if (viewport) viewport.scrollTop = 0;
  }, [
    versionId,
    domainSelectionKey,
    needle,
    flags.startsWith,
    flags.endsWith,
    flags.searchInWord,
    flags.searchInMeaning,
    flags.searchInUsage,
    activeTypes,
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

  /** 「全部」是派生值：当前可用的词性全亮时它才亮；点它则在「全选 / 全不选」之间来回 */
  const allTypesSelected = activeTypes.length === typeOptions.length;
  const toggleAllTypes = useCallback(() => {
    setTypes((prev) => {
      const active = prev.filter((type) => typeOptions.includes(type));
      return active.length === typeOptions.length ? [] : [...typeOptions];
    });
  }, [typeOptions]);

  /** 重置：关键词、搜索范围、词性一起回到初值，右列滚回顶部 */
  const resetFilters = useCallback(() => {
    setQuery("");
    setFlags(DEFAULT_SCOPE_FLAGS);
    setTypes([...typeOptions]);
    setShown(PAGE_SIZE);

    const viewport = listRef.current?.scrollElement();
    if (viewport) viewport.scrollTop = 0;
  }, [typeOptions]);

  const clearQuery = useCallback(() => {
    setQuery("");
    inputRef.current?.focus();
  }, []);

  /** 版本卡只负责开弹窗，切换都在弹窗里做 */
  const openVersionDialog = useCallback(() => setVersionDialogOpen(true), []);
  const closeVersionDialog = useCallback(
    () => setVersionDialogOpen(false),
    [],
  );

  /** 符号表卡只负责开弹窗 */
  const openSymbolDialog = useCallback(() => setSymbolDialogOpen(true), []);
  const closeSymbolDialog = useCallback(() => setSymbolDialogOpen(false), []);

  /** 词域按钮只负责开弹窗，勾选都在弹窗里做（实时生效） */
  const openDomainDialog = useCallback(() => setDomainDialogOpen(true), []);
  const closeDomainDialog = useCallback(() => setDomainDialogOpen(false), []);
  /** 下载按钮只负责开确认弹窗，真正存盘在弹窗里确认后触发 */
  const openDownloadDialog = useCallback(() => setDownloadDialogOpen(true), []);
  const closeDownloadDialog = useCallback(
    () => setDownloadDialogOpen(false),
    [],
  );
  const toggleDomain = useCallback(
    (domainId: number) => {
      const next = selectedDomainIds.includes(domainId)
        ? selectedDomainIds.filter((id) => id !== domainId)
        : [...selectedDomainIds, domainId];
      /* 至少保留一个词域：把最后一个也取消时不生效 */
      if (next.length === 0) return;

      const hadModDomains = selectedDomainIds.some(
        (id) => id !== BASE_DOMAIN_ID,
      );
      const hasModDomainsNext = next.some((id) => id !== BASE_DOMAIN_ID);
      setSelectedDomainIds(next);

      /*
       * 勾上第一个模组词域 / 取消最后一个模组词域时，`p`（短语）这枚词性跟着出现 / 收走：
       * 出现时默认选中，保持「全部」全亮、短语也能搜到。
       */
      if (hadModDomains !== hasModDomainsNext) {
        setTypes((prev) => {
          if (hasModDomainsNext) {
            return prev.includes("p") ? prev : [...prev, "p"];
          }
          return prev.filter((type) => type !== "p");
        });
      }
    },
    [selectedDomainIds],
  );

  /**
   * 弹窗里选中某一版：换数据、收掉那一版里不存在的词域勾选并关窗；
   * 滚动位置与分页由跟着 `versionId` 的 effect 复位。
   */
  const selectVersion = useCallback((id: VocabularyVersionId) => {
    setVersionId(id);
    setSelectedDomainIds((prev) => {
      const next = prev.filter((domainId) =>
        domainAvailableInVersion(domainId, id),
      );
      return next.length > 0 ? next : [BASE_DOMAIN_ID];
    });
    setVersionDialogOpen(false);
  }, []);

  /**
   * 筛选板浮在滚动区上：滚轮落在板子上时手动转给列表，
   * 免得「页头以下整块都能滚」在板子上断开。
   */
  const forwardWheel = useCallback((event: ReactWheelEvent<HTMLDivElement>) => {
    const viewport = listRef.current?.scrollElement();
    if (!viewport || event.deltaY === 0) return;
    viewport.scrollTop += event.deltaY;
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

  const loading = baseVocabulary.size === 0;

  return (
    <div className={styles.page}>
      <DotBackground />
      <SiteHeader />

      <div className={styles.body}>
        {/*
         * 筛选板：absolute 浮在词条列左侧，列表怎么滚它都不动。
         * 板内第一行「检索词条」+ 重置、第二行是版本条，其余控件竖着排在下面；
         * 板子下面是一条「符号表」细横条。
         */}
        <div className={styles.filterDock} onWheel={forwardWheel}>
          <div
            className={styles.filterPanel}
            role="group"
            aria-label="词汇表筛选"
          >
            {/* 第一行：左上角标题，右上角重置 + 下载 */}
            <div className={styles.panelHead}>
              <p className={styles.panelTitle}>检索词条</p>
              <div className={styles.panelActions}>
                <button
                  type="button"
                  className={styles.headButton}
                  onClick={resetFilters}
                >
                  重置
                </button>
                {/*
                 * 下载：点开确认弹窗，确认要下的版本与词域范围、选文件模式后再存盘。
                 */}
                <button
                  type="button"
                  className={`${styles.headButton} ${styles.downloadButton}`}
                  onClick={openDownloadDialog}
                  aria-haspopup="dialog"
                  aria-expanded={downloadDialogOpen}
                >
                  <RiDownloadLine size={16} aria-hidden="true" />
                  jsonl
                </button>
              </div>
            </div>

            {/*
             * 版本行（板内第二行）：版本条按内容自适应宽度，右边紧跟一枚「词域」按钮。
             * 版本条整条就是一个按钮——点哪儿都开版本弹窗，切换在弹窗里做；
             * 词域按钮只写「词域」两个字，点开弹窗勾选要搜的词域。
             */}
            <div className={styles.versionRow}>
              <button
                type="button"
                className={styles.versionCard}
                onClick={openVersionDialog}
                aria-haspopup="dialog"
                aria-expanded={versionDialogOpen}
                aria-label={`词表版本 ${version.label}（${vocabularyVersionTag(
                  version,
                )}），点击切换版本`}
              >
                <span className={styles.versionText}>版本：{version.label}</span>
                <span className={styles.versionTag} data-channel={version.channel}>
                  {vocabularyVersionTag(version)}
                </span>
                <RiArrowLeftRightFill className={styles.versionSwap} size={18} />
              </button>

              <button
                type="button"
                className={styles.domainCard}
                onClick={openDomainDialog}
                aria-haspopup="dialog"
                aria-expanded={domainDialogOpen}
                aria-label="选择词汇表词域"
              >
                词域
              </button>
            </div>

            {/*
             * 搜索框：浅底胶囊。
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
                <RiSkipLeftFill size={22} />
              </button>

              <input
                ref={inputRef}
                type="text"
                className={styles.searchInput}
                placeholder={`不填即随机抽取 ${RANDOM_SIZE} 个词条`}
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
                  <RiCloseLine size={18} />
                </button>
              )}

              <button
                type="button"
                className={`${styles.toggle} ${styles.toggleRight}`}
                aria-pressed={flags.endsWith}
                aria-label="后缀匹配"
                onClick={() => toggleFlag("endsWith")}
              >
                <RiSkipRightFill size={22} />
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

                {typeOptions.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={styles.chip}
                    aria-pressed={activeTypes.includes(type)}
                    onClick={() => toggleType(type)}
                  >
                    {type.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/*
           * 符号表：与之前版本卡同款的一长条，整条就是按钮，点开符号弹窗。
           */}
          <button
            type="button"
            className={styles.symbolCard}
            onClick={openSymbolDialog}
            aria-haspopup="dialog"
            aria-expanded={symbolDialogOpen}
            aria-label="符号表"
          >
            <span className={styles.symbolTitle}>符号表</span>
            <RiArrowRightLine className={styles.symbolIcon} size={18} />
          </button>
        </div>

        {/* 列表：一摞词条卡，自己滚，滑到底自动续批 */}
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
                {visible.map((row) => (
                  <VocabularyWordCard
                    key={row.item.id}
                    item={row.item}
                    needle={needle}
                    vocabulary={lookupVocabulary}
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

      {/* 列表滚过一屏后在右下角浮出回顶按钮 */}
      <BackToTop scrollRef={listRef} />

      <VocabularyVersionDialog
        open={versionDialogOpen}
        versionId={versionId}
        onSelect={selectVersion}
        onClose={closeVersionDialog}
      />

      <VocabularySymbolDialog
        open={symbolDialogOpen}
        onClose={closeSymbolDialog}
      />

      <VocabularyDomainDialog
        open={domainDialogOpen}
        versionId={versionId}
        selectedDomainIds={selectedDomainIds}
        onToggle={toggleDomain}
        onClose={closeDomainDialog}
      />

      <VocabularyDownloadDialog
        open={downloadDialogOpen}
        versionId={versionId}
        selectedDomainIds={selectedDomainIds}
        onClose={closeDownloadDialog}
      />
    </div>
  );
};

export default VocabularyDesktopPage;
