/**
 * 移动端词汇表：内容与桌面版一致（版本切换、搜索筛选、随机抽样、分页、
 * 下载 jsonl、字符转换、联系方式、logo 弹窗与符号表），只是排成手机屏的一列。
 *
 * 顶栏黑色区域：
 *   1. 品牌 logo（不带 Nortu）+ 首页 / 词汇表 / 语法 + 右侧菜单按钮；
 *      菜单点开是下拉浮窗，一行排开：移动版、字符转换、联系方式；
 *   2. 左边版本切换条（只露版本名）+ 挨在右边的「词域」按钮，右边重置 / 下载 jsonl；
 *      点「词域」弹窗勾选要搜的词域（官方本体 + 各模组词域，至少选一个）；
 *      点「jsonl」弹出下载确认弹窗，列出要下的版本与词域，多个词域时可选择合并为一个文件；
 *   3. 带左右前缀 / 后缀开关的搜索框；
 *   4. 两套筛选项（匹配文本 + 语块类型）放在一起。
 *
 * 底部只留左下角一枚「符号表」按钮。
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  RiArrowLeftRightFill,
  RiCloseLine,
  RiDownloadLine,
  RiLoader2Line,
  RiSkipLeftFill,
  RiSkipRightFill,
} from "@remixicon/react";
import BackToTop from "../../components/BackToTop/BackToTop.tsx";
import MobileHeader from "../../components/MobileHeader/MobileHeader.tsx";
import {
  createNortuZogiKeyDown,
  toNortuZogi,
  useNortuZogi,
} from "../../components/NortuZogi/nortuZogi.ts";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import type { ScrollAreaRef } from "../../components/ScrollArea/ScrollArea.tsx";
import ScrollTopShadow from "../../components/ScrollTopShadow/ScrollTopShadow.tsx";
import {
  DEFAULT_VOCABULARY_VERSION,
  getVocabularyVersion,
  loadVocabulary,
  tombstoneToWordEntry,
  useTombstones,
  useVocabulary,
} from "../../data/vocabulary.ts";
import type { Vocabulary, VocabularyVersionId } from "../../data/vocabulary.ts";
import {
  BASE_DOMAIN_ID,
  domainAvailableInVersion,
  loadDomainVocabulary,
  useDomainVocabulary,
} from "../../data/vocabulary.domain.ts";
import {
  buildVocabularyRow,
  buildVocabularyRows,
  DEFAULT_SCOPE_FLAGS,
  filterVocabularyRows,
  normalizeVocabularyText,
  parseExactIdQuery,
  pickRandomVocabularyRows,
} from "../VocabularyDesktopPage/vocabulary.search.ts";
import type { VocabularyScopeFlags } from "../VocabularyDesktopPage/vocabulary.search.ts";
import VocabularyMobileCard from "./VocabularyMobileCard.tsx";
import VocabularyMobileDomainDialog from "./VocabularyMobileDomainDialog.tsx";
import VocabularyMobileDownloadDialog from "./VocabularyMobileDownloadDialog.tsx";
import VocabularyMobileSymbolDialog from "./VocabularyMobileSymbolDialog.tsx";
import VocabularyMobileVersionDialog from "./VocabularyMobileVersionDialog.tsx";
import styles from "./VocabularyMobilePage.module.scss";

const PAGE_SIZE = 50;
const RANDOM_SIZE = 100;

const TYPE_OPTIONS = ["c", "n", "v", "o", "u"] as const;

/** `p`（短语）只出现在模组词域里：勾了模组词域才多出这一枚筛选项 */
type TypeOption = (typeof TYPE_OPTIONS)[number] | "p";

const BASE_TYPE_OPTIONS: readonly TypeOption[] = TYPE_OPTIONS;
const MOD_TYPE_OPTIONS: readonly TypeOption[] = [...TYPE_OPTIONS, "p"];

const SCOPE_ITEMS: readonly {
  flag: keyof VocabularyScopeFlags;
  label: string;
}[] = [
  { flag: "searchInWord", label: "词" },
  { flag: "searchInMeaning", label: "释义" },
  { flag: "searchInUsage", label: "注解" },
];

const VocabularyMobilePage = () => {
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

  const [versionDialogOpen, setVersionDialogOpen] = useState(false);
  const [domainDialogOpen, setDomainDialogOpen] = useState(false);
  const [downloadDialogOpen, setDownloadDialogOpen] = useState(false);
  const [symbolDialogOpen, setSymbolDialogOpen] = useState(false);

  const nortuZogi = useNortuZogi();

  const [query, setQuery] = useState("");
  const [flags, setFlags] = useState<VocabularyScopeFlags>(
    DEFAULT_SCOPE_FLAGS,
  );
  const [types, setTypes] = useState<TypeOption[]>([...TYPE_OPTIONS]);
  const [shown, setShown] = useState(PAGE_SIZE);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<ScrollAreaRef | null>(null);
  /* 输入法组字期间先不替换，等组字结束再统一转，避免打断拼音 */
  const composingRef = useRef(false);
  /* 受控值改写后 React 会把光标重置到末尾，这里记住改写前的位置再放回去 */
  const pendingCaretRef = useRef<{ start: number; end: number } | null>(null);

  useLayoutEffect(() => {
    const caret = pendingCaretRef.current;
    if (!caret) return;
    pendingCaretRef.current = null;

    const input = inputRef.current;
    if (!input) return;
    const max = input.value.length;
    input.setSelectionRange(Math.min(caret.start, max), Math.min(caret.end, max));
  }, [query]);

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

  const rows = useMemo(() => buildVocabularyRows(vocabulary), [vocabulary]);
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

  const matches = useMemo(
    () =>
      exactId === null && needle === ""
        ? pickRandomVocabularyRows(filtered, RANDOM_SIZE)
        : filtered,
    [filtered, needle, exactId],
  );

  const total = matches.length;
  const visible = useMemo(() => matches.slice(0, shown), [matches, shown]);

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

  const allTypesSelected = activeTypes.length === typeOptions.length;
  const toggleAllTypes = useCallback(() => {
    setTypes((prev) => {
      const active = prev.filter((type) => typeOptions.includes(type));
      return active.length === typeOptions.length ? [] : [...typeOptions];
    });
  }, [typeOptions]);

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

  const openVersionDialog = useCallback(() => setVersionDialogOpen(true), []);
  const closeVersionDialog = useCallback(
    () => setVersionDialogOpen(false),
    [],
  );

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

  /** 切版本时收掉那一版里不存在的词域勾选；一个都不剩就落回官方本体 */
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

  const convertKeyDown = useMemo(
    () => createNortuZogiKeyDown(nortuZogi),
    [nortuZogi],
  );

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
      <div className={styles.shell}>
        <MobileHeader convertAriaLabel="字符转换：ij 转为 ıʒ（影响词汇表搜索），也可按 Tab 切换">
          {/* 下方几条控件放在 #3b3b3b 的深灰底上，顶栏第一行仍是 #333333 */}
          <div className={styles.controls}>
            {/* 第一行：左边版本切换条 + 「词域」按钮，右边重置 + 下载 jsonl */}
            <div className={styles.toolbar}>
            <div className={styles.toolbarMain}>
              <button
                type="button"
                className={styles.versionCard}
                onClick={openVersionDialog}
                aria-haspopup="dialog"
                aria-expanded={versionDialogOpen}
                aria-label={`词表版本 ${version.label}，点击切换版本`}
              >
                <span className={styles.versionText}>
                  版本：{version.label}
                </span>
                <RiArrowLeftRightFill
                  className={styles.versionSwap}
                  aria-hidden="true"
                />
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

            <div className={styles.toolbarActions}>
              <button
                type="button"
                className={styles.headButton}
                onClick={resetFilters}
              >
                重置
              </button>
              <button
                type="button"
                className={`${styles.headButton} ${styles.downloadButton}`}
                onClick={openDownloadDialog}
                aria-haspopup="dialog"
                aria-expanded={downloadDialogOpen}
              >
                <RiDownloadLine
                  className={styles.iconDownload}
                  aria-hidden="true"
                />
                jsonl
              </button>
            </div>
          </div>

          {/* 第四行：搜索框（左右嵌前缀 / 后缀开关） */}
          <div className={styles.searchRow}>
            <div className={styles.search}>
              <button
                type="button"
                className={`${styles.toggle} ${styles.toggleLeft}`}
                aria-pressed={flags.startsWith}
                aria-label="前缀匹配"
                onClick={() => toggleFlag("startsWith")}
              >
                <RiSkipLeftFill className={styles.icon22} />
              </button>

              <input
                ref={inputRef}
                type="search"
                name="vocabulary-query"
                className={styles.input}
                placeholder={`不填即随机抽取 ${RANDOM_SIZE} 个词条`}
                aria-label="检索词条"
                value={query}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                inputMode="search"
                enterKeyHint="search"
                onChange={(event) => {
                  const raw = event.target.value;
                  const next =
                    nortuZogi && !composingRef.current
                      ? toNortuZogi(raw)
                      : raw;

                  if (next !== raw) {
                    pendingCaretRef.current = {
                      start: event.target.selectionStart ?? next.length,
                      end: event.target.selectionEnd ?? next.length,
                    };
                  }
                  setQuery(next);
                }}
                onCompositionStart={() => {
                  composingRef.current = true;
                }}
                onCompositionEnd={(event) => {
                  composingRef.current = false;
                  const raw = event.currentTarget.value;
                  const next = nortuZogi ? toNortuZogi(raw) : raw;

                  if (next !== raw) {
                    pendingCaretRef.current = {
                      start: event.currentTarget.selectionStart ?? next.length,
                      end: event.currentTarget.selectionEnd ?? next.length,
                    };
                  }
                  setQuery(next);
                }}
                onKeyDown={handleSearchKeyDown}
              />

              {query !== "" && (
                <button
                  type="button"
                  className={styles.clear}
                  aria-label="清空搜索"
                  onClick={clearQuery}
                >
                  <RiCloseLine className={styles.iconClear} />
                </button>
              )}

              <button
                type="button"
                className={`${styles.toggle} ${styles.toggleRight}`}
                aria-pressed={flags.endsWith}
                aria-label="后缀匹配"
                onClick={() => toggleFlag("endsWith")}
              >
                <RiSkipRightFill className={styles.icon22} />
              </button>
            </div>
          </div>

          {/* 第五行：两套筛选项放在一起 */}
          <div className={styles.chips}>
            <div
              className={styles.chipGroup}
              role="group"
              aria-label="匹配文本"
            >
              {SCOPE_ITEMS.map(({ flag, label }) => (
                <button
                  key={flag}
                  type="button"
                  className={`${styles.chip} ${
                    label.length > 1 ? styles.chipWide : ""
                  }`}
                  aria-pressed={flags[flag]}
                  onClick={() => toggleFlag(flag)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div
              className={styles.chipGroup}
              role="group"
              aria-label="语块类型"
            >
              <button
                type="button"
                className={`${styles.chip} ${styles.chipWide}`}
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
        </MobileHeader>

        <div className={styles.listWrap}>
          <ScrollArea ref={listRef} className={styles.list}>
            <div className={styles.listTrack}>
              {loading ? (
                <p className={styles.state}>词表加载中…</p>
              ) : total === 0 ? (
                <div className={styles.noticeBox}>
                  <RiLoader2Line className={styles.noticeLoader} />
                  <strong className={styles.noticeTitle}>
                    呜呼，找不到词条
                  </strong>
                  <span>试试换个写法或调整筛选项吧</span>
                </div>
              ) : (
                <>
                  <div className={styles.cards}>
                    {visible.map((row) => (
                      <VocabularyMobileCard
                        key={row.item.id}
                        item={row.item}
                        needle={needle}
                        vocabulary={lookupVocabulary}
                      />
                    ))}
                  </div>

                  <p className={styles.listFoot}>
                    {shown < total
                      ? `继续下滑，加载更多（还剩 ${total - shown} 条）`
                      : `已到底部 · 共 ${total} 条`}
                  </p>
                </>
              )}
            </div>
          </ScrollArea>

          {/* 顶部阴影：不在最顶上就浮出来（上面还有内容的意思） */}
          <ScrollTopShadow
            scrollRef={listRef}
            className={styles.listShadow}
          />

          <BackToTop scrollRef={listRef} className={styles.backToTop} />
        </div>

        {/* 底栏：只有左下角「符号表」按钮，无图标 */}
        <footer className={styles.footer}>
          <button
            type="button"
            className={styles.symbolButton}
            onClick={openSymbolDialog}
            aria-haspopup="dialog"
            aria-expanded={symbolDialogOpen}
          >
            符号表
          </button>
        </footer>

        {versionDialogOpen && (
          <VocabularyMobileVersionDialog
            versionId={versionId}
            onSelect={selectVersion}
            onClose={closeVersionDialog}
          />
        )}
        {symbolDialogOpen && (
          <VocabularyMobileSymbolDialog onClose={closeSymbolDialog} />
        )}
        {domainDialogOpen && (
          <VocabularyMobileDomainDialog
            versionId={versionId}
            selectedDomainIds={selectedDomainIds}
            onToggle={toggleDomain}
            onClose={closeDomainDialog}
          />
        )}
        {downloadDialogOpen && (
          <VocabularyMobileDownloadDialog
            versionId={versionId}
            selectedDomainIds={selectedDomainIds}
            onClose={closeDownloadDialog}
          />
        )}
      </div>
    </div>
  );
};

export default VocabularyMobilePage;
