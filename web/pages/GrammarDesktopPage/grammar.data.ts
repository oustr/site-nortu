/**
 * 语法稿的数据来源：`web/assets/grammar/*.nobject`。
 *
 * 放稿子的方式就一条：把 `xxx.nobject`（行式格式，一行一块）**原样**放进
 * `web/assets/grammar/`，刷新页面就多一张卡。
 * 文件名不用改、内容不用动——卡片标题就是文件名去掉 `.nobject` 后缀得来的。
 *
 * 用 `import.meta.glob` 在构建时以 `?raw` 一次性收进来（eager + default）：
 * 原文跟着 bundle 走，读取时用 `grammar.parser.ts` 解析成块，没有运行时请求，
 * 也就不存在「路径写错就整页空白」的问题。
 *
 * 一份稿子都没放时，页面显示一条空态提示（见 GrammarDesktopPage），不会报错。
 */
import { parseGrammarFile } from "./grammar.parser";
import type { Block } from "./grammar.type";

export interface GrammarDoc {
  /** 文件路径，用作列表 key（同一篇稿子只可能有一个文件） */
  key: string;
  /** 篇目编号：从 1 开始，按左列顺序连续编号，对应链接里的 `?id=` */
  id: number;
  /** 篇目名：文件名去掉 `.nobject` 后缀 */
  title: string;
  blocks: Block[];
}

/** 左列的一段：分组标题 + 这一段里的篇目 */
export interface GrammarGroup {
  title: string;
  docs: GrammarDoc[];
}

const modules = import.meta.glob("../../assets/grammar/*.nobject", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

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

const FILE_SUFFIX = /\.nobject$/i;

/** `.../使动.nobject` → `使动` */
const topicOfPath = (path: string): string => {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return name.replace(FILE_SUFFIX, "").trim();
};

/** 篇标题 → 它该落在哪一段的第几位 */
const positionOf = new Map<string, { group: number; index: number }>();
GROUPS.forEach((group, groupIndex) => {
  group.topics.forEach((topic, index) => {
    positionOf.set(topic, { group: groupIndex, index });
  });
});

const allDocs: GrammarDoc[] = Object.entries(modules).flatMap(
  ([path, source]): GrammarDoc[] => {
    const parsed = parseGrammarFile(source);
    if (!parsed.ok) {
      console.error(`[grammar] ${path} 解析失败：${parsed.error}`);
      return [];
    }

    return [{ key: path, id: 0, title: topicOfPath(path), blocks: parsed.blocks }];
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

/* 编号按左列顺序从 1 开始连续编，链接里 `?id=3` 就指第 3 篇 */
grammarDocs.forEach((doc, index) => {
  doc.id = index + 1;
});

/** 按链接里的 `?id=` 找篇目；不是正整数或不存在的编号返回 undefined */
export const grammarDocById = (
  value: string | null | undefined,
): GrammarDoc | undefined => {
  if (!value || !/^\d+$/.test(value)) return undefined;
  return grammarDocs.find((doc) => doc.id === Number(value));
};

/** 篇目 key → 所属分组标题（面包屑第一行「语法 > 分组名」用） */
const GROUP_TITLE_BY_DOC = new Map(
  grammarGroups.flatMap((group) =>
    group.docs.map((doc) => [doc.key, group.title] as const),
  ),
);

export const grammarGroupTitleOf = (docKey: string | undefined): string =>
  docKey === undefined ? "" : (GROUP_TITLE_BY_DOC.get(docKey) ?? "");
