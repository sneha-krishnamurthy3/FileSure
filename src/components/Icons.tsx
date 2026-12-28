import type { SVGProps } from 'react';

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number };

function base({ size = 18, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
    ...rest,
  };
}

export function DownloadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3v12" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M4 17.5v1.75A1.75 1.75 0 0 0 5.75 21h12.5A1.75 1.75 0 0 0 20 19.25V17.5" />
    </svg>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 16V4" />
      <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
      <path d="M4 17.5v1.75A1.75 1.75 0 0 0 5.75 21h12.5A1.75 1.75 0 0 0 20 19.25V17.5" />
    </svg>
  );
}

export function ArrowDownIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      <path d="M12 14.5v2.5" />
    </svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.75 2.9 19.25a1.2 1.2 0 0 0 1.03 1.8h16.14a1.2 1.2 0 0 0 1.03-1.8L12 3.75Z" />
      <path d="M12 9.5v4.5" />
      <path d="M12 17.1v.2" />
    </svg>
  );
}

export function FileIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 2.75h7.5L19 8.25v11.5A1.5 1.5 0 0 1 17.5 21.25h-11.5A1.5 1.5 0 0 1 4.5 19.75V4.25A1.5 1.5 0 0 1 6 2.75Z" />
      <path d="M13.25 3v5.5h5.5" />
      <path d="M8.25 13h7.5M8.25 17h5" />
    </svg>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.75 20c.7-3.6 3.5-5.5 7.25-5.5s6.55 1.9 7.25 5.5" />
    </svg>
  );
}

export function LandmarkIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 9.5 12 4l8.5 5.5" />
      <path d="M5.5 10v7M10 10v7M14 10v7M18.5 10v7" />
      <path d="M3.5 20h17M4.5 17h15" />
    </svg>
  );
}

export function GapIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 5v14M19 5v14" strokeDasharray="2.5 3" />
      <path d="M9.5 12h5" />
    </svg>
  );
}

export function ShieldCheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3 5 6v5.2c0 4.2 2.9 7.8 7 9.8 4.1-2 7-5.6 7-9.8V6l-7-3Z" />
      <path d="m8.75 12 2.25 2.25 4.25-4.5" />
    </svg>
  );
}

export function FolderOpenIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.75 7.5V5.75A1.75 1.75 0 0 1 5.5 4h4l2 2.25h7A1.75 1.75 0 0 1 20.25 8v1" />
      <path d="M4.2 10.25h16.4a.8.8 0 0 1 .78.98l-1.7 7.25a1.75 1.75 0 0 1-1.7 1.34H5.5a1.75 1.75 0 0 1-1.7-1.36l-1.38-7.2a.8.8 0 0 1 .78-.99Z" />
    </svg>
  );
}

export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="17" fill="currentColor" />
      <path
        d="M17 17h20c6 0 10 4 10 10v20H27c-6 0-10-4-10-10V17Z"
        fill="none"
        stroke="#f6f1e7"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M27 27v12M35 23v16M43 31v8" stroke="#e0a84a" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
