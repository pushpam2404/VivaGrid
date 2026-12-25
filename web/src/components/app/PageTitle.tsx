import type { ReactNode } from 'react';
import { StatusBand } from './StatusBand';

export interface PageTitleProps {
  title: string;
  badge?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}

export function PageTitle({ title, badge, subtitle, actions }: PageTitleProps) {
  return (
    <StatusBand
      title={title}
      detail={
        subtitle || badge ? (
          <>
            {subtitle} {badge}
          </>
        ) : null
      }
      actions={actions}
    />
  );
}
