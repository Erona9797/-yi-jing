# 《弈境》多國語言（i18n）管理規範

本資料夾（`src/locales/`）集中管理《弈境》支援的全部 10 種介面語言包，所有 UI 元件一律透過語意 Key 呼叫 `t('domain.feature.item')`（如 `t('matchmaking.searchingTitle')`、`t('match.abort')`、`t('badges.speedster.name')`），將介面邏輯與翻譯文字徹底解耦。

---

## 1. 檔案架構與支援語種

| 檔案名稱 | 語種 | 角色 |
| :--- | :--- | :--- |
| `zh-TW.json` | 繁體中文（台灣） | **唯一基準檔（Master Source）** |
| `zh-CN.json` | 簡體中文 | 同步目標檔 |
| `en.json` | English | 同步目標檔（非中文語系第一退回層） |
| `ja.json` | 日本語 | 同步目標檔 |
| `ko.json` | 한국어 | 同步目標檔 |
| `es.json` | Español | 同步目標檔 |
| `fr.json` | Français | 同步目標檔 |
| `de.json` | Deutsch | 同步目標檔 |
| `ru.json` | Русский | 同步目標檔 |
| `vi.json` | Tiếng Việt | 同步目標檔 |

---

## 2. 唯一基準檔與「同步語言包」增量同步規則

**重要規則：`src/locales/zh-TW.json` 是所有文字的唯一基準來源（Master Source）。**

1. **所有 10 份 JSON 檔的 Key 樹狀結構必須保持 100% 完全一致**（不可缺鍵、不可殘留廢棄鍵、不可出現空字串）。
2. **日後修改或新增介面文案時，開發者只需修改 `src/locales/zh-TW.json`**（以及在需要新文字的元件中寫好語意 Key `t('...')`），並下達：
   > **「同步語言包」**
3. **AI 增量同步規範（禁止整份重寫）：**
   - 收到「同步語言包」指令時，AI **只需比對 `src/locales/zh-TW.json` 與其他 9 份語種檔的 Key 差異與文字變動**。
   - **僅針對「新增的 Key」或「`zh-TW.json` 內容有變動的條目」進行增量翻譯並補齊**，同時移除已從 `zh-TW.json` 刪除的過時 Key。
   - **不得重新生成或無故改寫其他未變動條目的既有翻譯**，以節省成本並維持各語系措辭一致性。

### 快速差異檢查指令

```bash
node -e '
const fs = require("fs");
const dir = "src/locales";
const flatten = (o, p = "", out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    const key = p ? `${p}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
};
const master = flatten(JSON.parse(fs.readFileSync(`${dir}/zh-TW.json`, "utf8")));
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
  const cur = flatten(JSON.parse(fs.readFileSync(`${dir}/${file}`, "utf8")));
  const missing = Object.keys(master).filter((k) => !(k in cur));
  const extra = Object.keys(cur).filter((k) => !(k in master));
  const empty = Object.keys(cur).filter((k) => typeof cur[k] === "string" && !cur[k].trim());
  console.log(`${file}: total=${Object.keys(cur).length} missing=${missing.length} extra=${extra.length} empty=${empty.length}`);
}
'
```

---

## 3. 語意 Key 命名原則

- 採用巢狀小駝峰語意結構：`<模組>.<功能>.<欄位>`。
  - 例：`matchmaking.searchingTitle`、`match.abort`、`settings.legal.privacyTitle`、`spectate.lobbyAllTitle`
- 動態變數統一使用 i18next 雙大括號插值，例如 `{{name}}`、`{{count}}`、`{{delta}}`，跨語系翻譯時**必須完整保留相同變數名稱**。

---

## 4. 缺字自動退回保護（Fallback）

`src/i18n/index.ts` 已內建防呆退回機制：

- **退回順序：**
  - `zh-CN` 缺字時：`zh-CN` → `zh-TW` → `en`
  - 其他國際語系（`ja`、`ko`、`es`、`fr`、`de`、`ru`、`vi` 等）缺字時：目標語種 → `en` → `zh-TW`
  - `zh-TW` 缺字時：`zh-TW` → `en`
- **空字串與原始代號攔截：** 已啟用 `returnEmptyString: false`、`returnNull: false` 與 `parseMissingKeyHandler`，加上 `t()` 防呆封裝，萬一新功能暫時尚未完成某語系翻譯，畫面會自動退回顯示 `en.json` 或 `zh-TW.json` 的對應文字，**絕不會出現空白或直接顯示原始英文代號（如 `matchmaking.searching`）**。
