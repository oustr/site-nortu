import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  RiArrowLeftRightFill,
  RiArrowRightLine,
  RiMenuLine,
  RiShareLine,
} from "@remixicon/react";
import NortuLogo from "../NortuLogo/NortuLogo.tsx";
import { toggleNortuZogi, useNortuZogi } from "../NortuZogi/nortuZogi.ts";
import { toggleNortuCapsule, useNortuCapsule } from "../../nortuCapsule.ts";
import LanguageSwitch from "../LanguageSwitch/LanguageSwitch.tsx";
import {
  LANG_TO_SCRIPTOR_PAGE_TEXT_MAP,
  ScriptorKey,
} from "../../i18n/scriptor.ts";
import { useLanguage } from "../../language.ts";
import { toggleViewMode } from "../../viewMode.ts";
import MobileContactDialog from "../../pages/HomeMobilePage/MobileContactDialog.tsx";
import MobileLogoDialog from "../../pages/HomeMobilePage/MobileLogoDialog.tsx";
import styles from "./MobileHeader.module.scss";

/**
 * 移动端页头：品牌 logo + 站内导航 + 菜单按钮，菜单下拉浮窗里是
 * 移动版 / 字符转换 / 联系方式。导航选中态由当前路径自己算。
 * 各移动端页面把后续的页头行（标题行 / 版本与搜索等控件）作为 children 传进来。
 */
const NAV_ITEMS = [
  { label: "首页", to: "/" },
  { label: "词汇表", to: "/vocabulary" },
  { label: "语法", to: "/grammar" },
  { label: "打字机", to: "/scriptor" },
  /* 文库：后续再加，先隐藏 */
  // { label: "文库", to: "/corpus" },
];

type MobileHeaderProps = {
  /** 顶栏第一行下面、仍在页头底色里的内容 */
  children?: ReactNode;
  /** 字符转换按钮的无障碍说明：词汇表页可补一句影响范围 */
  convertAriaLabel?: string;
};

const MobileHeader = ({
  children,
  convertAriaLabel = "字符转换：ij 转为 ıʒ，也可按 Tab 切换",
}: MobileHeaderProps) => {
  const { pathname } = useLocation();
  const t = LANG_TO_SCRIPTOR_PAGE_TEXT_MAP[useLanguage()];
  /** 打字机页有中英文两套文案：语言切换放在下拉菜单的版本切换钮右边 */
  const hasLanguageSwitch = pathname.startsWith("/scriptor");
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [logoOpen, setLogoOpen] = useState(false);

  const nortuZogi = useNortuZogi();
  const nortuCapsule = useNortuCapsule();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const closeContact = useCallback(() => setContactOpen(false), []);
  const closeLogo = useCallback(() => setLogoOpen(false), []);

  /* 点菜单外任意位置收起下拉浮窗（不挡页面滚动，也不做整层蒙板） */
  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        menuRef.current?.contains(target) ||
        menuButtonRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [menuOpen]);

  return (
    <>
      <header className={styles.header}>
        {/* 第一行：品牌 logo + 站内导航 + 菜单按钮 */}
        <div className={styles.bar}>
          <button
            type="button"
            className={styles.brand}
            onClick={() => setLogoOpen(true)}
            aria-label="查看自由语 logo"
          >
            <NortuLogo className={styles.brandLogo} />
          </button>

          <nav className={styles.nav} aria-label="站内导航">
            {NAV_ITEMS.map((item) => {
              const active =
                item.to === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`${styles.navLink} ${
                    active ? styles.navLinkActive : ""
                  }`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            ref={menuButtonRef}
            type="button"
            className={styles.menuButton}
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "关闭菜单" : "打开菜单"}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <RiMenuLine className={styles.menuIcon} />
          </button>
        </div>

        {/* 下拉浮窗：与桌面页头同一行——移动版 / 字符转换 / 联系方式 */}
        {menuOpen && (
          <div
            ref={menuRef}
            className={styles.menu}
            role="menu"
            aria-label="页面菜单"
          >
            <button
              type="button"
              role="menuitem"
              className={styles.menuModeButton}
              onClick={() => {
                toggleViewMode();
                setMenuOpen(false);
              }}
            >
              <RiArrowLeftRightFill
                className={styles.menuIconSmall}
                aria-hidden="true"
              />
              <span>移动版</span>
            </button>

            {hasLanguageSwitch && (
              <LanguageSwitch
                ariaLabel={t[ScriptorKey.Aria_LanguageSwitch]}
                tone="dark"
              />
            )}

            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={nortuCapsule}
              aria-pressed={nortuCapsule}
              aria-label="突出化：Nortu 文本包在胶囊里（关闭则直接显示为正文）"
              className={styles.menuCapsuleButton}
              onClick={toggleNortuCapsule}
            >
              <span className={styles.capsuleGlyph}>突出化</span>
            </button>

            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={nortuZogi}
              aria-pressed={nortuZogi}
              aria-label={convertAriaLabel}
              className={styles.menuConvertButton}
              onClick={toggleNortuZogi}
            >
              <span className={styles.convertGlyph}>ij</span>
              <RiArrowRightLine
                className={styles.convertArrow}
                aria-hidden="true"
              />
              <span className={styles.convertGlyph}>ıʒ</span>
            </button>

            <button
              type="button"
              role="menuitem"
              aria-label="联系方式"
              className={styles.menuContactButton}
              onClick={() => {
                setMenuOpen(false);
                setContactOpen(true);
              }}
            >
              <RiShareLine aria-hidden="true" />
            </button>
          </div>
        )}

        {children}
      </header>

      {contactOpen && <MobileContactDialog onClose={closeContact} />}
      {logoOpen && <MobileLogoDialog onClose={closeLogo} />}
    </>
  );
};

export default MobileHeader;
