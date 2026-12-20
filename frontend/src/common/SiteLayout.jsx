import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { TraceNavbar } from './TraceNavbar';
import SiteFooter from './SiteFooter';

const SiteLayoutContext = createContext(null);

// oxlint-disable-next-line react/only-export-components
export function useSiteLayout() {
  return useContext(SiteLayoutContext);
}

export default function SiteLayout({
  moduleKey,
  defaultNav = {},
  defaultFooter = {},
  wrapperClassName,
  children,
}) {
  const [navState, setNavState] = useState({ moduleKey: null, value: null });
  const [footerState, setFooterState] = useState({ moduleKey: null, value: null });

  const setNavOverrides = useCallback(
    (value) => setNavState({ moduleKey, value }),
    [moduleKey]
  );

  const setFooterOverrides = useCallback(
    (value) => setFooterState({ moduleKey, value }),
    [moduleKey]
  );

  const resetLayout = useCallback(() => {
    setNavState({ moduleKey: null, value: null });
    setFooterState({ moduleKey: null, value: null });
  }, []);

  const contextValue = useMemo(
    () => ({
      setNavOverrides,
      setFooterOverrides,
      resetLayout,
    }),
    [setNavOverrides, setFooterOverrides, resetLayout]
  );

  const activeNavOverrides = navState.moduleKey === moduleKey ? navState.value : null;
  const activeFooterOverrides = footerState.moduleKey === moduleKey ? footerState.value : null;

  const navProps = { ...defaultNav, ...(activeNavOverrides || {}) };
  const footerProps = { ...defaultFooter, ...(activeFooterOverrides || {}) };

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

  return (
    <div className={wrapperClassName || undefined}>
      {content}
    </div>
  );
}
