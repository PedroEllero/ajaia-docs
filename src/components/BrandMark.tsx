type Props = {
  size?: number;
  className?: string;
};

/** Ajaia Docs mark: three lines of text with a caret on the last one. */
export function BrandMark({ size = 28, className }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect width="32" height="32" rx="8.5" fill="#0d1b2a" />
      <rect x="8" y="9" width="16" height="2.5" rx="1.25" fill="#ffffff" />
      <rect x="8" y="14.75" width="12" height="2.5" rx="1.25" fill="#ffffff" fillOpacity="0.7" />
      <rect x="8" y="20.5" width="6.5" height="2.5" rx="1.25" fill="#ffffff" fillOpacity="0.45" />
      <rect x="17" y="18.25" width="2.5" height="7" rx="1.25" fill="#3fd6a6" />
    </svg>
  );
}
