import { useCallback, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { RiArrowRightLine, RiShareLine } from "@remixicon/react";
import ContactDialog from "../ContactDialog/ContactDialog.tsx";
import HoverFill from "../HoverFill/HoverFill.tsx";
import NortuLogo from "../NortuLogo/NortuLogo.tsx";
import { toggleNortuZogi, useNortuZogi } from "../NortuZogi/nortuZogi.ts";
import styles from "./SiteHeader.module.scss";

/**
 * 全站页头：左边品牌（点回首页），紧跟着站内导航，最右边是联系方式。
 * 每个子页面都挂同一个组件，导航项与选中态由当前路径自己算，页面不用再传参。
 */
const NAV_ITEMS = [
  /* `/` 要全等匹配，否则任何路径都会被它命中 */
  { label: "首页", to: "/" },
  { label: "词汇表", to: "/vocabulary" },
  { label: "语法", to: "/grammar" },
];

const SiteHeader = () => {
  /** 当前路径：导航靠它判断选中哪一项 */
  const { pathname } = useLocation();
  /** 联系方式弹窗：页头里的按钮点开，弹窗本身挂在 body 上 */
  const [contactOpen, setContactOpen] = useState(false);
  const closeContact = useCallback(() => setContactOpen(false), []);
  /** 字符转换开关：状态是全局的，词汇表搜索框按它换字 */
  const nortuZogi = useNortuZogi();

  /** 导航里当前页那一项的序号：交给 HoverFill 把选中底滑过去 */
  const navActiveIndex = NAV_ITEMS.findIndex((item) =>
    item.to === "/" ? pathname === "/" : pathname.startsWith(item.to)
  );

  return (
    <>
      <header className={styles.header}>
        {/* 品牌：点回首页，logo 与「Nortu」垂直居中 */}
        <h1 className={styles.brandHeading}>
          <Link to="/" className={styles.brand} aria-label="Nortu 自由语首页">
            <NortuLogo className={styles.brandLogo} />
            <span className={styles.brandName}>Nortu</span>
          </Link>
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

        {/* 最右边：字符转换开关 + 联系方式入口 */}
        <div className={styles.actions}>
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
    </>
  );
};

export default SiteHeader;
