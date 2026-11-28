import { expect, test } from '@playwright/test';
import { applyTheme } from './helpers/button';
import { APPEARANCES, contrastFailures, paintThemedCanvas } from './helpers/contrast';
import { openStory } from './helpers/overlay';

/**
 * Contrast sweep (docs/specs/contrast-sweep.md): every static story of the feedback, forms and
 * data-display components, plus the badge and chip color variants, has no `color-contrast` failure
 * in the four themes and both schemes, on the themed canvas. A literal color that does not follow
 * the theme (the old `au-badge` `#a63838`) fails here before it ships.
 */
const COMPONENTS = [
  { title: 'Data Display/Badge', tag: 'au-badge' },
  { title: 'Data Display/Chip', tag: 'au-chip' },
  { title: 'Data Display/Avatar', tag: 'au-avatar' },
  { title: 'Data Display/Card', tag: 'au-card' },
  { title: 'Data Display/Accordion', tag: 'au-accordion' },
  { title: 'Data Display/Code Block', tag: 'au-code-block' },
  { title: 'Data Display/Kbd', tag: 'au-kbd' },
  { title: 'Data Display/List', tag: 'au-list' },
  { title: 'Data Display/Stat', tag: 'au-stat' },
  { title: 'Data Display/Table', tag: 'au-table' },
  { title: 'Feedback/Alert', tag: 'au-alert' },
  { title: 'Feedback/Progress', tag: 'au-progress' },
  { title: 'Feedback/Skeleton', tag: 'au-skeleton' },
  { title: 'Forms/Checkbox', tag: 'au-checkbox' },
  { title: 'Forms/Combobox', tag: 'au-combobox' },
  { title: 'Forms/Field', tag: 'au-field' },
  { title: 'Forms/Input', tag: 'au-input' },
  { title: 'Forms/Label', tag: 'au-label' },
  { title: 'Forms/Number Input', tag: 'au-number-input' },
  { title: 'Forms/Radio Group', tag: 'au-radio-group' },
  { title: 'Forms/Segmented Control', tag: 'au-segmented-control' },
  { title: 'Forms/Select', tag: 'au-select' },
  { title: 'Forms/Slider', tag: 'au-slider' },
  { title: 'Forms/Switch', tag: 'au-switch' },
  { title: 'Forms/Textarea', tag: 'au-textarea' },
] as const;

const STORIES = ['Playground', 'Variants', 'Usage'] as const;

for (const appearance of APPEARANCES) {
  test.describe(`Given the ${appearance.name} appearance`, () => {
    test.use({ colorScheme: appearance.emulated });

    for (const { title, tag } of COMPONENTS) {
      for (const story of STORIES) {
        test(`AC-CS1 When axe checks ${title} / ${story}, Then there is no color-contrast failure`, async ({
          page,
          request,
        }) => {
          await openStory(page, request, title, story, `${tag} >> nth=0`);
          await applyTheme(page, appearance);
          await paintThemedCanvas(page);
          await expect.poll(() => contrastFailures(page)).toEqual([]);
        });
      }
    }
  });
}
