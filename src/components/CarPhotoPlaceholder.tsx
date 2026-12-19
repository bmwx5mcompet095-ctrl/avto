import React from 'react';

interface CarPhotoPlaceholderProps {
  label?: string;
}

export const CarPhotoPlaceholder: React.FC<CarPhotoPlaceholderProps> = ({
  label = 'ФОТО',
}) => {
  return (
    <div className="w-full h-full bg-[#E6E3DD] text-[#5C5A55] flex items-center justify-center select-none">
      <span className="caption-label font-medium">{label}</span>
    </div>
  );
};
