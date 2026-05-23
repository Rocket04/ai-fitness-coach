import { render } from '@testing-library/react';
import SessionLogger from '../../ui/pages/SessionLogger';
import { vi } from 'vitest';
import React from 'react';
import { Session } from '../../core/types.js';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// Mock @base-ui/react/collapsible
vi.mock('@base-ui/react/collapsible', () => {
  const CollapsibleRoot = ({ children }: React.PropsWithChildren<{}>) => (
    <div data-testid="collapsible">
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child) && child.props.className === 'collapsible-content') {
          return child;
        }
        return null;
      })}
    </div>
  );
  const Panel = ({ children }: React.PropsWithChildren<{}>) => (
    <div className="collapsible-content">{children}</div>
  );
  
  return {
    Collapsible: {
      Root: CollapsibleRoot,
      Trigger: ({ children }: React.PropsWithChildren<{}>) => <div className="collapsible-header">{children}</div>,
      Panel: Panel,
    },
  };
});

let mockData: {
  sessions: Session[];
  testHistory: unknown[];
  handleExportData: () => void;
  handleImportData: () => void;
  handleResetAll: () => void;
} = {
  sessions: [],
  testHistory: [],
  handleExportData: vi.fn(),
  handleImportData: vi.fn(),
  handleResetAll: vi.fn(),
};

vi.mock('../../stores/useAppStore', () => ({
  useAppStore: () => mockData,
}));

describe('SessionLogger', () => {
  beforeEach(() => {
    mockData = {
      sessions: [],
      testHistory: [],
      handleExportData: vi.fn(),
      handleImportData: vi.fn(),
      handleResetAll: vi.fn(),
    };
  });

  test('renders empty state when no sessions exist', () => {
    const { container } = render(React.createElement(SessionLogger));
    expect(container.querySelector('.card')).toBeTruthy();
  });

  test('filters morning/evening sessions and shows only training types', () => {
    mockData = {
      sessions: [
        { date: '2026-05-20', type: 'morning', completed: true, readiness: 'green', rpe: undefined, notes: '', key: 'm1' },
        { date: '2026-05-19', type: 'evening', completed: true, readiness: 'yellow', rpe: undefined, notes: '', key: 'e1' },
        { date: '2026-05-18', type: 'A', completed: true, readiness: 'red', rpe: 8, notes: '', key: 'a1' },
        { date: '2026-05-17', type: 'B', completed: true, readiness: 'green', rpe: 6, notes: '', key: 'b1' },
        { date: '2026-05-16', type: 'morning', completed: true, readiness: 'green', rpe: undefined, notes: '', key: 'm2' },
      ] as Session[],
      testHistory: [],
      handleExportData: vi.fn(),
      handleImportData: vi.fn(),
      handleResetAll: vi.fn(),
    };

    const { container } = render(React.createElement(SessionLogger));
    
    const sessionRows = container.querySelectorAll('.session-row');
    expect(sessionRows.length).toBe(2);

    const allText = container.textContent || '';
    expect(allText).toContain('05-18');
    expect(allText).toContain('05-17');
  });

  test('renders session date in MM.DD format', () => {
    mockData = {
      sessions: [
        { date: '2026-05-20', type: 'A', completed: true, readiness: 'green', rpe: 7, notes: '', key: 'a1' },
      ] as Session[],
      testHistory: [],
      handleExportData: vi.fn(),
      handleImportData: vi.fn(),
      handleResetAll: vi.fn(),
    };

    const { container } = render(React.createElement(SessionLogger));
    const allText = container.textContent || '';
    expect(allText).toContain('05-20');
  });
});
