/**
 * Package-level utility and foundation entrypoint.
 *
 * Stencil components are intentionally not exported from this file. They are
 * emitted as individual custom-element modules by the dist-custom-elements
 * output target and exposed through package subpath exports.
 */
export {
  BORDER_STYLES,
  BORDER_WIDTHS,
  BREAKPOINTS,
  FONT_FAMILIES,
  FONT_SIZES,
  FONT_WEIGHTS,
  LETTER_SPACINGS,
  LINE_HEIGHTS,
  MOTION_DURATIONS,
  MOTION_EASINGS,
  RADII,
  SHADOWS,
  SIZES,
  SPACING,
  SPACING_SCALE,
  WIDTHS,
  Z_INDEX,
} from './foundations/tokens/tokens.generated.mjs';

export {
  ALIGNMENT,
  COLOR,
  COLORS,
  ELEVATION,
  GAP,
  JUSTIFICATION,
  MARGIN,
  ORIENTATION,
  PADDING,
  PLACEMENT,
  POSITION,
  RADIUS,
  SIZE,
} from './foundations/constants';

export {
  COLOR_SCHEME,
  THEME,
  THEME_SYSTEM,
  applyTheme,
  readTheme,
  restoreTheme,
} from './foundations/themes/theme';

export type {
  ColorScheme,
  RestoreThemeOptions,
  Theme,
  ThemeInput,
  ThemeOptions,
  ThemeState,
} from './foundations/themes/theme';

export type {
  Alignment,
  Color,
  Colors,
  Elevation,
  Gap,
  Justification,
  Margin,
  Orientation,
  Padding,
  PaddingToken,
  MarginToken,
  GapToken,
  Placement,
  Position,
  Radius,
  Size,
} from './foundations/constants';

export type {
  BorderStyleToken,
  BorderWidthToken,
  BreakpointToken,
  FontFamilyToken,
  FontSizeToken,
  FontWeightToken,
  LetterSpacingToken,
  LineHeightToken,
  MotionDurationToken,
  MotionEasingToken,
  RadiusToken,
  ShadowToken,
  SizeToken,
  SpacingToken,
  SpacingScaleToken,
  WidthToken,
  ZIndexToken,
} from './foundations/tokens/tokens.generated.mjs';
