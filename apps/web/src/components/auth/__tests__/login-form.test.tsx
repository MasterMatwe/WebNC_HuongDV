import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from '@/components/auth/login-form';

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockSetUser = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/components/providers/auth-provider', () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    setUser: mockSetUser,
    refreshUser: vi.fn(),
    logout: vi.fn(),
  }),
}));

describe('LoginForm async submission & mocked API tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).includes('/api/auth/providers')) {
          return new Response(
            JSON.stringify({
              success: true,
              data: [
                { provider: 'google', label: 'Google', enabled: true, mode: 'demo' },
                { provider: 'facebook', label: 'Facebook', enabled: true, mode: 'demo' },
              ],
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ success: false }), { status: 404 });
      })
    );
  });

  it('shows validation error when submitting empty credentials', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Vui lòng nhập tên đăng nhập'
    );
  });

  it('does not expose any sample or admin account quick-fill buttons', async () => {
    render(<LoginForm />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeInTheDocument();
    });
    expect(screen.queryByText(/Tài khoản mẫu/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('calls /api/auth/login and navigates to /dashboard on success', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('/api/auth/login')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'usr_1',
                username: 'guest_user',
                fullName: 'Nguyễn Minh Anh',
                role: 'GUEST',
                providers: ['local'],
                createdAt: '2026-12-01T00:00:00Z',
              },
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<LoginForm />);
    await user.type(screen.getByLabelText(/Tên đăng nhập/i), 'guest_user');
    await user.type(screen.getByLabelText('Mật khẩu'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await waitFor(() => {
      expect(mockSetUser).toHaveBeenCalledWith(
        expect.objectContaining({ username: 'guest_user' })
      );
      expect(mockPush).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('displays server error banner when API responds with 401', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).includes('/api/auth/login')) {
          return new Response(
            JSON.stringify({
              success: false,
              error: {
                code: 'UNAUTHORIZED',
                message: 'Tên đăng nhập hoặc mật khẩu không đúng',
              },
            }),
            { status: 401 }
          );
        }
        return new Response(JSON.stringify({ success: true, data: [] }), {
          status: 200,
        });
      })
    );

    render(<LoginForm />);
    await user.type(screen.getByLabelText(/Tên đăng nhập/i), 'wronguser');
    await user.type(screen.getByLabelText('Mật khẩu'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tên đăng nhập hoặc mật khẩu không đúng'
    );
  });
});
