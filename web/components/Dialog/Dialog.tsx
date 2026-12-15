/**
 * 全站通用弹窗外壳：遮罩、portal 到 body、锁页面滚动、白卡、标题行、关闭按钮、副标题。
 * 只有右上角的 × 能关：点遮罩、按 Esc 都不关。
 *
 * 版式固定：标题行（与副标题）不动，只有下面的内容区在卡内滚动。
 */
import { useEffect, useId } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { RiCloseLine } from "@remixicon/react";
import ScrollArea from "../ScrollArea/ScrollArea.tsx";
import styles from "./Dialog.module.scss";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** 标题下的浅灰说明，缺省时不渲染 */
  subtitle?: ReactNode;
  /** 卡片最大宽度（px） */
  maxWidth?: number;
  children: ReactNode;
}

const Dialog = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 400,
  children,
}: DialogProps) => {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  const header = (
    <header className={styles.header}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <button
        type="button"
        className={styles.close}
        onClick={onClose}
        aria-label="关闭"
      >
        <RiCloseLine size={20} />
      </button>
    </header>
  );

  const subtitleNode = subtitle ? (
    <p className={styles.subtitle}>{subtitle}</p>
  ) : null;

  const dialogProps = {
    role: "dialog",
    "aria-modal": true,
    "aria-labelledby": titleId,
  } as const;

  return createPortal(
    <div className={styles.overlay}>
      <div
        {...dialogProps}
        className={styles.dialog}
        style={{ maxWidth }}
      >
        {header}
        {subtitleNode}
        <ScrollArea className={styles.body}>
          <div className={styles.bodyInner}>{children}</div>
        </ScrollArea>
      </div>
    </div>,
    document.body,
  );
};

export default Dialog;
