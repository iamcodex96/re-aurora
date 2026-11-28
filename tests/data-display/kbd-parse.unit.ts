// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseKbdKeys } from '../../src/components/data-display/au-kbd/internal/parse';

/** The id of a known key, else the text of the token: the shape the spec writes as `[mod, K]`. */
const read = (input: unknown): { tokens: string[]; malformed: boolean } => {
  const result = parseKbdKeys(input);
  return {
    tokens: result.tokens.map((token) => token.id ?? token.text),
    malformed: result.malformed,
  };
};

describe('Given parseKbdKeys (spec phase5-step9-kbd, KD-D2)', () => {
  it('AC-9.KBU1 When keys is written with plus signs, Then the tokens keep the written order and none is malformed', () => {
    expect(read('Mod+K')).toEqual({ tokens: ['mod', 'K'], malformed: false });
    expect(read(' mod + shift + p ')).toEqual({ tokens: ['mod', 'shift', 'P'], malformed: false });
    expect(read('Shift+Alt+ArrowUp')).toEqual({
      tokens: ['shift', 'alt', 'up'],
      malformed: false,
    });
  });

  it('AC-9.KBU1 When the plus key is written, Then a lone +, a trailing ++ and the name Plus all give the plus key', () => {
    expect(read('Ctrl++')).toEqual({ tokens: ['ctrl', 'plus'], malformed: false });
    expect(read('+')).toEqual({ tokens: ['plus'], malformed: false });
    expect(read('Ctrl+Plus')).toEqual({ tokens: ['ctrl', 'plus'], malformed: false });
  });

  it('AC-9.KBU1 When tokens are aliases, letters, function keys or unknown, Then they resolve or normalize case-insensitively', () => {
    expect(read('ESC')).toEqual({ tokens: ['escape'], malformed: false });
    expect(read('Shift+ArrowUp')).toEqual({ tokens: ['shift', 'up'], malformed: false });
    expect(read('f5')).toEqual({ tokens: ['F5'], malformed: false });
    expect(read('Alt+é')).toEqual({ tokens: ['alt', 'É'], malformed: false });
    expect(read('Hyper+K')).toEqual({ tokens: ['Hyper', 'K'], malformed: false });
  });

  it('AC-9.KBU1 When a token is unknown, Then it keeps its text as written and has no id', () => {
    const [token] = parseKbdKeys('Hyper').tokens;
    expect(token).toEqual({ id: null, text: 'Hyper' });
  });

  it('AC-9.KBU1 When a token is empty, Then it is dropped and the input is malformed', () => {
    expect(read('Ctrl+')).toEqual({ tokens: ['ctrl'], malformed: true });
    expect(read('+K')).toEqual({ tokens: ['K'], malformed: true });
    expect(read('Ctrl++K')).toEqual({ tokens: ['ctrl', 'K'], malformed: true });
  });

  it('AC-9.KBU1 When the input is blank or not a string, Then there are no tokens and it is not malformed', () => {
    expect(read('')).toEqual({ tokens: [], malformed: false });
    expect(read('   ')).toEqual({ tokens: [], malformed: false });
    expect(read(undefined)).toEqual({ tokens: [], malformed: false });
    expect(read(42)).toEqual({ tokens: [], malformed: false });
  });
});
