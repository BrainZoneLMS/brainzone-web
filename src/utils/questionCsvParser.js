/**
 * Utility: Question CSV Parser & Generator
 * Tuân thủ bộ quy tắc nghiệp vụ của Assessment Service Backend:
 * - Entity: Question (questionText, questionType, defaultPoints, explanation)
 * - Entity: Answer (answerText, isCorrect, displayOrder)
 * - Enums: SINGLE_CHOICE, MULTIPLE_CHOICE, TRUE_FALSE
 */

// CSV Template mẫu chuẩn UTF-8
export const QUESTION_CSV_TEMPLATE_ROWS = [
  'Module,Loại Câu Hỏi,Nội Dung Câu Hỏi,Điểm,Phương Án A,Phương Án B,Phương Án C,Phương Án D,Đáp Án Đúng,Giải Thích,Độ Khó',
  'Module 1,SINGLE_CHOICE,"Aggregate Root trong kiến trúc Domain-Driven Design (DDD) giữ vai trò chính là gì?",1.0,"Là điểm truy cập duy nhất để bảo đảm các bất biến (invariants) bên trong Aggregate","Là lớp trung gian chịu trách nhiệm kết nối trực tiếp CSDL qua ORM","Là thành phần tự động phát sự kiện tới toàn bộ người dùng","Là nơi xử lý xác thực bảo mật và phân quyền vai trò",A,"Aggregate Root kiểm soát toàn bộ truy cập nội bộ để bảo vệ tính toàn vẹn dữ liệu.",medium',
  'Module 1,TRUE_FALSE,"Hai Bounded Contexts khác nhau hoàn toàn có thể sử dụng cùng một thuật ngữ với ý nghĩa và mô hình khác nhau?",1.0,"Đúng","Sai","","",A,"Mỗi Bounded Context có ngôn ngữ chung (Ubiquitous Language) riêng biệt.",easy',
  'Module 2,MULTIPLE_CHOICE,"Những ưu điểm lớn nhất của Transactional Outbox Pattern kết hợp Debezium CDC là gì? (Chọn các phương án đúng)",2.0,"Đảm bảo tin cậy At-least-once delivery cho Message Broker","Loại bỏ hoàn toàn Dual Write Problem giữa DB và Kafka","Tự động sửa lỗi mất kết nối mạng giữa các microservices","Giảm tải I/O cho cơ sở dữ liệu quan hệ",A;B,"Outbox Pattern ghi vào DB cục bộ cùng transaction và Debezium CDC đọc binlog đẩy vào Kafka.",hard',
  'Module 3,SINGLE_CHOICE,"Để chống trừ tiền 2 lần khi thực thi Saga bồi hoàn, dịch vụ thanh toán bắt buộc phải hỗ trợ cơ chế nào?",1.5,"Tính lũy đẳng (Idempotency Key)","Cơ chế đồng thuận Raft","Mô hình khóa lạc quan (Optimistic Locking)","Giao thức 2-Phase Commit (2PC)",A,"Idempotency đảm bảo việc gửi lại request cùng transaction_id không gây thực thi lặp lại.",medium'
];

/**
 * Tải file CSV mẫu chuẩn về máy người dùng
 */
export function downloadQuestionCsvTemplate() {
  const csvContent = '\uFEFF' + QUESTION_CSV_TEMPLATE_ROWS.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', 'brainzone_mau_cau_hoi_trac_nghiem.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Chuẩn hóa chuỗi text, loại bỏ khoảng trắng dư thừa
 */
function cleanStr(val) {
  if (val === undefined || val === null) return '';
  return String(val).trim();
}

/**
 * Bộ phân tách các ô trong một dòng CSV, hỗ trợ text bọc trong dấu ngoặc kép chứa dấu phẩy
 */
export function parseCsvLine(textLine) {
  const result = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < textLine.length; i += 1) {
    const ch = textLine[i];
    if (ch === '"') {
      if (inQuotes && textLine[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result.map((col) => col.replace(/^"(.*)"$/, '$1').trim());
}

/**
 * Tách nội dung CSV thành các dòng hoàn chỉnh (tôn trọng các dòng xuống hàng bên trong ngoặc kép)
 */
export function splitCsvLines(csvRaw) {
  const cleanRaw = csvRaw.replace(/^\uFEFF/, ''); // Loại bỏ UTF-8 BOM nếu có
  const lines = [];
  let curLine = '';
  let inQuotes = false;

  for (let i = 0; i < cleanRaw.length; i += 1) {
    const ch = cleanRaw[i];
    if (ch === '"') {
      if (inQuotes && cleanRaw[i + 1] === '"') {
        curLine += '""';
        i += 1;
      } else {
        inQuotes = !inQuotes;
        curLine += ch;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && cleanRaw[i + 1] === '\n') {
        i += 1;
      }
      if (curLine.trim()) {
        lines.push(curLine);
      }
      curLine = '';
    } else {
      curLine += ch;
    }
  }

  if (curLine.trim()) {
    lines.push(curLine);
  }

  return lines;
}

/**
 * Phân tích và kiểm định danh sách câu hỏi từ nội dung file CSV
 * Tuân thủ bộ quy tắc backend Assessment Service:
 * 1. Bắt buộc có nội dung câu hỏi (questionText / content)
 * 2. Loại câu hỏi hợp lệ (SINGLE_CHOICE, MULTIPLE_CHOICE, TRUE_FALSE)
 * 3. Tối thiểu 2 phương án trả lời hợp lệ
 * 4. Bắt buộc có chỉ định đáp án đúng (A, B, C, D...)
 * 5. Single choice chỉ cho phép đúng 1 đáp án duy nhất
 */
export function parseQuestionCsv(csvRaw) {
  const rawLines = splitCsvLines(csvRaw);
  if (rawLines.length === 0) {
    return {
      totalRows: 0,
      validQuestions: [],
      invalidQuestions: [],
      hasErrors: false,
      summary: 'File CSV rỗng, vui lòng tải file mẫu để kiểm tra định dạng.'
    };
  }

  const headerCols = parseCsvLine(rawLines[0]).map((h) => cleanStr(h).toLowerCase());

  // Nhận diện vị trí cột thông minh (hỗ trợ cả tiếng Anh lẫn tiếng Việt)
  const findCol = (candidates) => {
    // Ưu tiên 1: Khớp chính xác hoàn toàn (exact match)
    const exactIdx = headerCols.findIndex((col) =>
      candidates.some((kw) => col === kw.toLowerCase())
    );
    if (exactIdx !== -1) return exactIdx;

    // Ưu tiên 2: Khớp cụm từ con (chỉ áp dụng cho từ khóa dài > 1 ký tự để tránh nhầm chữ cái A, B, C, D)
    return headerCols.findIndex((col) =>
      candidates.some((kw) => kw.length > 1 && col.includes(kw.toLowerCase()))
    );
  };

  const colModule = findCol(['module', 'chương', 'mã module', 'học phần']);
  const colType = findCol(['loại câu hỏi', 'question_type', 'loại', 'type']);
  const colContent = findCol(['nội dung câu hỏi', 'nội dung', 'question_text', 'question', 'câu hỏi', 'content']);
  const colPoints = findCol(['điểm số', 'điểm', 'point', 'points', 'default_points', 'score']);
  const colOptA = findCol(['phương án a', 'đáp án a', 'option_a', 'option a', 'a']);
  const colOptB = findCol(['phương án b', 'đáp án b', 'option_b', 'option b', 'b']);
  const colOptC = findCol(['phương án c', 'đáp án c', 'option_c', 'option c', 'c']);
  const colOptD = findCol(['phương án d', 'đáp án d', 'option_d', 'option d', 'd']);
  const colCorrect = findCol(['đáp án đúng', 'correct_answer', 'correct answer', 'correct', 'đáp án']);
  const colExplain = findCol(['giải thích chi tiết', 'giải thích', 'explanation', 'explain']);
  const colDiff = findCol(['độ khó', 'mức độ', 'difficulty', 'level']);

  const validQuestions = [];
  const invalidQuestions = [];

  for (let i = 1; i < rawLines.length; i += 1) {
    const rowNumber = i + 1;
    const cols = parseCsvLine(rawLines[i]);
    if (cols.length === 0 || cols.every((c) => !c)) {
      continue; // Bỏ qua dòng trống
    }

    const errors = [];
    const warnings = [];

    // 1. Module
    const moduleVal = colModule !== -1 && cols[colModule] ? cleanStr(cols[colModule]) : 'Module 1';

    // 2. Nội dung câu hỏi
    const contentVal = colContent !== -1 && cols[colContent] ? cleanStr(cols[colContent]) : '';
    if (!contentVal) {
      errors.push('Nội dung câu hỏi không được để trống (Quy tắc bắt buộc của Backend).');
    }

    // 3. Loại câu hỏi (QuestionType)
    const rawType = colType !== -1 && cols[colType] ? cleanStr(cols[colType]).toUpperCase() : '';
    let normalizedType = 'single';
    if (rawType.includes('MULTIPLE') || rawType.includes('NHIỀU')) {
      normalizedType = 'multiple';
    } else if (rawType.includes('TRUE') || rawType.includes('FALSE') || rawType.includes('BOOLEAN') || rawType.includes('ĐÚNG')) {
      normalizedType = 'boolean';
    } else {
      normalizedType = 'single';
    }

    // 4. Điểm số (DefaultPoints)
    let pointsVal = 1.0;
    if (colPoints !== -1 && cols[colPoints]) {
      const p = parseFloat(cleanStr(cols[colPoints]));
      if (!Number.isNaN(p) && p > 0) {
        pointsVal = p;
      }
    }

    // 5. Độ khó (Difficulty)
    const rawDiff = colDiff !== -1 && cols[colDiff] ? cleanStr(cols[colDiff]).toLowerCase() : 'medium';
    let normalizedDiff = 'medium';
    if (rawDiff.includes('dễ') || rawDiff.includes('easy')) normalizedDiff = 'easy';
    else if (rawDiff.includes('khó') || rawDiff.includes('hard')) normalizedDiff = 'hard';

    // 6. Giải thích chi tiết (Explanation)
    const explanationVal = colExplain !== -1 && cols[colExplain] ? cleanStr(cols[colExplain]) : '';

    // 7. Lấy danh sách các phương án (Answers)
    const rawCorrect = colCorrect !== -1 && cols[colCorrect] ? cleanStr(cols[colCorrect]).toUpperCase() : '';
    const correctTokens = rawCorrect
      .split(/[,;|\s]+/)
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean);

    let options = [];

    if (normalizedType === 'boolean') {
      const optAText = colOptA !== -1 && cols[colOptA] ? cleanStr(cols[colOptA]) : 'Đúng';
      const optBText = colOptB !== -1 && cols[colOptB] ? cleanStr(cols[colOptB]) : 'Sai';

      const isACorrect = correctTokens.includes('A') || correctTokens.includes('1') || correctTokens.includes('ĐÚNG') || correctTokens.includes('TRUE');
      const isBCorrect = correctTokens.includes('B') || correctTokens.includes('2') || correctTokens.includes('SAI') || correctTokens.includes('FALSE');

      if (!isACorrect && !isBCorrect) {
        errors.push('Câu hỏi Đúng/Sai cần chỉ định đáp án đúng (A hoặc B, hoặc Đúng/Sai).');
      }

      options = [
        { text: optAText || 'Đúng', isCorrect: isACorrect },
        { text: optBText || 'Sai', isCorrect: isBCorrect }
      ];
    } else {
      // Single hoặc Multiple choice
      const optionTexts = [];
      if (colOptA !== -1 && cols[colOptA]) optionTexts.push({ label: 'A', text: cleanStr(cols[colOptA]) });
      if (colOptB !== -1 && cols[colOptB]) optionTexts.push({ label: 'B', text: cleanStr(cols[colOptB]) });
      if (colOptC !== -1 && cols[colOptC]) optionTexts.push({ label: 'C', text: cleanStr(cols[colOptC]) });
      if (colOptD !== -1 && cols[colOptD]) optionTexts.push({ label: 'D', text: cleanStr(cols[colOptD]) });

      // Lọc các phương án có nội dung thực tế
      const validOpts = optionTexts.filter((o) => Boolean(o.text));

      if (validOpts.length < 2) {
        errors.push('Câu hỏi trắc nghiệm cần tối thiểu 2 phương án trả lời có nội dung.');
      }

      let correctCount = 0;
      options = validOpts.map((opt) => {
        const isMatched =
          correctTokens.includes(opt.label) ||
          correctTokens.includes(opt.text.toUpperCase());
        if (isMatched) correctCount += 1;
        return {
          text: opt.text,
          isCorrect: isMatched
        };
      });

      if (correctCount === 0) {
        errors.push('Chưa xác định được đáp án đúng (cột Đáp Án Đúng phải ghi A, B, C hoặc D).');
      }

      if (normalizedType === 'single' && correctCount > 1) {
        errors.push('Câu hỏi 1 đáp án (SINGLE_CHOICE) chỉ được có chính xác 1 phương án đúng.');
      }
    }

    const backendQuestionType =
      normalizedType === 'boolean'
        ? 'TRUE_FALSE'
        : normalizedType === 'multiple'
        ? 'MULTIPLE_CHOICE'
        : 'SINGLE_CHOICE';

    const questionItem = {
      id: `QB-CSV-${Date.now().toString(36).slice(-4)}-${i}`,
      module: moduleVal,
      type: normalizedType,
      difficulty: normalizedDiff,
      points: pointsVal,
      defaultPoints: pointsVal,
      content: contentVal,
      questionText: contentVal,
      questionType: backendQuestionType,
      options,
      answers: options.map((opt, oIdx) => ({
        answerText: opt.text,
        isCorrect: opt.isCorrect,
        displayOrder: oIdx + 1
      })),
      explanation: explanationVal,
      rowNumber,
      isValid: errors.length === 0,
      errors,
      warnings
    };

    if (errors.length === 0) {
      validQuestions.push(questionItem);
    } else {
      invalidQuestions.push(questionItem);
    }
  }

  return {
    totalRows: validQuestions.length + invalidQuestions.length,
    validQuestions,
    invalidQuestions,
    hasErrors: invalidQuestions.length > 0,
    summary: `Phân tích hoàn tất: ${validQuestions.length} câu hỏi hợp lệ, ${invalidQuestions.length} dòng vi phạm quy tắc.`
  };
}
