import React from 'react';
import { Inbox } from 'lucide-react';
import styles from './EmptyState.module.css';

export default function EmptyState(props) {
  const icon = props.icon ?? React.createElement(Inbox, { size: 20 });
  const title = props.title;
  const subtitle = props.subtitle;
  const action = props.action;
  return React.createElement(
    'div',
    { className: styles['empty-state'] },
    React.createElement('div', { className: styles['empty-state__icon'] }, icon),
    React.createElement('div', { className: styles['empty-state__title'] }, title),
    subtitle && React.createElement('div', { className: styles['empty-state__subtitle'] }, subtitle),
    action && React.createElement(
      'button',
      { className: 'btn btn-sm mt-sm', onClick: action.onClick },
      action.label
    )
  );
}
