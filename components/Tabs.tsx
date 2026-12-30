'use client';

import React, { useState } from 'react';
import styled from 'styled-components';
import { brand } from '@/styles/tokens';

const TabsWrapper = styled.div`
  width: 100%;
`;

// Wraps instead of scrolling sideways, so every tab is visible on phones.
const TabsListStyled = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const TabTriggerStyled = styled.button<{ $active: boolean }>`
  min-height: 44px;
  padding: 0 18px;
  border: none;
  border-radius: 10px;
  background: ${(p) => (p.$active ? brand.ink : brand.white)};
  color: ${(p) => (p.$active ? brand.white : brand.ink)};
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;

  &:hover { background: ${(p) => (p.$active ? brand.ink : brand.mist)}; }
`;

const TabContent = styled.div`
  padding: 1.5rem 0;
`;

interface TabsProps {
  defaultValue?: string;
  children: React.ReactNode;
}

interface TabsTriggerProps {
  value: string;
  children: React.ReactNode;
}

interface TabsContentProps {
  value: string;
  children: React.ReactNode;
}

const TabsContext = React.createContext<{
  activeTab: string;
  setActiveTab: (value: string) => void;
} | null>(null);

export function Tabs({ defaultValue = '', children }: TabsProps) {
  const [activeTab, setActiveTab] = useState(defaultValue);

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <TabsWrapper>{children}</TabsWrapper>
    </TabsContext.Provider>
  );
}

export function TabsList({ children }: { children: React.ReactNode }) {
  return <TabsListStyled role="tablist">{children}</TabsListStyled>;
}

export function TabsTrigger({ value, children }: TabsTriggerProps) {
  const context = React.useContext(TabsContext);

  if (!context) {
    throw new Error('TabsTrigger must be used within Tabs');
  }

  const { activeTab, setActiveTab } = context;

  return (
    <TabTriggerStyled type="button" role="tab" aria-selected={activeTab === value} $active={activeTab === value} onClick={() => setActiveTab(value)}>
      {children}
    </TabTriggerStyled>
  );
}

export function TabsContent({ value, children }: TabsContentProps) {
  const context = React.useContext(TabsContext);

  if (!context) {
    throw new Error('TabsContent must be used within Tabs');
  }

  const { activeTab } = context;

  if (activeTab !== value) {
    return null;
  }

  return <TabContent role="tabpanel">{children}</TabContent>;
}
