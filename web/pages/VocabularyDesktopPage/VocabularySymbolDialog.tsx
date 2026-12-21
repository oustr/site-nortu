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
import Dialog from "../../components/Dialog/Dialog.tsx";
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
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="符号表"
      subtitle="注：符号相邻时紧贴不留空"
      maxWidth={340}
    >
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
    </Dialog>
  );
};

export default VocabularySymbolDialog;
