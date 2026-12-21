/**
 * 移动版词汇表专用弹窗外壳：遮罩压在手机屏 `.shell` 内，
 * 标题 / 副标题固定，只有内容区在卡内滚动；关闭方式只有右上角 ×。
 */
import { useEffect, useId } from "react";
import type { ReactNode } from "react";
import { RiCloseLine } from "@remixicon/react";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import styles from "./VocabularyMobileDialog.module.scss";

interface VocabularyMobileDialogProps {
  onClose: () => void;
  title: ReactNode;
  /** 标题下的浅灰说明，缺省时不渲染 */
  subtitle?: ReactNode;
  children: ReactNode;
}

const VocabularyMobileDialog = ({
  onClose,
  title,
  subtitle,
  children,
}: VocabularyMobileDialogProps) => {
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
            {title}
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label="关闭"
          >
            <RiCloseLine className={styles.iconClose} />
          </button>
        </header>

        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}

        <ScrollArea className={styles.body}>
          <div className={styles.bodyInner}>{children}</div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default VocabularyMobileDialog;
