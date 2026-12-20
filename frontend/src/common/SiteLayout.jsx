import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { TraceNavbar } from './TraceNavbar';
import SiteFooter from './SiteFooter';

const SiteLayoutContext = createContext(null);

export function useSiteLayout() {
  return useContext(SiteLayoutContext);
}

export default function SiteLayout({
  defaultNav = {},
  defaultFooter = {},
  wrapperClassName,
  children,
}) {
  const [navOverrides, setNavOverrides] = useState(null);
  const [footerOverrides, setFooterOverrides] = useState(null);

  const resetLayout = useCallback(() => {
    setNavOverrides(null);
    setFooterOverrides(null);
  }, []);

  const contextValue = useMemo(
    () => ({
      setNavOverrides,
      setFooterOverrides,
      resetLayout,
    }),
    [resetLayout]
  );

  const navProps = { ...defaultNav, ...(navOverrides || {}) };
  const footerProps = { ...defaultFooter, ...(footerOverrides || {}) };

  const content = (
    <SiteLayoutContext.Provider value={contextValue}>
      <TraceNavbar
        activeKey={navProps.activeKey}
        fixed={navProps.fixed}
        actions={navProps.actions}
        accountControls={navProps.accountControls}
        onNavigate={navProps.onNavigate}
      />
      {children}
      <SiteFooter {...footerProps} />
    </SiteLayoutContext.Provider>
  );

  if (wrapperClassName) {
    return <div className={wrapperClassName}>{content}</div>;
  }

  return content;
}
