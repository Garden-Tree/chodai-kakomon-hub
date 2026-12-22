import { createHmac, timingSafeEqual } from 'node:crypto';
import { getSitePassword } from '@/lib/site-password';

// 簡易パスワードを通過したことを示す Cookie
// パスワードそのものではなく、サーバーの秘密鍵で作った署名を保存する。
// パスワードを変更すると署名も変わるため、発行済みの Cookie は自動的に無効になる。
export const SITE_ACCESS_COOKIE = 'site_common_password';

export function signWithServerSecret(purpose: string, value: string): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error('環境変数 SUPABASE_SERVICE_ROLE_KEY が設定されていません。');
  }
  return createHmac('sha256', secret).update(`${purpose}:${value}`).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

export function createSiteAccessToken(): string {
  return signWithServerSecret('site-access-v1', getSitePassword());
}

export function hasSiteAccess(token: string | undefined): boolean {
  const expected = createSiteAccessToken();
  return token !== undefined && safeEqual(token, expected);
}

export function isCorrectSitePassword(input: unknown): boolean {
  const expected = getSitePassword();
  return typeof input === 'string' && safeEqual(input, expected);
}
