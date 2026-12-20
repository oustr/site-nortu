import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import {
  RiArrowRightLine,
  RiDownloadLine,
  RiShareLine,
} from "@remixicon/react";
import ContactDialog from "../../components/ContactDialog/ContactDialog.tsx";
import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import HoverFill from "../../components/HoverFill/HoverFill.tsx";
import LinkDialog, {
  type LinkDialogContent,
} from "../../components/LinkDialog/LinkDialog.tsx";
import LogoDialog from "../../components/LogoDialog/LogoDialog.tsx";
import NortuLogo from "../../components/NortuLogo/NortuLogo.tsx";
import styles from "./HomePage.module.scss";
import textbookPdfUrl from "../../assets/downloads/自由语教材261120a.pdf?url";
import nozuSansUrl from "../../assets/fonts/nozu-sans-nortu.woff2?url";

interface ResourceLink {
  /** 卡片第一行：资源类别，缺省时这一行不渲染 */
  label?: string;
  /** 卡片第二行：资源名称 */
  title: string;
  /** 卡片第三行：作者，渲染为「by xxx」 */
  author: string;
  /** 直接跳转（或下载）的地址；站内页面与合并卡没有这一项 */
  href?: string;
  /**
   * 站内路由：整张卡跳到本站另一个页面（如 `/grammar`）。
   * 与 `href` 二选一，走 `<Link>` 而不是新标签页。
   */
  to?: string;
  /**
   * 有值表示这是本地文件下载：`href` 是打包后的资源地址，
   * `download` 是存盘时用的文件名，卡片改用下载图标、不在新标签页打开。
   */
  download?: string;
  /**
   * 有值表示这是合并卡：卡片本身不跳转，点开弹窗，
   * 弹窗里是这一类资源各自的跳转条 / 下载条。
   */
  dialog?: LinkDialogContent;
}

/** 「自由语教材」合并卡：在线教材 + PDF 文件 */
const textbookDialog: LinkDialogContent = {
  title: "自由语教材",
  note: "在线查看，或下载 PDF 教材",
  items: [
    {
      title: "自由语统合教程",
      href: "https://nortu-tutorial.app.workbuddy.host/?sharecode=TJF5HBUTRG&shareId=ced02542112346ba9f608cf212de9a82",
    },
    {
      title: "自由语教程（旧版）",
      href: "https://nortu-textbook.app.workbuddy.host/?sharecode=5VGLARADJX&shareId=a385d2fd27f5434abb1e93906a597bfc",
      /* 旧版 PDF 下载嵌在这一条里，不再单独占一行 */
      extra: {
        title: "PDF",
        href: textbookPdfUrl,
        download: "自由语教材261120a.pdf",
      },
    },
  ],
};

interface ResourceSection {
  /** 大类标题里的 Nortu 语词，字号比中文大一档 */
  word: string;
  /** 大类标题 */
  title: string;
  /** 按行分组的卡片；每一行单独居中，行数自由 */
  rows: ResourceLink[][];
}

const sections: ResourceSection[] = [
  {
    word: "zoxıg",
    title: "基建",
    rows: [
      [
        {
          title: "自由语词汇表",
          author: "Nosto",
          /* 站内词汇表页：搜索、筛选、下载 JSONL 都在那一页 */
          to: "/vocabulary",
        },
        {
          title: "自由语语法",
          author: "Nosto",
          /* 站内语法页：左列篇目、右侧成品稿 */
          to: "/grammar",
        },
        {
          title: "自由语教材",
          author: "酱的不卷",
          dialog: textbookDialog,
        },
        {
          label: "WOFF2自由语字体",
          title: "Nozu硬黑体",
          author: "Nosto",
          href: nozuSansUrl,
          download: "Nozu Sans for Nortu.woff2",
        },
      ],
    ],
  },
  {
    word: "vıuz",
    title: "工具",
    rows: [
      [
        {
          title: "Nortu 词匠",
          author: "Uriel",
          href: "https://nortu-lexicon.github.io/cidian/",
        },
      ],
    ],
  },
  {
    word: "uzgo",
    title: "游戏",
    rows: [
      /* 第一行：两个「多邻国」 */
      [
        {
          label: "自由语“多邻国”",
          title: "『诺斯通』",
          author: "酱的不卷",
          href: "https://nortu-free-language-l1-2.app.workbuddy.host/?sharecode=TNWRVMOI4N&shareId=b9a912e4a4844f22ac2017fd7985e543",
        },
        {
          label: "“安卓版多邻国”",
          title: "LanguageForge",
          author: "九列茉芙",
          href: "https://github.com/Myoslatal/language_forge/releases",
        },
      ],
      /* 第二行：其余三款 */
      [
        {
          title: "Nortu花园",
          author: "酱的不卷",
          href: "https://nortu-garden.app.workbuddy.host/?sharecode=SNL77WKJI3&shareId=f9b6a709919941c4b2a524a1b0d07c5b",
        },
        {
          label: "土豆农场",
          title: "orgoz su-nonz",
          author: "Nosto",
          href: "https://workbuddy.link/p/7HgSXDrvI9h9jGaqaNhYMK?source=2",
        },
        {
          label: "文字游戏",
          title: "寻字 · Nortu",
          author: "酱的不卷",
          href: "https://nortu-word-find.app.workbuddy.host/?sharecode=S2HCBO7P27&shareId=79041b90b0ac4c29a1750288bc9c6209",
        },
      ],
    ],
  },
  {
    word: "uoxro",
    title: "媒体",
    /* 目前只有一条：站外 B站视频，点开新标签页 */
    rows: [
      [
        {
          title: "Invor Ux'uv Uxonı",
          author: "Old_Ma_Studio",
          href: "https://www.bilibili.com/video/BV1eeC2zmEkz",
        },
      ],
    ],
  },
];

const HomePage = () => {
  const [contactOpen, setContactOpen] = useState(false);
  const closeContact = useCallback(() => setContactOpen(false), []);
  /** 标题左边的 logo 钮：点开看标记的比例图 */
  const [logoOpen, setLogoOpen] = useState(false);
  const closeLogo = useCallback(() => setLogoOpen(false), []);
  /** 当前打开的合并卡弹窗，null 表示都没开 */
  const [dialogContent, setDialogContent] = useState<LinkDialogContent | null>(
    null
  );
  const closeDialog = useCallback(() => setDialogContent(null), []);

  /** 单张卡片：合并卡渲染成按钮，其余是链接 / 下载 */
  const renderCard = (item: ResourceLink) => {
    const isDownload = Boolean(item.download);
    const cardBody = (
      <>
        <span className={styles.text}>
          {item.label && <span className={styles.label}>{item.label}</span>}
          <span className={styles.title}>{item.title}</span>
          <span className={styles.author}>by {item.author}</span>
        </span>
        {isDownload ? (
          <RiDownloadLine size={24} className={styles.arrow} />
        ) : (
          <RiArrowRightLine size={24} className={styles.arrow} />
        )}
      </>
    );

    /* 站内页面：整张卡走路由跳转，不在新标签页打开 */
    if (item.to) {
      return (
        <Link key={item.to} to={item.to} className={styles.card}>
          {cardBody}
        </Link>
      );
    }

    /* 合并卡：本身不跳转，点开弹窗后逐条跳转 / 下载 */
    const cardDialog = item.dialog;
    if (cardDialog) {
      return (
        <button
          key={item.title}
          type="button"
          className={`${styles.card} ${styles.cardButton}`}
          onClick={() => setDialogContent(cardDialog)}
          aria-haspopup="dialog"
        >
          {cardBody}
        </button>
      );
    }

    return (
      <a
        key={item.href}
        href={item.href}
        /* 下载卡：就地存盘（文件名取 download 的值），不新开标签页 */
        download={item.download}
        target={isDownload ? undefined : "_blank"}
        rel={isDownload ? undefined : "noreferrer"}
        className={styles.card}
      >
        {cardBody}
      </a>
    );
  };

  return (
    <div className={styles.page}>
      {/* 点阵底：固定铺在视口上，内容按 z-index 压在它上面 */}
      <DotBackground />
      <h1 className={styles.heading}>
        {/* 读音标注：压在 Nortu 正上方，浅色、常规字重 */}
        <span className={styles.headingPhonetic}>/no ru ts/</span>
        {/* logo 与 Nortu 同一组、按基线对齐：标记底边正好压在文字基线上 */}
        <span className={styles.headingWord}>
          <button
            type="button"
            className={styles.logoButton}
            onClick={() => setLogoOpen(true)}
            aria-label="查看自由语 logo 比例"
          >
            <NortuLogo className={styles.logoMark} />
          </button>
          <span className={styles.headingMainWrap}>
            <span className={styles.headingMain}>Nortu</span>
            {/* 右上角联系方式：挂在 Nortu 的右上角，悬停底色由 HoverFill 画 */}
            <HoverFill
              className={styles.contactButton}
              hoverColor="rgba(19, 19, 19, 0.06)"
              pressColor="rgba(19, 19, 19, 0.1)"
            >
              <button
                type="button"
                className={styles.contactButtonItem}
                data-hover-fill-item=""
                onClick={() => setContactOpen(true)}
                aria-label="联系方式"
              >
                <RiShareLine size={30} />
              </button>
            </HoverFill>
          </span>
        </span>
        <span className={styles.headingSub}>自由语</span>
      </h1>
      {sections.map((section) => (
        <section key={section.title} className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <span className={styles.sectionWord}>{section.word}</span>
            <span className={styles.sectionTitleCn}>{section.title}</span>
          </h2>
          <div className={styles.rows}>
            {section.rows.map((row, rowIndex) => (
              /* 每一行单独成网格、单独居中，行数不限；单卡行也保持与其他卡同宽 */
              <div key={rowIndex} className={styles.cards}>
                {row.map(renderCard)}
              </div>
            ))}
          </div>
        </section>
      ))}
      <ContactDialog open={contactOpen} onClose={closeContact} />
      <LinkDialog content={dialogContent} onClose={closeDialog} />
      <LogoDialog open={logoOpen} onClose={closeLogo} />
    </div>
  );
};

export default HomePage;
