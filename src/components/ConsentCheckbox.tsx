import React from 'react';
import { Link } from 'react-router-dom';
import { SurfaceMode } from './ui/UiKit';

interface ConsentCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  surface?: SurfaceMode;
  id?: string;
}

export const ConsentCheckbox: React.FC<ConsentCheckboxProps> = ({
  checked,
  onChange,
  surface = 'light',
  id = 'lead-consent',
}) => {
  const isLight = surface === 'light';

  return (
    <div className="flex items-start gap-3 text-left">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-5 h-5 shrink-0 accent-[#0A0A0B] rounded-[2px] border border-[#5A5F66] cursor-pointer"
      />
      <label
        htmlFor={id}
        className={`text-[13px] leading-[18px] cursor-pointer ${
          isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'
        }`}
      >
        Соглашаюсь с{' '}
        <Link
          to="/politika"
          className={`underline underline-offset-4 ${
            isLight ? 'text-[#111317]' : 'text-[#FFFFFF]'
          }`}
        >
          политикой обработки персональных данных
        </Link>
      </label>
    </div>
  );
};
