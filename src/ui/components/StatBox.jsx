import React from 'react';
import styles from './StatBox.module.css';

export default function StatBox(props) {
  const value = props.value;
  const label = props.label;
  const color = props.color;
  const trend = props.trend;
  const trendArrow = trend === 'up' ? '↑' : trend === 'down' ? '↓' : trend === 'flat' ? '→' : null;
  const trendClass = trend === 'up' ? 'text-green' : trend === 'down' ? 'text-red' : 'text-muted';

  return (
    <div className={styles['stat-box']}>
      <div className={styles['stat-value']} style={color ? { color } : undefined}>
        {value}
        {trendArrow && (
          <span className={`stat-trend font-caption ${trendClass}`}>
            {trendArrow}
          </span>
        )}
      </div>
      <div className={styles['stat-label']}>{label}</div>
    </div>
  );
}
