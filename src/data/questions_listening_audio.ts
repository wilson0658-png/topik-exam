// 聽力題音檔設定
// 音源：KSS Dataset © Kyubyong Park (2018)，CC BY-NC-SA 4.0
//   https://huggingface.co/datasets/Bingsu/KSS_Dataset
//   真人專業配音員朗讀；限非商業使用（本網頁不可放廣告或收費），需註明出處。
// 音檔由 scripts/fetch-listening-audio.mjs 依 kssRow 下載到 public/audio/listening/。
// 題目、選項與解析為原創，未取自任何歷屆 TOPIK 試題。
import { ListeningAudio } from '../types/topik';

export const KSS_CREDIT =
  'KSS Dataset © Kyubyong Park (2018), CC BY-NC-SA 4.0';

export const audio = (
  name: string,
  kssRow: number | number[],
  transcript: string
): ListeningAudio => {
  const rows = Array.isArray(kssRow) ? kssRow : [kssRow];
  return {
    src:
      rows.length === 1
        ? [`audio/listening/${name}.wav`]
        : rows.map((_, i) => `audio/listening/${name}-${i + 1}.wav`),
    transcript,
    kssRow: rows,
    credit: KSS_CREDIT,
    sourceUrl: 'https://huggingface.co/datasets/Bingsu/KSS_Dataset',
  };
};

// Zeroth-Korean（OpenSLR SLR40），Lucas Jo、Wonkyum Lee，CC BY 4.0
//   https://www.openslr.org/40 ，新聞與說明文朗讀，多位真人錄音。
// 音檔由 .github/workflows/zeroth-test-transcripts.yml 依 scripts/zeroth-clips.txt 提交。
export const ZEROTH_CREDIT =
  'Zeroth-Korean (OpenSLR SLR40) © Lucas Jo, Wonkyum Lee, CC BY 4.0';

export const zerothAudio = (
  name: string,
  uttId: string,
  transcript: string
): ListeningAudio => ({
  src: [`audio/listening/${name}.flac`],
  transcript,
  kssRow: [],
  sourceIds: [uttId],
  credit: ZEROTH_CREDIT,
  sourceUrl: 'https://www.openslr.org/40',
});
