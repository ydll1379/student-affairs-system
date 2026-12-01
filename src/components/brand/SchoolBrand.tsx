import logo from '../../assets/portal/hfit-lockup.png';

export function SchoolBrand({
  title,
  className = '',
}: {
  title: string;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-3 sm:gap-4 min-w-0 ${className}`}>
      <img
        src={logo}
        alt="合肥理工学院"
        className="h-8 sm:h-12 w-auto object-contain select-none shrink-0"
        draggable={false}
      />
      <span className="h-6 sm:h-8 w-px bg-black/[0.12] shrink-0" aria-hidden="true" />
      <span className="font-[family-name:var(--font-serif-brand)] text-[16px] sm:text-[20px] font-semibold tracking-[0.02em] text-[#1D1D1F] whitespace-nowrap">
        {title}
      </span>
    </span>
  );
}
