/**
 * 移动版符号表弹窗：内容与桌面版一致（四列小方块、虚线空隙框、负 id），
 * 版式收进手机屏内，所有长度走单位长度；关闭方式只有右上角 ×。
 */
import {
  SEP_ID_LIST,
  symbolHasSpaceLeft,
  symbolHasSpaceRight,
} from "../../data/symbols.ts";
import VocabularyMobileDialog from "./VocabularyMobileDialog.tsx";
import styles from "./VocabularyMobileSymbolDialog.module.scss";

interface VocabularyMobileSymbolDialogProps {
  onClose: () => void;
}

const VocabularyMobileSymbolDialog = ({
  onClose,
}: VocabularyMobileSymbolDialogProps) => {
  return (
    <VocabularyMobileDialog
      onClose={onClose}
      title="符号表"
      subtitle="注：符号相邻时紧贴不留空"
    >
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
    </VocabularyMobileDialog>
  );
};

export default VocabularyMobileSymbolDialog;
