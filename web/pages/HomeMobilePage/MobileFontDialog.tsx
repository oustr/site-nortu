import { useEffect, useId } from "react";
import { RiCloseLine, RiDownloadLine } from "@remixicon/react";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import { fontDownloads } from "../../data/homeLinks.ts";
import { LANG_TO_HOME_PAGE_TEXT_MAP, HomeKey } from "../../i18n/home.ts";
import { useLanguage } from "../../language.ts";
import styles from "./MobileFontDialog.module.scss";

interface MobileFontDialogProps {
  onClose: () => void;
}

/**
 * 移动版字体下载弹窗：遮罩与面板都挂在手机屏 `.shell` 内，所有长度走单位长度。
 * 列 TTF 与 WOFF2 两种格式，点哪行就存盘哪份；标题与说明按当前界面语言显示。
 * 关闭方式只有右上角 ✕。
 */
const MobileFontDialog = ({ onClose }: MobileFontDialogProps) => {
  const t = LANG_TO_HOME_PAGE_TEXT_MAP[useLanguage()];
  const titleId = useId();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <div className={styles.scrim}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.card}
      >
        <header className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {t[HomeKey.FontDialogTitle]}
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label={t[HomeKey.Aria_Close]}
          >
            <RiCloseLine className={styles.iconClose} />
          </button>
        </header>
        <p className={styles.subtitle}>Nozu Sans for Nortu 1.001</p>

        <ScrollArea className={styles.body}>
          <div className={styles.list}>
            {fontDownloads.map((font) => (
              <a
                key={font.format}
                href={font.href}
                download={font.filename}
                className={styles.option}
              >
                <span className={styles.optionText}>
                  <span className={styles.optionTitle}>{font.format}</span>
                  <span className={styles.optionDesc}>{t[font.description]}</span>
                </span>
                <RiDownloadLine
                  className={styles.icon}
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default MobileFontDialog;
