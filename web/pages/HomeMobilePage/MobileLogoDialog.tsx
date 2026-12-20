import { useEffect, useId } from "react";
import { RiCloseLine } from "@remixicon/react";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import styles from "./MobileLogoDialog.module.scss";

/* 与桌面版 LogoDialog 同一张测量图：标记本体 26 × 21 */
const MARK_LEFT = 10;
const MARK_TOP = 6.5;
const MARK_WIDTH = 26;
const MARK_HEIGHT = 21;
const MARK_RIGHT = MARK_LEFT + MARK_WIDTH;
const MARK_BOTTOM = MARK_TOP + MARK_HEIGHT;

const DIM_TOP_Y = 4.4;
const DIM_TOP_LABEL_Y = 3.2;
const DIM_LEFT_X = 8.4;
const DIM_LEFT_LABEL_X = 6.7;
const DIM_LEFT_LABEL_Y = 17.7;
const TICK = 0.6;

const widthSegments = [
  { from: MARK_LEFT, to: MARK_LEFT + 6, label: "6" },
  { from: MARK_LEFT + 6, to: MARK_LEFT + 12, label: "6" },
  { from: MARK_LEFT + 12, to: MARK_RIGHT, label: "14" },
];

interface MobileLogoDialogProps {
  onClose: () => void;
}

/**
 * 移动版 logo 弹窗：遮罩与面板都挂在手机屏 `.shell` 内，所有长度走单位长度。
 * 关闭方式只有右上角 ✕。
 */
const MobileLogoDialog = ({ onClose }: MobileLogoDialogProps) => {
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
            自由语logo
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

        <ScrollArea className={styles.body}>
          <div className={styles.figure}>
            <svg
            className={styles.diagram}
            viewBox="1.6 0.4 40 28.4"
            role="img"
            aria-label="自由语 logo 比例：宽 26、高 21，顶边分段 6 / 6 / 14"
          >
            <g fill="currentColor">
              <path d="M10 6.5h6l8 21H10Z" />
              <path d="M22 6.5h14v21h-6Z" />
            </g>

            <g className={styles.dims}>
              <line x1={MARK_LEFT} y1={DIM_TOP_Y} x2={MARK_RIGHT} y2={DIM_TOP_Y} />
              {widthSegments.map((segment) => (
                <g key={segment.label + segment.from}>
                  <line
                    x1={segment.from}
                    y1={DIM_TOP_Y - TICK}
                    x2={segment.from}
                    y2={DIM_TOP_Y + TICK}
                  />
                  <text
                    className={styles.dimText}
                    x={(segment.from + segment.to) / 2}
                    y={DIM_TOP_LABEL_Y}
                    textAnchor="middle"
                  >
                    {segment.label}
                  </text>
                </g>
              ))}
              <line
                x1={MARK_RIGHT}
                y1={DIM_TOP_Y - TICK}
                x2={MARK_RIGHT}
                y2={DIM_TOP_Y + TICK}
              />

              <line
                x1={DIM_LEFT_X}
                y1={MARK_TOP}
                x2={DIM_LEFT_X}
                y2={MARK_BOTTOM}
              />
              <line
                x1={DIM_LEFT_X - TICK}
                y1={MARK_TOP}
                x2={DIM_LEFT_X + TICK}
                y2={MARK_TOP}
              />
              <line
                x1={DIM_LEFT_X - TICK}
                y1={MARK_BOTTOM}
                x2={DIM_LEFT_X + TICK}
                y2={MARK_BOTTOM}
              />
              <text
                className={styles.dimText}
                x={DIM_LEFT_LABEL_X}
                y={DIM_LEFT_LABEL_Y}
                textAnchor="end"
              >
                21
              </text>
            </g>
            </svg>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default MobileLogoDialog;
