import { Component, Element, Host, Prop, State, forceUpdate, h } from '@stencil/core';
import { ICONS } from '../../../foundations/icons/icon.constants';
import { copyText } from '../../../shared/clipboard/clipboard';
import { announce } from '../../../shared/live-announcer';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  CODE_BLOCK_ANNOUNCE_KEY,
  CODE_BLOCK_DEFAULT_CODE_LABEL,
  CODE_BLOCK_DEFAULT_COPIED_LABEL,
  CODE_BLOCK_DEFAULT_COPY_FAILED_LABEL,
  CODE_BLOCK_DEFAULT_COPY_LABEL,
  CODE_BLOCK_FEEDBACK_DURATION,
  CODE_BLOCK_HIGHLIGHT_MAX_LENGTH,
} from './au-code-block.constants';
import type { CodeCopyState, CodeHighlighter } from './au-code-block.types';
import { parseHighlightLines } from './internal/highlight-lines';
import { toHighlightedLines } from './internal/highlight-result';
import type { HighlightFailure, LineSegment } from './internal/highlight-result';
import { normalizeCode } from './internal/normalize-code';
import { readLightSource } from './internal/light-source';

const LABEL_ID = 'label';

const REASON: Record<Exclude<HighlightFailure, 'none'>, string> = {
  'not-array': 'the result is not an array of tokens',
  'invalid-token': 'a token is not an object with a string "text"',
  mismatch: 'the token text does not add up to the code',
};

/** A trimmed non-blank string, else the fallback. */
const textOr = (value: unknown, fallback: string): string => {
  const text = typeof value === 'string' ? value.trim() : '';
  return text === '' ? fallback : text;
};

@Component({
  tag: 'au-code-block',
  styleUrl: 'au-code-block.scss',
  shadow: true,
})
export class AuCodeBlock {
  @Element() host!: HTMLElement;

  /**
   * The source when it is a string (an empty string included); otherwise the light DOM is the
   * source. It is declared `any`, not `string`: Stencil coerces a value into a `string` prop, so a
   * number would arrive as text instead of being rejected. A value that is not a string is read as unset.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  @Prop() code?: any;

  /** Language name shown in the header and passed to the highlighter. Blank falls back to the light-DOM class. */
  @Prop({ reflect: true }) language?: string;

  /** Header caption, for example a file name. Blank shows the language instead. */
  @Prop() label?: string;

  /** Turns code into tokens. A JavaScript property only (no attribute). */
  @Prop() highlighter?: CodeHighlighter;

  /** Shows a line-number gutter (not copied, not read by screen readers). */
  @Prop({ reflect: true, attribute: 'line-numbers' }) lineNumbers = false;

  /** Highlights lines: `1,3-5`. */
  @Prop({ attribute: 'highlight-lines' }) highlightLines?: string;

  /** Wraps long lines instead of scrolling horizontally. */
  @Prop({ reflect: true }) wrap = false;

  /** Hides the copy button. */
  @Prop({ reflect: true, attribute: 'no-copy' }) noCopy = false;

  /** Keeps the common indentation of the source. */
  @Prop({ attribute: 'no-dedent' }) noDedent = false;

  /** Visible text and accessible name of the copy button. */
  @Prop({ attribute: 'copy-label' }) copyLabel: string = CODE_BLOCK_DEFAULT_COPY_LABEL;

  /** Status text and announcement after a successful copy. */
  @Prop({ attribute: 'copied-label' }) copiedLabel: string = CODE_BLOCK_DEFAULT_COPIED_LABEL;

  /** Status text and announcement after a failed copy. */
  @Prop({ attribute: 'copy-failed-label' }) copyFailedLabel: string =
    CODE_BLOCK_DEFAULT_COPY_FAILED_LABEL;

  /** Accessible name of the scroll region when `label` is blank. */
  @Prop({ attribute: 'code-label' }) codeLabel: string = CODE_BLOCK_DEFAULT_CODE_LABEL;

  /** The highlighter's tokens for the current code, split into lines. Undefined means plain. */
  @State() private tokenLines: LineSegment[][] | undefined;

  /** The copy feedback, present only while it is shown (`copy-state` on the host). */
  @State() private copyState: CodeCopyState | undefined;

  /** True while the scroller overflows (or still has focus after it stopped): it is then a focusable region. */
  @State() private scrollable = false;

  private observer: MutationObserver | undefined;
  private loaded = false;
  /** The effective source of the current render (spec D2, D3, D4). */
  private view = { code: '', language: '' };
  private marked: ReadonlySet<number> = new Set();
  /** What the last highlight run was started for. A run starts when any of them changes. */
  private runCode: string | undefined;
  private runLanguage = '';
  private runHighlighter: CodeHighlighter | undefined;
  private runId = 0;
  private controller: AbortController | undefined;
  private scroller: HTMLElement | undefined;
  private codeElement: HTMLElement | undefined;
  private sizeObserver: ResizeObserver | undefined;
  private scrollerFocused = false;
  private copySequence = 0;
  private feedbackTimer: ReturnType<typeof setTimeout> | undefined;

  connectedCallback(): void {
    this.observe();
    if (!this.loaded) return;
    this.observeSize();
    this.copyState = undefined;
    forceUpdate(this);
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
    this.observer = undefined;
    this.sizeObserver?.disconnect();
    this.sizeObserver = undefined;
    this.clearFeedbackTimer();
  }

  componentWillRender(): void {
    this.warnAboutProperties();
    const fromProperty = typeof this.code === 'string';
    const light = fromProperty ? undefined : readLightSource(this.host);
    this.view = {
      code: normalizeCode(fromProperty ? this.code : light?.text, { dedent: !this.noDedent }),
      language: textOr(this.language, light?.language ?? ''),
    };
    const parsed = parseHighlightLines(
      this.highlightLines,
      this.view.code === '' ? 0 : this.view.code.split('\n').length,
    );
    this.marked = parsed.lines;
    if (parsed.invalid.length > 0) {
      this.warn(
        'highlight-lines',
        `Ignored invalid "highlight-lines" items: ${parsed.invalid.join(', ')}. Use numbers and ranges such as "1,3-5".`,
      );
    }
    const highlighter = typeof this.highlighter === 'function' ? this.highlighter : undefined;
    if (
      this.view.code !== this.runCode ||
      this.view.language !== this.runLanguage ||
      highlighter !== this.runHighlighter
    ) {
      this.runCode = this.view.code;
      this.runLanguage = this.view.language;
      this.runHighlighter = highlighter;
      this.startRun(highlighter);
    }
  }

  componentDidLoad(): void {
    this.loaded = true;
    this.observeSize();
  }

  componentDidRender(): void {
    this.measure();
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(
      this.host.ownerDocument,
      `au-code-block:${key}`,
      `[au-code-block] ${message}`,
    );
  }

  private warnAboutProperties(): void {
    if (this.code !== undefined && this.code !== null && typeof this.code !== 'string') {
      this.warn(
        'code',
        `The "code" property must be a string (got ${typeof this.code}). It is ignored and the light DOM is the source.`,
      );
    }
    if (
      this.highlighter !== undefined &&
      this.highlighter !== null &&
      typeof this.highlighter !== 'function'
    ) {
      this.warn(
        'highlighter-type',
        `The "highlighter" property must be a function (got ${typeof this.highlighter}). It is ignored.`,
      );
    }
  }

  /**
   * Watches the scroller and the code element (wrapping, font loading and highlighting change the
   * overflow without resizing the scroller, spec D11). Without `ResizeObserver` the overflow is
   * measured after each render only.
   */
  private observeSize(): void {
    if (this.sizeObserver || typeof ResizeObserver === 'undefined') return;
    if (!this.scroller || !this.codeElement) return;
    this.sizeObserver = new ResizeObserver(this.measure);
    this.sizeObserver.observe(this.scroller);
    this.sizeObserver.observe(this.codeElement);
  }

  /** The scroller is a focusable region only while it overflows; it keeps the attributes while focused. */
  private measure = (): void => {
    const scroller = this.scroller;
    if (!scroller) return;
    const overflows =
      scroller.scrollWidth > scroller.clientWidth || scroller.scrollHeight > scroller.clientHeight;
    if (!overflows && this.scrollerFocused) return;
    this.scrollable = overflows;
  };

  private handleScrollerFocus = (): void => {
    this.scrollerFocused = true;
  };

  private handleScrollerBlur = (): void => {
    this.scrollerFocused = false;
    this.measure();
  };

  private clearFeedbackTimer(): void {
    if (this.feedbackTimer === undefined) return;
    clearTimeout(this.feedbackTimer);
    this.feedbackTimer = undefined;
  }

  /**
   * Copies the normalized source (spec D7, D8). Only the latest click counts: each click takes a
   * sequence number, and a result that arrives after a later click has started changes neither the
   * state nor the announcement (its `au-copy` still fires, because the service owns it).
   */
  private handleCopy = async (): Promise<void> => {
    const sequence = ++this.copySequence;
    const result = await copyText(this.view.code, { target: this.host });
    if (sequence !== this.copySequence || !this.host.isConnected) return;
    const copied = result.ok;
    this.copyState = copied ? 'copied' : 'failed';
    announce(
      copied
        ? textOr(this.copiedLabel, CODE_BLOCK_DEFAULT_COPIED_LABEL)
        : textOr(this.copyFailedLabel, CODE_BLOCK_DEFAULT_COPY_FAILED_LABEL),
      { key: CODE_BLOCK_ANNOUNCE_KEY },
      this.host.ownerDocument,
    );
    this.clearFeedbackTimer();
    this.feedbackTimer = setTimeout(() => {
      this.feedbackTimer = undefined;
      this.copyState = undefined;
    }, CODE_BLOCK_FEEDBACK_DURATION);
  };

  /** One highlight run (spec section 3.2): the previous one is aborted and the code is plain meanwhile. */
  private startRun(highlighter: CodeHighlighter | undefined): void {
    const id = ++this.runId;
    this.controller?.abort();
    this.controller = undefined;
    this.tokenLines = undefined;
    const { code, language } = this.view;
    if (!highlighter || code === '') return;
    if (code.length > CODE_BLOCK_HIGHLIGHT_MAX_LENGTH) {
      this.warn(
        'too-long',
        `The code is longer than the highlight limit of ${CODE_BLOCK_HIGHLIGHT_MAX_LENGTH} characters, so it is shown without highlighting.`,
      );
      return;
    }
    const controller = new AbortController();
    this.controller = controller;
    let result: ReturnType<CodeHighlighter>;
    try {
      result = highlighter({ code, language, signal: controller.signal });
    } catch (error) {
      this.failRun('the highlighter threw', error);
      return;
    }
    if (typeof (result as PromiseLike<unknown> | null)?.then === 'function') {
      (result as PromiseLike<unknown>).then(
        (settled) => {
          if (id === this.runId) this.settleRun(settled, code);
        },
        (error: unknown) => {
          if (id === this.runId) this.failRun('the highlighter rejected', error);
        },
      );
      return;
    }
    this.settleRun(result, code);
  }

  private settleRun(result: unknown, code: string): void {
    const outcome = toHighlightedLines(result, code);
    if (outcome.ok) this.tokenLines = outcome.lines;
    else if (outcome.reason !== 'none') this.failRun(REASON[outcome.reason]);
  }

  private failRun(reason: string, error?: unknown): void {
    this.tokenLines = undefined;
    this.warn(
      'highlighter',
      `The highlighter failed (${reason}); the code is shown without highlighting.${error === undefined ? '' : ` ${String(error)}`}`,
    );
  }

  /** Re-reads the light DOM when it changes, but only while it is the source (spec D2). */
  private observe(): void {
    if (this.observer || typeof MutationObserver === 'undefined') return;
    this.observer = new MutationObserver(() => {
      if (typeof this.code !== 'string') forceUpdate(this);
    });
    this.observer.observe(this.host, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  private renderLines(code: string) {
    const nodes: Array<ReturnType<typeof h> | string> = [];
    const lines = this.tokenLines;
    code.split('\n').forEach((text, index) => {
      if (index > 0) nodes.push('\n');
      const segments = lines?.[index];
      const content = segments
        ? segments.map((segment) =>
            'scope' in segment ? (
              <span part={segment.scope ? `token token-${segment.scope}` : 'token'}>
                {segment.text}
              </span>
            ) : (
              segment.text
            ),
          )
        : text;
      nodes.push(
        this.marked.has(index + 1) ? (
          <mark part="line line-highlighted">{content}</mark>
        ) : (
          <span part="line">{content}</span>
        ),
      );
    });
    return nodes;
  }

  render() {
    const { code, language } = this.view;
    const caption = textOr(this.label, language);
    const empty = code === '';
    const showCopy = !this.noCopy && !empty;
    const showHeader = caption !== '' || showCopy;
    const state = this.copyState;
    const statusText =
      state === 'copied'
        ? textOr(this.copiedLabel, CODE_BLOCK_DEFAULT_COPIED_LABEL)
        : state === 'failed'
          ? textOr(this.copyFailedLabel, CODE_BLOCK_DEFAULT_COPY_FAILED_LABEL)
          : '';
    const icon =
      state === 'copied'
        ? ICONS.outline.copyCheck
        : state === 'failed'
          ? ICONS.outline.circleX
          : ICONS.outline.copy;

    return (
      <Host
        {...(empty ? { empty: '' } : {})}
        {...(this.tokenLines ? { highlighted: '' } : {})}
        {...(state ? { 'copy-state': state } : {})}
        {...(this.scrollable ? { scrollable: '' } : {})}
      >
        <div part="base">
          {showHeader && (
            <div part="header">
              {caption !== '' && (
                <span part="label" id={LABEL_ID}>
                  {caption}
                </span>
              )}
              {showCopy && (
                <span part="copy-status" aria-hidden="true">
                  {statusText}
                </span>
              )}
              {showCopy && (
                <button
                  part="copy-button"
                  type="button"
                  onClick={this.handleCopy}
                  {...(caption !== '' ? { 'aria-describedby': LABEL_ID } : {})}
                >
                  <au-icon icon={icon} decorative />
                  <span part="copy-label">
                    {textOr(this.copyLabel, CODE_BLOCK_DEFAULT_COPY_LABEL)}
                  </span>
                </button>
              )}
            </div>
          )}
          <div
            part="scroller"
            ref={(element) => {
              this.scroller = element;
            }}
            onFocus={this.handleScrollerFocus}
            onBlur={this.handleScrollerBlur}
            {...(this.scrollable
              ? {
                  tabindex: '0',
                  role: 'group',
                  'aria-label': textOr(
                    this.label,
                    textOr(this.codeLabel, CODE_BLOCK_DEFAULT_CODE_LABEL),
                  ),
                }
              : {})}
          >
            <pre part="pre" dir="ltr">
              <code
                part="code"
                ref={(element) => {
                  this.codeElement = element;
                }}
                style={{
                  '--_aurora-code-block-digits': String(code.split('\n').length).length.toString(),
                }}
                {...(language !== '' ? { 'data-language': language } : {})}
              >
                {this.renderLines(code)}
              </code>
            </pre>
          </div>
        </div>
      </Host>
    );
  }
}
