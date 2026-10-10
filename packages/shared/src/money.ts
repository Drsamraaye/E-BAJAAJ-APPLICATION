/** Money is stored as integer santim (1 ETB = 100 santim). Never use floats for money. */
export const SANTIM_PER_ETB = 100;

export function etbToSantim(etb: number): number {
  return Math.round(etb * SANTIM_PER_ETB);
}

export function santimToEtb(santim: number): number {
  return santim / SANTIM_PER_ETB;
}

export function formatEtb(santim: number): string {
  const etb = santimToEtb(santim);
  return `${Number.isInteger(etb) ? etb.toString() : etb.toFixed(2)} ETB`;
}
