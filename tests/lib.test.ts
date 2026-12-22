import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeInstructor } from '@/lib/normalize-instructor';
import { normalizeSubjectName } from '@/lib/subject-name';
import { formatRelativeDate } from '@/components/home/relative-date';
import { isAdminEmail, isUniversityEmail } from '@/lib/auth';
import { createSiteAccessToken, hasSiteAccess, isCorrectSitePassword } from '@/lib/site-access';
import { buildReportMessage, notifyReport } from '@/lib/notify';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('表記ゆれの正規化', () => {
  it('教員名の全角・連続スペースを半角1つにそろえる', () => {
    expect(normalizeInstructor(' 長大　 太郎 ')).toBe('長大 太郎');
  });

  it('科目名の末尾の番号と全角半角の違いを同一視する', () => {
    const keys = ['線形代数学Ⅰ', '線形代数学 I', '線形代数学1'].map(normalizeSubjectName);
    expect(new Set(keys).size).toBe(1);
    expect(normalizeSubjectName('線形代数学Ⅱ')).not.toBe(keys[0]);
    expect(normalizeSubjectName('ＯＳ入門')).toBe(normalizeSubjectName('OS入門'));
  });

  it('英単語の末尾はローマ数字として扱わない', () => {
    expect(normalizeSubjectName('OpenAPI')).toBe('openapi');
  });
});

describe('相対日付', () => {
  const now = new Date('2026-12-21T03:00:00Z'); // 日本時間 12:00

  it('日本時間の暦日で数える', () => {
    expect(formatRelativeDate(new Date('2026-12-20T15:00:00Z'), now)).toBe('今日');
    expect(formatRelativeDate(new Date('2026-12-20T14:59:59Z'), now)).toBe('昨日');
  });

  it('12か月前とは表示しない', () => {
    const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000);
    expect(formatRelativeDate(daysAgo(359), now)).toBe('11か月前');
    expect(formatRelativeDate(daysAgo(362), now)).toBe('1年前');
  });
});

describe('メールアドレスの判定', () => {
  it('ac.jp のみ許可する', () => {
    expect(isUniversityEmail('a@ms.nagasaki-u.ac.jp')).toBe(true);
    for (const bad of ['a@gmail.com', 'a@evilac.jp', 'a@x.ac.jp.evil.com', 'a@x.ac.jp\n']) {
      expect(isUniversityEmail(bad)).toBe(false);
    }
  });

  it('管理者は ADMIN_EMAILS で決まる', () => {
    vi.stubEnv('ADMIN_EMAILS', ' Admin@x.ac.jp , b@x.ac.jp');
    expect(isAdminEmail('admin@X.ac.jp')).toBe(true);
    expect(isAdminEmail('c@x.ac.jp')).toBe(false);
    vi.stubEnv('ADMIN_EMAILS', '');
    expect(isAdminEmail('')).toBe(false);
  });
});

describe('簡易パスワードの Cookie', () => {
  beforeEach(() => {
    vi.stubEnv('SITE_COMMON_PASSWORD', 'test-password');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-secret');
  });

  it('署名だけを受け入れ、パスワードそのものは受け入れない', () => {
    const token = createSiteAccessToken();
    expect(token).not.toContain('test-password');
    expect(hasSiteAccess(token)).toBe(true);
    expect(hasSiteAccess('test-password')).toBe(false);
    expect(hasSiteAccess(undefined)).toBe(false);
  });

  it('パスワードを変えると発行済みの Cookie が無効になる', () => {
    const token = createSiteAccessToken();
    vi.stubEnv('SITE_COMMON_PASSWORD', 'changed');
    expect(hasSiteAccess(token)).toBe(false);
  });

  it('入力されたパスワードを照合する', () => {
    expect(isCorrectSitePassword('test-password')).toBe(true);
    expect(isCorrectSitePassword('test-passwor')).toBe(false);
    expect(isCorrectSitePassword(null)).toBe(false);
  });

  it('プレースホルダーのままならエラーにする', () => {
    vi.stubEnv('SITE_COMMON_PASSWORD', 'your_common_password_here');
    expect(() => hasSiteAccess('x')).toThrow();
  });
});

describe('通報の通知', () => {
  const report = { subjectName: '情報理論', year: 2025, reason: 'その他' };

  it('科目・理由・管理画面のURLを含める', () => {
    const message = buildReportMessage(report, 'https://example.test');
    expect(message).toContain('情報理論（2025年度）');
    expect(message).toContain('https://example.test/admin/reports');
  });

  it('URL が未設定なら送信せず、送信に失敗しても例外を投げない', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('network'));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('DISCORD_WEBHOOK_URL', '');
    await notifyReport(report);
    expect(fetchMock).not.toHaveBeenCalled();
    vi.stubEnv('DISCORD_WEBHOOK_URL', 'https://discord.test/webhook');
    await expect(notifyReport(report)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
