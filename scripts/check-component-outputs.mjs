import { access, readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import ts from 'typescript';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const failures = [];

const componentSourceRoot = resolve(root, 'src/components');
for (const layer of await readdir(componentSourceRoot, { withFileTypes: true })) {
  if (!layer.isDirectory()) continue;
  const layerPath = resolve(componentSourceRoot, layer.name);
  for (const component of await readdir(layerPath, { withFileTypes: true })) {
    if (!component.isDirectory() || !component.name.startsWith('au-')) continue;

    const className = component.name
      .split('-')
      .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
      .join('');
    const sourcePath = `src/components/${layer.name}/${component.name}/${component.name}.tsx`;
    let source;
    try {
      source = await readFile(resolve(root, sourcePath), 'utf8');
    } catch {
      failures.push(`${sourcePath} is missing.`);
      continue;
    }

    const exportedDeclarations = [...source.matchAll(/^export\s+/gm)];
    if (
      exportedDeclarations.length !== 1 ||
      !new RegExp(`^export\\s+class\\s+${className}\\b`, 'm').test(source)
    ) {
      failures.push(
        `${sourcePath} must export only its decorated ${className} class. Move constants and types to sibling modules.`,
      );
    }
  }
}

for (const [subpath, entry] of Object.entries(manifest.exports ?? {})) {
  if (
    !/^\.\/(actions|forms|layout|navigation|data-display|feedback|overlays|primitives)\/[a-z0-9-]+$/.test(
      subpath,
    )
  )
    continue;

  for (const field of ['import', 'types']) {
    const target = entry?.[field];
    if (typeof target !== 'string' || !target.startsWith('./')) {
      failures.push(`package.json ${field} target missing for ${subpath}`);
      continue;
    }
    try {
      await access(resolve(root, target.slice(2)));
    } catch {
      failures.push(`${subpath} ${field} target does not exist: ${target}`);
    }
  }
}

const tokenEntry = manifest.exports?.['./tokens'];
if (
  !tokenEntry ||
  typeof tokenEntry.import !== 'string' ||
  typeof tokenEntry.require !== 'string' ||
  typeof tokenEntry.types !== 'string'
) {
  failures.push('The ./tokens export must expose ESM, CommonJS and TypeScript declarations.');
} else {
  const requiredRuntimeNames = [
    'SIZE',
    'PADDING',
    'MARGIN',
    'GAP',
    'ALIGNMENT',
    'JUSTIFICATION',
    'ORIENTATION',
    'POSITION',
    'PLACEMENT',
    'COLOR',
    'COLORS',
    'RADIUS',
    'ELEVATION',
    'SPACING_SCALE',
    'BORDER_WIDTHS',
    'BORDER_STYLES',
  ];
  const requiredTypeNames = [
    'Size',
    'Padding',
    'Margin',
    'Gap',
    'Alignment',
    'Justification',
    'Orientation',
    'Position',
    'Placement',
    'Color',
    'Colors',
    'Radius',
    'Elevation',
    'SpacingScaleToken',
    'BorderWidthToken',
    'BorderStyleToken',
  ];

  // Validate the actual ESM namespace rather than searching source text. This
  // also supports re-exports and other valid JavaScript export syntax.
  try {
    const esmPath = resolve(root, tokenEntry.import.slice(2));
    const esmModule = await import(`${pathToFileURL(esmPath).href}?check=${Date.now()}`);
    const esmNames = new Set(Object.keys(esmModule));
    for (const name of requiredRuntimeNames) {
      if (!esmNames.has(name))
        failures.push(`./tokens ESM output is missing shared constant ${name}.`);
    }
  } catch (error) {
    failures.push(
      `./tokens ESM output could not be imported: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  // Validate the CommonJS entry independently so package consumers using
  // require() receive the same public token constants.
  try {
    const require = createRequire(import.meta.url);
    const cjsPath = resolve(root, tokenEntry.require.slice(2));
    const cjsModule = require(cjsPath);
    for (const name of requiredRuntimeNames) {
      if (!Object.hasOwn(cjsModule, name))
        failures.push(`./tokens CommonJS output is missing shared constant ${name}.`);
    }
  } catch (error) {
    failures.push(
      `./tokens CommonJS output could not be loaded: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  // Ask the TypeScript compiler for the module's exported symbols. Text
  // matching misses legal `export { Type }` and `export type *` declarations.
  try {
    const declarationPath = resolve(root, tokenEntry.types.slice(2));
    const program = ts.createProgram([declarationPath], {
      noEmit: true,
      skipLibCheck: true,
      strict: true,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    });
    const declarationFile = program.getSourceFile(declarationPath);
    const moduleSymbol =
      declarationFile && program.getTypeChecker().getSymbolAtLocation(declarationFile);
    if (!moduleSymbol) {
      failures.push('./tokens TypeScript declarations do not resolve to an exported module.');
    } else {
      const exportedNames = new Set(
        program
          .getTypeChecker()
          .getExportsOfModule(moduleSymbol)
          .map((symbol) => symbol.getName()),
      );
      for (const name of requiredTypeNames) {
        if (!exportedNames.has(name))
          failures.push(`./tokens types output is missing shared type ${name}.`);
      }
    }
  } catch (error) {
    failures.push(
      `./tokens TypeScript declarations could not be checked: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

const publicConstantExports = [
  [
    './flux',
    {
      import: ['provideFlux', 'FLUX_RUNTIME_KEY'],
      types: ['provideFlux', 'FLUX_RUNTIME_KEY', 'FluxModules'],
    },
  ],
  [
    './announcer',
    {
      import: ['announce', 'cancelAnnouncement', 'ANNOUNCE_POLITENESS'],
      types: [
        'announce',
        'cancelAnnouncement',
        'ANNOUNCE_POLITENESS',
        'AnnounceOptions',
        'AnnouncePoliteness',
      ],
    },
  ],
  [
    './observers',
    {
      import: ['observeVisibility', 'observeSize', 'observeMedia', 'observeMutations'],
      types: [
        'observeVisibility',
        'observeSize',
        'observeMedia',
        'observeMutations',
        'Unobserve',
        'ObserveOptions',
        'ObserveVisibilityOptions',
        'ObserveSizeOptions',
        'VisibilityPolicy',
      ],
    },
  ],
  [
    './feedback/au-alert/constants',
    {
      import: ['ALERT_VARIANT', 'ALERT_LIVE', 'ALERT_DEFAULT_DISMISS_LABEL'],
      types: ['AlertVariant', 'AlertLive'],
    },
  ],
  [
    './feedback/au-progress/constants',
    {
      import: [
        'PROGRESS_SIZE',
        'PROGRESS_DEFAULT_MAX',
        'isProgressSize',
        'resolveProgress',
        'formatProgressPercent',
      ],
      types: ['ProgressSize', 'ProgressState'],
    },
  ],
  [
    './feedback/au-skeleton/constants',
    {
      import: [
        'SKELETON_SHAPE',
        'SKELETON_ANIMATION',
        'SKELETON_MAX_LINES',
        'normalizeSkeletonLines',
      ],
      types: ['SkeletonShape', 'SkeletonAnimation'],
    },
  ],
  [
    './feedback/au-toast/constants',
    {
      import: [
        'TOAST_VARIANT',
        'TOAST_LIVE',
        'TOAST_DISMISS_REASON',
        'TOAST_REGION_PLACEMENT',
        'TOAST_DEFAULT_DISMISS_LABEL',
      ],
      types: ['ToastVariant', 'ToastLive', 'ToastDismissReason', 'ToastRegionPlacement'],
    },
  ],
  [
    './feedback/au-toast/service',
    {
      import: ['showToast'],
      types: ['showToast', 'ToastOptions', 'ToastHandle'],
    },
  ],
  [
    './clipboard',
    {
      import: ['copyText', 'COPY_EVENT', 'COPY_METHOD', 'COPY_FAILURE_REASON'],
      types: ['copyText', 'CopyResult', 'CopyTextOptions', 'AuCopyDetail', 'CopyFailureReason'],
    },
  ],
  [
    './theme',
    {
      import: ['applyTheme', 'readTheme', 'restoreTheme', 'THEME', 'THEME_SYSTEM', 'COLOR_SCHEME'],
      types: [
        'applyTheme',
        'readTheme',
        'restoreTheme',
        'Theme',
        'ColorScheme',
        'ThemeState',
        'ThemeInput',
        'ThemeOptions',
      ],
    },
  ],
  [
    './overlays/au-dialog/constants',
    {
      import: [
        'DIALOG_SIZE',
        'DIALOG_SIZES',
        'DIALOG_PLACEMENT',
        'DIALOG_CLOSE_REASON',
        'DIALOG_DEFAULT_CLOSE_LABEL',
      ],
      types: ['DialogSize', 'DialogPlacement', 'DialogCloseReason'],
    },
  ],
  [
    './overlays/au-menu/constants',
    {
      import: [
        'MENU_CLOSE_REASON',
        'MENU_ITEM_TYPE',
        'MENU_PLACEMENT',
        'isMenuCloseReason',
        'isMenuItemType',
        'isMenuPlacement',
      ],
      types: ['MenuCloseReason', 'MenuItemType', 'MenuPlacement'],
    },
  ],
  [
    './overlays/au-popover/constants',
    {
      import: ['POPOVER_PLACEMENT', 'POPOVER_PLACEMENTS', 'POPOVER_CLOSE_REASON'],
      types: ['PopoverPlacement', 'PopoverCloseReason'],
    },
  ],
  [
    './overlays/au-tooltip/constants',
    {
      import: ['TOOLTIP_PLACEMENT', 'TOOLTIP_PLACEMENTS'],
      types: ['TooltipPlacement'],
    },
  ],
  [
    './data-display/au-accordion/constants',
    {
      import: ['ACCORDION_MODE', 'ACCORDION_DEFAULT_HEADING_LEVEL'],
      types: ['AccordionMode', 'AuToggleDetail', 'AccordionHeadingLevel'],
    },
  ],
  [
    './forms/au-segmented-control/constants',
    {
      import: [
        'SEGMENTED_CONTROL_ORIENTATION',
        'SEGMENTED_CONTROL_SIZE',
        'SEGMENTED_OPTION_MODE',
        'isSegmentedControlOrientation',
        'isSegmentedControlSize',
        'isSegmentedOptionMode',
      ],
      types: ['SegmentedControlOrientation', 'SegmentedControlSize', 'SegmentedOptionMode'],
    },
  ],
  [
    './forms/au-combobox/constants',
    {
      import: [
        'COMBOBOX_DEFAULT_LABELS',
        'COMBOBOX_FILTER',
        'COMBOBOX_SIZE',
        'isComboboxFilter',
        'isComboboxSize',
      ],
      types: ['ComboboxFilter', 'ComboboxSize'],
    },
  ],
  [
    './forms/au-slider/constants',
    {
      import: ['SLIDER_ORIENTATION', 'isSliderOrientation'],
      types: ['SliderOrientation'],
    },
  ],
  [
    './forms/au-number-input/constants',
    {
      import: [
        'NUMBER_INPUT_DECREMENT_LABEL',
        'NUMBER_INPUT_INCREMENT_LABEL',
        'NUMBER_INPUT_SIZE',
        'isNumberInputSize',
      ],
      types: ['NumberInputSize'],
    },
  ],
  [
    './data-display/au-avatar/constants',
    {
      import: ['AVATAR_SIZE', 'AVATAR_SHAPE', 'AVATAR_LOADING', 'AVATAR_DEFAULT_ICON'],
      types: ['AvatarSize', 'AvatarShape', 'AvatarLoading'],
    },
  ],
  [
    './data-display/au-kbd/constants',
    {
      import: ['KBD_PLATFORM', 'KBD_KEY', 'KBD_DEFAULT_NAMES'],
      types: ['KbdPlatform', 'KbdResolvedPlatform', 'KbdKeyId', 'KbdKeyNames'],
    },
  ],
  [
    './data-display/au-list/constants',
    {
      import: ['LIST_SIZE'],
      types: ['ListSize'],
    },
  ],
  [
    './data-display/au-stat/constants',
    {
      import: [
        'STAT_SIZE',
        'STAT_TREND',
        'STAT_INTENT',
        'STAT_LIVE',
        'STAT_DEFAULT_LABELS',
        'STAT_TREND_ICON',
      ],
      types: ['StatSize', 'StatTrend', 'StatIntent', 'StatLive'],
    },
  ],
  [
    './data-display/au-table/constants',
    {
      import: [
        'TABLE_SIZE',
        'TABLE_SORT_DIRECTION',
        'TABLE_SORT_ATTRIBUTE',
        'TABLE_NUMERIC_ATTRIBUTE',
        'TABLE_DEFAULT_LABEL',
      ],
      types: ['TableSize', 'TableSortDirection', 'AuSortDetail'],
    },
  ],
  [
    './data-display/au-badge/constants',
    {
      import: ['BADGE_COLOR', 'BADGE_VARIANT', 'BADGE_SIZE'],
      types: ['BadgeColor', 'BadgeVariant', 'BadgeSize'],
    },
  ],
  [
    './data-display/au-card/constants',
    {
      import: ['CARD_VARIANT', 'CARD_VARIANTS', 'CARD_PADDINGS'],
      types: ['CardVariant', 'CardPadding'],
    },
  ],
  [
    './data-display/au-chip/constants',
    {
      import: ['CHIP_SIZE', 'CHIP_VARIANT', 'CHIP_REMOVE_REASON', 'CHIP_DEFAULT_REMOVE_LABEL'],
      types: [
        'AuChipChangeDetail',
        'AuChipBeforeRemoveDetail',
        'ChipSize',
        'ChipVariant',
        'ChipRemoveReason',
      ],
    },
  ],
  [
    './data-display/au-code-block/constants',
    {
      import: [
        'CODE_TOKEN_SCOPE',
        'CODE_BLOCK_FEEDBACK_DURATION',
        'CODE_BLOCK_HIGHLIGHT_MAX_LENGTH',
      ],
      types: [
        'CodeHighlighter',
        'CodeToken',
        'CodeHighlightRequest',
        'CodeHighlightResult',
        'CodeTokenScope',
      ],
    },
  ],
  [
    './layout/au-divider/constants',
    {
      import: ['DIVIDER_ORIENTATION', 'DIVIDER_INSET', 'DIVIDER_ALIGN'],
      types: ['DividerOrientation', 'DividerInset', 'DividerAlign'],
    },
  ],
  [
    './layout/au-splitter/constants',
    {
      import: ['SPLITTER_ORIENTATION', 'SPLITTER_DEFAULT_LABEL', 'isSplitterOrientation'],
      types: ['SplitterOrientation'],
    },
  ],
  [
    './layout/au-container/constants',
    {
      import: ['CONTAINER_SIZE', 'CONTAINER_SIZES'],
      types: ['ContainerSize', 'ContainerGutter', 'ContainerMargin'],
    },
  ],
];
// AC-7.TH3 (package level, DD-46) and AC-8.OB12: the `./theme` and `./observers` runtime and type
// names are named after their criterion.
const CRITERIA = {
  './theme': 'AC-7.TH3',
  './observers': 'AC-8.OB12',
  './announcer': 'AC-8.AN9',
  './flux': 'AC-8.FX8',
};
const criterionOf = (subpath) => (CRITERIA[subpath] ? `${CRITERIA[subpath]}: ` : '');
for (const [subpath, required] of publicConstantExports) {
  const entry = manifest.exports?.[subpath];
  if (!entry || typeof entry.import !== 'string' || typeof entry.types !== 'string') {
    failures.push(
      `${criterionOf(subpath)}${subpath} must expose runtime and TypeScript sidecar modules.`,
    );
    continue;
  }
  for (const field of ['import', 'types']) {
    try {
      const content = await readFile(resolve(root, entry[field].slice(2)), 'utf8');
      for (const name of required[field]) {
        if (!new RegExp(`\\b${name}\\b`).test(content))
          failures.push(`${criterionOf(subpath)}${subpath} ${field} output is missing ${name}.`);
      }
    } catch {
      // The missing path is reported by the general package-entry check.
    }
  }
}

// Public shared modules whose runtime exports are exactly the listed names (AC-8.OB12): the
// inclusion check above would let an extra export through, and the targets are fixed by the spec.
function runtimeExportNames(source) {
  const file = ts.createSourceFile(
    'module.js',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  const names = new Set();
  for (const statement of file.statements) {
    if (ts.isExportDeclaration(statement)) {
      if (statement.isTypeOnly) continue;
      if (!statement.exportClause) names.add('*');
      else if (ts.isNamedExports(statement.exportClause))
        for (const element of statement.exportClause.elements)
          if (!element.isTypeOnly) names.add(element.name.text);
      continue;
    }
    if (ts.isExportAssignment(statement)) {
      names.add('default');
      continue;
    }
    const exported = ts
      .getModifiers(statement)
      ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
    if (!exported) continue;
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations)
        if (ts.isIdentifier(declaration.name)) names.add(declaration.name.text);
    } else if (
      (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) &&
      statement.name
    ) {
      names.add(statement.name.text);
    }
  }
  return names;
}
const exactSharedModules = [
  {
    subpath: './flux',
    criterion: 'AC-8.FX8',
    import: './dist/collection/integrations/flux/provide.js',
    types: './dist/types/integrations/flux/provide.d.ts',
    runtime: ['provideFlux', 'FLUX_RUNTIME_KEY'],
  },
  {
    subpath: './announcer',
    criterion: 'AC-8.AN9',
    import: './dist/collection/shared/live-announcer/public.js',
    types: './dist/types/shared/live-announcer/public.d.ts',
    runtime: ['announce', 'cancelAnnouncement', 'ANNOUNCE_POLITENESS'],
  },
  {
    subpath: './observers',
    criterion: 'AC-8.OB12',
    import: './dist/collection/shared/observers/index.js',
    types: './dist/types/shared/observers/index.d.ts',
    runtime: ['observeVisibility', 'observeSize', 'observeMedia', 'observeMutations'],
  },
];
for (const module of exactSharedModules) {
  const entry = manifest.exports?.[module.subpath];
  const prefix = `${module.criterion}: ${module.subpath}`;
  if (entry?.import !== module.import || entry?.types !== module.types) {
    failures.push(`${prefix} must point to ${module.import} with types at ${module.types}.`);
    continue;
  }
  try {
    const found = [
      ...runtimeExportNames(await readFile(resolve(root, module.import.slice(2)), 'utf8')),
    ].sort();
    const expected = [...module.runtime].sort();
    if (JSON.stringify(found) !== JSON.stringify(expected))
      failures.push(
        `${prefix} runtime exports must be exactly ${expected.join(', ')}; found ${found.join(', ') || 'none'}.`,
      );
  } catch {
    // The missing path is reported by the general package-entry check.
  }
}

for (const field of ['main', 'module', 'types', 'collection']) {
  const target = manifest[field];
  if (typeof target !== 'string') {
    failures.push(`package.json ${field} field is missing`);
    continue;
  }
  try {
    await access(resolve(root, target.replace(/^\.\//, '')));
  } catch {
    failures.push(`package.json ${field} target does not exist: ${target}`);
  }
}

const rootTypesExport = manifest.exports?.['.']?.types;
if (rootTypesExport !== manifest.types)
  failures.push('Root exports.types must match package.json types.');
if (manifest.types !== './dist/types/index.d.ts')
  failures.push('Root types must target ./dist/types/index.d.ts.');

if (failures.length) {
  console.error('Stencil package outputs are missing or inconsistent:\n- ' + failures.join('\n- '));
  process.exitCode = 1;
} else {
  console.log(
    'Stencil package outputs verified (runtime, declarations, collection and component subpaths).',
  );
}
