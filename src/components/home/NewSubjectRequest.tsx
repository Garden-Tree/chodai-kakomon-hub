'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { requestNewSubject } from '@/app/actions/request';

type Props = {
  initialName: string;
  faculties: { id: string; name: string }[];
  isLoggedIn: boolean;
};

const fieldClass =
  'w-full min-h-11 rounded-xl border-2 border-ink/80 bg-card px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

// 検索しても見つからなかった科目の過去問をリクエストするフォーム
export function NewSubjectRequest({ initialName, faculties, isLoggedIn }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  if (!isLoggedIn) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-bold text-primary underline underline-offset-4">
          ログイン
        </Link>
        すると、この科目の過去問をリクエストできます。
      </p>
    );
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError('');
    startTransition(async () => {
      try {
        const result = await requestNewSubject(String(form.get('facultyId')), String(form.get('name')));
        if (!result.ok) setError(result.message);
        else router.push(`/subject/${result.data.subjectId}`);
      } catch (err) {
        console.error(err);
        setError('通信に失敗しました。時間をおいて再度お試しください。');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-4">
      <h3 className="text-base font-bold">この科目の過去問をリクエストする</h3>
      <div className="space-y-1">
        <label htmlFor="request-name" className="text-sm font-bold">科目名</label>
        <input id="request-name" name="name" required maxLength={100} defaultValue={initialName} className={fieldClass} />
      </div>
      <div className="space-y-1">
        <label htmlFor="request-faculty" className="text-sm font-bold">学部</label>
        <select id="request-faculty" name="facultyId" required defaultValue="" className={fieldClass}>
          <option value="" disabled>学部を選択してください</option>
          {faculties.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="min-h-11 w-full rounded-xl border-2 border-ink bg-card px-4 text-sm font-bold cursor-pointer hover:bg-muted disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {isPending ? '送信中...' : 'リクエストする'}
      </button>
    </form>
  );
}
