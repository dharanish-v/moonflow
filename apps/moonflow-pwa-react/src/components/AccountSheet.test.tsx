import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as account from '../lib/account';
import * as sync from '../lib/sync';
import * as trigger from '../lib/sync-trigger';
import type { AccountSession } from '../lib/types';
import type { AppState } from '../state/actions';
import { renderRouted } from '../test/render-with-router';
import { StateProbe } from '../test/state-probe';
import { StateProvider } from '../state/store';
import { SettingsScreen } from '../screens/Settings';

const SESSION: AccountSession = { userId: 'u1', email: 'me@example.com', token: 'tok' };

async function renderSettings(signedIn: AccountSession | null = null) {
  let latest: AppState | null = null;
  const view = await renderRouted(
    <StateProvider testState={{ settings: { ...(await import('../lib/db')).SETTINGS_DEFAULTS, onboardingComplete: true, account: signedIn } }}>
      <SettingsScreen />
      <StateProbe onState={(s) => (latest = s)} />
    </StateProvider>,
  );
  return { ...view, state: () => latest! };
}

function openAccount() {
  fireEvent.click(screen.getByRole('button', { name: /^Account/ }));
}

describe('Account (T98)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_ACCOUNTS', '1');
    // No test here may reach the network.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network disabled in tests')));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is hidden unless the build turns accounts on', async () => {
    vi.stubEnv('VITE_ACCOUNTS', '');
    await renderSettings();
    expect(screen.queryByRole('button', { name: /^Account/ })).not.toBeInTheDocument();
  });

  it('says what an account means before anyone makes one', async () => {
    await renderSettings();
    openAccount();
    expect(await screen.findByText('What an account means')).toBeInTheDocument();
    expect(screen.getByText(/stored unencrypted\. The server's admin and the hosting provider can read them/)).toBeInTheDocument();
    expect(screen.getByText(/never leave it/)).toBeInTheDocument();
    expect(screen.getByText(/including your birth year if you added it, are copied to Moonflow's server/)).toBeInTheDocument();
  });

  it('says where the birth year goes: this phone, or the server once signed in', async () => {
    const { unmount } = await renderSettings();
    expect(screen.getByText(/stays on this phone unless you sign in to an account/i)).toBeInTheDocument();
    unmount();
    await renderSettings(SESSION);
    expect(screen.getByText(/copied to Moonflow's server with your cycle settings/i)).toBeInTheDocument();
    expect(screen.queryByText(/from age 40\. Stays on this phone/i)).not.toBeInTheDocument();
  });

  it('the export sheet says the data is only on this phone, unless signed in', async () => {
    const openExport = () => fireEvent.click(screen.getByRole('button', { name: /export data/i }));
    const { unmount } = await renderSettings();
    openExport();
    expect(await screen.findByText(/your data only exists on this phone/i)).toBeInTheDocument();
    unmount();
    await renderSettings(SESSION);
    openExport();
    expect(await screen.findByText(/your synced logs are also on Moonflow's server/i)).toBeInTheDocument();
    expect(screen.queryByText(/your data only exists on this phone/i)).not.toBeInTheDocument();
  });

  it('needs a 10-character password, a match and the acknowledgement to create an account', async () => {
    await renderSettings();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'Create account' }));
    const submit = screen.getByRole('button', { name: 'Create account' });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'ninechars' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'ninechars' } });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough pw' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'long enough pX' } });
    expect(screen.getByText("Passwords don't match")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'long enough pw' } });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByRole('switch', { name: /I understand my logs are stored on the server unencrypted/ }));
    expect(submit).toBeEnabled();
  });

  it('signs up and remembers the session on this phone', async () => {
    const signUp = vi.spyOn(account, 'signUp').mockResolvedValue({ ok: true, session: SESSION });
    vi.spyOn(sync, 'mergePreview').mockResolvedValue({ local: 0, remote: 0, otherAccount: false });
    const { state } = await renderSettings();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'Create account' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough pw' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'long enough pw' } });
    fireEvent.click(screen.getByRole('switch', { name: /I understand/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(state().settings.account).toEqual(SESSION));
    expect(signUp).toHaveBeenCalledWith('me@example.com', 'long enough pw');
    expect(await screen.findByText('Signed in as me@example.com.')).toBeInTheDocument();
  });

  it('shows the server’s reason when signing in fails', async () => {
    vi.spyOn(account, 'signIn').mockResolvedValue({ ok: false, error: 'That email and password don’t match an account.' });
    const { state } = await renderSettings();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'I already have an account' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/don’t match an account/)).toBeInTheDocument();
    expect(state().settings.account).toBeNull();
  });

  it('signs out without touching the logs on this phone', async () => {
    const { state } = await renderSettings(SESSION);
    openAccount();
    expect(await screen.findByText('Signed in as me@example.com.')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(state().settings.account).toBeNull());
  });

  it('deletes the account only after typing DELETE', async () => {
    const del = vi.spyOn(account, 'deleteAccount').mockResolvedValue({ ok: true });
    const { state } = await renderSettings(SESSION);
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete account' }));
    const dialog = await screen.findByRole('alertdialog');
    const confirm = within(dialog).getByRole('button', { name: 'Delete account' });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText('Type DELETE to confirm'), { target: { value: 'delete' } });
    fireEvent.click(confirm);
    await waitFor(() => expect(state().settings.account).toBeNull());
    expect(del).toHaveBeenCalledWith(SESSION);
  });

  it('keeps the session when deleting fails', async () => {
    vi.spyOn(account, 'deleteAccount').mockResolvedValue({ ok: false, error: "Can't reach the server. Check your connection and try again." });
    const { state } = await renderSettings(SESSION);
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete account' }));
    const dialog = await screen.findByRole('alertdialog');
    fireEvent.change(within(dialog).getByLabelText('Type DELETE to confirm'), { target: { value: 'DELETE' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete account' }));
    expect(await screen.findByText(/Can't reach the server/)).toBeInTheDocument();
    expect(state().settings.account).toEqual(SESSION);
  });

  it('asks before combining when both this phone and the account have days', async () => {
    vi.spyOn(account, 'signIn').mockResolvedValue({ ok: true, session: SESSION });
    vi.spyOn(sync, 'mergePreview').mockResolvedValue({ local: 42, remote: 120, otherAccount: false });
    const sync_ = vi.spyOn(trigger, 'requestSync');
    const { state } = await renderSettings();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'I already have an account' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough pw' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/This phone has 42 days and your account has 120 days\. They'll be combined/)).toBeInTheDocument();
    expect(state().settings.account).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Combine and sync' }));
    await waitFor(() => expect(state().settings.account).toEqual(SESSION));
    expect(sync_).toHaveBeenCalled();
  });

  it('asks before copying another account\u2019s days into an empty account', async () => {
    vi.spyOn(account, 'signIn').mockResolvedValue({ ok: true, session: SESSION });
    vi.spyOn(sync, 'mergePreview').mockResolvedValue({ local: 7, remote: 0, otherAccount: true });
    const { state } = await renderSettings();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'I already have an account' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough pw' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/This phone's 7 days were synced with a different account/)).toBeInTheDocument();
    expect(state().settings.account).toBeNull();
  });

  it('says "1 day was" for a single day from another account', async () => {
    vi.spyOn(account, 'signIn').mockResolvedValue({ ok: true, session: SESSION });
    vi.spyOn(sync, 'mergePreview').mockResolvedValue({ local: 1, remote: 0, otherAccount: true });
    await renderSettings();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'I already have an account' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough pw' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/This phone's 1 day was synced with a different account\. Combining copies it into this one too/)).toBeInTheDocument();
  });

  it('asks even when the phone was never signed in and the account is empty', async () => {
    vi.spyOn(account, 'signIn').mockResolvedValue({ ok: true, session: SESSION });
    vi.spyOn(sync, 'mergePreview').mockResolvedValue({ local: 4, remote: 0, otherAccount: false });
    const { state } = await renderSettings();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'I already have an account' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough pw' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/This phone has 4 days and your account has 0 days/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: "Replace this phone's data" })).toBeInTheDocument();
    expect(state().settings.account).toBeNull();
  });

  it('can replace this phone\u2019s days with the account\u2019s, after a second confirmation', async () => {
    vi.spyOn(account, 'signIn').mockResolvedValue({ ok: true, session: SESSION });
    vi.spyOn(sync, 'mergePreview').mockResolvedValue({ local: 9, remote: 20, otherAccount: false });
    const replace = vi.spyOn(sync, 'replaceLocalData').mockResolvedValue();
    const begin = vi.spyOn(sync, 'beginSession');
    const { state } = await renderSettings();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'I already have an account' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough pw' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    fireEvent.click(await screen.findByRole('button', { name: "Replace this phone's data" }));
    expect(screen.getByText(/The 9 days on this phone will be deleted from this phone and replaced with your account's\. Nothing in the account changes/)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(await screen.findByRole('button', { name: "Replace this phone's data" }));
    fireEvent.click(screen.getByRole('button', { name: "Delete this phone's days and sign in" }));
    await waitFor(() => expect(state().settings.account).toEqual(SESSION));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace.mock.invocationCallOrder[0]!).toBeLessThan(begin.mock.invocationCallOrder[0]!);
    expect(state().entries).toEqual([]);
  });

  it('cancelling the merge leaves this phone signed out', async () => {
    vi.spyOn(account, 'signIn').mockResolvedValue({ ok: true, session: SESSION });
    vi.spyOn(sync, 'mergePreview').mockResolvedValue({ local: 3, remote: 5, otherAccount: false });
    const { state } = await renderSettings();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'I already have an account' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough pw' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(await screen.findByRole('button', { name: 'Create account' })).toBeInTheDocument();
    expect(state().settings.account).toBeNull();
  });

  it('shows sync status and offers Sync now', async () => {
    vi.spyOn(sync, 'getSyncStatus').mockReturnValue({ state: 'idle', lastSyncedAt: Date.now() - 5 * 60_000, rejected: 0 });
    const now = vi.spyOn(trigger, 'requestSync');
    await renderSettings(SESSION);
    expect(screen.getByRole('button', { name: 'Account, Synced 5 min ago' })).toBeInTheDocument();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'Sync now' }));
    expect(now).toHaveBeenCalled();
  });

  it('after the session expires, signing in again to the same account needs no merge', async () => {
    vi.spyOn(sync, 'getSyncStatus').mockReturnValue({ state: 'expired', lastSyncedAt: null, rejected: 0 });
    const preview = vi.spyOn(sync, 'mergePreview');
    vi.spyOn(account, 'signIn').mockResolvedValue({ ok: true, session: { ...SESSION, token: 'new' } });
    const { state } = await renderSettings(SESSION);
    expect(screen.getByRole('button', { name: 'Account, Sign in again to sync' })).toBeInTheDocument();
    openAccount();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in again' }));
    expect(screen.getByLabelText('Email')).toHaveValue('me@example.com');
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long enough pw' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(state().settings.account?.token).toBe('new'));
    expect(preview).not.toHaveBeenCalled();
  });

  it('tells duress-PIN users what an account password exposes', async () => {
    await renderSettings();
    openAccount();
    expect(await screen.findByText(/If you use a duress PIN: anyone who gets your account password can see your synced logs/)).toBeInTheDocument();
  });

  it('warns that erasing this phone leaves the server copy', async () => {
    await renderSettings(SESSION);
    fireEvent.click(screen.getByRole('button', { name: 'Erase all data' }));
    expect(await screen.findByText(/your copy on the server stays/)).toBeInTheDocument();
  });

  it('has no accessibility violations, signed out or in', async () => {
    const out = await renderSettings();
    openAccount();
    await screen.findByText('What an account means');
    expect(await axe(document.body)).toHaveNoViolations();
    out.unmount();
    await renderSettings(SESSION);
    openAccount();
    await screen.findByRole('button', { name: 'Sign out' });
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
