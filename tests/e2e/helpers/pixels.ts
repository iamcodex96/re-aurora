import type { Page } from '@playwright/test';

export interface PixelReading {
  /** `rgb(r, g, b)` strings of the requested points, offsets from the clip's top left. */
  pixels: string[];
  /** The columns, from the clip's left, that hold a thumb (a tall run of the thumb color). */
  thumb: { left: number; right: number } | null;
}

/**
 * Screenshot a box and read it in the page: the color of each point, and where the thumb is. The
 * thumb and the track fill are pseudo-elements that `getComputedStyle` does not report in Chromium,
 * so the painted pixels are the ground truth. The thumb is found as the columns where the thumb
 * border color spans at least 20 px from top to bottom (the track is thinner).
 */
export async function readPixels(
  page: Page,
  box: { x: number; y: number; width: number; height: number },
  points: Array<[number, number]>,
  thumbColor: string,
  vertical = false,
): Promise<PixelReading> {
  const shot = await page.screenshot({ clip: box });
  return page.evaluate(
    async ([base64, wanted, thumb, isVertical]) => {
      const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No 2d context.');
      context.drawImage(bitmap, 0, 0);
      const { data, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const at = (x: number, y: number): [number, number, number] => {
        const index = (Math.round(y) * width + Math.round(x)) * 4;
        return [data[index] ?? 0, data[index + 1] ?? 0, data[index + 2] ?? 0];
      };
      const target = (thumb.match(/\d+/g) ?? []).slice(0, 3).map(Number);
      const near = (x: number, y: number): boolean => {
        const pixel = at(x, y);
        return pixel.every((channel, index) => Math.abs(channel - (target[index] ?? 0)) <= 24);
      };
      // Walk the length of the control; the thumb has a long run of the border color across it.
      const length = isVertical ? height : width;
      const across = isVertical ? width : height;
      const runs: number[] = [];
      for (let position = 0; position < length; position += 1) {
        let first = -1;
        let last = -1;
        for (let offset = 0; offset < across; offset += 1) {
          const hit = isVertical ? near(offset, position) : near(position, offset);
          if (hit) {
            if (first < 0) first = offset;
            last = offset;
          }
        }
        if (first >= 0 && last - first >= 20) runs.push(position);
      }
      const rgb = (pixel: [number, number, number]): string => `rgb(${pixel.join(', ')})`;
      return {
        pixels: wanted.map(([x, y]) => rgb(at(x, y))),
        thumb: runs.length > 0 ? { left: Math.min(...runs), right: Math.max(...runs) } : null,
      };
    },
    [shot.toString('base64'), points, thumbColor, vertical] as const,
  );
}

/**
 * Screenshot a box and read it in the page: the `rgb(r, g, b)` color of each requested point
 * (offsets from the clip's top left) and, for each requested row, the color of every column. It is
 * the plain reader for painted pseudo-elements such as the `au-progress` fill, which
 * `getComputedStyle` does not report in Chromium.
 */
export async function readColors(
  page: Page,
  box: { x: number; y: number; width: number; height: number },
  points: Array<[number, number]>,
  rows: number[] = [],
): Promise<{ pixels: string[]; rows: string[][] }> {
  const shot = await page.screenshot({ clip: box });
  return page.evaluate(
    async ([base64, wanted, wantedRows]) => {
      const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No 2d context.');
      context.drawImage(bitmap, 0, 0);
      const { data, width } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const at = (x: number, y: number): string => {
        const index = (Math.round(y) * width + Math.round(x)) * 4;
        return `rgb(${data[index] ?? 0}, ${data[index + 1] ?? 0}, ${data[index + 2] ?? 0})`;
      };
      return {
        pixels: wanted.map(([x, y]) => at(x, y)),
        rows: wantedRows.map((y) => Array.from({ length: width }, (_, x) => at(x, y))),
      };
    },
    [shot.toString('base64'), points, rows] as const,
  );
}
