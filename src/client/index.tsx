/**
 * Client entry for the LeetCode Console.
 *
 * The bundle adds:
 *   - a "LeetCode" row to the sidebar More menu, and
 *   - a right-sidebar tab that renders the problem browser/editor.
 * The conversation column is never replaced.
 */
import * as React from 'react'
import { LEETCODE_TAB_KIND, setClientContext } from './api'
import { LeetcodeMenuRow, LeetcodeTab } from './LeetcodeTab'
import { installStyles } from './styles'

const TAB_DEFINITION_ID = 'dsh-leetcode-console/leetcode'
const MENU_ENTRY_ID = 'leetcode-console'
const TAB_LABEL = 'LeetCode'

/** Cordis service names this client plugin needs before apply() runs. */
export const inject = ['slots', 'connection', 'sidebarRight', 'sidebarRightTabs']

export function apply(ctx: any): void {
  setClientContext(ctx)
  installStyles()

  // The tab type is a static declaration; the slot below provides its body.
  ctx.effect(
    () =>
      ctx.sidebarRightTabs.register({
        id: TAB_DEFINITION_ID,
        kind: LEETCODE_TAB_KIND,
        title: () => TAB_LABEL,
      }),
    'leetcode-console: right sidebar tab type',
  )

  ctx.slots.inject('sidebar.right.pane.tab', () =>
    ctx.slots.register(
      {
        name: 'sidebar.right.pane.tab',
        key: TAB_DEFINITION_ID,
      },
      LeetcodeTab,
    ),
  )

  // Each sidebar.panellist.actions registration contributes content to the
  // menu opened by the sidebar's "More" button.
  ctx.slots.inject('sidebar.panellist.actions', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist.actions',
        id: MENU_ENTRY_ID,
        order: 20,
      },
      (props: any) => React.createElement(LeetcodeMenuRow, { onDismiss: props.onDismiss }),
    ),
  )
}
