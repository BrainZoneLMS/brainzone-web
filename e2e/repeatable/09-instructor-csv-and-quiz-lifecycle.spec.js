import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import {
  authHeaders,
  getCourseProgress,
  loginInstructorWithMfa,
  loginViaApi,
  resolveQuizId,
  unwrapApiData
} from '../utils/api.js';

/**
 * CLUSTER 5: Phủ nốt 6 API còn lại của assessment-service:
 * - POST /api/v1/instructor/questions/upload-csv (hợp lệ 200 & lỗi 400)
 * - POST /api/v1/instructor/quizzes (tạo DRAFT 201)
 * - PUT  /api/v1/instructor/quizzes/{id} (cập nhật DRAFT 200 & chặn sửa khi đã PUBLISHED)
 * - POST /api/v1/instructor/quizzes/{id}/publish (đóng băng & phát hành 200)
 * - POST /api/v1/quizzes/attempts/{attemptId}/submit (nộp bài chấm điểm tức thì 200)
 * - POST /api/v1/quizzes/attempts/{attemptId}/auto-submit (tự động thu bài hết giờ 200 + giữ Best Score)
 */
test.describe('Cluster 5 [100% Assessment Coverage]: CSV Upload, Quiz Draft->Publish, Submit & Auto-Submit', () => {
  test.skip(
    !E2E_CONFIG.instructorPassword,
    'Bỏ qua Cụm 5 vì chưa điền E2E_INSTRUCTOR_PASSWORD trong .env.e2e'
  );

  test('Upload CSV -> Tạo/Sửa/Publish Quiz -> Học viên Submit & Auto-Submit giữ đúng Best Score', async ({
    request
  }) => {
    const instructorSession = await loginInstructorWithMfa(
      request,
      E2E_CONFIG.instructorEmail,
      E2E_CONFIG.instructorPassword
    );
    const instructorHeaders = authHeaders(instructorSession.accessToken);

    const studentSession = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);
    const studentHeaders = authHeaders(studentSession.accessToken);

    // Ưu tiên tìm khóa FLEXIBLE đã PUBLISHED để học viên có thể thi ngay quiz vừa publish
    // (Khóa SEQUENTIAL chỉ snapshot danh sách quiz tại thời điểm ghi danh theo EnrollmentServiceImpl:975)
    let targetCourseId = E2E_CONFIG.courseId;
    let targetChapterId = '';
    let isTargetFlexible = false;

    const coursesRes = await request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/courses?size=50`);
    if (coursesRes.ok()) {
      const coursesData = unwrapApiData(await coursesRes.json());
      const courseList = Array.isArray(coursesData) ? coursesData : (coursesData?.content || []);
      const flexibleCourse = courseList.find(
        (c) => String(c.learningMode || '').toUpperCase() === 'FLEXIBLE' && String(c.status || '').toUpperCase() === 'PUBLISHED'
      );
      if (flexibleCourse?.id) {
        const detailRes = await request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/courses/${flexibleCourse.id}`);
        if (detailRes.ok()) {
          const detail = unwrapApiData(await detailRes.json());
          const firstChapter = (detail?.chapters || [])[0];
          if (firstChapter?.id) {
            targetCourseId = flexibleCourse.id;
            targetChapterId = firstChapter.id;
            isTargetFlexible = true;
          }
        }
      }
    }

    if (!targetChapterId) {
      const mainQuizId = await resolveQuizId(request, studentSession.accessToken, E2E_CONFIG.courseId);
      expect(mainQuizId, 'Không tìm thấy quiz gốc của khóa học').toBeTruthy();

      const mainQuizDetailRes = await request.get(
        `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/quizzes/${mainQuizId}`,
        { headers: instructorHeaders }
      );
      expect(mainQuizDetailRes.status()).toBe(200);
      const mainQuizDetail = unwrapApiData(await mainQuizDetailRes.json());
      targetChapterId = mainQuizDetail?.chapterId;
    }
    expect(targetChapterId, 'Phải có chapterId hợp lệ để tạo Quiz').toBeTruthy();

    const createdQuestionIds = [];
    let bankId = '';
    let newQuizId = '';

    try {
      await test.step('1. Tạo ngân hàng tạm & Upload CSV câu hỏi (POST /instructor/questions/upload-csv)', async () => {
        const bankRes = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/question-banks`, {
          headers: instructorHeaders,
          data: {
            name: `[E2E CSV Bank] ${Date.now()}`,
            description: 'Ngân hàng tạm kiểm thử upload CSV'
          }
        });
        expect(bankRes.status()).toBe(201);
        bankId = unwrapApiData(await bankRes.json())?.id;
        expect(bankId).toBeTruthy();

        const csvContent = [
          'question_type,question_text,points,option_a,option_b,option_c,option_d,correct_answer,explanation',
          'SINGLE_CHOICE,"[E2E CSV] Giao thức nào dùng cho REST API trong BrainZone?",1.0,"HTTP/HTTPS","FTP","SMTP","SSH",A,"BrainZone dùng HTTP REST qua Gateway"',
          'TRUE_FALSE,"[E2E CSV] RabbitMQ dùng để phát sự kiện QUIZ_SUBMITTED?",1.0,"Đúng","Sai",,,A,"Đúng theo kiến trúc Event-Driven"'
        ].join('\n');

        const uploadRes = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/questions/upload-csv?bankId=${bankId}`,
          {
            headers: { Authorization: `Bearer ${instructorSession.accessToken}` },
            multipart: {
              file: {
                name: 'e2e-questions.csv',
                mimeType: 'text/csv',
                buffer: Buffer.from(csvContent, 'utf-8')
              }
            }
          }
        );
        expect(uploadRes.status(), 'Upload CSV hợp lệ phải trả HTTP 200').toBe(200);
        const uploadData = unwrapApiData(await uploadRes.json());
        const questions = uploadData?.questions || [];
        expect(questions.length).toBe(2);

        for (const q of questions) {
          if (q?.id) createdQuestionIds.push(q.id);
        }
        expect(createdQuestionIds.length).toBe(2);

        // Kiểm tra validation: upload CSV rỗng phải trả 400
        const badUploadRes = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/questions/upload-csv?bankId=${bankId}`,
          {
            headers: { Authorization: `Bearer ${instructorSession.accessToken}` },
            multipart: {
              file: {
                name: 'empty.csv',
                mimeType: 'text/csv',
                buffer: Buffer.from('question_type,question_text\n', 'utf-8')
              }
            }
          }
        );
        expect(badUploadRes.status(), 'Upload CSV rỗng phải bị chặn HTTP 400').toBe(400);
      });

      await test.step('2. Tạo Quiz DRAFT (POST), Sửa Quiz DRAFT (PUT) và Phát hành (POST /publish)', async () => {
        const createQuizRes = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/quizzes`, {
          headers: instructorHeaders,
          data: {
            courseId: targetCourseId,
            chapterId: targetChapterId,
            title: `[E2E Temp] Quiz Lifecycle ${Date.now()}`,
            description: 'Quiz tạm kiểm thử vòng đời DRAFT -> PUBLISHED',
            durationMinutes: 5,
            passingScorePercent: 50,
            maxRetakes: 3,
            questionAssignments: createdQuestionIds.map((qId, idx) => ({
              questionId: qId,
              questionOrder: idx + 1,
              points: 1.0
            }))
          }
        });
        expect(createQuizRes.status(), 'POST /instructor/quizzes phải trả 201').toBe(201);
        const createdQuiz = unwrapApiData(await createQuizRes.json());
        newQuizId = createdQuiz?.id;
        expect(newQuizId).toBeTruthy();
        expect(createdQuiz?.status).toBe('DRAFT');

        // Cập nhật Quiz khi đang ở DRAFT
        const updatedTitle = `[E2E Temp] Quiz Updated ${Date.now()}`;
        const updateQuizRes = await request.put(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/quizzes/${newQuizId}`,
          {
            headers: instructorHeaders,
            data: {
              title: updatedTitle,
              description: 'Đã cập nhật thành công ở trạng thái DRAFT',
              durationMinutes: 10,
              passingScorePercent: 50,
              maxRetakes: 3,
              questionAssignments: createdQuestionIds.map((qId, idx) => ({
                questionId: qId,
                questionOrder: idx + 1,
                points: 1.0
              }))
            }
          }
        );
        expect(updateQuizRes.status(), 'PUT /instructor/quizzes/{id} khi DRAFT phải trả 200').toBe(200);
        const updatedQuiz = unwrapApiData(await updateQuizRes.json());
        expect(updatedQuiz?.title).toBe(updatedTitle);

        // Phát hành Quiz (DRAFT -> PUBLISHED)
        const publishRes = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/quizzes/${newQuizId}/publish`,
          { headers: instructorHeaders }
        );
        expect(publishRes.status(), 'POST /instructor/quizzes/{id}/publish phải trả 200').toBe(200);
        const published = unwrapApiData(await publishRes.json());
        expect(published?.status).toBe('PUBLISHED');

        // Đảm bảo Quiz đã PUBLISHED bị đóng băng (không cho sửa nữa -> 4xx)
        const editAfterPublishRes = await request.put(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/quizzes/${newQuizId}`,
          {
            headers: instructorHeaders,
            data: {
              title: 'Should fail after publish',
              durationMinutes: 10,
              passingScorePercent: 50,
              maxRetakes: 3
            }
          }
        );
        expect(editAfterPublishRes.status(), 'Sửa Quiz đã PUBLISHED phải bị chặn 4xx').toBeGreaterThanOrEqual(400);
      });

      await test.step('3. Học viên làm Lượt 1 (POST /submit) & Lượt 2 (POST /auto-submit) và kiểm tra Best Score', async () => {
        let examHeaders = studentHeaders;

        if (isTargetFlexible) {
          // Ghi danh (idempotent 200/201) vào khóa FLEXIBLE
          const enrollRes = await request.post(
            `${E2E_CONFIG.apiGatewayUrl}/api/v1/courses/${targetCourseId}/enroll`,
            { headers: studentHeaders }
          );
          expect([200, 201]).toContain(enrollRes.status());
        } else if (E2E_CONFIG.freshStudentEmail && E2E_CONFIG.freshStudentPassword) {
          // Nếu chỉ có khóa SEQUENTIAL: xác minh student cũ (ghi danh trước khi publish) bị chặn 403 đúng luật
          const oldStudentStart = await request.post(
            `${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${newQuizId}/start`,
            { headers: studentHeaders }
          );
          expect(oldStudentStart.status()).toBe(403);

          // Dùng fresh student ghi danh SAU khi publish và hoàn thành các bài học trước đó
          const freshSession = await loginViaApi(
            request,
            E2E_CONFIG.freshStudentEmail,
            E2E_CONFIG.freshStudentPassword
          );
          examHeaders = authHeaders(freshSession.accessToken);

          const enrollFreshRes = await request.post(
            `${E2E_CONFIG.apiGatewayUrl}/api/v1/courses/${targetCourseId}/enroll`,
            { headers: examHeaders }
          );
          expect([200, 201]).toContain(enrollFreshRes.status());

          const freshProgress = await getCourseProgress(request, freshSession.accessToken, targetCourseId);
          for (const l of freshProgress?.lessons || []) {
            const lid = l.lessonId || l.id;
            await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/lessons/${lid}/complete`, {
              headers: examHeaders
            });
          }
        } else {
          // Xác minh khóa SEQUENTIAL chặn đúng 403 đối với quiz mới tạo sau thời điểm ghi danh
          const blockedRes = await request.post(
            `${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${newQuizId}/start`,
            { headers: studentHeaders }
          );
          expect(blockedRes.status()).toBe(403);
          return;
        }

        // Lượt 1: Start -> Submit (đạt 100%)
        const start1Res = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${newQuizId}/start`, {
          headers: examHeaders
        });
        expect(start1Res.status(), 'POST /quizzes/{id}/start phải trả 200').toBe(200);
        const attempt1 = unwrapApiData(await start1Res.json());
        expect(attempt1?.attemptId).toBeTruthy();

        const answersPayload = (attempt1?.questions || []).map((q) => {
          const correctAns =
            (q.answers || []).find((a) => /HTTP\/HTTPS|^Đúng$/i.test(String(a.answerText || '').trim())) ||
            q.answers?.[0];
          return {
            questionId: q.questionId,
            selectedAnswerIds: correctAns?.answerId ? [correctAns.answerId] : []
          };
        });

        const submitRes = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/attempts/${attempt1.attemptId}/submit`,
          {
            headers: examHeaders,
            data: { answers: answersPayload }
          }
        );
        expect(submitRes.status(), 'POST /attempts/{id}/submit phải trả 200').toBe(200);
        const submitData = unwrapApiData(await submitRes.json());
        expect(Number(submitData?.scorePercent)).toBe(100);
        expect(submitData?.passed).toBe(true);
        expect(Number(submitData?.bestScore)).toBe(100);

        // Lượt 2: Start -> Auto-Submit (hết giờ, chưa chọn câu nào -> 0%)
        const start2Res = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${newQuizId}/start`, {
          headers: examHeaders
        });
        expect(start2Res.status()).toBe(200);
        const attempt2 = unwrapApiData(await start2Res.json());
        expect(attempt2?.attemptId).toBeTruthy();

        const autoSubmitRes = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/attempts/${attempt2.attemptId}/auto-submit`,
          {
            headers: examHeaders,
            data: { answers: [] }
          }
        );
        expect(autoSubmitRes.status(), 'POST /attempts/{id}/auto-submit phải trả 200').toBe(200);
        const autoData = unwrapApiData(await autoSubmitRes.json());
        expect(Number(autoData?.scorePercent ?? 0)).toBe(0);

        // Xác minh Best Score vẫn giữ nguyên 100 sau khi Lượt 2 auto-submit 0 điểm
        const overviewAfterRes = await request.get(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${newQuizId}/overview`,
          { headers: examHeaders }
        );
        expect(overviewAfterRes.status()).toBe(200);
        const overviewAfter = unwrapApiData(await overviewAfterRes.json());
        expect(Number(overviewAfter?.bestScore)).toBe(100);
        expect(overviewAfter?.hasPassed).toBe(true);
      });
    } finally {
      for (const qId of createdQuestionIds) {
        await request
          .delete(`${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/questions/${qId}`, {
            headers: instructorHeaders
          })
          .catch(() => {});
      }
    }
  });
});
