import { useState, type ReactElement, type ReactNode } from "react";
import type { ViewId } from "../catalog.ts";
import { SIDEBAR_ICONS, type SidebarIconName } from "./icons.ts";
import type { SidebarState } from "./types.ts";
import "./sidebar.css";

export interface SidebarOpenOptions {
  domainId?: string;
  domainTitle?: string;
  filter?: string;
}

export interface SidebarProps {
  state: SidebarState;
  onOpenView: (viewId: ViewId, options?: SidebarOpenOptions) => void;
  onSwitchWorkspace: () => void;
  onCreateViewpoint: () => void;
  /** Optional href builder for browser preview links. When omitted, rows render as buttons. */
  hrefFor?: (viewId: ViewId, options?: SidebarOpenOptions) => string;
  /** Groups collapsed when the panel opens, for example from the webview's saved state. */
  initialCollapsed?: Record<string, boolean>;
  /** Called after a group opens or closes, so the webview can save it. */
  onCollapsedChange?: (collapsed: Record<string, boolean>) => void;
}

interface RowItem {
  key: string;
  label: string;
  icon: SidebarIconName;
  viewId?: ViewId;
  domainId?: string;
  domainTitle?: string;
  filter?: string;
  activeId?: string;
  badge?: number;
  badgeStyle?: "count" | "pill";
  pillText?: string;
  disabled?: boolean;
  disabledTag?: string;
}

function SvgIcon({
  name,
  size = 16,
  className = "corpdex-sb-icon",
}: {
  name: SidebarIconName;
  size?: number;
  className?: string;
}): ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={SIDEBAR_ICONS[name]} />
    </svg>
  );
}

function positiveBadge(value: number | undefined): number | undefined {
  return typeof value === "number" && value > 0 ? value : undefined;
}

export function Sidebar({
  state,
  onOpenView,
  onSwitchWorkspace,
  onCreateViewpoint,
  hrefFor,
  initialCollapsed,
  onCollapsedChange,
}: SidebarProps): ReactElement {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => initialCollapsed ?? {});

  function toggleGroup(id: string): void {
    const next = { ...collapsed, [id]: !collapsed[id] };
    setCollapsed(next);
    onCollapsedChange?.(next);
  }

  const workspaceSubtitle = state.workspace.branch
    ? `${state.workspace.path} · ${state.workspace.branch}`
    : state.workspace.path;

  const workflowItems: RowItem[] = [
    {
      key: "ingest",
      label: "Ingest",
      icon: "ingest",
      viewId: "ingest",
      activeId: "ingest",
      badge: positiveBadge(state.badges.ingest),
    },
    {
      key: "review",
      label: "Review queue",
      icon: "review",
      viewId: "review",
      activeId: "review",
      badge: positiveBadge(state.badges.review),
    },
    {
      key: "notifications",
      label: "Notifications",
      icon: "notifications",
      viewId: "notifications",
      activeId: "notifications",
      badge: positiveBadge(state.badges.notifications),
    },
    {
      key: "working-memory",
      label: "Working memory",
      icon: "working",
      viewId: "working-memory",
      activeId: "working-memory",
      badge: positiveBadge(state.badges.workingMemory),
    },
  ];

  const domainItems: RowItem[] = [
    ...state.domains.map((domain): RowItem => ({
      key: `domain:${domain.id}`,
      label: domain.title,
      icon: "domains",
      viewId: "domains",
      domainId: domain.id,
      domainTitle: domain.title,
      activeId: `domains:${domain.id}`,
    })),
    {
      key: "relation-vocabulary",
      label: "Relation vocabulary",
      icon: "sources",
      viewId: "relation-vocabulary",
      activeId: "relation-vocabulary",
    },
  ];

  const exploreItems: RowItem[] = [
    {
      key: "graph-explorer",
      label: "Graph explorer",
      icon: "graph",
      viewId: "graph-explorer",
      activeId: "graph-explorer",
    },
    {
      key: "completeness",
      label: "Completeness",
      icon: "coverage",
      viewId: "completeness",
      activeId: "completeness",
    },
    {
      key: "front-matter",
      label: "Front matter",
      icon: "front",
      viewId: "front-matter",
      activeId: "front-matter",
      badge: positiveBadge(state.badges.frontMatter),
    },
    {
      key: "connectors",
      label: "Connectors",
      icon: "sources",
      disabled: true,
      disabledTag: "Phase 4",
    },
  ];

  const viewpointItems: RowItem[] = state.viewpoints.map((vp) => ({
    key: `viewpoint:${vp.id}`,
    label: vp.title,
    icon: "viewpoint",
    viewId: "viewpoints",
    filter: vp.id,
    activeId: `viewpoints:${vp.id}`,
    pillText: vp.tag,
  }));

  const operateItems: RowItem[] = [
    {
      key: "health",
      label: "Health overview",
      icon: "health",
      viewId: "health",
      activeId: "health",
      badge: typeof state.badges.health === "number" ? state.badges.health : undefined,
    },
    {
      key: "automations",
      label: "Automations",
      icon: "automations",
      disabled: true,
      disabledTag: "Phase 4",
    },
  ];

  const groups: { id: string; label: string; items: RowItem[]; cta?: ReactNode }[] = [
    { id: "workflow", label: "Workflow", items: workflowItems },
    { id: "domains", label: "Domains", items: domainItems },
    { id: "explore", label: "Explore", items: exploreItems },
    {
      id: "viewpoints",
      label: "Viewpoints",
      items: viewpointItems,
      cta: (
        <button type="button" className="corpdex-sb-vp-cta" onClick={onCreateViewpoint}>
          <SvgIcon name="plus" size={16} />
          <span>Create new viewpoint</span>
        </button>
      ),
    },
    { id: "operate", label: "Operate", items: operateItems },
  ];

  function renderRow(item: RowItem): ReactElement {
    const active = Boolean(item.activeId && state.activeId === item.activeId);
    const content = (
      <>
        <SvgIcon name={item.icon} size={16} />
        <span className="corpdex-sb-label">{item.label}</span>
        {item.badge !== undefined ? <span className="corpdex-sb-badge">{item.badge}</span> : null}
        {item.pillText ? <span className="corpdex-sb-pill">{item.pillText}</span> : null}
        {item.disabledTag ? (
          <span className="corpdex-sb-phase" aria-hidden="true">
            {item.disabledTag}
          </span>
        ) : null}
      </>
    );

    if (item.disabled || !item.viewId) {
      return (
        <button
          type="button"
          className="corpdex-sb-row corpdex-sb-row--disabled"
          aria-label={item.label}
          disabled
        >
          {content}
        </button>
      );
    }

    const viewId = item.viewId;
    const options: SidebarOpenOptions | undefined =
      item.domainId || item.filter
        ? { domainId: item.domainId, domainTitle: item.domainTitle, filter: item.filter }
        : undefined;
    const rowClass = active ? "corpdex-sb-row corpdex-sb-row--active" : "corpdex-sb-row";

    if (hrefFor) {
      return (
        <a
          className={rowClass}
          href={hrefFor(viewId, options)}
          aria-current={active ? "page" : undefined}
        >
          {content}
        </a>
      );
    }

    return (
      <button
        type="button"
        className={rowClass}
        aria-current={active ? "page" : undefined}
        onClick={() => onOpenView(viewId, options)}
      >
        {content}
      </button>
    );
  }

  return (
    <aside className="corpdex-sidebar">
      <div className="corpdex-sb-top">
        <button
          type="button"
          className="corpdex-sb-workspace"
          aria-label={`Switch workspace: ${state.workspace.name}`}
          onClick={onSwitchWorkspace}
        >
          <span className="corpdex-sb-workspace-meta">
            <span className="corpdex-sb-workspace-name">{state.workspace.name}</span>
            <span className="corpdex-sb-workspace-path">{workspaceSubtitle}</span>
          </span>
          <SvgIcon name="chevronDown" size={14} />
        </button>
      </div>

      <nav className="corpdex-sb-nav" aria-label="Studio">
        {groups.map((group) => {
          const isCollapsed = collapsed[group.id] === true;
          return (
            <section key={group.id} className="corpdex-sb-group">
              <h2 className="corpdex-sb-group-heading">
                <button
                  type="button"
                  className="corpdex-sb-group-btn"
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleGroup(group.id)}
                >
                  <SvgIcon
                    name="chevronDown"
                    size={12}
                    className={
                      isCollapsed ? "corpdex-sb-chevron corpdex-sb-chevron--collapsed" : "corpdex-sb-chevron"
                    }
                  />
                  <span>{group.label}</span>
                </button>
              </h2>
              {!isCollapsed ? (
                <>
                  {group.cta ?? null}
                  <ul className="corpdex-sb-items">
                    {group.items.map((item) => (
                      <li key={item.key}>{renderRow(item)}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>
          );
        })}
      </nav>
    </aside>
  );
}
