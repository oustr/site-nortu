/**
 * 移动端打字机页：与桌面版同一套三步交互（原始文本 → 分词配置 → 语块化内容），
 * 排成手机屏的一列：顶栏走移动端页头（菜单里有语言切换），下面一张白卡。
 */
import { useEffect, useRef } from "react";
import { RiArrowRightLine } from "@remixicon/react";
import BackToTop from "../../components/BackToTop/BackToTop.tsx";
import MobileHeader from "../../components/MobileHeader/MobileHeader.tsx";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import type { ScrollAreaRef } from "../../components/ScrollArea/ScrollArea.tsx";
import ScrollTopShadow from "../../components/ScrollTopShadow/ScrollTopShadow.tsx";
import { loadVocabulary } from "../../data/vocabulary.ts";
import {
  LANG_TO_SCRIPTOR_PAGE_TEXT_MAP,
  ScriptorKey,
} from "../../i18n/scriptor.ts";
import { useLanguage } from "../../language.ts";
import ScriptorEditor from "../ScriptorPage/ScriptorEditor.tsx";
import styles from "./ScriptorMobilePage.module.scss";

const ScriptorMobilePage = () => {
  const t = LANG_TO_SCRIPTOR_PAGE_TEXT_MAP[useLanguage()];
  const paperRef = useRef<ScrollAreaRef | null>(null);

  /** 词表与页面一起预热：拉到之后第一步才可输入 */
  useEffect(() => {
    void loadVocabulary();
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <MobileHeader />

        <div className={styles.stage}>
          <ScrollArea ref={paperRef} className={styles.paper}>
            <div className={styles.paperTrack}>
              <main className={styles.sheet}>
                <header className={styles.sheetHead}>
                  <h2 className={styles.sheetTitle}>
                    {t[ScriptorKey.PageTitle]}
                  </h2>
                  <p className={styles.sheetNote}>
                    <span>{t[ScriptorKey.PageNoteRaw]}</span>
                    <RiArrowRightLine
                      className={styles.sheetNoteArrow}
                      aria-hidden="true"
                    />
                    <span>{t[ScriptorKey.PageNoteTokens]}</span>
                    <RiArrowRightLine
                      className={styles.sheetNoteArrow}
                      aria-hidden="true"
                    />
                    <span>{t[ScriptorKey.PageNoteRendered]}</span>
                  </p>
                </header>

                <ScriptorEditor mobile />
              </main>
            </div>
          </ScrollArea>

          <ScrollTopShadow scrollRef={paperRef} className={styles.paperShadow} />
          <BackToTop scrollRef={paperRef} className={styles.backToTop} />
        </div>
      </div>
    </div>
  );
};

export default ScriptorMobilePage;
