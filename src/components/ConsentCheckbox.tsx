import React from 'react';
import { Link } from 'react-router-dom';

interface ConsentCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

export const ConsentCheckbox: React.FC<ConsentCheckboxProps> = ({
  checked,
  onChange,
  id = 'consent-checkbox',
}) => {
  return (
    <div className="flex items-start gap-3 text-left">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-5 h-5 shrink-0 accent-[#0B0B0C] cursor-pointer"
        style={{ borderRadius: 0 }}
      />
      <label htmlFor={id} className="text-[12px] leading-[18px] text-[#5C5A55] cursor-pointer">
        Соглашаюсь с{' '}
        <Link to="/privacy" className="text-[#0B0B0C] underline underline-offset-2">
          политикой обработки персональных данных
        </Link>
      </label>
    </div>
  );
};
