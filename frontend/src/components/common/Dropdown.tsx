import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface DropdownProps {
  trigger: (props: { isOpen: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  widthClass?: string;
}

export function Dropdown({
  trigger,
  children,
  align = 'right',
  widthClass = 'w-56',
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative inline-block">
      {trigger({ isOpen, toggle: () => setIsOpen((prev) => !prev) })}

      {isOpen ? (
        <div
          role="menu"
          className={`absolute z-50 mt-1.5 ${widthClass} rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-sm ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {children(() => setIsOpen(false))}
        </div>
      ) : null}
    </div>
  );
}
