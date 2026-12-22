/**
 * 移动端词汇表：内容与桌面版一致（版本切换、搜索筛选、随机抽样、分页、
 * 下载 jsonl、字符转换、联系方式、logo 弹窗与符号表），只是排成手机屏的一列。
 *
 * 顶栏黑色区域：
 *   1. 品牌 logo（不带 Nortu）+ 首页 / 词汇表 / 语法 + 右侧菜单按钮；
 *      菜单点开是下拉浮窗，一行排开：移动版、字符转换、联系方式；
 *   2. 左边版本切换条（只露版本名），右边重置 / 下载 jsonl；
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
import { Link } from "react-router-dom";
import {
  RiArrowLeftRightFill,
  RiArrowRightLine,
  RiCloseLine,
  RiDownloadLine,
  RiLoader2Line,
  RiMenuLine,
  RiShareLine,
  RiSkipLeftFill,
  RiSkipRightFill,
} from "@remixicon/react";
import BackToTop from "../../components/BackToTop/BackToTop.tsx";
import NortuLogo from "../../components/NortuLogo/NortuLogo.tsx";
import {
  createNortuZogiKeyDown,
  toNortuZogi,
  toggleNortuZogi,
  useNortuZogi,
} from "../../components/NortuZogi/nortuZogi.ts";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import type { ScrollAreaRef } from "../../components/ScrollArea/ScrollArea.tsx";
import ScrollTopShadow from "../../components/ScrollTopShadow/ScrollTopShadow.tsx";
import {
  DEFAULT_VOCABULARY_VERSION,
  getVocabularyVersion,
  loadVocabulary,
  useVocabulary,
} from "../../data/vocabulary.ts";
import type { VocabularyVersionId } from "../../data/vocabulary.ts";
import { toggleViewMode } from "../../viewMode.ts";
import MobileContactDialog from "../HomeMobilePage/MobileContactDialog.tsx";
import MobileLogoDialog from "../HomeMobilePage/MobileLogoDialog.tsx";
import {
  buildVocabularyRows,
  DEFAULT_SCOPE_FLAGS,
  filterVocabularyRows,
  normalizeVocabularyText,
  pickRandomVocabularyRows,
} from "../VocabularyDesktopPage/vocabulary.search.ts";
import type { VocabularyScopeFlags } from "../VocabularyDesktopPage/vocabulary.search.ts";
import VocabularyMobileCard from "./VocabularyMobileCard.tsx";
import VocabularyMobileSymbolDialog from "./VocabularyMobileSymbolDialog.tsx";
import VocabularyMobileVersionDialog from "./VocabularyMobileVersionDialog.tsx";
import styles from "./VocabularyMobilePage.module.scss";

const PAGE_SIZE = 50;
const RANDOM_SIZE = 100;

const TYPE_OPTIONS = ["c", "n", "v", "o", "u"] as const;
type TypeOption = (typeof TYPE_OPTIONS)[number];

const SCOPE_ITEMS: readonly {
  flag: keyof VocabularyScopeFlags;
  label: string;
}[] = [
  { flag: "searchInWord", label: "词" },
  { flag: "searchInMeaning", label: "释义" },
  { flag: "searchInUsage", label: "注解" },
];

const NAV_ITEMS = [
  { label: "首页", to: "/" },
  { label: "词汇表", to: "/vocabulary" },
  { label: "语法", to: "/grammar" },
];

const VocabularyMobilePage = () => {
  const [versionId, setVersionId] = useState<VocabularyVersionId>(
    DEFAULT_VOCABULARY_VERSION,
  );
  const version = getVocabularyVersion(versionId);
  const vocabulary = useVocabulary(versionId);

  const [versionDialogOpen, setVersionDialogOpen] = useState(false);
  const [symbolDialogOpen, setSymbolDialogOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [logoOpen, setLogoOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const nortuZogi = useNortuZogi();

  const [query, setQuery] = useState("");
  const [flags, setFlags] = useState<VocabularyScopeFlags>(
    DEFAULT_SCOPE_FLAGS,
  );
  const [types, setTypes] = useState<TypeOption[]>([...TYPE_OPTIONS]);
  const [shown, setShown] = useState(PAGE_SIZE);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<ScrollAreaRef | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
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

  /* 点菜单外任意位置收起下拉浮窗（不挡页面滚动，也不做整层蒙板） */
  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        menuRef.current?.contains(target) ||
        menuButtonRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [menuOpen]);

  const rows = useMemo(() => buildVocabularyRows(vocabulary), [vocabulary]);
  const needle = normalizeVocabularyText(query.trim());

  const filtered = useMemo(
    () => filterVocabularyRows(rows, needle, flags, types),
    [rows, needle, flags, types],
  );

  const matches = useMemo(
    () =>
      needle === ""
        ? pickRandomVocabularyRows(filtered, RANDOM_SIZE)
        : filtered,
    [filtered, needle],
  );

  const total = matches.length;
  const visible = useMemo(() => matches.slice(0, shown), [matches, shown]);

  useEffect(() => {
    setShown(PAGE_SIZE);
    const viewport = listRef.current?.scrollElement();
    if (viewport) viewport.scrollTop = 0;
  }, [
    versionId,
    needle,
    flags.startsWith,
    flags.endsWith,
    flags.searchInWord,
    flags.searchInMeaning,
    flags.searchInUsage,
    types,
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

  const allTypesSelected = types.length === TYPE_OPTIONS.length;
  const toggleAllTypes = useCallback(() => {
    setTypes((prev) =>
      prev.length === TYPE_OPTIONS.length ? [] : [...TYPE_OPTIONS],
    );
  }, []);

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

  const openVersionDialog = useCallback(() => setVersionDialogOpen(true), []);
  const closeVersionDialog = useCallback(
    () => setVersionDialogOpen(false),
    [],
  );

  const openSymbolDialog = useCallback(() => setSymbolDialogOpen(true), []);
  const closeSymbolDialog = useCallback(() => setSymbolDialogOpen(false), []);

  const selectVersion = useCallback((id: VocabularyVersionId) => {
    setVersionId(id);
    setVersionDialogOpen(false);
  }, []);

  const closeContact = useCallback(() => setContactOpen(false), []);
  const closeLogo = useCallback(() => setLogoOpen(false), []);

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

  const loading = vocabulary.size === 0;

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          {/* 第一行：品牌 logo + 站内导航 + 菜单按钮 */}
          <div className={styles.bar}>
            <button
              type="button"
              className={styles.brand}
              onClick={() => setLogoOpen(true)}
              aria-label="查看自由语 logo"
            >
              <NortuLogo className={styles.brandLogo} />
            </button>

            <nav className={styles.nav} aria-label="站内导航">
              {NAV_ITEMS.map((item) => {
                const active = item.to === "/vocabulary";
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`${styles.navLink} ${
                      active ? styles.navLinkActive : ""
                    }`}
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <button
              ref={menuButtonRef}
              type="button"
              className={styles.menuButton}
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "关闭菜单" : "打开菜单"}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <RiMenuLine className={styles.menuIcon} />
            </button>
          </div>

          {/* 下拉浮窗：与桌面页头同一行——移动版 / 字符转换 / 联系方式 */}
          {menuOpen && (
            <div
              ref={menuRef}
              className={styles.menu}
              role="menu"
              aria-label="页面菜单"
            >
              <button
                type="button"
                role="menuitem"
                className={styles.menuModeButton}
                onClick={() => {
                  toggleViewMode();
                  setMenuOpen(false);
                }}
              >
                <RiArrowLeftRightFill
                  className={styles.menuIconSmall}
                  aria-hidden="true"
                />
                <span>移动版</span>
              </button>

              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={nortuZogi}
                aria-pressed={nortuZogi}
                aria-label="字符转换：ij 转为 ıʒ（影响词汇表搜索），也可按 Tab 切换"
                className={styles.menuConvertButton}
                onClick={toggleNortuZogi}
              >
                <span className={styles.convertGlyph}>ij</span>
                <RiArrowRightLine
                  className={styles.convertArrow}
                  aria-hidden="true"
                />
                <span className={styles.convertGlyph}>ıʒ</span>
              </button>

              <button
                type="button"
                role="menuitem"
                aria-label="联系方式"
                className={styles.menuContactButton}
                onClick={() => {
                  setMenuOpen(false);
                  setContactOpen(true);
                }}
              >
                <RiShareLine aria-hidden="true" />
              </button>
            </div>
          )}

          {/* 下方几条控件放在 #3b3b3b 的深灰底上，顶栏第一行仍是 #333333 */}
          <div className={styles.controls}>
            {/* 第一行：左边版本切换条，右边重置 + 下载 jsonl */}
            <div className={styles.toolbar}>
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

            <div className={styles.toolbarActions}>
              <button
                type="button"
                className={styles.headButton}
                onClick={resetFilters}
              >
                重置
              </button>
              <a
                className={`${styles.headButton} ${styles.downloadButton}`}
                href={version.url}
                download={version.downloadName}
              >
                <RiDownloadLine
                  className={styles.iconDownload}
                  aria-hidden="true"
                />
                jsonl
              </a>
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
          </div>
        </header>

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

        {contactOpen && <MobileContactDialog onClose={closeContact} />}
        {logoOpen && <MobileLogoDialog onClose={closeLogo} />}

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
      </div>
    </div>
  );
};

export default VocabularyMobilePage;
