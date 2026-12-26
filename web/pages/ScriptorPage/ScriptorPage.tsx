/**
 * 打字机页（/scriptor）：把自由语原文分三步语块化。
 *
 * 目前只做三步输入框（原始纯文本 → 分词配置 → 语块化内容），
 * 不接稿纸编辑、语块系与导出；词表与语法页共用同一份已发布词表。
 */
import { useEffect } from "react";
import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import ScrollArea from "../../components/ScrollArea/ScrollArea.tsx";
import SiteHeader from "../../components/SiteHeader/SiteHeader.tsx";
import { loadVocabulary } from "../../data/vocabulary.ts";
import ScriptorEditor from "./ScriptorEditor.tsx";
import styles from "./ScriptorPage.module.scss";

const ScriptorPage = () => {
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
              <h2 className={styles.sheetTitle}>自由语打字机</h2>
              <p className={styles.sheetNote}>
                原始纯文本 → 分词配置 → 语块化内容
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
