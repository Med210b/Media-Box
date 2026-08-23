// React's type declarations are unavailable in the current project setup.
// @ts-nocheck
// @ts-expect-error The runtime package is present, but @types/react is not installed.
import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Cloud, Eye, EyeOff, FolderOpen, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { supabase } from '../lib/supabase';

export const AuthPage = ({ isConfigured }: { isConfigured: boolean }) => {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, then restart the dev server.');
      return;
    }
    setError(''); setMessage(''); setIsSubmitting(true);
    try {
      if (mode === 'sign-up') {
        const cleanUsername = username.trim().toLowerCase();
        if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) throw new Error('Username must be 3–24 characters using letters, numbers, or underscores.');
        const { error: signUpError } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { username: cleanUsername } } });
        if (signUpError) throw signUpError;
        setMessage('Account created. Check your email to confirm your address, then sign in.'); setMode('sign-in');
      } else {
        let loginEmail = identifier.trim();
        if (!loginEmail.includes('@')) {
          const { data, error: lookupError } = await supabase.rpc('resolve_login_email', { login_username: loginEmail.toLowerCase() });
          if (lookupError || !data) throw new Error('No account was found with that username.'); loginEmail = data;
        }
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: loginEmail, password });
        if (signInError) throw signInError;
      }
    } catch (caughtError) { setError(caughtError instanceof Error ? caughtError.message : 'Something went wrong. Please try again.'); }
    finally { setIsSubmitting(false); }
  };
  return <main className="min-h-screen bg-slate-950 text-white grid lg:grid-cols-2">
    <section className="hidden lg:flex relative overflow-hidden p-12 xl:p-20 flex-col justify-between bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-950">
      <div className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-cyan-300/20 blur-3xl" /><div className="absolute -bottom-40 -left-24 h-[30rem] w-[30rem] rounded-full bg-indigo-400/20 blur-3xl" />
      <div className="relative flex items-center gap-3 text-xl font-black tracking-tight"><span className="grid place-items-center w-11 h-11 rounded-2xl bg-white/15 border border-white/20"><FolderOpen size={23} /></span>MediaBox</div>
      <div className="relative max-w-lg"><p className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-white/10 border border-white/15"><Cloud size={14} /> Your files, wherever you are</p><h1 className="mt-6 text-5xl xl:text-6xl font-black tracking-tight leading-[1.05]">A better home for every file.</h1><p className="mt-6 text-lg text-blue-100 leading-relaxed">Keep your photos, videos, and documents organized—and pick up from any device.</p><div className="mt-10 space-y-4 text-sm font-semibold text-blue-50">{['Simple folders and smart categories', 'Private, password-protected account', 'Ready for secure cloud sync'].map(item => <p key={item} className="flex items-center gap-3"><CheckCircle2 size={18} className="text-cyan-200" />{item}</p>)}</div></div>
      <p className="relative text-sm text-blue-200">MediaBox · Your workspace, simplified.</p>
    </section>
    <section className="flex items-center justify-center p-5 sm:p-8 bg-slate-50 dark:bg-slate-950"><div className="w-full max-w-md"><div className="lg:hidden flex items-center gap-3 mb-10 text-slate-900 dark:text-white text-xl font-black"><span className="grid place-items-center w-11 h-11 rounded-2xl bg-blue-600 text-white"><FolderOpen size={23} /></span>MediaBox</div><div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 sm:p-9 shadow-2xl shadow-slate-900/10"><p className="text-sm font-bold text-blue-600 dark:text-blue-400">WELCOME TO MEDIABOX</p><h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 dark:text-white">{mode === 'sign-in' ? 'Sign in to continue' : 'Create your account'}</h2><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{mode === 'sign-in' ? 'Use your email or username to access your files.' : 'Start organizing your files across your devices.'}</p>
      {!isConfigured ? <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><b>One last setup step:</b> add your Supabase URL and anonymous key to <code>.env.local</code>, then refresh.</div> : <form onSubmit={submit} className="mt-8 space-y-4">{mode === 'sign-up' ? <><Field icon={<UserRound size={18} />} label="Username"><input value={username} onChange={event => setUsername(event.target.value)} placeholder="e.g. mohamed_21" required autoComplete="username" /></Field><Field icon={<Mail size={18} />} label="Email address"><input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required autoComplete="email" /></Field></> : <Field icon={<UserRound size={18} />} label="Email or username"><input value={identifier} onChange={event => setIdentifier(event.target.value)} placeholder="you@example.com or username" required autoComplete="username" /></Field>}<Field icon={<LockKeyhole size={18} />} label="Password"><div className="relative"><input type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="Your password" required minLength={6} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} /><button type="button" onClick={() => setShowPassword(value => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></Field>{error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}{message && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{message}</p>}<button disabled={isSubmitting} className="w-full mt-2 flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-4 font-bold text-white shadow-lg shadow-blue-500/25 hover:bg-blue-700 disabled:opacity-60">{isSubmitting ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'} <ArrowRight size={18} /></button></form>}<p className="mt-7 text-center text-sm text-slate-500 dark:text-slate-400">{mode === 'sign-in' ? 'New to MediaBox?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setError(''); setMessage(''); }} className="font-bold text-blue-600 hover:underline">{mode === 'sign-in' ? 'Create an account' : 'Sign in'}</button></p></div></div></section>
  </main>;
};

const Field: React.FC<{ icon: React.ReactNode; label: string; children: React.ReactNode }> = ({ icon, label, children }) => <label className="block space-y-1.5"><span className="text-xs font-bold text-slate-600 dark:text-slate-300">{label}</span><span className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-400 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-800">{icon}<span className="flex-1 min-w-0 [&_input]:w-full [&_input]:bg-transparent [&_input]:text-sm [&_input]:text-slate-900 [&_input]:outline-none dark:[&_input]:text-white">{children}</span></span></label>;
