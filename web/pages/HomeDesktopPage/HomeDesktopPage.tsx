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
import HoverFill from "../../components/HoverFill/HoverFill.tsx";
import LogoDialog from "../../components/LogoDialog/LogoDialog.tsx";
import NortuLogo from "../../components/NortuLogo/NortuLogo.tsx";
import { homeSections } from "../../data/homeLinks.ts";
import type { ResourceLink } from "../../data/homeLinks.ts";
import styles from "./HomeDesktopPage.module.scss";

/** 移动版地址：首页加一个查询参数，刷新 / 返回都能保持对应版本 */
const HOME_MOBILE_SEARCH = "?view=mobile";

const HomeDesktopPage = () => {
  const [contactOpen, setContactOpen] = useState(false);
  const closeContact = useCallback(() => setContactOpen(false), []);
  /** 标题左边的 logo 钮：点开看标记的比例图 */
  const [logoOpen, setLogoOpen] = useState(false);
  const closeLogo = useCallback(() => setLogoOpen(false), []);
  /** 单张卡片：站内路由、外部链接与下载 */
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
      {/* 右上角：当前版本的切换入口，跟着页面一起滚；点击切到另一版 */}
      <Link
        to={{ pathname: "/", search: HOME_MOBILE_SEARCH }}
        className={styles.modeSwitch}
      >
        <RiArrowLeftRightFill
          className={styles.modeSwitchIcon}
          aria-hidden="true"
        />
        <span>桌面版</span>
      </Link>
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
      {homeSections.map((section) => (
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
      <LogoDialog open={logoOpen} onClose={closeLogo} />
    </div>
  );
};

export default HomeDesktopPage;
