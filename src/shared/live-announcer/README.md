# Live-region announcer

`announce(text, options?, doc?)` writes `text` to a per-document live region. Its public surface is `@re-code/aurora/announcer` (`announce`, `cancelAnnouncement`, `ANNOUNCE_POLITENESS` and the types `AnnounceOptions` and `AnnouncePoliteness`, from `public.ts`; a `dist/collection` module wired like `./clipboard`, bundlers only). `disposeAnnouncer`, `AnnounceQueue` and the timings stay internal: disposal is test-only. The contract is in `docs/specs/phase5-step6-foundations.md`, section 3, and `docs/specs/phase5-step8-foundations.md`, section 2.

```ts
import { announce } from '../../../shared/live-announcer';

announce(result.ok ? copiedLabel : failedLabel, { key: 'au-code-block:copy' });
announce('3 results', { politeness: 'assertive' });
```

- **Region.** Created at the first accepted call (not before): a `div[data-aurora-live-announcer]`, visually hidden, whose open shadow root holds `div[role="status"][aria-atomic="true"]` (polite, the default) and `div[role="alert"][aria-atomic="true"]` (assertive). No `aria-live`. One per document, shared across bundles through `Symbol.for('@re-code/aurora/live-announcer@1')`.
- **Text.** Trimmed. A blank or non-string text, or a missing document, does nothing. A `key` replaces a pending text with the same key (a text already written is announced again).
- **Timing.** `AnnounceQueue` (`announce-queue.ts`, also the toast region's procedure) with the timings in `announce-timing.ts`: settle 250, gap 100, interval 500, clear 7000 ms.
- **Placement.** Checked on every `announce()` and before every write: the host is appended to the topmost modal dialog's insertion host (a flat-tree descendant), else `body`. A write waits while the host moves. A modal that cannot hold the host is remembered and then counts as no modal, with one warning.
- **Cancel.** `cancelAnnouncement(key, doc?)` drops a pending (not yet written) text with that key from both queues. A text already written is not affected, a blank key does nothing, and it never creates the announcer. The registry object `@1` gains an optional `cancel(key)` (additive, the key stays `@1`), so a copy from another bundle without it is skipped.
- **Disposal.** `disposeAnnouncer(doc)` drops pending texts, clears timers, removes the host and the registry entry. Specs call it in `afterEach`. No component does.
- **Used by** `au-code-block` (the copy status) and `au-combobox` (polite result counts and the loading text, keyed `au-combobox:<instance id>` so fast typing replaces a pending text).
- **Also used by** `au-stat` (`live="polite"` only: the composed text of a changed stat, keyed `au-stat:<instance id>`, never on first render or while the host is hidden, cancelled when `live` goes off or the stat is removed).
- **Also used by** `au-toast-region`, which announces every toast keyed `au-toast:<id>` and cancels its pending keys when it drops its state. **Not used by** `au-alert` (its body is the live region).
