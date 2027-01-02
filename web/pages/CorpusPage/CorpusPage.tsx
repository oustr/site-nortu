/**
 * 文库页：目前先为空，只挂全站页头（文库在导航里能选中）与纸色底。
 * 后续要放内容时往 `<main>` 里加即可。
 */
import DotBackground from "../../components/DotBackground/DotBackground.tsx";
import SiteHeader from "../../components/SiteHeader/SiteHeader.tsx";
import styles from "./CorpusPage.module.scss";

const CorpusPage = () => (
  <div className={styles.page}>
    <DotBackground />
    <SiteHeader />
    <main className={styles.body} aria-label="文库" />
  </div>
);

export default CorpusPage;
