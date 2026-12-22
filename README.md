<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/af218eac-1fa5-47f9-9b1a-cd3fe109e19a

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## 聽力題（真人音檔）

題型範圍選「聽力（真人音檔）」即可練習，共 28 題原創題（TOPIK I 12 題、TOPIK II 3–5級 16 題），未使用歷屆 TOPIK 試題。

**第一次使用要先下載音檔**（需要 Node 18 以上）：

```
node scripts/fetch-listening-audio.mjs
```

腳本會依題目裡的 KSS 列號，從 Hugging Face 下載音檔到 `public/audio/listening/`，並比對逐字稿，不符的會跳過。下載後執行 `git add public/audio` 並提交，部署出去的網頁才有聲音。

### 音源與授權

- 音檔：[KSS Dataset](https://huggingface.co/datasets/Bingsu/KSS_Dataset) © Kyubyong Park (2018)，[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。專業配音員朗讀，音檔未經修改。
- 限非商業使用：這個網頁若使用這些音檔，就不能放廣告或收費。
