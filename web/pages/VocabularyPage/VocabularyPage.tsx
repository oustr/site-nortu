import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import SiteHeader from "../../components/SiteHeader/SiteHeader.tsx";
import styles from "./VocabularyPage.module.scss";

/**
 * 词汇表页：目前只是个占位。
 * 页头是全站共用的 `SiteHeader`，下面整块留空——词汇内容与侧边栏后面再补。
 */
const VocabularyPage = () => (
  <div className={styles.page}>
    <DotBackground />
    <SiteHeader />
    <div className={styles.body} />
  </div>
);

export default VocabularyPage;
