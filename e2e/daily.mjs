import { chromium } from "playwright";
import { spawn } from "node:child_process";

const base = "http://127.0.0.1:4173";

function addDays(iso, days) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function sessionOf(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("cervan-daily-english");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction("kv", "readonly");
          const get = tx.objectStore("kv").get("session");
          get.onerror = () => reject(get.error);
          get.onsuccess = () => resolve(get.result);
        };
      }),
  );
}

async function answer(page, wrong) {
  await page.locator('[data-testid="quiz-choice"]').first().waitFor();
  const prompt = await page.locator(".prompt").innerText();
  let question;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const session = await sessionOf(page);
    const current = session?.quiz?.[session.quizIndex];
    if (current && prompt.includes(current.prompt.slice(0, 16))) {
      question = current;
      break;
    }
    await page.waitForTimeout(100);
  }
  if (!question) throw new Error(`quiz not saved for: ${prompt}`);
  const index = wrong ? (question.answerIndex === 0 ? 1 : 0) : question.answerIndex;
  await page.locator(`[data-testid="quiz-choice"][data-index="${index}"]`).click();
}

async function waitSession(page, predicate) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const session = await sessionOf(page);
    if (predicate(session)) return session;
    await page.waitForTimeout(100);
  }
  throw new Error("session was not saved");
}

async function reviewAll(page, count) {
  for (let i = 0; i < count; i += 1) {
    await page.getByTestId("flip").click();
    await page.getByTestId("rate-good").click();
  }
}

const preview = spawn("npx", ["vite", "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], {
  stdio: "inherit",
  detached: true,
});

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {
      /* preview is still booting */
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("preview did not start");
}

try {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/local/bin/google-chrome",
    headless: true,
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem("cervan-today")) localStorage.setItem("cervan-today", "2026-12-17");
  });
  await waitForServer();
  await page.goto(base, { waitUntil: "networkidle" });

  await page.getByRole("heading", { name: "今天的 25 分鐘" }).waitFor();
  const startClear = await page.evaluate(() => {
    const start = document.querySelector('[data-testid="home-start"]').getBoundingClientRect();
    const tabs = document.querySelector(".tabs").getBoundingClientRect();
    return start.top >= 0 && start.bottom <= tabs.top + 1;
  });
  if (!startClear) throw new Error("start button is covered by the tab bar");
  if ((await page.locator('meta[name="apple-mobile-web-app-capable"]').count()) !== 1) {
    throw new Error("missing apple-mobile-web-app-capable");
  }
  const manifestUrl = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await page.request.get(new URL(manifestUrl, base).toString())).json();
  if (manifest.display !== "standalone" || manifest.lang !== "zh-Hant") {
    throw new Error(`manifest ${JSON.stringify(manifest)}`);
  }
  const appleIcon = await page.request.get(`${base}/apple-touch-icon.png`);
  if (!appleIcon.ok()) throw new Error("apple touch icon missing");
  const css = await page.locator("style, link[rel=stylesheet]").count();
  const hasSafeArea = await page.evaluate(() => {
    const text = [...document.styleSheets]
      .flatMap((sheet) => {
        try {
          return [...sheet.cssRules].map((rule) => rule.cssText);
        } catch {
          return [];
        }
      })
      .join("\n");
    return text.includes("safe-area-inset-top") && text.includes("safe-area-inset-bottom");
  });
  if (!hasSafeArea) throw new Error("safe area CSS missing");
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    if (!registration) throw new Error("no service worker");
  });

  await page.getByTestId("home-start").click();
  await page.getByTestId("ipa").waitFor();
  if ((await page.getByTestId("ipa").innerText()) !== "/ɪ/") throw new Error("first sound was not /ɪ/");
  const ipaTop = await page.evaluate(() => document.querySelector('[data-testid="ipa"]').getBoundingClientRect().top);
  if (ipaTop < 0) throw new Error("new lesson opened below the fold");
  await page.locator('iframe[title*="BBC"]').waitFor();
  await page.getByTestId("record").click();
  await page.waitForTimeout(1200);
  await page.getByTestId("record").click();
  await page.getByTestId("record").waitFor({ state: "visible" });
  await page.getByText("重新錄音").waitFor();
  await page.getByTestId("play-mine").click();
  await page.getByTestId("play-compare").click();
  await page.getByTestId("sound-again").click();
  await page.getByTestId("sound-next").click();
  await page.getByRole("heading", { name: "三句關於自己的話" }).waitFor();
  await page.getByTestId("output-0").fill("I sit on the bed.");
  await page.getByTestId("output-1").fill("I live in Taiwan.");
  await page.getByTestId("output-2").fill("I study English.");
  await page.getByTestId("finish-day").click();
  await page.getByTestId("done-title").waitFor();
  if (!(await page.getByTestId("streak").innerText()).includes("1")) throw new Error("streak did not start");
  await waitSession(page, (session) => session?.completed);

  await page.reload();
  await page.getByTestId("done-title").waitFor();
  if (await page.getByTestId("home-start").count()) throw new Error("new content offered after finishing");

  await page.evaluate((iso) => localStorage.setItem("cervan-today", iso), addDays("2026-12-17", 1));
  await page.reload();
  await page.getByTestId("today-type").waitFor();
  if ((await page.getByTestId("today-type").innerText()).trim() !== "單字") throw new Error("day 2 was not vocabulary");
  if (!(await page.getByTestId("due-count").innerText()).includes("1")) throw new Error("sound was not due");
  await page.getByTestId("home-start").click();
  await reviewAll(page, 1);
  for (let i = 0; i < 3; i += 1) await page.getByTestId("study-next").click();
  await waitSession(page, (session) => session?.studyCursor === 3);
  await page.reload();
  await page.getByTestId("start-quiz").waitFor();
  await page.getByTestId("start-quiz").click();
  await answer(page, true);
  await page.getByTestId("explanation").waitFor();
  await page.getByTestId("quiz-continue").click();
  await answer(page, false);
  await page.getByTestId("quiz-correct").waitFor();
  await page.getByTestId("quiz-continue").click();
  await answer(page, false);
  await page.getByTestId("quiz-continue").click();
  await page.getByTestId("output-0").fill("I wake up at seven.");
  await page.getByTestId("output-1").fill("I have a shower.");
  await page.getByTestId("output-2").fill("I eat breakfast at home.");
  await page.getByTestId("finish-day").click();
  await page.getByTestId("done-title").waitFor();
  await waitSession(page, (session) => session?.completed && session.date === addDays("2026-12-17", 1));

  await page.evaluate((iso) => localStorage.setItem("cervan-today", iso), addDays("2026-12-17", 2));
  await page.reload();
  if ((await page.getByTestId("today-type").innerText()).trim() !== "文法") throw new Error("day 3 was not grammar");
  await page.getByTestId("home-start").click();
  await reviewAll(page, 4);
  await page.getByTestId("see-rule").click();
  await page.getByText("規則").waitFor();
  await page.getByTestId("start-quiz").click();
  for (let i = 0; i < 3; i += 1) {
    await answer(page, false);
    await page.getByTestId("quiz-continue").click();
  }
  await page.getByTestId("output-0").fill("I am a student.");
  await page.getByTestId("output-1").fill("She is my teacher.");
  await page.getByTestId("output-2").fill("They are at home.");
  await page.getByTestId("finish-day").click();
  await page.getByTestId("done-title").waitFor();
  if (!(await page.getByTestId("streak").innerText()).includes("3")) throw new Error("streak was not 3");

  await page.getByTestId("nav-mistakes").click();
  await page.getByRole("heading", { name: "錯題本" }).waitFor();
  await page.getByTestId("mistake-tab-pronunciation").click();
  if ((await page.getByTestId("mistake-card").count()) < 1) throw new Error("pronunciation mistake missing");
  await page.getByTestId("mistake-tab-vocab").click();
  if ((await page.getByTestId("mistake-card").count()) < 1) throw new Error("vocab mistake missing");

  await page.getByTestId("nav-progress").click();
  if ((await page.getByTestId("progress-vocab").innerText()).includes("0")) throw new Error("vocab count");
  if (!(await page.getByTestId("progress-sounds").innerText()).includes("1")) throw new Error("sound count");
  if (!(await page.getByTestId("progress-grammar").innerText()).includes("1")) throw new Error("grammar count");
  const week = await page.locator(".review").nth(1).innerText();
  if (!week.includes("完成天數：3")) throw new Error(week);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByTestId("copy-week").click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  if (!copied.includes("上週回顧") || !copied.includes("Cervan")) throw new Error(copied.slice(0, 200));

  await page.screenshot({ path: "/tmp/daily-progress.png", fullPage: true });
  if (errors.length) throw new Error(errors.join("\n"));
  if (css < 1) throw new Error("no stylesheet");
  await browser.close();
  console.log("e2e ok");
} finally {
  try {
    process.kill(-preview.pid, "SIGTERM");
  } catch {
    preview.kill("SIGTERM");
  }
}
