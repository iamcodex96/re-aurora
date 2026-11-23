/** Detail of the `au-tab-change` event, dispatched only when the user changes the selection. */
export interface AuTabChangeDetail {
  /** The `value` of the tab that is now selected. */
  value: string;
  /** The `value` of the tab that was selected before, or `null` when there was none. */
  previousValue: string | null;
}
