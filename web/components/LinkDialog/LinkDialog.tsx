import { Fragment } from "react";
import { RiArrowRightLine, RiDownloadLine } from "@remixicon/react";
import Dialog from "../Dialog/Dialog.tsx";
import styles from "./LinkDialog.module.scss";

/** 弹窗里的一条跳转条：文案 + 地址 */
export interface LinkDialogItem {
  title: string;
  href: string;
  /**
   * 有值表示这是本地文件下载：`href` 是打包后的资源地址，
   * `download` 是存盘时用的文件名，跳转条改用下载图标、不在新标签页打开。
   */
  download?: string;
  /**
   * 嵌在这一条里的附加下载按钮（如 PDF）：整条仍走 `href` 跳转，
   * 附加按钮单独下载，不占单独一行。
   */
  extra?: LinkDialogItem;
}

/** 合并卡的弹窗内容 */
export interface LinkDialogContent {
  title: string;
  /** 说明文字，缺省时这一行不渲染 */
  note?: string;
  items: LinkDialogItem[];
}

interface LinkDialogProps {
  /** 为 null 表示弹窗关闭 */
  content: LinkDialogContent | null;
  onClose: () => void;
}

/*
 * 合并卡弹窗：首页上同一类资源合并成一张卡，点开后在弹窗里逐条跳转 / 下载。
 * 壳与联系方式弹窗一致：挂在 body 上（portal），打开时锁页面滚动。
 * 关闭方式只有右上角的 ×：点遮罩、按 Esc 都不关。
 */
const LinkDialog = ({ content, onClose }: LinkDialogProps) => {
  if (!content) return null;

  return (
    <Dialog
      open
      onClose={onClose}
      title={content.title}
      subtitle={content.note}
      maxWidth={400}
    >
      <div
        className={`${styles.list} ${content.note ? styles.listWithNote : ""}`.trim()}
      >
        {content.items.map((item) => {
          const isDownload = Boolean(item.download);
          const mainLink = (
            <a
              className={item.extra ? styles.itemMain : styles.item}
              href={item.href}
              /* 下载条：就地存盘（文件名取 download 的值），不新开标签页 */
              download={item.download}
              target={isDownload ? undefined : "_blank"}
              rel={isDownload ? undefined : "noreferrer"}
            >
              <span className={styles.itemTitle}>{item.title}</span>
              {isDownload ? (
                <RiDownloadLine size={18} className={styles.itemIcon} />
              ) : (
                <RiArrowRightLine size={18} className={styles.itemIcon} />
              )}
            </a>
          );

          if (!item.extra) {
            return <Fragment key={item.href}>{mainLink}</Fragment>;
          }

          const extra = item.extra;

          return (
            <div key={item.href} className={styles.itemGroup}>
              {mainLink}
              <a
                className={styles.extraLink}
                href={extra.href}
                download={extra.download}
              >
                <span>{extra.title}</span>
                <RiDownloadLine size={16} />
              </a>
            </div>
          );
        })}
      </div>
    </Dialog>
  );
};

export default LinkDialog;
