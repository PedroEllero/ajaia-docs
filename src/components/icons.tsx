import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Icon({
  children,
  className = "size-4",
  strokeWidth = 1.75,
  ...props
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 15V4.5m0 0-4 4m4-4 4 4" />
      <path d="M5 14.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3.5" />
    </Icon>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 12h14m-5.5-5.5L19 12l-5.5 5.5" />
    </Icon>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m9.5 6 6 6-6 6" />
    </Icon>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m6 9.5 6 6 6-6" />
    </Icon>
  );
}

export function MoreHorizontalIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function DocumentIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <path d="M8.75 8h6.5M8.75 12h6.5M8.75 16h3.5" />
    </Icon>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="8" r="3.25" />
      <path d="M3.5 19.5v-.75A4.75 4.75 0 0 1 8.25 14h1.5a4.75 4.75 0 0 1 4.75 4.75v.75" />
      <path d="M18.5 8.5v6M21.5 11.5h-6" />
    </Icon>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.75 12S6.25 5.75 12 5.75 21.25 12 21.25 12 17.75 18.25 12 18.25 2.75 12 2.75 12Z" />
      <circle cx="12" cy="12" r="2.75" />
    </Icon>
  );
}

export function LogOutIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9.5 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3.5" />
      <path d="M15.5 16.5 20 12l-4.5-4.5M20 12H9.5" />
    </Icon>
  );
}

export function XIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </Icon>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M12 7.75v5M12 16.25h.01" />
    </Icon>
  );
}

/* Formatting glyphs: slightly heavier stroke so they read at 16px. */

export function BoldIcon(props: IconProps) {
  return (
    <Icon strokeWidth={2.1} {...props}>
      <path d="M7 5h5.75a3.5 3.5 0 0 1 0 7H7zM7 12h6.75a3.5 3.5 0 0 1 0 7H7z" />
    </Icon>
  );
}

export function ItalicIcon(props: IconProps) {
  return (
    <Icon strokeWidth={2} {...props}>
      <path d="M10.5 5H18M6 19h7.5M14.5 5l-5 14" />
    </Icon>
  );
}

export function UnderlineIcon(props: IconProps) {
  return (
    <Icon strokeWidth={2} {...props}>
      <path d="M7 4.5V10a5 5 0 0 0 10 0V4.5M5.5 20h13" />
    </Icon>
  );
}

export function Heading1Icon(props: IconProps) {
  return (
    <Icon strokeWidth={2} {...props}>
      <path d="M3.5 6v12M11.5 6v12M3.5 12h8M16.5 10.25 19 8.5V18" />
    </Icon>
  );
}

export function Heading2Icon(props: IconProps) {
  return (
    <Icon strokeWidth={2} {...props}>
      <path d="M3.5 6v12M11.5 6v12M3.5 12h8" />
      <path d="M15.75 10.5a2.4 2.4 0 0 1 4.6.9c0 2.1-4.6 3.6-4.6 6.6h4.75" />
    </Icon>
  );
}

export function TextIcon(props: IconProps) {
  return (
    <Icon strokeWidth={2} {...props}>
      <path d="M5.5 7.5V5h13v2.5M12 5v14M9.25 19h5.5" />
    </Icon>
  );
}

export function BulletListIcon(props: IconProps) {
  return (
    <Icon strokeWidth={2} {...props}>
      <path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h10" />
      <circle cx="4.75" cy="6.5" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="4.75" cy="12" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="4.75" cy="17.5" r="1.15" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function OrderedListIcon(props: IconProps) {
  return (
    <Icon strokeWidth={2} {...props}>
      <path d="M10.5 6.5h9M10.5 12h9M10.5 17.5h9" />
      <path d="M4 5.25 5.5 4.5v5" strokeWidth={1.6} />
      <path d="M3.75 14.4a1.45 1.45 0 0 1 2.8.5c0 1.2-2.8 1.9-2.8 3.6h2.9" strokeWidth={1.6} />
    </Icon>
  );
}
