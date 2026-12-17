# 每日英文

Cervan 的手機每日英文練習。介面是繁體中文，學習內容是英式英語。沒有登入。進度、設定和錄音只存在她的手機（IndexedDB），沒有伺服器資料庫。

一天大約 25 分鐘：

1. 複習今天到期的卡片。忘了：明天再出現，並放進錯題本。有點難：3 天後。記得：一週後，之後每次「記得」間隔加倍，最長 56 天。
2. 學一項新內容。順序是發音 → 單字 → 文法，每完成一個學習日才前進。缺席不會跳過。
3. 用今天的內容說或寫三句關於自己的話。
4. 完成後休息。同一天不會再給新內容。

## 開發

```bash
npm install
npm test
npm run dev
npm run build
npm start
```

`npm start` 會提供 `dist/`。需要先 `npm run build`。本地網址是網站根目錄。GitHub Pages 用 `npm run build:pages`，網址在 `/English-learning/` 底下，並把 `index.html` 複製成 `404.html`，讓沒有對到檔案的路徑也能打開這個單頁。頁面之間用網址裡的 `#`。

## 怎麼加內容

內容都在 `content/`，是 JSON，可以直接改。改完跑 `npm test`，它會檢查每題都有正解、例句有包含該單字、以及 44 個音都有影片。

請寫自己的例句和解析。不要把 *English Vocabulary in Use Elementary* 或《劍橋活用英語文法：初級》的原文貼進來。

### 單字 `content/vocabulary.json`

一個 `units` 項目是一天的課，放 3 到 5 個字。字加在 `words` 陣列的後面，`unitId` 對到單元。

```json
{
  "id": "morning-tea",
  "title": "早晨的茶",
  "source": "自己的筆記"
}
```

```json
{
  "id": "kettle",
  "unitId": "morning-tea",
  "word": "kettle",
  "ipa": "/ˈketl/",
  "posZh": "名詞",
  "meaning": "水壺",
  "example": "I boil the kettle in the morning.",
  "exampleZh": "我早上燒水。"
}
```

`example` 要包含 `word` 本身（片語就包含整段）。用英式拼法，例如 flat、film、at the weekend。

App 會依陣列順序，找下一個還沒學的單元。小測驗是自動產生的三題：看意思、選單字、填空。

### 文法 `content/grammar.json`

在 `points` 後面加一點。先給三個例句，再寫中文規則，然後三題。`answerIndex` 從 0 開始。`contentId` 跟這一點的 `id` 相同，錯題本才會歸在同一點。

```json
{
  "id": "some-any",
  "level": "A2",
  "title": "some / any",
  "titleZh": "some 和 any",
  "examples": [
    { "en": "I have some tea.", "zh": "我有一些茶。" }
  ],
  "ruleZh": "肯定句常用 some。疑問和否定常用 any。",
  "shortRuleZh": "肯定用 some，疑問和否定用 any。",
  "reviewPrompt": "Have you got ___ milk?",
  "reviewAnswer": "any",
  "questions": [
    {
      "id": "some-any-1",
      "contentId": "some-any",
      "prompt": "I have ___ water.",
      "choices": ["some", "any", "a"],
      "answerIndex": 0,
      "explanation": "肯定句用 some。"
    }
  ]
}
```

每一點請準備 3 個例句和 3 題。課堂上會先顯示例句，再顯示規則。

### 發音 `content/pronunciation.json`

44 個音已經對到 BBC Learning English 的 [English Pronunciation Tips](https://www.youtube.com/playlist?list=PLD6B222E02447DC07)。一般不用改。若要改嘴型說明，改 `tipZh`。`youtubeId` 是那支影片網址裡 `v=` 後面的 11 個字。

## 間隔怎麼算

程式在 `src/domain/srs.ts`。第一次「記得」是 7 天，之後每次再「記得」就加倍，上限 56 天。「忘了」會把這個間隔重設為 7 天。
