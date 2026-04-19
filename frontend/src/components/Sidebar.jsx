import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, ScanSearch, Map as MapIcon, FileText, Briefcase,
  LogOut, TerminalSquare, Github,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const items = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/analyze", icon: ScanSearch, label: "New Analysis" },
  { to: "/roadmap", icon: MapIcon, label: "Roadmap" },
  { to: "/resume", icon: FileText, label: "Resume" },
  { to: "/jobs", icon: Briefcase, label: "Jobs" },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <aside
      data-testid="app-sidebar"
      className="hidden md:flex w-[240px] shrink-0 flex-col border-r border-white/10 bg-[rgb(8_8_8)] sticky top-0 h-screen"
    >
      <div className="flex items-center gap-2 px-6 py-5 border-b border-white/10">
        <TerminalSquare className="w-5 h-5 text-white" />
        <span className="font-display text-lg tracking-tight">DevScope<span className="text-[rgb(0_229_153)]">.</span>AI</span>
      </div>

      <nav className="flex-1 py-4">
        {items.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            data-testid={`nav-${label.toLowerCase().replace(/\s+/g, "-")}`}
            className={({ isActive }) =>
              `flex items-center gap-3 px-6 py-3 text-sm transition-colors border-l-2 ${
                isActive
                  ? "border-white text-white bg-white/[0.03]"
                  : "border-transparent text-[rgb(var(--text-secondary))] hover:text-white hover:bg-white/[0.02]"
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          {user?.picture ? (
            <img src={user.picture} alt="" className="w-8 h-8 border border-white/10" />
          ) : (
            <div className="w-8 h-8 grid place-items-center brutal-surface-2 font-mono-data text-xs">
              {(user?.name || "?").slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-sm truncate">{user?.name}</div>
            <div className="text-xs text-[rgb(var(--text-tertiary))] truncate font-mono-data">{user?.email}</div>
          </div>
        </div>
        <button
          data-testid="btn-logout"
          onClick={async () => { await logout(); nav("/login"); }}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[rgb(var(--text-secondary))] hover:text-white border border-white/10 hover:border-white/25 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
