import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';

interface AppIconProps {
  icon: IconSvgElement;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function AppIcon({
  icon,
  size = 20,
  strokeWidth = 2,
  className,
}: AppIconProps) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden="true"
    />
  );
}
