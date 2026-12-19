import React from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export const Breadcrumbs: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => {
  return (
    <nav
      aria-label="Хлебные крошки"
      className="flex items-center gap-2 overflow-x-auto scrollbar-hide whitespace-nowrap text-[12px] text-[#5C5A55]"
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-[#0B0B0C] transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'text-[#0B0B0C]' : ''}>{item.label}</span>
            )}
            {!isLast && <span aria-hidden="true">/</span>}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
