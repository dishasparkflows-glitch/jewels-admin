import { useState, useEffect, useMemo, useRef, Fragment } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { HiOutlineChevronDown } from 'react-icons/hi';
import { navSections } from '../../config/navigation';
import { resolveNavSections } from '../../utils/moduleAccess';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { hexToRgb } from '../../utils/themeUtils';
import { preloadRoute } from '../../utils/routeLoaders';

const TopNavBar = () => {
  const location = useLocation();
  const { allowedModules, dbModules } = useAuth();
  const { currentTheme } = useTheme();
  const [openMenuId, setOpenMenuId] = useState(null);
  const [alignRightMap, setAlignRightMap] = useState({});
  const closeTimerRef = useRef(null);
  const navRef = useRef(null);

  const visibleSections = useMemo(
    () => resolveNavSections(navSections, dbModules, allowedModules),
    [dbModules, allowedModules]
  );

  const primaryColor = currentTheme?.primary || '#8b6f4e';
  const themeRgb = hexToRgb(primaryColor);

  const checkIsChildActive = (childPath) =>
    location.pathname === childPath ||
    (childPath !== '/' && location.pathname.startsWith(`${childPath}/`));

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openMenu = (id, targetEl) => {
    clearCloseTimer();
    if (targetEl && typeof window !== 'undefined') {
      const rect = targetEl.getBoundingClientRect();
      const shouldAlignRight = rect.left + 250 > window.innerWidth - 16;
      setAlignRightMap((prev) =>
        prev[id] === shouldAlignRight ? prev : { ...prev, [id]: shouldAlignRight }
      );
    }
    setOpenMenuId(id);
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpenMenuId(null);
    }, 130);
  };

  useEffect(() => {
    setOpenMenuId(null);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearCloseTimer();
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleNavClick = (path) => {
    setOpenMenuId(null);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('admin:nav-item-click', { detail: { path } }));
    }
  };

  return (
    <nav
      ref={navRef}
      id="admin-top-nav"
      aria-label="Top Navigation"
      className="hidden lg:block bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-2.5 sm:px-6"
    >
      <div className="w-full flex flex-wrap items-center gap-0.5 py-1.5">
        {visibleSections.map((section, sectionIndex) => (
          <Fragment key={section.id}>
            {sectionIndex > 0 && section.items?.length > 0 && (
              <span
                className="h-4 w-px bg-stone-200 mx-0.5 shrink-0"
                aria-hidden="true"
              />
            )}

            {section.items?.map((item) => {
              const Icon = item.icon;
              const hasChildren = item.children && item.children.length > 0;

              if (!hasChildren) {
                const isActive =
                  checkIsChildActive(item.path) ||
                  (item.path === '/dashboard' &&
                    (location.pathname === '/' || location.pathname === '/dashboard'));

                return (
                  <NavLink
                    key={item.id || item.path}
                    to={item.path}
                    onClick={() => handleNavClick(item.path)}
                    onMouseEnter={() => preloadRoute(item.path)}
                    onFocus={() => preloadRoute(item.path)}
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'font-bold text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80 font-medium'
                    }`}
                    style={
                      isActive
                        ? { backgroundColor: primaryColor, color: '#ffffff' }
                        : undefined
                    }
                  >
                    <Icon
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: isActive ? '#ffffff' : primaryColor }}
                    />
                    <span>{item.title}</span>
                  </NavLink>
                );
              }

              const isOpen = openMenuId === item.id;
              const isAnyChildActive = item.children.some((c) => checkIsChildActive(c.path));

              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={(e) => openMenu(item.id, e.currentTarget)}
                  onMouseLeave={scheduleClose}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    onClick={(e) => {
                      if (isOpen) {
                        setOpenMenuId(null);
                      } else {
                        openMenu(item.id, e.currentTarget.parentElement);
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs whitespace-nowrap border transition-colors duration-150 cursor-pointer ${
                      isAnyChildActive
                        ? 'font-bold shadow-2xs'
                        : isOpen
                        ? 'font-semibold text-stone-900 bg-stone-100/80 border-stone-200/80'
                        : 'font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100/80 border-transparent'
                    }`}
                    style={
                      isAnyChildActive
                        ? {
                            backgroundColor: `rgba(${themeRgb.r}, ${themeRgb.g}, ${themeRgb.b}, 0.14)`,
                            borderColor: `rgba(${themeRgb.r}, ${themeRgb.g}, ${themeRgb.b}, 0.3)`,
                            color: primaryColor,
                          }
                        : undefined
                    }
                  >
                    <Icon
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: primaryColor }}
                    />
                    <span>{item.title}</span>
                    <HiOutlineChevronDown
                      className={`w-3 h-3 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div
                      onMouseEnter={clearCloseTimer}
                      onMouseLeave={scheduleClose}
                      className={`absolute top-full mt-1.5 min-w-[230px] max-h-[70vh] overflow-y-auto bg-white rounded-xl shadow-xl border border-stone-200/90 p-1.5 z-50 animate-fadeIn ${
                        alignRightMap[item.id] ? 'right-0' : 'left-0'
                      }`}
                    >
                      <div className="space-y-0.5">
                        {item.children.map((child) => {
                          const ChildIcon = child.icon || Icon;
                          const isChildActive = checkIsChildActive(child.path);

                          return (
                            <NavLink
                              key={child.id || child.path}
                              to={child.path}
                              onClick={() => handleNavClick(child.path)}
                              onMouseEnter={() => preloadRoute(child.path)}
                              onFocus={() => preloadRoute(child.path)}
                              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12.5px] transition-colors duration-150 cursor-pointer ${
                                isChildActive
                                  ? 'font-bold text-white shadow-2xs'
                                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/70 font-medium'
                              }`}
                              style={
                                isChildActive
                                  ? { backgroundColor: primaryColor, color: '#ffffff' }
                                  : undefined
                              }
                            >
                              <ChildIcon
                                className="w-3.5 h-3.5 shrink-0"
                                style={{
                                  color: isChildActive ? '#ffffff' : primaryColor,
                                }}
                              />
                              <span className="truncate">{child.title}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
    </nav>
  );
};

export default TopNavBar;
