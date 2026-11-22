import { MARGIN, PADDING } from '../../../foundations/constants';

export const CONTAINER_SIZE = {
  small: 'small',
  medium: 'medium',
  large: 'large',
  extraLarge: 'extraLarge',
  wide: 'wide',
  fluid: 'fluid',
} as const;

export const CONTAINER_SIZES = CONTAINER_SIZE;

export type ContainerSize = (typeof CONTAINER_SIZE)[keyof typeof CONTAINER_SIZE];
export type ContainerGutter = (typeof PADDING)[keyof typeof PADDING];
export type ContainerMargin = (typeof MARGIN)[keyof typeof MARGIN];

export function isContainerSize(
  value: unknown,
): value is (typeof CONTAINER_SIZE)[keyof typeof CONTAINER_SIZE] {
  return Object.values(CONTAINER_SIZE).some((size) => size === value);
}

export function isContainerGutter(value: unknown): value is (typeof PADDING)[keyof typeof PADDING] {
  return Object.values(PADDING).some((gutter) => gutter === value);
}

export function isContainerMargin(value: unknown): value is (typeof MARGIN)[keyof typeof MARGIN] {
  return Object.values(MARGIN).some((margin) => margin === value);
}

export function toContainerSpacingClass(value: string): string {
  return value.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`);
}
