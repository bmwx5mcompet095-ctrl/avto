import React from 'react';
import { Link } from 'react-router-dom';
import { SurfaceMode } from './ui/UiKit';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export const Breadcrumbs: React.FC<{ items: BreadcrumbItem[]; surface?: SurfaceMode }> = ({
  items,
  surface = 'light',
}) => {
  const isLight = surface === 'light';

  return (
    <nav aria-label="Хлебные крошки" className="text-left">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-[18px]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-2">
              {idx > 0 && (
                <span aria-hidden="true" className={isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}>
                  /
                </span>
              )}
              {item.to && !isLast ? (
                <Link
                  to={item.to}
                  className={`transition-colors duration-200 ${
                    isLight
                      ? 'text-[#5A5F66] hover:text-[#111317]'
                      : 'text-[#9AA0A6] hover:text-[#FFFFFF]'
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <span className={isLight ? 'text-[#111317]' : 'text-[#FFFFFF]'}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
