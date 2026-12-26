/**
 * 详情富文本的交互展示版：语块交给语法页的 `RenderChip` 摊开，
 * 词那一格可 hover / 点按出词条卡。词表跟着当前看的那一版走。
 */
import { RenderChip } from "../../pages/GrammarDesktopPage/GrammarRender";
import DetailText, { type DetailTextProps } from "./DetailText";

type DetailRichTextProps = Omit<DetailTextProps, "renderNortu">;

const DetailRichText = (props: DetailRichTextProps) => (
  <DetailText
    {...props}
    renderNortu={(tokens) => (
      <RenderChip tokens={tokens} vocabulary={props.vocabulary} />
    )}
  />
);

export default DetailRichText;
