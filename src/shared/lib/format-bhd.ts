const bhd = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

export function formatBhd(amount: number): string {
  return bhd.format(amount);
}
