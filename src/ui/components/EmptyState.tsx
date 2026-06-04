import React from 'react';
import { Inbox } from 'lucide-react';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export default function EmptyState({ icon, title, subtitle, action }: EmptyStateProps) {
  return (
    <div className={styles['empty-state']}>
      <div className={styles['empty-state__icon']}>
        {icon ?? <Inbox size={20} />}
      </div>
      <div className={styles['empty-state__title']}>{title}</div>
      {subtitle && <div className={styles['empty-state__subtitle']}>{subtitle}</div>}
      {action && (
        <button className="btn btn-sm mt-sm" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
