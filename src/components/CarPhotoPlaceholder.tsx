import React from 'react';

interface CarPhotoPlaceholderProps {
  label?: string;
  compact?: boolean;
}

export const CarPhotoPlaceholder: React.FC<CarPhotoPlaceholderProps> = ({
  label = 'Фото готовим',
  compact = true,
}) => {
  if (compact) {
    return (
      <div className="w-full h-full min-h-[44px] bg-[#ECE9E3] border border-[rgba(11,11,12,0.08)] text-[#5C5A55] px-3 flex items-center justify-center select-none">
        <span className="text-[12px] leading-none">{label}</span>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#ECE9E3] border border-[rgba(11,11,12,0.08)] text-[#5C5A55] flex items-center justify-center px-4 text-center select-none">
      <span className="text-[13px] leading-[18px]">{label}</span>
    </div>
  );
};
