/**
 * 打字机页（/scriptor）：把自由语原文分三步语块化。
 *
 * 目前只做三步输入框（原始纯文本 → 分词配置 → 语块化内容），
 * 不接稿纸编辑、语块系与导出；词表与语法页共用同一份已发布词表。
 * 文案按当前界面语言取，语言切换在页头版本切换钮右边；移动版见 `ScriptorMobilePage`。
 */
import { useEffect } from "react";
import { RiArrowRightLine } from "@remixicon/react";
import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import SiteHeader from "../../components/SiteHeader/SiteHeader.tsx";
import { loadVocabulary } from "../../data/vocabulary.ts";
import {
  LANG_TO_SCRIPTOR_PAGE_TEXT_MAP,
  ScriptorKey,
} from "../../i18n/scriptor.ts";
import { useLanguage } from "../../language.ts";
import ScriptorEditor from "./ScriptorEditor.tsx";
import styles from "./ScriptorPage.module.scss";

const ScriptorPage = () => {
  const t = LANG_TO_SCRIPTOR_PAGE_TEXT_MAP[useLanguage()];

  /** 词表与页面一起预热：拉到之后第一步才可输入 */
  useEffect(() => {
    void loadVocabulary();
  }, []);

  return (
    <div className={styles.page}>
      <DotBackground />

      <SiteHeader />

      <ScrollArea className={styles.body}>
        <div className={styles.track}>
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

            <ScriptorEditor />
          </main>
        </div>
      </ScrollArea>
    </div>
  );
};

export default ScriptorPage;
