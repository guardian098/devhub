interface IconProps {
  name: string;
  className?: string;
}

/** Иконка из локального Lucide-спрайта (см. client/public/icons.svg). */
function Icon({ name, className }: IconProps) {
  return (
    <svg
      className={className ? `icon ${className}` : 'icon'}
      aria-hidden="true"
      focusable="false"
    >
      <use href={`/icons.svg#${name}`} />
    </svg>
  );
}

export default Icon;
