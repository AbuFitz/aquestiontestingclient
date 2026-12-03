'use client';
import { useState } from 'react';
import Link from 'next/link';
import { SignInForm } from './SignInForm';

// Pill switch with a sliding thumb (the True To Detail login pattern). Both panels share one grid cell so the card never jumps.
export function SignInPanel({ next, demoMailbox }: { next: string; demoMailbox: string | null }) {
  const [mode, setMode] = useState<'signin' | 'new'>('signin');
  return (
    <>
      <div role="tablist" aria-label="Sign in or new booking" className="signin-switch">
        <span aria-hidden="true" className="signin-thumb" style={{ transform: mode === 'new' ? 'translateX(100%)' : 'translateX(0)' }} />
        {([['signin', 'Sign in'], ['new', 'New here']] as const).map(([key, label]) => (
          <button
            key={key} type="button" role="tab" id={`tab-${key}`} aria-selected={mode === key} aria-controls={`panel-${key}`}
            onClick={() => setMode(key)} className="signin-tab"
          >{label}</button>
        ))}
      </div>
      <div className="signin-panels">
        <div id="panel-signin" role="tabpanel" aria-labelledby="tab-signin" inert={mode !== 'signin'} className={mode === 'signin' ? '' : 'is-idle'}>
          <h2 className="display h-md">Your bookings, one link away</h2>
          <p className="muted" style={{ margin: '10px 0 22px' }}>We’ll email you a sign-in link. No password to remember.</p>
          <SignInForm next={next} demoMailbox={demoMailbox} />
        </div>
        <div id="panel-new" role="tabpanel" aria-labelledby="tab-new" inert={mode !== 'new'} className={mode === 'new' ? '' : 'is-idle'}>
          <h2 className="display h-md">Book a cut and your account is ready</h2>
          <p className="muted" style={{ margin: '10px 0 22px' }}>Choose your barber and a time. We email you the confirmation with a link to manage it, and your bookings live under that email.</p>
          <Link href="/book" className="btn btn-primary btn-lg">Book a cut</Link>
        </div>
      </div>
    </>
  );
}
