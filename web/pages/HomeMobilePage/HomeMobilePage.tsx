import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import {
  RiArrowLeftRightFill,
  RiArrowRightLine,
  RiDownloadLine,
  RiShareLine,
} from "@remixicon/react";
import NortuLogo from "../../components/NortuLogo/NortuLogo.tsx";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import { homeSections } from "../../data/homeLinks.ts";
import type { ResourceLink } from "../../data/homeLinks.ts";
import { toggleViewMode } from "../../viewMode.ts";
import MobileContactDialog from "./MobileContactDialog.tsx";
import MobileLogoDialog from "./MobileLogoDialog.tsx";
import styles from "./HomeMobilePage.module.scss";

/**
 * 移动版首页：整页是一块居中的手机屏（宽屏 480 封顶，两侧露出页面底；
 * 视口更窄时铺满并按 390 设计稿等比缩放）。屏内所有长度走 --unit-length，
 * 点阵、标题、卡片与两个弹窗都跟着同一把尺子缩放。
 */
const HomeMobilePage = () => {
  const [contactOpen, setContactOpen] = useState(false);
  const closeContact = useCallback(() => setContactOpen(false), []);
  const [logoOpen, setLogoOpen] = useState(false);
  const closeLogo = useCallback(() => setLogoOpen(false), []);

  /** 单张卡片：站内路由、外部链接与下载；与桌面版同一套数据与目标 */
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
          <RiDownloadLine className={styles.arrow} aria-hidden="true" />
        ) : (
          <RiArrowRightLine className={styles.arrow} aria-hidden="true" />
        )}
      </>
    );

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
      <div className={styles.shell}>
        {/* 点阵底：铺在手机屏内，点距与光斑尺寸都跟着单位长度缩放 */}
        <div className={styles.dots} aria-hidden="true" />

        <ScrollArea className={styles.scroll}>
          <main className={styles.content}>
            {/* 手机屏右上角：当前版本切换（和内容一起滚） */}
            <div className={styles.topActions}>
              <button
                type="button"
                className={styles.desktopSwitch}
                onClick={toggleViewMode}
              >
                <RiArrowLeftRightFill
                  className={styles.actionIcon}
                  aria-hidden="true"
                />
                <span>移动版</span>
              </button>
            </div>

            <h1 className={styles.heading}>
              <span className={styles.headingPhonetic}>/no ru ts/</span>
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
                  {/* 与桌面版一致：联系方式挂在 Nortu 的右上角 */}
                  <button
                    type="button"
                    className={styles.contactButton}
                    onClick={() => setContactOpen(true)}
                    aria-label="联系方式"
                  >
                    <RiShareLine
                      className={styles.contactIcon}
                      aria-hidden="true"
                    />
                  </button>
                </span>
              </span>
              <span className={styles.headingSub}>自由语</span>
            </h1>

            {/* 每个模块一张磨玻璃卡片，里面是纯文字标题与黑卡 */}
            {homeSections.map((section) => (
              <section key={section.title} className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <span className={styles.sectionWord}>{section.word}</span>
                  <span className={styles.sectionTitleCn}>
                    {section.title}
                  </span>
                </h2>
                <div className={styles.rows}>
                  {section.rows.map((row, rowIndex) => (
                    <div key={rowIndex} className={styles.cards}>
                      {row.map(renderCard)}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </main>
        </ScrollArea>

        {contactOpen && <MobileContactDialog onClose={closeContact} />}
        {logoOpen && <MobileLogoDialog onClose={closeLogo} />}
      </div>
    </div>
  );
};

export default HomeMobilePage;
