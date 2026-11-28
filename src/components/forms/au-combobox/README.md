# au-combobox

A themeable, form-associated editable combobox with a popup listbox (ARIA 1.2, the APG "list autocomplete with automatic selection" pattern). Options are data set by a property, can be filtered locally or loaded asynchronously, result counts are announced through the document live region, and the selected option's `value` is the form value. Use it for the API reference search, a command palette and long option lists that need filtering. For a short, unfiltered list use `au-select`. The spec is `docs/specs/phase5-step7-form-action.md`, section 5.

## Usage

```html
<au-combobox name="country" label="Country" placeholder="Search a country"></au-combobox>
```

```ts
import '@re-code/aurora/forms/au-combobox';

const combobox = document.querySelector('au-combobox');
combobox.options = [
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France', disabled: true },
  { value: 'fi', label: 'Finland', description: 'Suomi' },
];
combobox.addEventListener('change', () => console.log(combobox.value));
```

## Properties

| Property                                                                 | Type                              | Default    | Description                                                                                                               |
| ------------------------------------------------------------------------ | --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| `name`, `form`                                                           | `string`                          | -          | Form field name and the ID of an externally associated form (reflected).                                                  |
| `label`, `placeholder`                                                   | `string`                          | -          | Visible label (a native `<label for>` in the same shadow tree) and the input placeholder.                                 |
| `value`                                                                  | `string`                          | `''`       | Mutable. The selected option's `value`; `''` is no selection. Never normalized against `options` (they may be loading).   |
| `query`                                                                  | `string`                          | `''`       | Mutable. The text in the input.                                                                                           |
| `options`                                                                | `ComboboxOption[]`                | `[]`       | **JS only.** `{ value, label, disabled?, description? }`. Set a new array to re-render (a mutated array is not observed). |
| `filter`                                                                 | `contains \| starts-with \| none` | `contains` | Reflected. `none` shows `options` as given (the async mode). An invalid value is `contains`.                              |
| `open`                                                                   | `boolean`                         | `false`    | Reflected, mutable. The popup state. Setting it opens or closes the popup and dispatches nothing.                         |
| `loading`                                                                | `boolean`                         | `false`    | Reflected. Sets `aria-busy` on the listbox and shows (and announces) the loading text.                                    |
| `required`, `disabled`, `readonly`, `invalid`                            | `boolean`                         | `false`    | Reflected. A read-only combobox never opens its popup.                                                                    |
| `hint`, `error`, `invalid-message`, `aria-label`                         | `string`                          | -          | As in `au-input`. `aria-label` names the input and the listbox when there is no `label`.                                  |
| `results-label`, `one-result-label`, `no-results-label`, `loading-label` | `string`                          | see below  | Localizable texts. Trimmed; blank falls back to the default. `{count}` is replaced by the localized number.               |
| `size`                                                                   | `small \| medium \| large`        | `medium`   | Reflected. Density.                                                                                                       |

Defaults of the texts: `{count} results`, `1 result`, `No results` and `Loading…`.

**Options (CX-D2).** An entry that is not an object, or that lacks a string `value` or a non-blank `label`, is dropped with one warning per document (`au-combobox:option`). With a repeated `value` the first entry wins. There is no light-DOM `<option>` source in v1.

**Filtering (CX-D3).** The label is compared case-insensitively after `toLocaleLowerCase` of the closest `lang` and NFKD normalization with the combining marks removed, so `e` matches `é`. An empty query shows every option, and so does an unedited one: while the input shows the selected option's label and the user has not edited it since the last commit, revert or programmatic write, the popup lists every option with the selected one active. The first user edit starts filtering.

## Events

There is **no custom event**. Typing produces the inner input's native `input` event, which is composed and reaches the host with the host as `target`; `query` is updated before a listener runs (read `host.query`). A **commit** produces one composed, bubbling host `change`, and only when `value` actually changed. Setting `value`, `query`, `options` or `open` from code, form reset and state restore dispatch nothing. See `docs/EVENTS.md`.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the input.

## Value model

- **Commit.** Enter with an active option, or a click on an enabled option, sets `value` to the option's value and `query` to its label, closes the popup and dispatches `change` when `value` changed.
- **Clearing.** When the user empties the input and then blurs it or presses Enter, `value` becomes `''` and `change` fires if it was non-empty.
- **Revert.** On blur with any other text, `query` goes back to the selected option's label (or `''`) and no event fires. There are no custom values in v1.
- **Label of a value.** When an option with the `value` is present (now, or after a later `options` write) and the input is not focused, `query` becomes its label.
- **Automatic selection.** While the popup is open, the first enabled option is active after every change of the filtered list; Enter picks it. DOM focus never leaves the input; `aria-activedescendant` points at the active option.

## Async options

The component does not debounce or fetch. Races are the consumer's:

```ts
const combobox = document.querySelector('au-combobox');
combobox.filter = 'none'; // or filter="none"
let controller;

combobox.addEventListener('input', async () => {
  controller?.abort();
  controller = new AbortController();
  combobox.loading = true;
  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(combobox.query)}`, {
      signal: controller.signal,
    });
    combobox.options = await response.json();
    combobox.loading = false;
  } catch (error) {
    if (error.name !== 'AbortError') combobox.loading = false;
  }
});
```

While `loading` is true the combobox announces only the loading text. Once it is false, the result count is announced when it differs from the last announced count.

## Keyboard

| Key                              | Behavior                                                                                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ArrowDown                        | Closed: opens (the active option is the selected one, else the first). Open: next enabled option, wrapping.                                                   |
| ArrowUp                          | Closed: opens on the last enabled option. Open: previous enabled option, wrapping.                                                                            |
| Alt+ArrowDown, Alt+ArrowUp       | Opens without moving; closes.                                                                                                                                 |
| Enter                            | An emptied input with a selection clears it and closes (one `change`). Otherwise, open with an active option: commits. Otherwise closes. Closed: not handled. |
| Escape                           | Open: closes and is prevented. Closed: not handled and not prevented, so an enclosing dialog receives it.                                                     |
| Tab                              | Closes without a commit (blur applies the revert and clearing rules).                                                                                         |
| Home, End, ArrowLeft, ArrowRight | Native caret keys.                                                                                                                                            |
| Printable characters             | Native typing; the popup opens.                                                                                                                               |

A click on the input or the chevron opens the popup. A `pointerdown` inside the popup keeps focus in the input. A click on an enabled option commits it. A `pointerdown` outside closes the popup.

## Popup

`[part=popup]` is `popover="manual"`, shown with `showPopover({ source })` so the field is its implicit anchor, placed at `bottom-start` with a block flip, at least as wide as the field and in the top layer (it is not clipped by an `overflow: hidden` ancestor). Where CSS anchor positioning is missing, the shared script positioner places it. Without the Popover API the popup renders in flow under the field, toggled with `hidden`, with one warning (`au-combobox:popover`). It scrolls past `--aurora-combobox-popup-max-block-size`.

**Inside a modal `au-dialog`** the popup is a flat-tree descendant of the dialog, so it is not inert. Escape while the popup is open is prevented on the `keydown`, so only the popup closes; the next Escape closes the dialog.

## Form behavior

`au-combobox` is a form-associated custom element. `name` and `value` participate in `FormData` (nothing when `value` is `''`). `required` makes an empty selection invalid (`valueMissing`, anchored on the input). `disabled` and a disabled ancestor `fieldset` disable the input and submit nothing. Reset restores the initial `value` and its label without dispatching events; state restore restores the user's `value`. `invalid` or `error` is a custom invalid: the message is the trimmed `error`, then the trimmed `invalid-message`, then `Please check this field.`.

## CSS custom properties

Each falls back to the global semantic tokens and then to a literal.

`--aurora-combobox-background`, `-border`, `-border-hover`, `-border-focus`, `-border-invalid`, `-radius`, `-color`, `-font-family`, `-label-color`, `-hint-color`, `-error-color`, `-required-color`, `-chevron-color`, `-popup-background`, `-popup-border-color`, `-popup-border-width`, `-popup-offset`, `-popup-shadow`, `-popup-max-block-size`, `-option-padding`, `-option-active-background`, `-option-selected-color` (also the color of the active option's bar), `-option-description-color`, `-disabled-background`, `-disabled-opacity`, `-focus-ring` and `-transition-duration`.

The popup surface is opaque in every theme (a translucent surface token keeps its channels and the alpha is forced to 1).

## CSS Shadow Parts

`label`, `field`, `input`, `chevron`, `popup`, `listbox`, `option`, `option-label`, `option-description`, `status`, `hint` and `error`.

## Constants

`COMBOBOX_FILTER`, `COMBOBOX_SIZE`, `COMBOBOX_DEFAULT_LABELS` and the guards `isComboboxFilter` and `isComboboxSize` are published at `@re-code/aurora/forms/au-combobox/constants`. The types `ComboboxOption` and `AuComboboxProps` are exported from the entrypoint.

## Accessibility

- **Roles.** The input is the `combobox` (`aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, `aria-activedescendant`), the popup holds a `listbox` named like the input, and each result is an `option` with `aria-selected` on the committed one and `aria-disabled` when disabled. Every IDREF stays in one shadow root.
- **Announcements.** The result count is polite, through the document live region, when the popup opens and when the count of rendered options changes while it is open. Disabled options count, because they are visible and reachable. Nothing is announced while closed. The visible `[part=status]` shows the loading or no-results text and is not a live region.
- **Cues beyond color.** The selected option shows a check mark; the active option shows a background and a 2px inline-start bar.
- **Forced colors.** The field border is `FieldText`, the active option `Highlight` on `HighlightText`, disabled `GrayText`, invalid `Mark` with a thicker border, and the popup is `CanvasText` on `Canvas`.
- **Motion.** The popup opens without a transition and the border transitions are `0s` under `prefers-reduced-motion: reduce`.
- **RTL.** Layout uses logical properties; the chevron sits at the inline end.

## Non-goals

Multiple selection and chip input, custom free-text values, option groups, rich option content beyond `label` and `description`, an inline completion (`aria-autocomplete="both"`), a clear button, a component-owned debounce or fetch, virtualization of long lists, a light-DOM `<option>` source and a select-only combobox (use `au-select`). A standalone `au-listbox` is **not built** (spec 5.6): single selection is `au-radio-group` or `au-segmented-control`, multiple selection is `au-segmented-control multiple` or checkboxes, and a list of commands is `au-menu`.
