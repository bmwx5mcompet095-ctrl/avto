import React from 'react';

export type IconName =
  | 'heart'
  | 'arrow-up-right'
  | 'arrow'
  | 'close'
  | 'check'
  | 'plus'
  | 'call'
  | 'pin'
  | 'calendar'
  | 'filter'
  | 'grid'
  | 'list'
  | 'menu';

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  filled?: boolean;
}

export const Icon: React.FC<IconProps> = ({
  name,
  size = 24,
  className = '',
  filled = false,
}) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'heart':
      return (
        <svg {...common} fill={filled ? 'currentColor' : 'none'}>
          <path d="M12 20.2L4.2 12.6C2.4 10.8 2.4 7.9 4.2 6.1C6 4.3 8.9 4.3 10.7 6.1L12 7.4L13.3 6.1C15.1 4.3 18 4.3 19.8 6.1C21.6 7.9 21.6 10.8 19.8 12.6L12 20.2Z" />
        </svg>
      );

    case 'arrow-up-right':
      return (
        <svg {...common}>
          <path d="M7 17L17 7M9 7H17V15" />
        </svg>
      );

    case 'arrow':
      return (
        <svg {...common}>
          <path d="M4 12H20M14 6L20 12L14 18" />
        </svg>
      );

    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6L18 18M18 6L6 18" />
        </svg>
      );

    case 'check':
      return (
        <svg {...common}>
          <path d="M4.5 12.5L9.5 17.5L19.5 6.5" />
        </svg>
      );

    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5V19M5 12H19" />
        </svg>
      );

    case 'call':
      return (
        <svg {...common}>
          <path d="M5 4H9L11 9L8.5 10.5C9.8 13.1 11.9 15.2 14.5 16.5L16 14L21 16V20C21 20.6 20.6 21 20 21C11.2 21 4 13.8 4 5C4 4.4 4.4 4 5 4Z" />
        </svg>
      );

    case 'pin':
      return (
        <svg {...common}>
          <path d="M12 21C12 21 18 14.8 18 9.5C18 6.2 15.3 3.5 12 3.5C8.7 3.5 6 6.2 6 9.5C6 14.8 12 21 12 21Z" />
          <circle cx="12" cy="9.5" r="2.2" />
        </svg>
      );

    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3.5" y="5.5" width="17" height="15" rx="1" />
          <path d="M3.5 10H20.5M8 3.5V6.5M16 3.5V6.5" />
        </svg>
      );

    case 'filter':
      return (
        <svg {...common}>
          <path d="M4 7H20M7 12H17M10 17H14" />
        </svg>
      );

    case 'grid':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="6.5" height="6.5" />
          <rect x="13.5" y="4" width="6.5" height="6.5" />
          <rect x="4" y="13.5" width="6.5" height="6.5" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" />
        </svg>
      );

    case 'list':
      return (
        <svg {...common}>
          <path d="M4 7H20M4 12H20M4 17H20" />
        </svg>
      );

    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 6.5H20M4 12H20M4 17.5H20" />
        </svg>
      );
  }
};
