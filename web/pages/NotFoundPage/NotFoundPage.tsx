/**
 * 404 页：按当前视图模式区分桌面版与移动版，文案跟随全站语言（中 / 英）。
 * 两个右上角控件（版本切换 + 语言切换）的位置与外观直接复用首页那一套：
 * 桌面版在页面右上角并排（版本在左、语言在右），移动版在手机屏顶部左右两端对齐。
 */
import { Link } from "react-router-dom";
import { RiArrowLeftRightFill } from "@remixicon/react";
import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import LanguageSwitch from "../../components/LanguageSwitch/LanguageSwitch.tsx";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import { LANG_TO_HOME_PAGE_TEXT_MAP, HomeKey } from "../../i18n/home.ts";
import {
  LANG_TO_NOT_FOUND_TEXT_MAP,
  NotFoundKey,
} from "../../i18n/notFound.ts";
import { useLanguage } from "../../language.ts";
import { toggleViewMode } from "../../viewMode.ts";
import homeDesktopStyles from "../HomeDesktopPage/HomeDesktopPage.module.scss";
import homeMobileStyles from "../HomeMobilePage/HomeMobilePage.module.scss";
import styles from "./NotFoundPage.module.scss";

interface NotFoundPageProps {
  /** 移动版视图模式：渲染手机屏样式（与首页同样区分桌面 / 移动） */
  mobile: boolean;
}

const NotFoundPage = ({ mobile }: NotFoundPageProps) => {
  const language = useLanguage();
  const homeText = LANG_TO_HOME_PAGE_TEXT_MAP[language];
  const text = LANG_TO_NOT_FOUND_TEXT_MAP[language];

  if (mobile) {
    return (
      <div className={homeMobileStyles.page}>
        <div className={homeMobileStyles.shell}>
          <div className={homeMobileStyles.dots} aria-hidden="true" />
          <ScrollArea className={homeMobileStyles.scroll}>
            <main className={homeMobileStyles.content}>
              <div className={homeMobileStyles.topActions}>
                <button
                  type="button"
                  className={homeMobileStyles.desktopSwitch}
                  onClick={toggleViewMode}
                  aria-label={homeText[HomeKey.Aria_SwitchToDesktop]}
                >
                  <RiArrowLeftRightFill
                    className={homeMobileStyles.actionIcon}
                    aria-hidden="true"
                  />
                  <span>{homeText[HomeKey.VersionMobile]}</span>
                </button>
                <LanguageSwitch
                  ariaLabel={homeText[HomeKey.Aria_LanguageSwitch]}
                />
              </div>

              <div className={styles.mobileBody}>
                <h1 className={styles.mobileTitle}>{text[NotFoundKey.Title]}</h1>
                <Link to="/" className={styles.mobileLink}>
                  {text[NotFoundKey.BackHome]}
                </Link>
              </div>
            </main>
          </ScrollArea>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.desktopPage}>
      <DotBackground />
      <div className={homeDesktopStyles.topActions}>
        <button
          type="button"
          className={homeDesktopStyles.modeSwitch}
          onClick={toggleViewMode}
          aria-label={homeText[HomeKey.Aria_SwitchToMobile]}
        >
          <RiArrowLeftRightFill
            className={homeDesktopStyles.modeSwitchIcon}
            aria-hidden="true"
          />
          <span>{homeText[HomeKey.VersionDesktop]}</span>
        </button>
        <LanguageSwitch ariaLabel={homeText[HomeKey.Aria_LanguageSwitch]} />
      </div>
      <h1 className={styles.desktopTitle}>{text[NotFoundKey.Title]}</h1>
      <Link to="/" className={styles.desktopLink}>
        {text[NotFoundKey.BackHome]}
      </Link>
    </div>
  );
};

export default NotFoundPage;
