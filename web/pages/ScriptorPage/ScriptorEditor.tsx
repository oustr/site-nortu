/**
 * 打字机三步：原始文本 → 分词配置 → 语块化内容。
 *
 * 三步交互：
 * - 前两步可编辑，第三步是结果（只读）；
 * - 每一步都要自己点按钮才往下走，不会边打字边变形；
 * - 第一步「拆解」= 拆解 + 语块化，词表已在内存里，一口气把二、三步都带出来；
 * - 第一步有两种输入格式：`纯文本`（按原始文拆分）与 `N文本`（直接粘贴
 *   `◣1,-101,"字面量"◥`，按 token 还原成格，再从格反推第二步）；
 * - 第二步改字即作废第三步（stage 退回 tokens），改完点「语块化」才重算；
 * - 第三步在语块方块下面再摆一块白块，展示 `◣...◥` 文本，右上角可复制；
 * - 两个输入框都接全站的字符转换开关（`useNortuZogi`），与词汇表搜索同一套换字。
 */
import { Fragment, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { RiArrowDownLine } from "@remixicon/react";
import {
  NORTU_ZOGI_KEY_MAP,
  useNortuZogi,
} from "../../components/NortuZogi/nortuZogi.ts";
import { SHARED_APOSTROPHE } from "../../data/symbols.ts";
import { useVocabulary } from "../../data/vocabulary.ts";
import {
  LANG_TO_SCRIPTOR_PAGE_TEXT_MAP,
  ScriptorKey,
} from "../../i18n/scriptor.ts";
import { useLanguage } from "../../language.ts";
import ScriptorChipWord from "./ScriptorChipWord.tsx";
import {
  cellsOfLRTTexts,
  cellsOfRawText,
  cellsOfTokens,
  displayTextOfCells,
  flowTextOfCell,
  hasSharedApostropheBefore,
  hasSpaceBehind,
  lrtTextsOfCells,
  lrtTextsOfRawText,
  parseTokenMarkText,
  renderedTextOfCell,
  replaceTokenMarkText,
  tokenMarkTextOfCells,
  tokenTextsOfCells,
} from "./scriptor.tokens.ts";
import type {
  ParseTokenMarkError,
  ScriptorCell,
} from "./scriptor.tokens.ts";
import styles from "./ScriptorPage.module.scss";

/** 停在哪一步：raw = 只有第一步；tokens = 第二步行已出；rendered = 第三步已渲染 */
type Stage = "raw" | "tokens" | "rendered";

/** 第一步的输入格式：纯文本 / N文本 */
type InputMode = "plain" | "tokens";

/** 解析失败的原因编号 → 译文 key */
const PARSE_ERROR_KEY: Record<ParseTokenMarkError, ScriptorKey> = {
  noMark: ScriptorKey.ErrorNoMark,
  nestedMark: ScriptorKey.ErrorNestedMark,
  unclosedMark: ScriptorKey.ErrorUnclosedMark,
  invalidJson: ScriptorKey.ErrorInvalidJson,
  invalidTokens: ScriptorKey.ErrorInvalidTokens,
};

/**
 * 受控 textarea 的字符转换：命中映射表的那一下 preventDefault，
 * 按当前光标 / 选区拼出新值，再把光标放回替换字之后。
 */
const createNortuKeyDown =
  (enabled: boolean) =>
  (
    event: ReactKeyboardEvent<HTMLTextAreaElement>,
    value: string,
    onChange: (next: string) => void,
  ): void => {
    if (!enabled) return;
    if (event.nativeEvent.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const replacement = NORTU_ZOGI_KEY_MAP[event.key];
    if (replacement === undefined) return;

    event.preventDefault();

    const target = event.currentTarget;
    const start = target.selectionStart ?? 0;
    const end = target.selectionEnd ?? 0;

    onChange(value.slice(0, start) + replacement + value.slice(end));

    window.setTimeout(() => {
      target.selectionStart = start + replacement.length;
      target.selectionEnd = start + replacement.length;
    }, 0);
  };

/** 写剪贴板：优先 Clipboard API，不可用（非安全上下文等）退回临时 textarea */
const writeClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 落到下面的兜底
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
};

const toneOf = (cell: ScriptorCell): string => cell.type;

interface ChipStepProps {
  step: number;
  title: ReactNode;
  hint?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

const ChipStep = ({ step, title, hint, actions, children }: ChipStepProps) => (
  <section className={styles.chipStep}>
    <div className={styles.chipStepHead}>
      <span className={styles.chipStepIndex}>{step}</span>
      <span className={styles.chipStepTitle}>{title}</span>
      {hint !== undefined && <span className={styles.chipStepHint}>{hint}</span>}
      {actions !== undefined && (
        <div className={styles.chipStepActions}>{actions}</div>
      )}
    </div>
    {children}
  </section>
);

interface ScriptorEditorProps {
  /** 移动版：同一套交互，尺寸改走单位长度（见 ScriptorPage.module.scss 的 `.mobile`） */
  mobile?: boolean;
}

const ScriptorEditor = ({ mobile = false }: ScriptorEditorProps) => {
  const t = LANG_TO_SCRIPTOR_PAGE_TEXT_MAP[useLanguage()];
  const vocabulary = useVocabulary();
  const ready = vocabulary.size > 0;

  /** 第一步两种格式各自留着文本，来回切不丢 */
  const [inputMode, setInputMode] = useState<InputMode>("plain");
  const [rawText, setRawText] = useState("");
  const [tokenText, setTokenText] = useState("");
  /** N文本解析失败时的提示（存译文 key，切换语言跟着换） */
  const [parseError, setParseError] = useState<ScriptorKey | null>(null);

  const [joined, setJoined] = useState("");
  const [cells, setCells] = useState<ScriptorCell[]>([]);
  const [stage, setStage] = useState<Stage>("raw");
  /** 第三步白块的复制反馈：刚复制过就显示「已复制」 */
  const [copied, setCopied] = useState(false);
  /** 当前悬停的格：上方语块 ↔ 下方对应 token 双向联动 */
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const nortuZogi = useNortuZogi();
  const nortuKeyDown = createNortuKeyDown(nortuZogi);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );

  const inputValue = inputMode === "plain" ? rawText : tokenText;

  /** 第一步改字：后两步一律作废，解析错误也收掉 */
  const handleInputChange = (value: string) => {
    if (!ready) return;

    if (inputMode === "plain") {
      setRawText(value);
    } else {
      setTokenText(value);
    }
    setParseError(null);
    setJoined("");
    setCells([]);
    setStage("raw");
    setHoveredIndex(null);
  };

  /** 切换输入格式：文本各自保留，二、三步作废 */
  const handleModeChange = (mode: InputMode) => {
    if (mode === inputMode) return;

    setInputMode(mode);
    setParseError(null);
    setJoined("");
    setCells([]);
    setStage("raw");
    setHoveredIndex(null);
  };

  /** 第一步「拆解」：纯文本走拆分，N文本直接还原成格，都一口气带到第三步 */
  const handleSplit = () => {
    if (!ready) return;

    if (inputMode === "plain") {
      const nextCells = cellsOfRawText(rawText, vocabulary);

      setJoined(lrtTextsOfRawText(rawText));
      setCells(nextCells);
      setStage(nextCells.length === 0 ? "raw" : "rendered");
      setHoveredIndex(null);
      return;
    }

    const parsed = parseTokenMarkText(tokenText);
    if (!parsed.ok) {
      setParseError(PARSE_ERROR_KEY[parsed.error]);
      setJoined("");
      setCells([]);
      setStage("raw");
      setHoveredIndex(null);
      return;
    }

    const nextCells = cellsOfTokens(parsed.tokens, vocabulary);

    setParseError(null);
    // 原始输入框原样留着（粘贴的两行文本不删第一行），只解读 ◣◥ 里的内容
    setJoined(nextCells.length === 0 ? "" : lrtTextsOfCells(nextCells));
    setCells(nextCells);
    setStage(nextCells.length === 0 ? "raw" : "rendered");
    setHoveredIndex(null);
  };

  /** 第二步改字：第三步作废，要手动点「语块化」才回来 */
  const handleJoinedChange = (value: string) => {
    setJoined(value);
    setCells([]);
    setStage("tokens");
    setHoveredIndex(null);
  };

  /** 第二步「语块化」：手写 token 行 → 格 */
  const handleRender = () => {
    if (!ready) return;

    const nextCells = cellsOfLRTTexts(joined, vocabulary);

    setCells(nextCells);
    setStage(nextCells.length === 0 ? "tokens" : "rendered");
    setHoveredIndex(null);

    // N文本进来的这一路：第二步改完重新语块化后，只替换第一步里 ◣…◥ 那一段，
    // 标记之外的文字（如粘贴的两行文本第一行）原样保留
    if (nextCells.length > 0 && inputMode === "tokens") {
      const mark = tokenMarkTextOfCells(nextCells);
      setTokenText((prev) => replaceTokenMarkText(prev, mark));
    }
  };

  /**
   * 在第二步的光标处塞一小段记号（`【】` / `【""】`），光标落到括号里。
   * `onMouseDown` 里 preventDefault 保住焦点与选区，读到的就是用户刚才那个位置。
   */
  const insertMark = (snippet: string, caret: number) => {
    const textarea = textareaRef.current;
    const focused = textarea !== null && document.activeElement === textarea;
    const at =
      textarea !== null && focused ? textarea.selectionStart : joined.length;
    const end =
      textarea !== null && focused ? textarea.selectionEnd : joined.length;

    handleJoinedChange(
      `${joined.slice(0, at)}${snippet}${joined.slice(end)}`,
    );

    window.requestAnimationFrame(() => {
      const element = textareaRef.current;
      if (!element) return;

      element.focus();
      element.setSelectionRange(at + caret, at + caret);
    });
  };

  /**
   * 第一步的按键：先过一遍字符转换，再按 Enter = 拆解（输入法选词的回车不算）。
   */
  const handleRawKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    nortuKeyDown(event, inputValue, handleInputChange);
    if (event.defaultPrevented) return;

    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;

    event.preventDefault();
    handleSplit();
  };

  const unmatchedCount = cells.filter((cell) => cell.type === "missing").length;
  /** 第三步白块：当前语块对应的 ◣...◥ 文本 */
  const markText = stage === "rendered" ? tokenMarkTextOfCells(cells) : "";
  /** 每一格在 ◣...◥ 里的那段文字（按格拆开，好与上方语块双向联动） */
  const markTokenTexts = stage === "rendered" ? tokenTextsOfCells(cells) : [];

  /** 指针离开某一格：只有当前悬停的还是它才清掉 */
  const clearHovered = (index: number) =>
    setHoveredIndex((prev) => (prev === index ? null : prev));

  /**
   * 复制第三步白块的内容：两行——第一行是渲染出来的文本，第二行是 ◣...◥ 文本
   * （如 `no's Nortu unr\n◣4986,1314,1193,138◥`）。
   */
  const copyText =
    stage === "rendered" ? `${displayTextOfCells(cells)}\n${markText}` : "";

  /** 复制第三步白块的内容 */
  const handleCopy = () => {
    if (copyText === "") return;

    void writeClipboard(copyText).then((ok) => {
      if (!ok) return;

      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1500);
    });
  };

  return (
    <div
      className={`${styles.chipBodyInner} ${mobile ? styles.mobile : ""}`.trim()}
    >
      {/* 第一步：原始文本（两种输入格式，改字即作废后两步） */}
      <ChipStep
        step={1}
        title={
          <>
            <span>{t[ScriptorKey.StepRaw]}</span>
            <span
              className={styles.chipModeGroup}
              role="group"
              aria-label={t[ScriptorKey.InputFormat]}
            >
              <button
                type="button"
                aria-pressed={inputMode === "plain"}
                onClick={() => handleModeChange("plain")}
                className={styles.chipModeOption}
              >
                {t[ScriptorKey.ModePlain]}
              </button>
              <button
                type="button"
                aria-pressed={inputMode === "tokens"}
                onClick={() => handleModeChange("tokens")}
                className={styles.chipModeOption}
              >
                {t[ScriptorKey.ModeTokens]}
              </button>
            </span>
          </>
        }
      >
        <textarea
          value={inputValue}
          onChange={(event) => handleInputChange(event.target.value)}
          onKeyDown={handleRawKeyDown}
          disabled={!ready}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          placeholder={
            ready
              ? inputMode === "plain"
                ? t[ScriptorKey.RawPlaceholder]
                : t[ScriptorKey.TokensPlaceholder]
              : t[ScriptorKey.VocabularyLoading]
          }
          aria-label={
            inputMode === "plain"
              ? t[ScriptorKey.RawTextAria]
              : t[ScriptorKey.TokensTextAria]
          }
          className={styles.chipTextarea}
        />
        {parseError !== null && (
          <p className={styles.chipInputError} role="alert">
            {t[parseError]}
          </p>
        )}
      </ChipStep>

      <div
        className={styles.chipActions}
        data-linked={stage !== "raw" ? "" : undefined}
      >
        <button
          type="button"
          onClick={handleSplit}
          disabled={!ready}
          className={styles.chipPrimary}
        >
          <RiArrowDownLine className={styles.chipPrimaryIcon} />
          {t[ScriptorKey.Split]}
        </button>
      </div>

      {/* 第二步：分词配置（手写 `【...】`，可以在这里合并 / 拆开格） */}
      {stage !== "raw" && (
        <>
          <ChipStep
            step={2}
            title={t[ScriptorKey.StepTokens]}
            actions={
              <>
                <button
                  type="button"
                  aria-label={t[ScriptorKey.InsertBrackets]}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insertMark("【】", 1)}
                  className={styles.chipGhost}
                >
                  【】
                </button>
                <button
                  type="button"
                  aria-label={t[ScriptorKey.InsertQuotes]}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insertMark('【""】', 2)}
                  className={styles.chipGhost}
                >
                  【""】
                </button>
              </>
            }
          >
            <textarea
              ref={textareaRef}
              value={joined}
              onChange={(event) => handleJoinedChange(event.target.value)}
              onKeyDown={(event) =>
                nortuKeyDown(event, joined, handleJoinedChange)
              }
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              placeholder={t[ScriptorKey.JoinedPlaceholder]}
              aria-label={t[ScriptorKey.JoinedAria]}
              className={styles.chipTextarea}
            />
          </ChipStep>

          <div
            className={styles.chipActions}
            data-linked={stage === "rendered" ? "" : undefined}
          >
            <button
              type="button"
              onClick={handleRender}
              disabled={!ready}
              className={styles.chipPrimary}
            >
              <RiArrowDownLine className={styles.chipPrimaryIcon} />
              {t[ScriptorKey.Chunk]}
            </button>
          </div>
        </>
      )}

      {/* 第三步：语块化内容（只读，一格一枚小方块，间距跟词流同一套规则） */}
      {stage === "rendered" && (
        <ChipStep
          step={3}
          title={t[ScriptorKey.StepRendered]}
          hint={
            unmatchedCount > 0 ? (
              <span className={styles.chipStepWarn}>
                {t[ScriptorKey.UnmatchedHint].replace(
                  "{count}",
                  String(unmatchedCount),
                )}
              </span>
            ) : undefined
          }
        >
          <div className={styles.chipCells}>
            {cells.map((cell, index) => {
              /*
               * 与前一格共用同一个「'」（`o'` + `'d`）：这两格由左边那格一次
               * 画成一枚合并方块，右格这里跳过，别再画一枚。
               */
              if (hasSharedApostropheBefore(index, cells)) return null;

              const next = cells[index + 1];

              /*
               * `xx'` + `'xx`：两枚词共用一个「'」，画成一枚方块，里侧两道竖虚线
               * 把「左词 │ ' │ 右词」分开；两半仍是各自的词、各挂各的词条卡。
               */
              if (
                cell.type === "word" &&
                next !== undefined &&
                next.type === "word" &&
                hasSharedApostropheBefore(index + 1, cells)
              ) {
                return (
                  <span
                    key={index}
                    className={styles.chipCellMerged}
                    data-space={hasSpaceBehind(index + 1, cells) ? "" : undefined}
                  >
                    <ScriptorChipWord
                      cell={cell}
                      text={flowTextOfCell(index, cells)}
                      space={false}
                      merged
                      mobile={mobile}
                      vocabulary={vocabulary}
                      hovered={hoveredIndex === index}
                      onHoverChange={(hovered) => {
                        if (hovered) setHoveredIndex(index);
                        else clearHovered(index);
                      }}
                    />
                    <span className={styles.chipCellSharedMark}>
                      {SHARED_APOSTROPHE}
                    </span>
                    <ScriptorChipWord
                      cell={next}
                      text={flowTextOfCell(index + 1, cells)}
                      space={false}
                      merged
                      mobile={mobile}
                      vocabulary={vocabulary}
                      hovered={hoveredIndex === index + 1}
                      onHoverChange={(hovered) => {
                        if (hovered) setHoveredIndex(index + 1);
                        else clearHovered(index + 1);
                      }}
                    />
                  </span>
                );
              }

              const space = hasSpaceBehind(index, cells);
              const text = renderedTextOfCell(index, cells);

              return cell.type === "word" ? (
                <ScriptorChipWord
                  key={index}
                  cell={cell}
                  text={text}
                  space={space}
                  mobile={mobile}
                  vocabulary={vocabulary}
                  hovered={hoveredIndex === index}
                  onHoverChange={(hovered) => {
                    if (hovered) setHoveredIndex(index);
                    else clearHovered(index);
                  }}
                />
              ) : (
                <span
                  key={index}
                  data-tone={toneOf(cell)}
                  data-space={space ? "" : undefined}
                  data-open={hoveredIndex === index ? "" : undefined}
                  onPointerEnter={() => setHoveredIndex(index)}
                  onPointerLeave={() => clearHovered(index)}
                  className={styles.chipCell}
                >
                  {text}
                </span>
              );
            })}
          </div>

          {/* 语块化内容下面那块白块：◣...◥ 文本（按格拆开联动）+ 右上角复制 */}
          <div className={styles.chipMarkBlock}>
            <div className={styles.chipMarkText}>
              <span>◣</span>
              {markTokenTexts.map((tokenText, index) => (
                <Fragment key={index}>
                  {index > 0 && <span>,</span>}
                  <span
                    className={styles.chipMarkToken}
                    data-active={hoveredIndex === index ? "" : undefined}
                    onPointerEnter={() => setHoveredIndex(index)}
                    onPointerLeave={() => clearHovered(index)}
                  >
                    {tokenText}
                  </span>
                </Fragment>
              ))}
              <span>◥</span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className={styles.chipGhost}
              aria-label={t[ScriptorKey.CopyMark]}
            >
              {copied ? t[ScriptorKey.Copied] : t[ScriptorKey.CopyMark]}
            </button>
          </div>
        </ChipStep>
      )}
    </div>
  );
};

export default ScriptorEditor;
