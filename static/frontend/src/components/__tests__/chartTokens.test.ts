import { brand, chartPaletteCss, installChartPalette } from '../chartTokens';

describe('chart palette', () => {
  it('gives every brand colour as a variable with the light hex as fallback', () => {
    expect(brand.teal300).toBe('var(--fv-chart-teal-300, #7FD1C9)');
    expect(brand.onTeal300).toBe('var(--fv-chart-on-teal-300, #172038)');
  });

  it('switches the variables to the dark palette under the dark ADS theme', () => {
    const css = chartPaletteCss();
    expect(css).toContain(':root { --fv-chart-self-amber: #F4A62A;');
    expect(css).toMatch(/html\[data-color-mode="dark"\] \{[^}]*--fv-chart-teal-300: #14B3A6;/);
    expect(css).toMatch(/html\[data-color-mode="dark"\] \{[^}]*--fv-chart-teal-100: #1D4F4B;/);
    expect(css).toContain('html [data-fv-heat="CLEARLY_LOWER"] { color: var(--fv-chart-on-teal-300');
  });

  it('adds the palette to the page only once', () => {
    const added: { id: string }[] = [];
    const doc = {
      getElementById: (id: string) => added.find((style) => style.id === id) ?? null,
      createElement: () => ({ id: '', textContent: '' }),
      head: { appendChild: (style: { id: string }) => added.push(style) },
    } as unknown as Document;

    installChartPalette(doc);
    installChartPalette(doc);

    expect(added).toHaveLength(1);
  });
});
