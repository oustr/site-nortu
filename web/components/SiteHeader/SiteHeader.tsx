import { useCallback, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  RiArrowLeftRightFill,
  RiArrowRightLine,
  RiShareLine,
} from "@remixicon/react";
import ContactDialog from "../ContactDialog/ContactDialog.tsx";
import HoverFill from "../HoverFill/HoverFill.tsx";
import LanguageSwitch from "../LanguageSwitch/LanguageSwitch.tsx";
import LogoDialog from "../LogoDialog/LogoDialog.tsx";
import NortuLogo from "../NortuLogo/NortuLogo.tsx";
import { toggleNortuZogi, useNortuZogi } from "../NortuZogi/nortuZogi.ts";
import { toggleNortuCapsule, useNortuCapsule } from "../../nortuCapsule.ts";
import {
  LANG_TO_SCRIPTOR_PAGE_TEXT_MAP,
  ScriptorKey,
} from "../../i18n/scriptor.ts";
import { useLanguage } from "../../language.ts";
import { toggleViewMode } from "../../viewMode.ts";
import styles from "./SiteHeader.module.scss";

/**
 * 全站页头：左边品牌（点开自由语 logo 弹窗），紧跟着站内导航，最右边是联系方式。
 * 每个子页面都挂同一个组件，导航项与选中态由当前路径自己算，页面不用再传参。
 */
const NAV_ITEMS = [
  /* `/` 要全等匹配，否则任何路径都会被它命中 */
  { label: "首页", to: "/" },
  { label: "词汇表", to: "/vocabulary" },
  { label: "语法", to: "/grammar" },
  { label: "打字机", to: "/scriptor" },
  /* 文库：后续再加，先隐藏 */
  // { label: "文库", to: "/corpus" },
];

const SiteHeader = () => {
  /** 当前路径：导航靠它判断选中哪一项 */
  const { pathname } = useLocation();
  /** 联系方式弹窗：页头里的按钮点开，弹窗本身挂在 body 上 */
  const [contactOpen, setContactOpen] = useState(false);
  const closeContact = useCallback(() => setContactOpen(false), []);
  /** 自由语 logo 弹窗：点品牌（logo + Nortu）打开，复用首页那个弹窗 */
  const [logoOpen, setLogoOpen] = useState(false);
  const closeLogo = useCallback(() => setLogoOpen(false), []);
  /** 字符转换开关：状态是全局的，词汇表搜索框按它换字 */
  const nortuZogi = useNortuZogi();
  /** Nortu 文本胶囊开关：状态是全局的，词汇表与语法页的 Nortu 语块按它换外形 */
  const nortuCapsule = useNortuCapsule();

  /** 导航里当前页那一项的序号：交给 HoverFill 把选中底滑过去 */
  const navActiveIndex = NAV_ITEMS.findIndex((item) =>
    item.to === "/" ? pathname === "/" : pathname.startsWith(item.to)
  );
  /** 有移动版的页面（词汇表、语法、打字机）才显示切换入口 */
  const hasMobileView =
    pathname.startsWith("/vocabulary") ||
    pathname.startsWith("/grammar") ||
    pathname.startsWith("/scriptor");
  /** 打字机页有中英文两套文案：语言切换放在版本切换钮右边 */
  const hasLanguageSwitch = pathname.startsWith("/scriptor");
  const t = LANG_TO_SCRIPTOR_PAGE_TEXT_MAP[useLanguage()];

  return (
    <>
      <header className={styles.header}>
        {/* 品牌：点开自由语 logo 弹窗，logo 与「Nortu」垂直居中 */}
        <h1 className={styles.brandHeading}>
          <button
            type="button"
            className={styles.brand}
            onClick={() => setLogoOpen(true)}
            aria-label="查看自由语 logo"
          >
            <NortuLogo className={styles.brandLogo} />
            <span className={styles.brandName}>Nortu</span>
          </button>
        </h1>

        {/* 站内导航：底色由 HoverFill 的两块浮底画，换页时滑过去 */}
        <HoverFill
          className={styles.nav}
          role="navigation"
          aria-label="站内导航"
          activeIndex={navActiveIndex}
        >
          {NAV_ITEMS.map((item, index) => {
            const active = index === navActiveIndex;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`${styles.navLink} ${
                  active ? styles.navLinkActive : ""
                }`}
                aria-current={active ? "page" : undefined}
                data-hover-fill-item=""
              >
                {item.label}
              </Link>
            );
          })}
        </HoverFill>

        {/* 最右边：移动版切换（词汇表 / 语法）+ 字符转换开关 + 联系方式入口 */}
        <div className={styles.actions}>
          {hasMobileView && (
            <button
              type="button"
              className={styles.modeSwitch}
              onClick={toggleViewMode}
              aria-label="切换到移动版页面"
            >
              <RiArrowLeftRightFill
                size={16}
                className={styles.modeSwitchIcon}
                aria-hidden="true"
              />
              <span>桌面版</span>
            </button>
          )}

          {hasLanguageSwitch && (
            <LanguageSwitch
              ariaLabel={t[ScriptorKey.Aria_LanguageSwitch]}
              tone="dark"
            />
          )}

          {/*
           * Nortu 文本突出化：开着把 Nortu 语块包进胶囊，关掉直接摊成正文。
           * 位置紧挨字符转换左边，与它同一套描边胶囊外观。
           */}
          <button
            type="button"
            className={styles.capsuleButton}
            aria-pressed={nortuCapsule}
            onClick={toggleNortuCapsule}
            aria-label="突出化：Nortu 文本包在胶囊里（关闭则直接显示为正文）"
          >
            <span className={styles.capsuleGlyph}>突出化</span>
          </button>

          {/*
           * 字符转换：按钮上直接写「ij → ıʒ」，一眼看出按下去会换什么。
           * 开关是全局的，存 localStorage，按一下裸 Tab 也能切；
           * 目前只有词汇表的搜索框接这条线。
           */}
          <button
            type="button"
            className={styles.convertButton}
            aria-pressed={nortuZogi}
            onClick={toggleNortuZogi}
            aria-label="字符转换：ij 转为 ıʒ（影响词汇表搜索），也可按 Tab 切换"
          >
            <span className={styles.convertGlyph}>ij</span>
            <RiArrowRightLine
              size={14}
              className={styles.convertArrow}
              aria-hidden="true"
            />
            <span className={styles.convertGlyph}>ıʒ</span>
          </button>

          <button
            type="button"
            className={styles.contactButton}
            onClick={() => setContactOpen(true)}
            aria-label="联系方式"
          >
            <RiShareLine size={18} />
          </button>
        </div>
      </header>

      <ContactDialog open={contactOpen} onClose={closeContact} />
      <LogoDialog open={logoOpen} onClose={closeLogo} />
    </>
  );
};

export default SiteHeader;
