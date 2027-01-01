import type { Lang } from "../language.ts";

/**
 * 打字机页用到的所有翻译 key。
 * 页面上的多语言文案统一从这里取；无障碍名称统一用 `Aria_` 前缀。
 */
export const enum ScriptorKey {
  PageTitle = "pageTitle",
  PageNoteRaw = "pageNoteRaw",
  PageNoteTokens = "pageNoteTokens",
  PageNoteRendered = "pageNoteRendered",
  StepRaw = "stepRaw",
  StepTokens = "stepTokens",
  StepRendered = "stepRendered",
  InputFormat = "inputFormat",
  ModePlain = "modePlain",
  ModeTokens = "modeTokens",
  RawPlaceholder = "rawPlaceholder",
  TokensPlaceholder = "tokensPlaceholder",
  JoinedPlaceholder = "joinedPlaceholder",
  VocabularyLoading = "vocabularyLoading",
  RawTextAria = "rawTextAria",
  TokensTextAria = "tokensTextAria",
  JoinedAria = "joinedAria",
  Split = "split",
  Chunk = "chunk",
  InsertBrackets = "insertBrackets",
  InsertQuotes = "insertQuotes",
  UnmatchedHint = "unmatchedHint",
  CopyMark = "copyMark",
  Copied = "copied",
  EmptyEntry = "emptyEntry",
  ErrorNoMark = "errorNoMark",
  ErrorNestedMark = "errorNestedMark",
  ErrorUnclosedMark = "errorUnclosedMark",
  ErrorInvalidJson = "errorInvalidJson",
  ErrorInvalidTokens = "errorInvalidTokens",
  Aria_LanguageSwitch = "ariaLanguageSwitch",
}

/** 打字机页文案表：每个 key 都必须在每种语言里给出译文，漏写会直接报类型错误 */
export interface ScriptorPageText {
  [ScriptorKey.PageTitle]: string;
  [ScriptorKey.PageNoteRaw]: string;
  [ScriptorKey.PageNoteTokens]: string;
  [ScriptorKey.PageNoteRendered]: string;
  [ScriptorKey.StepRaw]: string;
  [ScriptorKey.StepTokens]: string;
  [ScriptorKey.StepRendered]: string;
  [ScriptorKey.InputFormat]: string;
  [ScriptorKey.ModePlain]: string;
  [ScriptorKey.ModeTokens]: string;
  [ScriptorKey.RawPlaceholder]: string;
  [ScriptorKey.TokensPlaceholder]: string;
  [ScriptorKey.JoinedPlaceholder]: string;
  [ScriptorKey.VocabularyLoading]: string;
  [ScriptorKey.RawTextAria]: string;
  [ScriptorKey.TokensTextAria]: string;
  [ScriptorKey.JoinedAria]: string;
  [ScriptorKey.Split]: string;
  [ScriptorKey.Chunk]: string;
  [ScriptorKey.InsertBrackets]: string;
  [ScriptorKey.InsertQuotes]: string;
  [ScriptorKey.UnmatchedHint]: string;
  [ScriptorKey.CopyMark]: string;
  [ScriptorKey.Copied]: string;
  [ScriptorKey.EmptyEntry]: string;
  [ScriptorKey.ErrorNoMark]: string;
  [ScriptorKey.ErrorNestedMark]: string;
  [ScriptorKey.ErrorUnclosedMark]: string;
  [ScriptorKey.ErrorInvalidJson]: string;
  [ScriptorKey.ErrorInvalidTokens]: string;
  [ScriptorKey.Aria_LanguageSwitch]: string;
}

/** 打字机页各语言的翻译表 */
export const LANG_TO_SCRIPTOR_PAGE_TEXT_MAP: Record<Lang, ScriptorPageText> = {
  zh: {
    [ScriptorKey.PageTitle]: "自由语打字机 — 分词器",
    [ScriptorKey.PageNoteRaw]: "原始纯文本",
    [ScriptorKey.PageNoteTokens]: "分词配置",
    [ScriptorKey.PageNoteRendered]: "语块化内容",
    [ScriptorKey.StepRaw]: "原始",
    [ScriptorKey.StepTokens]: "分词配置",
    [ScriptorKey.StepRendered]: "语块化内容",
    [ScriptorKey.InputFormat]: "输入格式",
    [ScriptorKey.ModePlain]: "纯文本",
    [ScriptorKey.ModeTokens]: "N文本",
    [ScriptorKey.RawPlaceholder]: "例如：no's Nortu unr",
    [ScriptorKey.TokensPlaceholder]:
      "例如：◣4986,1314,1193,138◥，仅解读◣◥中内容",
    [ScriptorKey.JoinedPlaceholder]: '例如：【aa】【bb】【,】【"cc"】',
    [ScriptorKey.VocabularyLoading]: "词表加载中…",
    [ScriptorKey.RawTextAria]: "原始纯文本",
    [ScriptorKey.TokensTextAria]: "原始N文本",
    [ScriptorKey.JoinedAria]: "分词配置",
    [ScriptorKey.Split]: "拆解",
    [ScriptorKey.Chunk]: "语块化",
    [ScriptorKey.InsertBrackets]: "插入【】",
    [ScriptorKey.InsertQuotes]: '插入【""】',
    [ScriptorKey.UnmatchedHint]: "{count} 处匹配不到",
    [ScriptorKey.CopyMark]: "复制N文本",
    [ScriptorKey.Copied]: "已复制",
    [ScriptorKey.EmptyEntry]: "空置词条",
    [ScriptorKey.ErrorNoMark]: "没有找到 ◣...◥ 语块标记",
    [ScriptorKey.ErrorNestedMark]: "多余的 ◣：语块标记不能嵌套",
    [ScriptorKey.ErrorUnclosedMark]: "◣ 没有配对的 ◥",
    [ScriptorKey.ErrorInvalidJson]:
      "◣…◥ 里的 tokens 不是合法的 JSON 数组元素写法",
    [ScriptorKey.ErrorInvalidTokens]: "◣…◥ 里的 tokens 只允许整数或字符串",
    [ScriptorKey.Aria_LanguageSwitch]: "语言切换",
  },
  en: {
    [ScriptorKey.PageTitle]: "Nortu Scriptor — Tokenizer",
    [ScriptorKey.PageNoteRaw]: "Raw text",
    [ScriptorKey.PageNoteTokens]: "Token config",
    [ScriptorKey.PageNoteRendered]: "Syntanodes",
    [ScriptorKey.StepRaw]: "Raw",
    [ScriptorKey.StepTokens]: "Token config",
    [ScriptorKey.StepRendered]: "Syntanodes",
    [ScriptorKey.InputFormat]: "Input format",
    [ScriptorKey.ModePlain]: "Plain text",
    [ScriptorKey.ModeTokens]: "N-text",
    [ScriptorKey.RawPlaceholder]: "e.g. no's Nortu unr",
    [ScriptorKey.TokensPlaceholder]:
      "e.g. ◣4986,1314,1193,138◥; only the content inside ◣◥ is parsed",
    [ScriptorKey.JoinedPlaceholder]: 'e.g. 【aa】【bb】【,】【"cc"】',
    [ScriptorKey.VocabularyLoading]: "Loading vocabulary…",
    [ScriptorKey.RawTextAria]: "Raw plain text",
    [ScriptorKey.TokensTextAria]: "Raw N-text",
    [ScriptorKey.JoinedAria]: "Token config",
    [ScriptorKey.Split]: "Split",
    [ScriptorKey.Chunk]: "Build syntanodes",
    [ScriptorKey.InsertBrackets]: "Insert 【】",
    [ScriptorKey.InsertQuotes]: 'Insert 【""】',
    [ScriptorKey.UnmatchedHint]: "{count} unmatched",
    [ScriptorKey.CopyMark]: "Copy N-text",
    [ScriptorKey.Copied]: "Copied",
    [ScriptorKey.EmptyEntry]: "Empty entry",
    [ScriptorKey.ErrorNoMark]: "No ◣...◥ syntanode mark found",
    [ScriptorKey.ErrorNestedMark]:
      "Unexpected ◣: syntanode marks cannot be nested",
    [ScriptorKey.ErrorUnclosedMark]: "◣ has no matching ◥",
    [ScriptorKey.ErrorInvalidJson]:
      "Tokens inside ◣…◥ are not valid JSON array elements",
    [ScriptorKey.ErrorInvalidTokens]:
      "Tokens inside ◣…◥ must be integers or strings",
    [ScriptorKey.Aria_LanguageSwitch]: "Language",
  },
};
