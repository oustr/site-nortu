import { RiDownloadLine } from "@remixicon/react";
import Dialog from "../Dialog/Dialog.tsx";
import { fontDownloads } from "../../data/homeLinks.ts";
import { LANG_TO_HOME_PAGE_TEXT_MAP, HomeKey } from "../../i18n/home.ts";
import { useLanguage } from "../../language.ts";
import styles from "./FontDialog.module.scss";

interface FontDialogProps {
  open: boolean;
  onClose: () => void;
}

/*
 * 字体下载弹窗：首页字体卡（下载图标）点开后弹出，
 * 里面列 TTF 与 WOFF2 两种格式，各占一行浅灰下载卡，点哪行就存盘哪份。
 * 标题与说明按当前界面语言显示。
 * 关闭方式只有右上角的 ×：点遮罩、按 Esc 都不关。
 */
const FontDialog = ({ open, onClose }: FontDialogProps) => {
  const t = LANG_TO_HOME_PAGE_TEXT_MAP[useLanguage()];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t[HomeKey.FontDialogTitle]}
      subtitle="Nozu Sans for Nortu 1.002"
      maxWidth={380}
    >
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
            <RiDownloadLine size={20} className={styles.icon} aria-hidden="true" />
          </a>
        ))}
      </div>
    </Dialog>
  );
};

export default FontDialog;
