'use client';

import styled from 'styled-components';

interface PageHeaderProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
}

const Wrap = styled.div`
  margin-bottom: clamp(24px, 3vw, 40px);

  h1 { margin: 0; }
  p { margin: 12px 0 0; max-width: 38em; font-size: 1.0625rem; color: var(--color-muted-text); }
`;

export default function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <Wrap>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
      {children}
    </Wrap>
  );
}
