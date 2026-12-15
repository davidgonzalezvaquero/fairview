import { redactNames } from '../redactNames';

const names = ['Lucía Gómez', 'Juan de la Cruz'];

describe('redactNames', () => {
  it('redacts full names and name parts ignoring case and accents', () => {
    expect(redactNames("LUCIA GOMEZ's plan, by lucía.gomez and Cruz", names)).toBe(
      "[name]'s plan, by [name].[name] and [name]",
    );
  });

  it('keeps lower-case particles and words that only contain a name', () => {
    expect(redactNames('Notes de la release for Cruzada', names)).toBe(
      'Notes de la release for Cruzada',
    );
  });
});
