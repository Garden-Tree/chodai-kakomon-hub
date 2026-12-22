import { NextResponse, after } from 'next/server';
import type { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSupabaseAdmin } from '@/lib/supabase';
import { SITE_ACCESS_COOKIE, hasSiteAccess } from '@/lib/site-access';
import { getUniversityUser, isAdminEmail } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. パスワードの確認（MiddlewareでもブロックされるがAPI側でも念のため検証）
    const cookieStore = await cookies();

    if (!hasSiteAccess(cookieStore.get(SITE_ACCESS_COOKIE)?.value)) {
      return new NextResponse('Unauthorized: 簡易パスワードが認証されていません。', { status: 401 });
    }

    // 2. 教科および過去問データの取得
    const { id } = await params;
    const exam = await prisma.exam.findUnique({
      where: { id }
    });

    if (!exam) {
      return new NextResponse('Exam not found', { status: 404 });
    }

    // 非公開の過去問は、アップロード者本人と管理者以外には存在しないものとして扱う
    if (exam.isHidden) {
      const authUser = await getUniversityUser();
      const canView = authUser !== null
        && (authUser.email === exam.uploadedBy || isAdminEmail(authUser.email));

      if (!canView) {
        return new NextResponse('Exam not found', { status: 404 });
      }
    }

    // 3. Supabase Storage から Signed URL を生成 (期限: 60秒)
    // RLSが設定されているBucketであっても、Admin Keyを使用するためバイパス可能
    const isPreview = request.nextUrl.searchParams.get('preview') === 'true';

    const { data, error } = await getSupabaseAdmin()
      .storage
      .from('exams')
      .createSignedUrl(exam.fileUrl, 60, {
        // プレビューモードならdownloadオプションを無効化、そうでなければファイル名を指定
        download: isPreview ? false : (exam.fileName || true)
      });

    if (error || !data?.signedUrl) {
      console.error('Failed to generate signed url:', error);
      return new NextResponse('Failed to generate download link', { status: 500 });
    }

    // 「よく見られている過去問」用に閲覧数を数える（レスポンスを待たせず、失敗しても閲覧は続行する）
    after(async () => {
      try {
        await prisma.exam.updateMany({ where: { id: exam.id }, data: { viewCount: { increment: 1 } } });
      } catch (err) {
        console.error('Failed to count view:', err);
      }
    });

    // 4. 生成した署名付きURLへリダイレクトしてダウンロード開始
    return NextResponse.redirect(data.signedUrl);

  } catch (err) {
    console.error('Download API error:', err);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
