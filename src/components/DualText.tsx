import { tDual, type TranslationKey } from '../lib/localization';
import { useTvarita } from '../context/TvaritaContext';

interface DualTextProps {
  tKey: TranslationKey;
  vars?: Record<string, string | number>;
  className?: string;
  subtitleClassName?: string;
  inline?: boolean;
}

export function DualText({
  tKey,
  vars,
  className = '',
  subtitleClassName = '',
  inline = false,
}: DualTextProps) {
  const { language } = useTvarita();
  const { native, english, showSubtitle } = tDual(language, tKey, vars);

  if (inline) {
    return (
      <span className={className}>
        {native}
        {showSubtitle && (
          <span className={`ms-1.5 text-[11px] font-normal text-slate-500 ${subtitleClassName}`}>
            ({english})
          </span>
        )}
      </span>
    );
  }

  return (
    <span className={`block ${className}`}>
      <span className="block">{native}</span>
      {showSubtitle && (
        <span
          dir="ltr"
          className={`mt-0.5 block text-xs font-normal leading-snug text-slate-500 ${subtitleClassName}`}
        >
          {english}
        </span>
      )}
    </span>
  );
}
