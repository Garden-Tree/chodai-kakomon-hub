import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { BookOpen } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { SubmitButton } from './submit-button';
import { SITE_ACCESS_COOKIE, createSiteAccessToken, isCorrectSitePassword, signWithServerSecret } from '@/lib/site-access';
import { consumeRateLimit, refundRateLimit } from '@/lib/rate-limit';

// 同じ接続元からの入力ミスの上限。学内ネットワークでは多くの学生が同じIPアドレスを共有するため余裕を持たせる
const MAX_FAILURES = 50;
const WINDOW_SECONDS = 15 * 60;

export default async function LoginCommonPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { error } = await searchParams;
  const errorMessage =
    error === undefined
      ? null
      : error === 'locked'
        ? '入力の失敗が続いたため、一時的に制限しています。15分ほど待ってからお試しください。'
        : 'パスワードが正しくありません。もう一度入力してください。';

  async function submitPassword(formData: FormData) {
    'use server';
    // Vercel では x-real-ip にアクセス元の IP アドレスが入る。IP アドレスそのものは保存せずハッシュにする
    const ip = (await headers()).get('x-real-ip') ?? 'unknown';
    const limitKey = `site-login:${signWithServerSecret('ip', ip)}`;

    let allowed = true;
    try {
      allowed = await consumeRateLimit(limitKey, MAX_FAILURES, WINDOW_SECONDS);
    } catch (err) {
      // カウンターの障害で全員が入れなくなるのを避ける
      console.error('Rate limit check failed:', err);
    }
    if (!allowed) {
      redirect('/login-common?error=locked');
    }

    if (isCorrectSitePassword(formData.get('password'))) {
      // 成功した入力は失敗回数に含めない
      await refundRateLimit(limitKey).catch(err => console.error('Rate limit refund failed:', err));

      const cookieStore = await cookies();
      cookieStore.set(SITE_ACCESS_COOKIE, createSiteAccessToken(), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 30, // 30 days
      });
      redirect('/');
    }

    // パスワードが誤っている場合はエラー表示付きでログイン画面に戻す
    redirect('/login-common?error=1');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="card-pop w-full max-w-md p-6 md:p-8 space-y-5">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg border-2 border-ink bg-highlight text-highlight-foreground">
              <BookOpen className="size-5" aria-hidden="true" />
            </span>
            <span className="font-extrabold tracking-tight">過去問ハブ</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">過去問共有サイト</h1>
          <p className="text-sm text-muted-foreground">学内共通の簡易パスワードを入力してください。</p>
        </div>
        <form action={submitPassword} className="space-y-4">
          {errorMessage && (
            <div role="alert" className="text-red-800 bg-red-50 p-3 rounded-xl border-2 border-red-700 text-sm">
              {errorMessage}
            </div>
          )}
          <div className="space-y-2">
            <Input
              type="password"
              name="password"
              placeholder="パスワード"
              required
              className="bg-card border-2 border-ink/80 rounded-xl min-h-11 focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <SubmitButton />
        </form>
      </div>
    </div>
  );
}
