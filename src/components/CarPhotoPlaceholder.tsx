import React from 'react';

interface CarPhotoPlaceholderProps {
  label?: string;
  compact?: boolean;
}

export const CarPhotoPlaceholder: React.FC<CarPhotoPlaceholderProps> = ({
  label = 'Фото по запросу',
  compact = true,
}) => {
  if (compact) {
    return (
      <div className="w-full h-11 bg-[#ECE9E3]/70 border border-[rgba(11,11,12,0.1)] text-[#5C5A55] px-3 flex items-center justify-between select-none">
        <span className="text-[12px] leading-none">{label}</span>
        <span aria-hidden="true" className="w-6 h-px bg-[rgba(11,11,12,0.22)]" />
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#ECE9E3] border border-[rgba(11,11,12,0.1)] text-[#5C5A55] flex items-center justify-center select-none">
      <span className="text-[12px] tracking-[0.08em] uppercase">{label}</span>
    </div>
  );
};
