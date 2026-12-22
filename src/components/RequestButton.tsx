'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Hand } from 'lucide-react';
import { setSubjectRequest } from '@/app/actions/request';

type Props = {
  subjectId: string;
  count: number;
  requested: boolean;
  isLoggedIn: boolean;
};

const buttonClass =
  'inline-flex min-h-10 items-center gap-2 rounded-xl border-2 border-ink px-3 sm:px-4 text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

// 「この科目の過去問がほしい」ボタン（もう一度押すと取り消し）
export function RequestButton({ subjectId, count, requested, isLoggedIn }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  const label = (
    <>
      <Hand className="size-4 shrink-0" aria-hidden="true" />
      過去問がほしい{count > 0 && <span>{count}人</span>}
    </>
  );

  if (!isLoggedIn) {
    return (
      <Link href="/login" className={`${buttonClass} bg-card text-foreground hover:bg-muted`}>
        {label}
        <span className="sr-only">（ログインが必要です）</span>
      </Link>
    );
  }

  const handleClick = () => {
    setError('');
    startTransition(async () => {
      try {
        const result = await setSubjectRequest(subjectId, !requested);
        if (!result.ok) setError(result.message);
        else router.refresh();
      } catch (err) {
        console.error(err);
        setError('通信に失敗しました。時間をおいて再度お試しください。');
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        aria-pressed={requested}
        className={`${buttonClass} ${requested ? 'bg-highlight text-highlight-foreground' : 'bg-card text-foreground hover:bg-muted'}`}
      >
        {label}
      </button>
      {error && <p role="alert" className="w-full text-sm text-red-700">{error}</p>}
    </>
  );
}
