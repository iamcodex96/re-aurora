# Roving-focus helper (internal)

Pure logic for grouped components that own a set of child items with a single keyboard tab stop. It is **internal**: it has no package export, and component READMEs are the public contract. The parent/child contract (item discovery, attribute ownership, delegation, activation policy) lives in [`docs/COMPONENT_CONVENTIONS.md`](../../../docs/COMPONENT_CONVENTIONS.md), section "Grouped components"; this helper only resolves keys to indexes and dispatches the internal update event.

## Consumers

- `au-radio-group` / `au-radio` (Step 2).
- `au-tabs` (Step 5), unchanged.

## Modules

| Module           | Exports                                                                                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `roving.ts`      | `rovingTargetIndex(input)` maps a key to a target index or `null`; `initialTabStop(input)` picks the tab stop; types `RovingOrientation` and `RovingKeyInput`. |
| `item-update.ts` | `ITEM_UPDATE_EVENT` (`'au-item-update'`); `dispatchItemUpdate(host)` dispatches it as a bubbling, non-composed, non-cancelable event with no `detail`.         |

## Invariants

- The functions are pure and DOM-free. The caller supplies `isSkipped` (disabled items by default), `rtl` (read at keydown time) and the policy flags `orientation`, `loop` and `homeEnd`.
- `rovingTargetIndex` returns `null` when the key is not handled for the orientation, when `homeEnd` is off for Home/End, or when every item is skipped. It may return `current`, for example at an end without `loop`. The caller calls `preventDefault()` only for a non-`null` result and ignores keys while Alt, Ctrl or Meta is held.
- From `current = -1`, "next" is the first eligible item and "previous" is the last.
- `initialTabStop` returns the selected index when it is not skipped, else the first non-skipped index, else `-1`.
- Activation (selection follows focus, or manual) is a caller policy, never a helper concern.
- `dispatchItemUpdate` builds the event from `host.ownerDocument`, like `dispatchHostChange`, so it stays in the host's DOM realm. The event is internal and not part of any public contract.
- `shared` must not import from `components`.

Unit tests live in `tests/shared/roving-focus/`; the `dispatchItemUpdate` spec lives next to an existing component in `src/components/forms/au-input/tests/roving-focus.spec.tsx`.
