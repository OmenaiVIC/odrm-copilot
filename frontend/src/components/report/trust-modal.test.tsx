import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TrustModal } from './trust-modal';
import { PUBLIC_REPORT } from '@/test/fixtures/public-report';

const mocks = vi.hoisted(() => ({ sha256Hex: vi.fn() }));

vi.mock('@/lib/hash', () => ({ sha256Hex: mocks.sha256Hex }));

describe('TrustModal', () => {
  beforeEach(() => {
    mocks.sha256Hex.mockReset();
  });

  it('shows a browser-verified match when the recomputed hash matches', async () => {
    mocks.sha256Hex.mockResolvedValue(PUBLIC_REPORT.sha256);

    render(<TrustModal report={PUBLIC_REPORT} open onClose={vi.fn()} />);

    expect(
      await screen.findByText('Browser-Verified Hash Match')
    ).toBeInTheDocument();
    expect(mocks.sha256Hex).toHaveBeenCalledWith(PUBLIC_REPORT.canonical_payload);
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Trust & Transparency')).toBeInTheDocument();
    expect(screen.getAllByText(PUBLIC_REPORT.sha256).length).toBeGreaterThan(0);
    expect(
      screen.getByRole('link', { name: /stellar\.expert/i })
    ).toHaveAttribute('href', expect.stringContaining('d'.repeat(64)));
  });

  it('shows a mismatch when the recomputed hash differs', async () => {
    mocks.sha256Hex.mockResolvedValue('f'.repeat(64));

    render(<TrustModal report={PUBLIC_REPORT} open onClose={vi.fn()} />);

    expect(await screen.findByText('Hash Mismatch')).toBeInTheDocument();
    expect(
      screen.queryByText('Browser-Verified Hash Match')
    ).not.toBeInTheDocument();
    expect(screen.getByText('f'.repeat(64))).toBeInTheDocument();
  });

  it('closes when Escape is pressed', async () => {
    mocks.sha256Hex.mockResolvedValue(PUBLIC_REPORT.sha256);
    const onClose = vi.fn();

    render(<TrustModal report={PUBLIC_REPORT} open onClose={onClose} />);

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('renders nothing while closed', () => {
    render(<TrustModal report={PUBLIC_REPORT} open={false} onClose={vi.fn()} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mocks.sha256Hex).not.toHaveBeenCalled();
  });
});
