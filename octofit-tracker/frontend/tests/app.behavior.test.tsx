import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.js';

function renderRoute(route: string) {
  return render(<MemoryRouter initialEntries={[route]}><App /></MemoryRouter>);
}

describe('OctoFit presentation behavior', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('announces network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network unavailable')));
    renderRoute('/activities');
    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to load activities/i);
  });

  it('loads suggestions for the selected user and ignores an older response', async () => {
    let resolveMona!: (response: Response) => void;
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
      if (String(input).includes('mona')) {
        return new Promise<Response>((resolve) => { resolveMona = resolve; });
      }
      return Promise.resolve(new Response(JSON.stringify({
        suggestions: [{ title: 'Strength Circuit', reason: 'Build strength' }],
      }), { status: 200 }));
    }));

    renderRoute('/workouts');
    const user = userEvent.setup();
    const input = screen.getByRole('textbox', { name: /user email/i });
    await user.clear(input);
    await user.type(input, 'hubot@example.com');
    await user.click(screen.getByRole('button', { name: /get suggestions/i }));

    expect(await screen.findByText('Strength Circuit')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/workouts\/suggestions\/hubot(%40|@)example\.com$/));
    await act(async () => {
      resolveMona(new Response(JSON.stringify({
        suggestions: [{ title: 'Intervals', reason: 'Build endurance' }],
      }), { status: 200 }));
    });
    expect(screen.getByText('Strength Circuit')).toBeInTheDocument();
    expect(screen.queryByText('Intervals')).not.toBeInTheDocument();
  });
});
