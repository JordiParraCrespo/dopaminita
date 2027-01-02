import { cn } from '@dopaminita/design-system-web';
import { PlushFace } from '@dopaminita/frontend-web';
import { GUARDIAN_CHARACTERS, type GuardianCharacter } from '@dopaminita/shared/constants/lock';

const nameOf = (character: GuardianCharacter) => character[0].toUpperCase() + character.slice(1);

/** The eight plushes a guardian can be. */
export function CharacterPicker({
  name,
  label,
  value,
  onChange,
}: {
  /** Groups the radios; one picker per form. */
  name: string;
  label: string;
  value: GuardianCharacter;
  onChange: (character: GuardianCharacter) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-sm text-ink-600">{label}</legend>
      <div className="grid grid-cols-4 gap-2">
        {GUARDIAN_CHARACTERS.map((character) => (
          <label
            key={character}
            className={cn(
              'flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl p-2 text-sm text-ink-600 transition-colors hover:bg-surface-hover',
              'has-checked:bg-accent-blue/20 has-checked:text-ink-900 has-checked:ring-2 has-checked:ring-accent-blue has-checked:ring-inset',
              'has-focus-visible:ring-2 has-focus-visible:ring-ring',
            )}
          >
            <input
              type="radio"
              name={name}
              value={character}
              checked={character === value}
              onChange={() => onChange(character)}
              className="sr-only"
            />
            <PlushFace character={character} className="size-14" />
            {nameOf(character)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
