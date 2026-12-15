/**
 * 「符号表」弹窗：列出自由语当前支持的标点符号及其负 id。
 *
 * 版式：四列小方块，方块上方是整块圆角虚线框
 * （可含左 / 右空隙格与虚线竖分隔），下方是负数 id。
 * 数据取 `web/data/symbols.ts` 的 `SEP_ID_LIST`，不在这里另抄一份。
 *
 * 关闭方式只有右上角的 ×：点遮罩、按 Esc 都不关；
 * 打开时锁住页面滚动。
 */
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { RiCloseLine } from "@remixicon/react";
import {
  SEP_ID_LIST,
  symbolHasSpaceLeft,
  symbolHasSpaceRight,
} from "../../data/symbols.ts";
import styles from "./VocabularySymbolDialog.module.scss";

interface VocabularySymbolDialogProps {
  open: boolean;
  onClose: () => void;
}

const VocabularySymbolDialog = ({
  open,
  onClose,
}: VocabularySymbolDialogProps) => {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    /* 遮罩不挂关闭事件：只有 ✕ 能关，点空白处不做任何事 */
    <div className={styles.overlay}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vocabulary-symbol-dialog-title"
      >
        <header className={styles.header}>
          <h2 id="vocabulary-symbol-dialog-title" className={styles.title}>
            符号表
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

        <p className={styles.subtitle}>注：符号相邻时紧贴不留空</p>

        {/* 一块一个符号：四列摆开，上方虚线框含左右空隙格，下方是负数 id */}
        <div className={styles.grid}>
          {SEP_ID_LIST.map(({ id, text, space }) => (
            <div key={id} className={styles.tile}>
              <span className={styles.slots}>
                {symbolHasSpaceLeft(space) ? (
                  <span
                    className={`${styles.cell} ${styles.space}`}
                    aria-hidden="true"
                  />
                ) : null}
                <span className={`${styles.cell} ${styles.glyph}`}>{text}</span>
                {symbolHasSpaceRight(space) ? (
                  <span
                    className={`${styles.cell} ${styles.space}`}
                    aria-hidden="true"
                  />
                ) : null}
              </span>
              <span className={styles.id}>#{id}</span>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default VocabularySymbolDialog;
