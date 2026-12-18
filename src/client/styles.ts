/**
 * Styles for the LeetCode right-sidebar panel and its sidebar menu row.
 *
 * Everything is scoped under .lc- and uses the DSH theme tokens with neutral
 * fallbacks, so the panel follows the surrounding light/dark theme without
 * importing any Harness client package.
 */
const STYLE_ID = 'dsh-leetcode-console-styles'

export const LEETCODE_STYLES = `
.lc-root {
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  color: var(--dsw-alias-label-primary, #1f2328);
  background: var(--dsw-alias-bg-base, #ffffff);
  font-family: var(--dsw-font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif);
  font-size: 13px;
  line-height: 1.5;
}
.lc-root * { box-sizing: border-box; }
.lc-root button { font-family: inherit; cursor: pointer; }
.lc-root button:disabled { cursor: default; }
.lc-root input, .lc-root select { font-family: inherit; }

.lc-header {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
}
.lc-brand { display: flex; align-items: center; gap: 8px; min-width: 0; }
.lc-brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 26px;
  height: 26px;
  border-radius: 7px;
  color: var(--dsw-alias-brand-primary, #2563eb);
  background: var(--dsw-alias-bg-l2, rgba(127, 127, 127, 0.12));
}
.lc-brand-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.25; }
.lc-brand-title { font-size: 13px; font-weight: 600; letter-spacing: 0.01em; }
.lc-brand-subtitle { font-size: 10.5px; color: var(--dsw-alias-label-tertiary, #777); white-space: nowrap; }
.lc-header-actions { display: flex; align-items: center; gap: 8px; flex: none; }
.lc-chip {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  color: var(--dsw-alias-label-secondary, #555);
  background: var(--dsw-alias-bg-l2, rgba(127, 127, 127, 0.12));
  white-space: nowrap;
}
.lc-text-btn {
  border: 0;
  padding: 3px 6px;
  border-radius: 5px;
  color: var(--dsw-alias-label-secondary, #555);
  background: transparent;
  font-size: 11.5px;
}
.lc-text-btn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); color: var(--dsw-alias-label-primary, #1f2328); }
.lc-daily-btn {
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.25));
  padding: 3px 7px;
  border-radius: 6px;
  color: var(--dsw-alias-brand-primary, #2563eb);
  background: transparent;
  font-size: 11.5px;
  white-space: nowrap;
}
.lc-daily-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.lc-daily-btn:disabled { opacity: 0.55; }

.lc-list-view, .lc-detail-view { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.lc-filters { flex: 0 0 auto; display: flex; flex-direction: column; gap: 8px; padding: 10px 14px 8px; }
.lc-search-wrap { position: relative; display: flex; align-items: center; }
.lc-search-icon {
  position: absolute;
  left: 9px;
  display: inline-flex;
  color: var(--dsw-alias-label-tertiary, #777);
  pointer-events: none;
}
.lc-search {
  width: 100%;
  height: 32px;
  padding: 0 30px 0 29px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  border-radius: 8px;
  background: var(--dsw-alias-bg-l1, rgba(127, 127, 127, 0.06));
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 12.5px;
  outline: none;
  appearance: none;
}
.lc-search::placeholder { color: var(--dsw-alias-label-quaternary, #999); }
.lc-search::-webkit-search-cancel-button { display: none; }
.lc-search:focus { border-color: var(--dsw-alias-brand-primary, #2563eb); }
.lc-search-clear {
  position: absolute;
  right: 4px;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #777);
  font-size: 16px;
  line-height: 1;
}
.lc-search-clear:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.lc-filter-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
.lc-chips { display: flex; flex-wrap: wrap; gap: 2px; min-width: 0; }
.lc-filter-chip {
  padding: 2px 8px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #555);
  font-size: 11.5px;
  white-space: nowrap;
}
.lc-filter-chip:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.lc-filter-chip.is-active {
  color: var(--dsw-alias-brand-primary, #2563eb);
  background: var(--dsw-alias-bg-l2, rgba(127, 127, 127, 0.12));
  box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  font-weight: 500;
}
.lc-filter-count {
  margin-left: auto;
  flex: none;
  max-width: 55%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, #777);
}

.lc-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 2px 8px 10px;
  overscroll-behavior: contain;
}
.lc-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 7px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  text-align: left;
  font-size: 13px;
}
.lc-row:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.lc-row:active { background: var(--dsw-alias-interactive-bg-active, rgba(127, 127, 127, 0.18)); }
.lc-row-number {
  flex: 0 0 auto;
  min-width: 34px;
  max-width: 52px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: right;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, #777);
  font-variant-numeric: tabular-nums;
}
.lc-row-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.lc-paid {
  flex: none;
  padding: 0 5px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  border-radius: 4px;
  font-size: 10px;
  line-height: 16px;
  color: var(--dsw-alias-state-warn-primary, #b45309);
  white-space: nowrap;
}
.lc-difficulty {
  flex: none;
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 10.5px;
  line-height: 16px;
  white-space: nowrap;
  background: var(--dsw-alias-bg-l2, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-secondary, #555);
}
.lc-difficulty--easy { color: var(--dsw-alias-state-success-primary, #16a34a); background: rgba(22, 163, 74, 0.12); }
.lc-difficulty--medium { color: var(--dsw-alias-state-warn-primary, #b45309); background: rgba(217, 119, 6, 0.12); }
.lc-difficulty--hard { color: var(--dsw-alias-state-error-primary, #dc2626); background: rgba(220, 38, 38, 0.12); }

.lc-list-footer {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  color: var(--dsw-alias-label-tertiary, #777);
  font-size: 11px;
}
.lc-load-more {
  flex: none;
  padding: 4px 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  border-radius: 6px;
  background: var(--dsw-alias-bg-l1, rgba(127, 127, 127, 0.06));
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 11.5px;
}
.lc-load-more:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.lc-load-more:disabled { opacity: 0.55; }
.lc-list-end { font-size: 11px; color: var(--dsw-alias-label-quaternary, #999); }

.lc-empty {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 28px 18px;
  color: var(--dsw-alias-label-tertiary, #777);
  text-align: center;
  font-size: 12px;
}
.lc-spinner {
  flex: none;
  width: 14px;
  height: 14px;
  border: 2px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  border-top-color: var(--dsw-alias-brand-primary, #2563eb);
  border-radius: 50%;
  animation: lc-spin 0.8s linear infinite;
}
@keyframes lc-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .lc-spinner { animation: none; } }

.lc-error-banner {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 14px 8px;
  padding: 7px 10px;
  border: 1px solid rgba(220, 38, 38, 0.35);
  border-radius: 7px;
  background: rgba(220, 38, 38, 0.08);
  color: var(--dsw-alias-state-error-primary, #dc2626);
  font-size: 11.5px;
}
.lc-error-text { flex: 1 1 auto; min-width: 0; word-break: break-word; }
.lc-link-btn {
  flex: none;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--dsw-alias-brand-primary, #2563eb);
  font-size: 11.5px;
  white-space: nowrap;
}
.lc-link-btn:hover { text-decoration: underline; }

.lc-detail-topbar { flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; padding: 7px 10px 0 14px; }
.lc-back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  padding: 3px 5px;
  border-radius: 5px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #555);
  font-size: 12px;
}
.lc-back:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); color: var(--dsw-alias-label-primary, #1f2328); }
.lc-topbar-number { font-size: 11px; color: var(--dsw-alias-label-tertiary, #777); }
.lc-detail-head {
  flex: 0 0 auto;
  padding: 4px 14px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
}
.lc-detail-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.lc-detail-number { flex: none; font-size: 12px; color: var(--dsw-alias-label-tertiary, #777); }
.lc-detail-title { flex: 1 1 auto; min-width: 0; margin: 0; font-size: 15.5px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.lc-detail-sub { margin-top: 2px; font-size: 11px; color: var(--dsw-alias-label-tertiary, #777); }
.lc-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
.lc-tag {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--dsw-alias-bg-l2, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-secondary, #555);
  font-size: 10.5px;
}

.lc-detail-tabs {
  flex: 0 0 auto;
  display: flex;
  gap: 2px;
  padding: 0 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
}
.lc-detail-tab {
  padding: 5px 10px 6px;
  margin-bottom: -1px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #555);
  font-size: 12px;
}
.lc-detail-tab:hover { color: var(--dsw-alias-label-primary, #1f2328); }
.lc-detail-tab.is-active {
  border-bottom-color: var(--dsw-alias-brand-primary, #2563eb);
  color: var(--dsw-alias-label-primary, #1f2328);
  font-weight: 600;
}

.lc-solutions-view { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.lc-solutions-toolbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 14px 0;
  color: var(--dsw-alias-label-tertiary, #777);
  font-size: 11px;
}
.lc-solutions-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 8px 14px 12px;
  overscroll-behavior: contain;
}
.lc-solutions-hint {
  margin: 0 0 8px;
  color: var(--dsw-alias-label-tertiary, #777);
  font-size: 11px;
  line-height: 1.5;
}
.lc-solution-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  width: 100%;
  margin: 0 0 8px;
  padding: 9px 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  border-radius: 8px;
  background: var(--dsw-alias-bg-l1, rgba(127, 127, 127, 0.06));
  color: inherit;
  text-align: left;
}
.lc-solution-card:hover {
  border-color: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.35));
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}
.lc-solution-card-title {
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.45;
}
.lc-solution-card-meta { color: var(--dsw-alias-label-tertiary, #777); font-size: 10.5px; }
.lc-solution-card-excerpt {
  color: var(--dsw-alias-label-secondary, #555);
  font-size: 11.5px;
  line-height: 1.5;
}
.lc-solutions-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 0 2px;
  color: var(--dsw-alias-label-tertiary, #777);
  font-size: 11px;
}
.lc-solution-detail-head { margin-bottom: 10px; }
.lc-solution-detail-title {
  margin: 3px 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
}
.lc-solution-body { padding-bottom: 4px; }
.lc-solution-raw { white-space: pre-wrap; word-break: break-word; font-size: 11.5px; }
.lc-solution-source {
  margin-top: 14px;
  padding-top: 8px;
  border-top: 1px dashed var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  color: var(--dsw-alias-label-tertiary, #777);
  font-size: 10.5px;
  line-height: 1.5;
}

.lc-statement-scroll { flex: 1 1 auto; min-height: 60px; overflow-y: auto; padding: 10px 14px 12px; overscroll-behavior: contain; }
.lc-statement { font-size: 12.5px; line-height: 1.65; color: var(--dsw-alias-label-primary, #1f2328); word-break: break-word; overflow-wrap: anywhere; }
.lc-statement > :first-child { margin-top: 0; }
.lc-statement > :last-child { margin-bottom: 0; }
.lc-statement p { margin: 0 0 0.65em; }
.lc-statement h1, .lc-statement h2, .lc-statement h3, .lc-statement h4 { margin: 0.9em 0 0.4em; font-weight: 600; line-height: 1.4; }
.lc-statement h1 { font-size: 16px; }
.lc-statement h2 { font-size: 15px; }
.lc-statement h3 { font-size: 14px; }
.lc-statement h4 { font-size: 13px; }
.lc-statement ul, .lc-statement ol { margin: 0 0 0.65em; padding-left: 20px; }
.lc-statement li { margin: 2px 0; }
.lc-statement li > p { margin: 0; }
.lc-statement strong { font-weight: 600; }
.lc-statement sup { font-size: 0.75em; }
.lc-statement a { color: var(--dsw-alias-brand-primary, #2563eb); text-decoration: underline; }
.lc-statement img { max-width: 100%; height: auto; }
.lc-statement hr { margin: 12px 0; border: 0; border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22)); }
.lc-statement blockquote {
  margin: 8px 0;
  padding: 2px 10px;
  border-left: 2px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.35));
  color: var(--dsw-alias-label-secondary, #555);
}
.lc-statement code {
  padding: 0.1em 0.3em;
  border-radius: 4px;
  background: var(--dsw-alias-markdown-inline-code, rgba(127, 127, 127, 0.14));
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  font-size: 0.92em;
}
.lc-statement pre {
  margin: 8px 0;
  padding: 9px 11px;
  overflow-x: auto;
  border-radius: 6px;
  background: var(--dsw-alias-markdown-code-block, rgba(127, 127, 127, 0.09));
  font-size: 11.5px;
  line-height: 1.5;
}
.lc-statement pre code { padding: 0; background: transparent; font-size: inherit; }
.lc-statement table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 11.5px; }
.lc-statement th, .lc-statement td { padding: 4px 7px; border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22)); text-align: left; }
.lc-statement th { font-weight: 600; background: var(--dsw-alias-bg-l1, rgba(127, 127, 127, 0.06)); }
.lc-state-line { color: var(--dsw-alias-label-tertiary, #777); font-size: 12px; }
.lc-hints { margin-top: 12px; padding-top: 8px; border-top: 1px dashed var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22)); }
.lc-hints summary { padding: 2px 0; cursor: pointer; color: var(--dsw-alias-label-secondary, #555); font-size: 12px; user-select: none; }
.lc-hint { margin-top: 6px; }

.lc-state-error {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 24px 20px;
  text-align: center;
}
.lc-state-error-title { margin: 0; font-weight: 600; font-size: 13px; }
.lc-state-error-detail { margin: 0; max-width: 100%; color: var(--dsw-alias-label-tertiary, #777); font-size: 12px; word-break: break-word; }
.lc-state-actions { display: flex; gap: 8px; margin-top: 4px; }
.lc-btn {
  padding: 5px 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  border-radius: 6px;
  background: var(--dsw-alias-bg-l1, rgba(127, 127, 127, 0.06));
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 12px;
}
.lc-btn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.lc-btn-primary {
  border-color: transparent;
  background: var(--dsw-alias-brand-primary, #2563eb);
  color: var(--dsw-alias-label-on-color, #ffffff);
}
.lc-btn-primary:hover { background: var(--dsw-alias-brand-primary, #2563eb); opacity: 0.9; }

.lc-editor-section {
  flex: 0 0 auto;
  max-height: 60%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 8px 14px 12px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  background: var(--dsw-alias-bg-base, #ffffff);
}
.lc-editor-toolbar { flex: 0 0 auto; display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.lc-lang-label { flex: 0 0 auto; display: flex; align-items: center; gap: 5px; color: var(--dsw-alias-label-secondary, #555); font-size: 11.5px; }
.lc-select {
  height: 25px;
  padding: 0 20px 0 6px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  border-radius: 6px;
  background: var(--dsw-alias-bg-l1, rgba(127, 127, 127, 0.06));
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 11.5px;
  outline: none;
}
.lc-select:disabled { opacity: 0.55; }
.lc-save-status {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: right;
  color: var(--dsw-alias-label-tertiary, #777);
  font-size: 11px;
}
.lc-save-status[data-state="saved"] { color: var(--dsw-alias-state-success-primary, #16a34a); }
.lc-save-status[data-state="error"] { color: var(--dsw-alias-state-error-primary, #dc2626); }
.lc-save-button {
  flex: 0 0 auto;
  padding: 3px 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  border-radius: 6px;
  background: var(--dsw-alias-bg-l2, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 11.5px;
}
.lc-save-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.16)); }
.lc-save-button:disabled { opacity: 0.5; }
.lc-expand-button {
  flex: 0 0 auto;
  padding: 3px 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.25));
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-brand-primary, #2563eb);
  font-size: 11.5px;
  white-space: nowrap;
}
.lc-expand-button:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.lc-draft-row { flex: 0 0 auto; display: flex; align-items: center; gap: 5px; min-width: 0; margin-bottom: 6px; color: var(--dsw-alias-label-tertiary, #777); font-size: 10.5px; }
.lc-draft-label { flex: none; }
.lc-draft-path {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-secondary, #555);
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  font-size: 10.5px;
}
.lc-inline-error {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  padding: 5px 8px;
  border-radius: 6px;
  background: rgba(220, 38, 38, 0.08);
  color: var(--dsw-alias-state-error-primary, #dc2626);
  font-size: 11.5px;
  word-break: break-word;
}
.lc-inline-error > span { flex: 1 1 auto; min-width: 0; }
.lc-editor-shell {
  position: relative;
  flex: 1 1 auto;
  min-height: 140px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));
  border-radius: 8px;
  background: var(--dsw-alias-markdown-code-block, rgba(127, 127, 127, 0.06));
}
.lc-editor { flex: 1 1 auto; min-height: 0; height: 100%; }
.lc-editor .cm-editor { height: 100%; }
.lc-editor .cm-scroller { overflow: auto; }
.lc-editor-loading {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--dsw-alias-label-secondary, #555);
  background: var(--dsw-alias-bg-base, #ffffff);
  opacity: 0.8;
  font-size: 12px;
}
.lc-detail-view--editor-expanded .lc-detail-head,
.lc-detail-view--editor-expanded .lc-detail-tabs,
.lc-detail-view--editor-expanded .lc-statement-scroll { display: none; }
.lc-detail-view--editor-expanded .lc-editor-section { flex: 1 1 auto; max-height: none; }
.lc-detail-view--editor-expanded .lc-editor-shell { min-height: 0; }

.lc-menu-wrap { display: flex; flex-direction: column; }
.lc-menu-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 12.5px;
  text-align: left;
}
.lc-menu-row:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.lc-menu-icon { flex: none; display: inline-flex; color: var(--dsw-alias-brand-primary, #2563eb); }
.lc-menu-label { flex: 1 1 auto; min-width: 0; }
.lc-menu-hint { flex: none; font-size: 10.5px; color: var(--dsw-alias-label-tertiary, #777); }
.lc-menu-error { margin: 2px 8px 6px; color: var(--dsw-alias-state-error-primary, #dc2626); font-size: 11px; line-height: 1.4; word-break: break-word; }

.lc-root ::-webkit-scrollbar, .lc-root ::-webkit-scrollbar-corner { width: 8px; height: 8px; }
.lc-root ::-webkit-scrollbar-thumb {
  border-radius: 4px;
  background: var(--dsw-alias-scrollbar-bg-l1, rgba(127, 127, 127, 0.3));
}
.lc-root ::-webkit-scrollbar-track { background: transparent; }
`

export function installStyles(): void {
  if (typeof document === 'undefined') return
  const existing = document.getElementById(STYLE_ID)
  if (existing !== null) {
    existing.textContent = LEETCODE_STYLES
    return
  }
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = LEETCODE_STYLES
  document.head.appendChild(style)
}
