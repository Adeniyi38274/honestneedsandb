'use client';

import { useState, useEffect, useCallback } from 'react';
import { Download, Share, SquarePlus } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { useTucked } from '@/components/layout/useTucked';
import s from './install.module.css';

const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true);

const isIOS = () =>
  typeof window !== 'undefined' &&
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) &&
  !window.navigator.standalone;

/**
 * "Add to Home Screen" button for the landing page.
 *
 * - Registers the service worker (a prerequisite for Chrome's install prompt).
 * - On Chrome/Edge/Android, captures `beforeinstallprompt` and triggers the
 *   native install dialog on click.
 * - On iOS Safari (which has no install API), shows manual instructions.
 * - Hides itself entirely once the app is already installed/standalone.
 */
export default function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [showIOSHelp, setShowIOSHelp] = useState(false);
  const tucked = useTucked();

  useEffect(() => {
    if (isStandalone()) return;

    // Register the service worker so the page becomes installable.
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };

    const handleInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    // iOS never fires beforeinstallprompt — surface the manual path instead.
    // Deferred to a callback so we don't set state synchronously in the effect.
    const iosTimer = isIOS() ? setTimeout(() => setVisible(true), 0) : null;

    return () => {
      if (iosTimer) clearTimeout(iosTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleClick = useCallback(async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') setVisible(false);
      } catch {
        /* user dismissed */
      }
      setDeferredPrompt(null);
      return;
    }

    // No native prompt available (iOS) → show manual instructions.
    setShowIOSHelp(true);
  }, [deferredPrompt]);

  if (!visible) return null;

  return (
    <>
      <button type="button" className={s.pill} data-install data-tucked={tucked} onClick={handleClick}>
        <Download size={20} aria-hidden />
        Add to home screen
      </button>
      <Modal isOpen={showIOSHelp} onClose={() => setShowIOSHelp(false)} title="Add Honest Need to your phone">
        <ol className={s.steps}>
          <li>
            <span>
              <Share size={24} aria-hidden />
            </span>
            <p>Tap Share in your browser’s bar</p>
          </li>
          <li>
            <span>
              <SquarePlus size={24} aria-hidden />
            </span>
            <p>Choose “Add to Home Screen”</p>
          </li>
        </ol>
      </Modal>
    </>
  );
}
