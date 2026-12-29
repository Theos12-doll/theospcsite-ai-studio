import { useState } from 'react';
import {
  Cpu,
  HardDrive,
  Monitor,
  Laptop,
  Gamepad2,
  Fan,
  Zap,
  CircuitBoard,
  MemoryStick,
  Box,
  MousePointerClick,
  Package,
} from 'lucide-react';
import { sanitizeExternalUrl } from '../utils/format';

function categoryIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes('gpu') || lower.includes('graphics')) return CircuitBoard;
  if (lower.includes('cpu') || lower.includes('processor')) return Cpu;
  if (lower.includes('motherboard')) return CircuitBoard;
  if (lower.includes('ram')) return MemoryStick;
  if (lower.includes('ssd') || lower.includes('hdd')) return HardDrive;
  if (lower.includes('power')) return Zap;
  if (lower.includes('cabinet')) return Box;
  if (lower.includes('cool')) return Fan;
  if (lower.includes('monitor')) return Monitor;
  if (lower.includes('laptop')) return Laptop;
  if (lower.includes('console') || lower.includes('controller')) return Gamepad2;
  if (lower.includes('peripheral')) return MousePointerClick;
  return Package;
}

interface HardwareVisualProps {
  src?: string;
  alt: string;
  category: string;
  productCode?: string;
  className?: string;
}

export function HardwareVisual({
  src,
  alt,
  category,
  productCode,
  className = 'aspect-[4/3]',
}: HardwareVisualProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeExternalUrl(src);
  const Icon = categoryIcon(category);

  if (safeSrc && !failed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={safeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#18151F] via-[#251B37] to-[#2A2238] text-slate-300 flex flex-col items-center justify-center p-6 text-center ${className}`}
    >
      <Icon className="w-10 h-10 text-brand-400/80 mb-3 stroke-[1.5]" />
      <p className="text-xs font-medium tracking-wide text-slate-200 max-w-[200px] truncate">{category}</p>
      {productCode ? (
        <p className="text-[11px] font-mono text-slate-400 mt-1 tabular-nums">{productCode}</p>
      ) : (
        <p className="text-[11px] text-slate-400 mt-1">Photo awaiting admin upload</p>
      )}
    </div>
  );
}
