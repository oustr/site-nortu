/**
 * 语法稿的数据来源：`web/assets/grammar/*.nobject.json`。
 *
 * 放稿子的方式就一条：把 `自由语语法 — xxx.nobject.json` **原样**放进
 * `web/assets/grammar/`，刷新页面就多一张卡。
 * 文件名不用改、内容不用动——卡片标题就是从文件名里剥掉「自由语语法 — 」和
 * `.nobject.json` 后缀得来的。
 *
 * 用 `import.meta.glob` 在构建时一次性收进来（eager + default）：文件跟着 bundle 走，
 * 没有运行时请求，也就不存在「路径写错就整页空白」的问题。
 *
 * 一份稿子都没放时，页面显示一条空态提示（见 GrammarDesktopPage），不会报错。
 */
import type { Block, NobjectFile } from "./grammar.type";

export interface GrammarDoc {
  /** 文件路径，用作列表 key（同一篇稿子只可能有一个文件） */
  key: string;
  /** 篇目名：文件名去掉前缀与后缀 */
  title: string;
  blocks: Block[];
}

/** 左列的一段：分组标题 + 这一段里的篇目 */
export interface GrammarGroup {
  title: string;
  docs: GrammarDoc[];
}

const modules = import.meta.glob("../../assets/grammar/*.nobject.json", {
  eager: true,
  import: "default",
}) as Record<string, unknown>;

/**
 * 篇目的分组与顺序：左列按这里的标题分段，段内次序照 `topics` 排。
 * 从「概念 → 句子骨架 → 谓语 → 修饰 → 从句」一层层往里走。
 * 不在表里的新稿子统一落进末尾的「其他」段、按篇名排——
 * 所以以后加文件不用回来改这张表。
 */
const GROUPS: { title: string; topics: string[] }[] = [
  {
    title: "基础概念",
    topics: ["语块", "语块组合一般规则", "语块转换一般规则"],
  },
  {
    title: "句子骨架",
    topics: ["人称 这 那", "单复数", "主宾 主被动", "的", "uv", "o' ons"],
  },
  {
    title: "谓语与句式",
    topics: ["“动词时态”", "使动", "能 可能", "否定", "疑问句"],
  },
  {
    title: "修饰与扩展",
    topics: ["副块及相关内容", "更 最 倍", "数字", "来 去 对"],
  },
  {
    title: "从句",
    topics: [
      "连接词 关联词",
      "ud、xu从句",
      "xuz“从句”",
      "“时间状语从句”",
      "其他“状语从句”",
    ],
  },
];

/** 表里没收录的稿子统一归到这一段 */
const FALLBACK_GROUP_TITLE = "其他";

const TITLE_PREFIX = /^自由语语法\s*[—–-]\s*/;
const FILE_SUFFIX = /\.nobject\.json$/i;

/** `.../自由语语法 — 使动.nobject.json` → `使动` */
const topicOfPath = (path: string): string => {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return name.replace(FILE_SUFFIX, "").replace(TITLE_PREFIX, "").trim();
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** 只认 `{ type: "nobject", data: { blocks: [...] } }` 这个信封 */
const isNobjectFile = (value: unknown): value is NobjectFile =>
  isRecord(value) &&
  value.type === "nobject" &&
  isRecord(value.data) &&
  Array.isArray(value.data.blocks);

const KNOWN_BLOCK_TYPES = new Set(["text", "nortu", "syntanode"]);

/** 块这一层只校验类型与 data 存在：再往下是稿件落盘时写好的，可信 */
const isBlock = (value: unknown): value is Block =>
  isRecord(value) &&
  typeof value.type === "string" &&
  KNOWN_BLOCK_TYPES.has(value.type) &&
  isRecord(value.data);

/** 篇标题 → 它该落在哪一段的第几位 */
const positionOf = new Map<string, { group: number; index: number }>();
GROUPS.forEach((group, groupIndex) => {
  group.topics.forEach((topic, index) => {
    positionOf.set(topic, { group: groupIndex, index });
  });
});

const allDocs: GrammarDoc[] = Object.entries(modules).flatMap(
  ([path, value]): GrammarDoc[] => {
    if (!isNobjectFile(value)) return [];

    const blocks = value.data.blocks.filter(isBlock);
    if (blocks.length === 0) return [];

    return [{ key: path, title: topicOfPath(path), blocks }];
  },
);

export const grammarGroups: GrammarGroup[] = GROUPS.map((group) => ({
  title: group.title,
  docs: [],
}));
/** 表里没收录的稿子先攒着，最后单独起一段 */
const unlisted: GrammarDoc[] = [];

for (const doc of allDocs) {
  const position = positionOf.get(doc.title);
  if (position) grammarGroups[position.group].docs.push(doc);
  else unlisted.push(doc);
}

for (const group of grammarGroups) {
  group.docs.sort(
    (a, b) =>
      (positionOf.get(a.title)?.index ?? 0) - (positionOf.get(b.title)?.index ?? 0),
  );
}

if (unlisted.length > 0) {
  unlisted.sort((a, b) => a.title.localeCompare(b.title, "zh-Hans-CN"));
  grammarGroups.push({ title: FALLBACK_GROUP_TITLE, docs: unlisted });
}

/** 扁平列表：左列的卡片序号（HoverFill 的 activeIndex）与「当前篇」都按这一份算 */
export const grammarDocs: GrammarDoc[] = grammarGroups.flatMap(
  (group) => group.docs,
);

/** 篇目 key → 所属分组标题（面包屑第一行「语法 > 分组名」用） */
const GROUP_TITLE_BY_DOC = new Map(
  grammarGroups.flatMap((group) =>
    group.docs.map((doc) => [doc.key, group.title] as const),
  ),
);

export const grammarGroupTitleOf = (docKey: string | undefined): string =>
  docKey === undefined ? "" : (GROUP_TITLE_BY_DOC.get(docKey) ?? "");
