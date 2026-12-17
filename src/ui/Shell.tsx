import type { ReactNode } from "react";

type Tab = "today" | "mistakes" | "progress";

export function Shell({
  tab,
  onTab,
  children,
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  children: ReactNode;
}) {
  return (
    <div className="app">
      <header className="topbar">
        <p className="brand">每日英文</p>
      </header>
      <main className="main">{children}</main>
      <nav className="tabs" aria-label="主要">
        <button type="button" className={tab === "today" ? "on" : ""} data-testid="nav-today" onClick={() => onTab("today")}>
          今日
        </button>
        <button
          type="button"
          className={tab === "mistakes" ? "on" : ""}
          data-testid="nav-mistakes"
          onClick={() => onTab("mistakes")}
        >
          錯題本
        </button>
        <button
          type="button"
          className={tab === "progress" ? "on" : ""}
          data-testid="nav-progress"
          onClick={() => onTab("progress")}
        >
          進度
        </button>
      </nav>
    </div>
  );
}
