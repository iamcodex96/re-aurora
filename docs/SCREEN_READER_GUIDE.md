# Manual screen-reader guide (Phase 6)

For the person running the checks by hand. **None of these checks has been run.** The Phase 6 boxes in
`docs/ROADMAP.md` stay unchecked until someone fills the result column and ticks them.

## Setup

| Combination        | Platform | Notes                                                                              |
| ------------------ | -------- | ---------------------------------------------------------------------------------- |
| NVDA + Chrome      | Windows  | Free. Turn on the speech viewer (NVDA menu, Tools) to copy what is said.           |
| NVDA + Firefox     | Windows  | Same NVDA; test Firefox on its own, not through Chrome.                            |
| VoiceOver + Safari | macOS    | `Cmd+F5` toggles it. Open the Utility, Verbosity: high, and use the caption panel. |

1. `npm run storybook`, then open each story with `http://127.0.0.1:6006/iframe.html?id=<id>&viewMode=story`
   (the isolated frame, with no Storybook chrome). Find the id in the sidebar. Use the `Usage` story unless
   a row says otherwise.
2. Use browse mode (NVDA) or the VO cursor (`Ctrl+Option+arrows`) to read, and Tab or the arrow keys to
   operate. Note the browser and screen reader versions in the table at the end.
3. For each row write what was spoken. Mark **pass** when it matches "Expected", **differs** with the
   spoken text, or **fails**. Do not fix on the spot; list a finding for the owner.

Expected text is a guide: wording varies by screen reader. What must hold is the information: a name, a role,
a state and, where listed, a position.

## Components

Replace `<x>` rows' result with `NVDA/Chrome · NVDA/Firefox · VO/Safari`.

### au-button (B2: release blocking)

| Step                                               | Expected                                                                                                                        |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Tab to a button with `pressed="true"`              | name, "toggle button" or "button", "pressed"; said **once**                                                                     |
| Tab to a button with `expanded` and `haspopup` set | name, "button", "collapsed" or "expanded", "menu" or "has popup"                                                                |
| Toggle it with Space                               | The new state is announced                                                                                                      |
| Tab to a button with `controls` and `describedby`  | The description is read after the name                                                                                          |
| Tab to a link button with `current="page"`         | name, "link", "current page"                                                                                                    |
| Listen for the host                                | **No double announcement** and no extra "group" or "clickable" (the `generic` host). A double announcement blocks this contract |

### au-tabs

| Step                  | Expected                                                         |
| --------------------- | ---------------------------------------------------------------- |
| Tab into the tab list | tab name, "tab", "selected", "1 of N"; the list is named         |
| Arrow to the next tab | name, "tab", "selected", "2 of N"                                |
| Tab out of the list   | Focus lands in the panel, read as its tab's name and "tab panel" |
| Listen for the host   | No stray `aria-label` read as "group" on the host                |

### au-navbar and navigation

| Step                                                  | Expected                                            |
| ----------------------------------------------------- | --------------------------------------------------- |
| Landmark list (NVDA `D`, VO rotor)                    | A named "navigation" landmark                       |
| Narrow the window to collapse; tab to the menu button | name, "button", "collapsed"; after Enter "expanded" |
| Read the open panel                                   | Reading order follows the visual order              |
| Current link                                          | "current page" (or "current location")              |
| Items are not a list                                  | No "list with N items" (decision N6)                |

### au-sidebar-nav and au-nav-group

| Step                  | Expected                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| Tab to a group header | Announced as a disclosure or button with "collapsed/expanded" (the `summary` is inside a shadow root) |
| Group names           | Each group is named                                                                                   |
| Current link          | "current page"                                                                                        |

### au-breadcrumb

| Step                            | Expected                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Read the trail                  | Named "breadcrumb" navigation; separators are **silent**                                                  |
| Last item without `href` (BC6a) | Announced "current page". If not, write it down: the fallback is to warn when the last item has no `href` |

### au-toc

| Step                    | Expected                                                |
| ----------------------- | ------------------------------------------------------- |
| Activate a heading link | Focus moves to the heading and it is read               |
| Current entry           | `aria-current="location"` is read as "current location" |

### au-alert, au-toast and the announcer

| Step                                                                           | Expected                                                                                                |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `au-alert` Usage story, `dynamic` section: trigger the live update             | The new text is announced once (slotted light-DOM text in a shadow live region, especially VO + Safari) |
| First toast after the region is created                                        | Announced (the region exists only after the first call)                                                 |
| Show the same toast twice (dedupe)                                             | Re-announced, once each                                                                                 |
| `danger` toast                                                                 | Announced assertively                                                                                   |
| Open a modal `au-dialog`, then show a toast                                    | Announced after the region moves into the modal (R10 settle delay)                                      |
| Dismiss a toast before its text is written                                     | Nothing stale is spoken (spec 2.2)                                                                      |
| `announce()` and a toast at the same time; first text, a keyed re-announcement | Both are spoken, none lost                                                                              |

### au-dialog, drawer and menu

| Step                             | Expected                                                               |
| -------------------------------- | ---------------------------------------------------------------------- |
| Open the dialog                  | Its name and "dialog" are read; focus moves in                         |
| Close it                         | Focus returns to the trigger, which is read                            |
| Drawer: open and close           | Same as the dialog; the drawer navigation reads as navigation          |
| Menu: Tab to the trigger         | name, "menu button", "collapsed"                                       |
| Menu: open, arrow, type a letter | Item name, "menu item", typeahead moves; checkable items say "checked" |
| Menu: Tab out                    | Closes; focus goes on to the next control                              |

### au-combobox

| Step                           | Expected                                                                  |
| ------------------------------ | ------------------------------------------------------------------------- |
| Type to filter                 | The count of results is announced; the active option is read as you arrow |
| Loading state                  | "busy"/loading is announced and then the results                          |
| Combobox inside a modal dialog | The popup options are reachable and read                                  |

### au-number-input and au-field

| Step                               | Expected                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| Click a stepper                    | The spinbutton announces the new value                                        |
| Stepper buttons in browse mode     | Reachable, named "increase"/"decrease"                                        |
| `au-field` with label, hint, error | Label is the name; hint and error are read as the description                 |
| Make the error appear              | The error slotted into the polite live region in the shadow root is announced |

### au-slider and au-splitter

| Step                 | Expected                                                                         |
| -------------------- | -------------------------------------------------------------------------------- |
| Slider: arrow keys   | The value text (`aria-valuetext`) is spoken; vertical slider says "vertical"     |
| Decorative marks     | Not read                                                                         |
| Splitter: arrow keys | The value (percentage) is announced as it changes; name and orientation are read |

### au-code-block and clipboard

| Step                                        | Expected                                                       |
| ------------------------------------------- | -------------------------------------------------------------- |
| Copy button                                 | Named, with its description; activating gives **one** "Copied" |
| Scroll group                                | The scrollable region has a name                               |
| Line numbers                                | Silent                                                         |
| `mark` highlights                           | Not over-announced                                             |
| Fallback copy (disable the async clipboard) | Whether the brief textarea focus is spoken; record it          |

### au-avatar, au-divider, au-chip, au-accordion

| Step                                   | Expected                                                                                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Avatar with an image and with initials | Named once, not twice                                                                                                           |
| Divider with a label                   | The label is not read twice                                                                                                     |
| Chip: pressed state, remove button     | "pressed" is spoken; the remove button has a name; Delete/Backspace in browse mode; focus after removal is somewhere sensible   |
| Accordion item                         | The heading inside `summary`: heading level and "collapsed/expanded" are both spoken. If not, the fallback is APG `h3 > button` |

### au-card (link card) and icons

| Step                 | Expected                                          |
| -------------------- | ------------------------------------------------- |
| Link card, Tab to it | One link with the card's name, not several links  |
| Icon fallback slot   | A decorative icon is silent; a named icon is read |

## Results log

| Date | Tester | NVDA / Chrome | NVDA / Firefox | VoiceOver / Safari | Findings |
| ---- | ------ | ------------- | -------------- | ------------------ | -------- |
|      |        |               |                |                    |          |
