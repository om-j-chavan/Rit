import { describe, it, expect, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

describe('Rit TickTick Clone Integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the Welcome list and creates a smart-parsed task', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Welcome/i })).toBeInTheDocument();

    const input = screen.getByPlaceholderText(/Add task to/i);
    fireEvent.change(input, { target: { value: 'Ship Rit v1 tomorrow !high #launch' } });
    fireEvent.submit(input.closest('form')!);

    expect(screen.getAllByText('Ship Rit v1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('#launch').length).toBeGreaterThan(0);
  });

  it('navigates across Calendar, Eisenhower Matrix, Habits, Pomodoro, and Countdown', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Eisenhower Matrix' }));
    expect(screen.getByText('Urgent & Important')).toBeInTheDocument();
    expect(screen.getByText('Not Urgent & Unimportant')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Habit Tracker' }));
    expect(screen.getByRole('heading', { name: 'Drink 2L Water' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pomodoro' }));
    expect(screen.getByText('25:00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Countdown' }));
    expect(screen.getByText("New Year's Day")).toBeInTheDocument();
  });

  it('toggles task completion with undo toast and adds tasks in Eisenhower Matrix', () => {
    render(<App />);

    const completeButtons = screen.getAllByRole('button', { name: /Mark task complete/i });
    fireEvent.click(completeButtons[0]);
    expect(screen.getByText(/Completed "/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Eisenhower Matrix' }));
    const q1Input = screen.getByPlaceholderText('Add to Urgent & Important...');
    fireEvent.change(q1Input, { target: { value: 'Fix P0 outage' } });
    fireEvent.submit(q1Input.closest('form')!);
    expect(screen.getByText('Fix P0 outage')).toBeInTheDocument();
  });

  it('opens Global Search and filters tasks', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    const searchInput = screen.getByPlaceholderText(/Search tasks, notes, tags, or lists/i);
    fireEvent.change(searchInput, { target: { value: 'Pomodoro' } });

    expect(screen.getAllByText(/Pomodoro: Rescue from procrastination/i).length).toBeGreaterThan(0);
  });

  it('switches theme between dark and light in Settings', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle Theme' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
