import { NavLink } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';

const BrandLogo = ({ to = '/dashboard', onClick, compact = false, className = '' }) => {
  const { companyName, brandLogo } = useTheme();

  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={`flex items-center gap-2.5 min-w-0 cursor-pointer group ${className}`}
      title={`${companyName} Luxury Portal`}
    >
      {brandLogo.desktop ? (
        <picture className="w-8 h-8 flex items-center justify-center flex-shrink-0">
          {brandLogo.mobile && <source media="(max-width: 640px)" srcSet={brandLogo.mobile} />}
          <img src={brandLogo.desktop} alt="Website logo" className="max-w-full max-h-full object-contain" />
        </picture>
      ) : (
        <div className="w-8 h-8 flex items-center justify-center flex-shrink-0 text-[#C19B65] group-hover:scale-105 transition-transform">
          <svg
            className="w-7 h-7"
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M24 10C24 10 27 18 27 24C27 28 25.5 32 24 34C22.5 32 21 28 21 24C21 18 24 10 24 10Z" />
            <path d="M24 20C28 17 35 18 37 25C38 28.5 36 32 32 34C29 32.5 26 31 24 30" />
            <path d="M24 20C20 17 13 18 11 25C10 28.5 12 32 16 34C19 32.5 22 31 24 30" />
            <path d="M24 26C31 25 39 28 41 33C38 36 32 36.5 28 36" />
            <path d="M24 26C17 25 9 28 7 33C10 36 16 36.5 20 36" />
            <path d="M19 38C22 39.5 26 39.5 29 38" />
          </svg>
        </div>
      )}

      <div className="flex flex-col min-w-0 text-left">
        <span className="font-serif text-[13px] font-bold tracking-[0.16em] text-[#1F1D1A] dark:text-stone-100 group-hover:text-[#8a6d4b] uppercase truncate leading-tight transition-colors">
          {companyName}
        </span>
        {!compact && (
          <span className="text-[7.5px] tracking-[0.24em] text-[#A67C52] dark:text-[#d4b087] uppercase font-semibold mt-0.5">
            LUXURY PORTAL
          </span>
        )}
      </div>
    </NavLink>
  );
};

export default BrandLogo;
