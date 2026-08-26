import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import ExercisePoolPicker from '../../ui/components/ExercisePoolPicker.jsx';

const makePool = (overrides = {}) => ({
  pattern: 'pull',
  options: [
    { n: 'Подтягивания', s: '3', r: '6-8', w: 'НЕ до отказа' },
    { n: 'Австралийские подтягивания', s: '3', r: '8-10', w: 'Контроль негативной фазы' },
    { n: 'Тяга гантели в наклоне', s: '3', r: '8-12', w: 'Локти близко к корпусу' },
  ],
  selectedIndex: undefined,
  ...overrides,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Picker: any = ExercisePoolPicker;

describe('ExercisePoolPicker', () => {
  it('renders the pattern name in title', () => {
    const pool = makePool({ pattern: 'push' });
    render(<Picker pool={pool} onSelect={vi.fn()} />);
    expect(screen.getByText(/Push/)).toBeInTheDocument();
  });

  it('renders all options as buttons', () => {
    const pool = makePool();
    render(<Picker pool={pool} onSelect={vi.fn()} />);
    expect(screen.getByText('Подтягивания')).toBeInTheDocument();
    expect(screen.getByText('Австралийские подтягивания')).toBeInTheDocument();
    expect(screen.getByText('Тяга гантели в наклоне')).toBeInTheDocument();
  });

  it('displays sets×reps for each option', () => {
    const pool = makePool();
    render(<Picker pool={pool} onSelect={vi.fn()} />);
    expect(screen.getByText(/3×6-8/)).toBeInTheDocument();
    expect(screen.getByText(/3×8-10/)).toBeInTheDocument();
    expect(screen.getByText(/3×8-12/)).toBeInTheDocument();
  });

  it('calls onSelect with the index when option is clicked', () => {
    const handleSelect = vi.fn();
    const pool = makePool();
    render(<Picker pool={pool} onSelect={handleSelect} />);
    fireEvent.click(screen.getByText('Австралийские подтягивания'));
    expect(handleSelect).toHaveBeenCalledWith(1);
  });

  it('calls onSelect when Enter key is pressed on an option', () => {
    const handleSelect = vi.fn();
    const pool = makePool();
    const { container } = render(<Picker pool={pool} onSelect={handleSelect} />);
    const firstOption = container.querySelector('button');
    if (firstOption) {
      fireEvent.keyDown(firstOption, { key: 'Enter' });
      expect(handleSelect).toHaveBeenCalledWith(0);
    }
  });

  it('renders cancel button when onClose is provided', () => {
    const pool = makePool();
    render(<Picker pool={pool} onSelect={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText('Отмена')).toBeInTheDocument();
  });

  it('calls onClose when cancel button is clicked', () => {
    const handleClose = vi.fn();
    const pool = makePool();
    render(<Picker pool={pool} onSelect={vi.fn()} onClose={handleClose} />);
    fireEvent.click(screen.getByText('Отмена'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('does not render cancel button when onClose is omitted', () => {
    const pool = makePool();
    render(<Picker pool={pool} onSelect={vi.fn()} />);
    expect(screen.queryByText('Отмена')).not.toBeInTheDocument();
  });
});
