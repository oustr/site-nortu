import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import {
  RiArrowLeftRightFill,
  RiArrowRightLine,
  RiDownloadLine,
  RiShareLine,
} from "@remixicon/react";
import ContactDialog from "../../components/ContactDialog/ContactDialog.tsx";
import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import FontDialog from "../../components/FontDialog/FontDialog.tsx";
import HoverFill from "../../components/HoverFill/HoverFill.tsx";
import LanguageSwitch from "../../components/LanguageSwitch/LanguageSwitch.tsx";
import LogoDialog from "../../components/LogoDialog/LogoDialog.tsx";
import NortuLogo from "../../components/NortuLogo/NortuLogo.tsx";
import { homeSections } from "../../data/homeLinks.ts";
import type { ResourceLink } from "../../data/homeLinks.ts";
import { LANG_TO_HOME_PAGE_TEXT_MAP, HomeKey, resolveText } from "../../i18n/home.ts";
import { useLanguage } from "../../language.ts";
import { toggleViewMode } from "../../viewMode.ts";
import styles from "./HomeDesktopPage.module.scss";

const HomeDesktopPage = () => {
  const t = LANG_TO_HOME_PAGE_TEXT_MAP[useLanguage()];
  const [contactOpen, setContactOpen] = useState(false);
  const closeContact = useCallback(() => setContactOpen(false), []);
  /** 标题左边的 logo 钮：点开看标记的比例图 */
  const [logoOpen, setLogoOpen] = useState(false);
  const closeLogo = useCallback(() => setLogoOpen(false), []);
  /** 字体下载卡：点开弹窗选 TTF / WOFF2 */
  const [fontOpen, setFontOpen] = useState(false);
  const closeFont = useCallback(() => setFontOpen(false), []);
  /** 单张卡片：站内路由、外部链接、下载与弹窗入口 */
  const renderCard = (item: ResourceLink) => {
    const isDownload = Boolean(item.download) || Boolean(item.dialog);
    const cardBody = (
      <>
        <span className={styles.text}>
          {item.label && (
            <span className={styles.label}>{resolveText(item.label, t)}</span>
          )}
          <span className={styles.title}>{resolveText(item.title, t)}</span>
          <span className={styles.author}>by {item.author}</span>
        </span>
        {isDownload ? (
          <RiDownloadLine size={24} className={styles.arrow} />
        ) : (
          <RiArrowRightLine size={24} className={styles.arrow} />
        )}
      </>
    );

    /* 弹窗入口：整张卡开弹窗（目前只有字体下载） */
    if (item.dialog === "font") {
      return (
        <button
          key={item.dialog}
          type="button"
          className={styles.card}
          onClick={() => setFontOpen(true)}
        >
          {cardBody}
        </button>
      );
    }

    /* 站内页面：整张卡走路由跳转，不在新标签页打开 */
    if (item.to) {
      return (
        <Link key={item.to} to={item.to} className={styles.card}>
          {cardBody}
        </Link>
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
      {/* 右上角：当前版本切换 + 语言切换，跟着页面一起滚 */}
      <div className={styles.topActions}>
        <button
          type="button"
          className={styles.modeSwitch}
          onClick={toggleViewMode}
          aria-label={t[HomeKey.Aria_SwitchToMobile]}
        >
          <RiArrowLeftRightFill
            className={styles.modeSwitchIcon}
            aria-hidden="true"
          />
          <span>{t[HomeKey.VersionDesktop]}</span>
        </button>
        <LanguageSwitch ariaLabel={t[HomeKey.Aria_LanguageSwitch]} />
      </div>
      <h1 className={styles.heading}>
        {/* 读音标注：压在 Nortu 正上方，浅色、常规字重 */}
        <span className={styles.headingPhonetic}>/no ru ts/</span>
        {/* logo 与 Nortu 同一组、按基线对齐：标记底边正好压在文字基线上 */}
        <span className={styles.headingWord}>
          <button
            type="button"
            className={styles.logoButton}
            onClick={() => setLogoOpen(true)}
            aria-label={t[HomeKey.Aria_Logo]}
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
                aria-label={t[HomeKey.Aria_Contact]}
              >
                <RiShareLine size={30} />
              </button>
            </HoverFill>
          </span>
        </span>
        {t[HomeKey.HeadingSub] && (
          <span className={styles.headingSub}>{t[HomeKey.HeadingSub]}</span>
        )}
      </h1>
      {homeSections.map((section) => (
        <section key={section.title} className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <span className={styles.sectionWord}>{section.word}</span>
            <span className={styles.sectionTitleCn}>{t[section.title]}</span>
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
      <LogoDialog open={logoOpen} onClose={closeLogo} />
      <FontDialog open={fontOpen} onClose={closeFont} />
    </div>
  );
};

export default HomeDesktopPage;
