import React from "react";
import Sidebar from "./Sidebar";

export default function AppShell({ children, title, subtitle, actions }) {
  return (
    <div className="min-h-screen flex bg-[rgb(var(--bg))]">
      <Sidebar />
      <main className="flex-1 min-w-0">
        <header className="flex items-start justify-between gap-4 px-6 md:px-10 py-8 border-b border-white/10">
          <div>
            {subtitle && <div className="overline mb-2">{subtitle}</div>}
            <h1 className="font-display text-3xl md:text-4xl tracking-tight">{title}</h1>
          </div>
          {actions}
        </header>
        <div className="px-6 md:px-10 py-8">{children}</div>
      </main>
    </div>
  );
}
