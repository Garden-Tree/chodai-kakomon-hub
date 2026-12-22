type ReportNotification = { subjectName: string; year: number; reason: string };

export function buildReportMessage({ subjectName, year, reason }: ReportNotification, siteUrl: string): string {
  // 個人情報を外部サービスに送らないよう、通報者のメールアドレスと補足説明は含めない
  return [
    '🚩 過去問の通報がありました',
    `科目: ${subjectName}（${year}年度）`,
    `理由: ${reason}`,
    `確認: ${siteUrl}/admin/reports`,
  ].join('\n');
}

// 通報を Discord に通知する。DISCORD_WEBHOOK_URL が未設定なら何もしない
export async function notifyReport(report: ReportNotification): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) return;

  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const siteUrl = host ? `https://${host}` : 'http://localhost:3000';

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: buildReportMessage(report, siteUrl), allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error('[notify] Discord returned status', res.status);
  } catch (err) {
    // 通知に失敗しても通報自体は成立させる（URL は秘密情報のためログに出さない）
    console.error('[notify] failed:', err instanceof Error ? err.name : 'unknown error');
  }
}
