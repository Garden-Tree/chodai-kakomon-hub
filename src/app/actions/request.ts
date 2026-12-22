'use server';

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { requireUniversityUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { consumeRateLimit } from '@/lib/rate-limit';
import { normalizeSubjectName } from '@/lib/subject-name';
import { fail, ok, parseInput, runAction, type ActionResult } from '@/lib/action-result';

const idSchema = z.string().min(1).max(100);
const nameSchema = z.string().trim().min(1, '科目名を入力してください。').max(100, '科目名は100文字以内で入力してください。');

// 1人が1日に新しく作れる科目の数（いたずらによる大量登録を防ぐ）
const NEW_SUBJECTS_PER_DAY = 5;

function isKnownError(err: unknown, code: string): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}

async function addRequest(subjectId: string, email: string) {
  await prisma.subjectRequest.upsert({
    where: { subjectId_requestedBy: { subjectId, requestedBy: email } },
    create: { subjectId, requestedBy: email },
    update: {},
  });
}

// 「この科目の過去問がほしい」を付ける・取り消す
export async function setSubjectRequest(subjectId: string, requested: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const { email } = await requireUniversityUser();
    const id = parseInput(idSchema, subjectId);

    if (parseInput(z.boolean(), requested)) {
      try {
        await addRequest(id, email);
      } catch (err) {
        if (isKnownError(err, 'P2003')) return fail('科目が見つかりません。');
        // 同時に2回押された場合は、すでに登録済みなので成功として扱う
        if (!isKnownError(err, 'P2002')) throw err;
      }
    } else {
      await prisma.subjectRequest.deleteMany({ where: { subjectId: id, requestedBy: email } });
    }

    revalidatePath('/');
    revalidatePath('/subject/[id]', 'page');
    return ok();
  });
}

// まだ登録されていない科目をリクエストする（表記ゆれのある既存科目があればそちらに付ける）
export async function requestNewSubject(facultyId: string, name: string): Promise<ActionResult<{ subjectId: string }>> {
  return runAction(async () => {
    const { email } = await requireUniversityUser();
    const validFacultyId = parseInput(idSchema, facultyId, { '': '学部' });
    const validName = parseInput(nameSchema, name);

    const faculty = await prisma.faculty.findUnique({
      where: { id: validFacultyId },
      select: { id: true, subjects: { select: { id: true, name: true } } },
    });
    if (!faculty) return fail('指定された学部が見つかりません。');

    const key = normalizeSubjectName(validName);
    let subjectId = faculty.subjects.find(s => normalizeSubjectName(s.name) === key)?.id;

    if (!subjectId) {
      if (!(await consumeRateLimit(`new-subject:${email}`, NEW_SUBJECTS_PER_DAY, 24 * 60 * 60))) {
        return fail(`新しい科目のリクエストは1日${NEW_SUBJECTS_PER_DAY}件までです。`);
      }
      const subject = await prisma.subject.upsert({
        where: { name_facultyId: { name: validName, facultyId: faculty.id } },
        create: { name: validName, facultyId: faculty.id },
        update: {},
      });
      subjectId = subject.id;
    }

    await addRequest(subjectId, email);
    revalidatePath('/');
    return ok({ subjectId });
  });
}
