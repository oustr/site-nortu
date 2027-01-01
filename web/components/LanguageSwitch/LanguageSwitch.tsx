import { Lang, setLanguage, useLanguage } from "../../language.ts";
import styles from "./LanguageSwitch.module.scss";

const OPTIONS = [
  { value: Lang.Zh, label: "中" },
  { value: Lang.En, label: "En" },
] as const;

interface LanguageSwitchProps {
  /** 整组的无障碍名称（由使用页面按当前语言传入） */
  ariaLabel: string;
  /** 底色深浅：浅底用默认，深色页头 / 下拉菜单用 dark */
  tone?: "light" | "dark";
}

/**
 * 语言切换胶囊：中 / En 两段，活动底是同一块滑块，点击后左右丝滑滑过去。
 * 状态是全局的（见 `language.ts`），桌面版与移动版首页共用这一个组件。
 */
const LanguageSwitch = ({
  ariaLabel,
  tone = "light",
}: LanguageSwitchProps) => {
  const language = useLanguage();
  const dark = tone === "dark";

  return (
    <div
      className={`${styles.switch} ${dark ? styles.switchDark : ""}`.trim()}
      role="group"
      aria-label={ariaLabel}
    >
      <span
        className={`${styles.thumb} ${
          language === Lang.En ? styles.thumbRight : ""
        }`.trim()}
        aria-hidden="true"
      />
      {OPTIONS.map((option) => {
        const active = option.value === language;
        return (
          <button
            key={option.value}
            type="button"
            className={`${styles.option} ${
              active ? styles.optionActive : ""
            }`.trim()}
            onClick={() => setLanguage(option.value)}
            aria-pressed={active}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

export default LanguageSwitch;
