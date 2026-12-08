---
title: 實驗性 SSR 與靜態網站生成
description: 從官網的一篇文件和一個計數器，看 HTML 如何在建置時產生，並在瀏覽器中恢復互動。
group: 工程
---

Jinge 4.4 提供實驗性的伺服器端渲染（SSR）與注水（hydration）。目前主要用於靜態網站生成（SSG），請勿將這項實驗性功能用於正式環境中逐次處理請求的 SSR 服務。

## 官網如何產生這一頁

**你正在閱讀的 Jinge 官網就是用 SSG 產生的。** 執行 `pnpm build` 時，Bun 依語言與 URL 準備字典、路由元件與正文，並在 jsdom 中渲染頁面。例如，本頁會寫入 `site/dist/zh-TW/guide/ssr/index.html`。直接開啟這個 URL 時，GitHub Pages 會傳回已建好的 HTML。即使停用 JavaScript，仍能閱讀正文。

啟用 JavaScript 後，瀏覽器依同一個 URL 準備初始畫面，呼叫 `hydrate` 接管現有的 DOM。接著便能開啟站內搜尋、切換語言或透過路由導覽。在本機執行 `pnpm dev` 時，開發伺服器依造訪的 URL 產生 HTML，也會使用相同的注水入口。

## 如何讓初值一致

開啟 [SSR 計數器](/examples/ssr/)，在預覽視窗檢視網頁原始碼。建置腳本只產生一次亂數，將它當作 `initialCount` 傳給元件，同時寫入容器的 `data-initial-count`。因此在按鈕可操作之前，數字已經出現在 HTML 中。同一次發布的靜態檔案會向每位訪客提供相同的初值。

瀏覽器以 `Number(root.dataset.initialCount)` 讀回數字，用同一個元件與初值呼叫 `hydrate`。按下 **+1**，計數就從剛才看到的數字繼續。這裡使用 `Number` 是範例對資料型別的約定。較複雜的初始資料可序列化為 JSON 並在用戶端解析；元件內部用到的亂數、時間與非同步結果，都需要由應用程式明確傳遞，或在渲染前準備好。

## 初始畫面與掛載

兩端首次渲染需要產生相同的節點結構。預先載入目前路由所需的元件、資料與字典；使用 `RouterView` 時，兩端都啟用 `renderInitialView: true`。依賴瀏覽器的互動或訂閱放進 `onMount`，這個鉤子會在瀏覽器注水後執行，建置 HTML 時會略過它。

參閱[執行時 API](/api/runtime/#rendertohtml)、[路由 API](/api/router/#createrouter)與[建置與部署](/guide/deployment/)。
