'use client';

import React, { createContext, useContext, useState } from 'react';

interface TabsContextValue {
  activeValue: string;
  setActiveValue: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const ctx = useContext(TabsContext);
  if (!ctx) {
    throw new Error('Tabs compound sub-components must be used inside <Tabs>');
  }
  return ctx;
}

interface TabsRootProps {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  children: React.ReactNode;
}

/**
 * Compound Component Pattern (<Tabs>, <Tabs.List>, <Tabs.Trigger>, <Tabs.Content>).
 * Chosen to give callers flexible composition & accessibility (ARIA tablist/tab/tabpanel)
 * without prop-drilling active state across nested layouts.
 */
function TabsRoot({
  defaultValue = '',
  value,
  onValueChange,
  className = '',
  children,
}: TabsRootProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const activeValue = value !== undefined ? value : internalValue;

  const setActiveValue = (next: string) => {
    if (value === undefined) {
      setInternalValue(next);
    }
    onValueChange?.(next);
  };

  return (
    <TabsContext.Provider value={{ activeValue, setActiveValue }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

function TabsList({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap rounded-2xl border border-stone-200 bg-white p-1 ${className}`}
    >
      {children}
    </div>
  );
}

function TabsTrigger({
  value,
  className = '',
  children,
}: {
  value: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { activeValue, setActiveValue } = useTabsContext();
  const isActive = activeValue === value;

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      onClick={() => setActiveValue(value)}
      className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
        isActive
          ? 'bg-[#1f4d3a] text-white'
          : 'text-stone-600 hover:bg-stone-100'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function TabsContent({
  value,
  className = '',
  children,
}: {
  value: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { activeValue } = useTabsContext();
  if (activeValue !== value) return null;
  return (
    <div role="tabpanel" className={className}>
      {children}
    </div>
  );
}

export const Tabs = Object.assign(TabsRoot, {
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
});
