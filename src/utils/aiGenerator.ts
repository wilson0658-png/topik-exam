import {
  QuestionCategory,
  TopikLevel,
  TopikQuestion,
  VocabOrGrammarItem,
} from '../types/topik';

export interface GenerateQuestionsParams {
  apiKey: string;
  level: TopikLevel;
  category: QuestionCategory | 'ALL';
  count: number;
  topic?: string;
}

const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const LEVEL_PROMPT_DESC: Record<TopikLevel, string> = {
  TOPIK_1: 'TOPIK I 初級（1–2級）：基礎生活詞彙、常見助詞、基本連接詞尾、簡單對話與短篇生活公告。',
  TOPIK_2_MID: 'TOPIK II 中級（3–4級）：職場/社會溝通、複合語法、慣用語、被使動、中等長度新聞/說明文推理。',
  TOPIK_2_HIGH: 'TOPIK II 高級（5–6級）：高階書面語法、四字漢字成語、社論觀點、科學/經濟/人文長篇評論判讀。',
  MIXED: '1–6級綜合混合難度：請均衡分配 TOPIK_1、TOPIK_2_MID 與 TOPIK_2_HIGH 三個等級的試題。',
};

const CATEGORY_PROMPT_DESC: Record<QuestionCategory | 'ALL', string> = {
  ALL: '均衡涵蓋詞彙與語法（vocab_grammar）、閱讀理解（reading）與對話情境（dialogue）。',
  vocab_grammar: '全部皆為詞彙與語法題（category 必須為 vocab_grammar），含填空、近義替換或語法辨析。',
  reading: '全部皆為閱讀理解題（category 必須為 reading），每題皆須提供自然完整的韓文短文 passage。',
  dialogue: '全部皆為對話情境題（category 必須為 dialogue），呈現 가/나 或真實角色對話情境。',
  // 聽力題需要真人音檔，AI 出題不支援；介面上 AI 模式會停用此選項。
  listening: '全部皆為對話情境題（category 必須為 dialogue），呈現 가/나 或真實角色對話情境。',
};

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          level: {
            type: 'STRING',
            enum: ['TOPIK_1', 'TOPIK_2_MID', 'TOPIK_2_HIGH'],
          },
          gradeLabel: { type: 'STRING' },
          category: {
            type: 'STRING',
            enum: ['vocab_grammar', 'reading', 'dialogue'],
          },
          questionTypeLabel: { type: 'STRING' },
          instruction: { type: 'STRING' },
          passage: { type: 'STRING' },
          prompt: { type: 'STRING' },
          options: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
          correctIndex: { type: 'INTEGER' },
          explanation: {
            type: 'OBJECT',
            properties: {
              translation: { type: 'STRING' },
              optionTranslations: {
                type: 'ARRAY',
                items: { type: 'STRING' },
              },
              summary: { type: 'STRING' },
              keyPoints: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    term: { type: 'STRING' },
                    meaning: { type: 'STRING' },
                    note: { type: 'STRING' },
                  },
                  required: ['term', 'meaning'],
                },
              },
              distractorNotes: {
                type: 'ARRAY',
                items: { type: 'STRING' },
              },
            },
            required: [
              'translation',
              'optionTranslations',
              'summary',
              'keyPoints',
              'distractorNotes',
            ],
          },
        },
        required: [
          'level',
          'gradeLabel',
          'category',
          'questionTypeLabel',
          'instruction',
          'prompt',
          'options',
          'correctIndex',
          'explanation',
        ],
      },
    },
  },
  required: ['questions'],
};

function buildPrompt(params: GenerateQuestionsParams): string {
  const topicLine = params.topic?.trim()
    ? `- 指定主題／考點偏好：${params.topic.trim()}`
    : '- 主題：請隨機涵蓋多元生活、職場、文化或社會時事情境，避免題目重複。';

  return `你是一位資深的韓國語能力試驗（TOPIK）命題專家與韓語教師。請依照以下條件，命製 ${params.count} 道高品質、符合真實 TOPIK 考題水準的四選一單選題，並以繁體中文（台灣用語）撰寫詳解。

命題條件：
- 題數：剛好 ${params.count} 題
- 等級要求：${LEVEL_PROMPT_DESC[params.level]}
- 題型要求：${CATEGORY_PROMPT_DESC[params.category]}
${topicLine}

嚴格格式與品質規範：
1. instruction 須為道地韓文題目指示（例如「다음 (   )에 들어갈 가장 알맞은 것을 고르십시오.」）。
2. options 必須剛好有 4 個韓文選項，且只有 1 個唯一正確答案；correctIndex 為 0 到 3 的整數，並請分散正確答案的位置（不要總是 0）。
3. 若為 reading 題型，請務必在 passage 提供完整韓文短文，并在 prompt 提出問題；若無需額外短文，passage 可為空字串。
4. 如需標示底線重點，可使用 <u>...</u> 標籤；填空處請使用 (   )。
5. explanation 中的 translation 須完整翻譯 passage（若有）與 prompt；optionTranslations 須剛好 4 項對應 4 個選項的繁體中文翻譯；distractorNotes 須剛好 4 項逐一說明每個選項為何正確或錯誤（正解那項請以「正解：」開頭）；keyPoints 請列出 2–3 個核心語法或詞彙。
6. gradeLabel 請依難度填寫「1級」「2級」「3級」「4級」「5級」或「6級」。`;
}

function normalizeFourItems(
  input: unknown,
  fallbackPrefix: string
): [string, string, string, string] {
  const arr = Array.isArray(input)
    ? input.map((v) => String(v ?? '').trim()).filter(Boolean)
    : [];
  while (arr.length < 4) {
    arr.push(`${fallbackPrefix} ${arr.length + 1}`);
  }
  return [arr[0], arr[1], arr[2], arr[3]];
}

function normalizeLevel(
  raw: unknown,
  requested: TopikLevel
): Exclude<TopikLevel, 'MIXED'> {
  if (raw === 'TOPIK_1' || raw === 'TOPIK_2_MID' || raw === 'TOPIK_2_HIGH') {
    return raw;
  }
  if (requested !== 'MIXED') return requested;
  return 'TOPIK_2_MID';
}

function normalizeCategory(
  raw: unknown,
  requested: QuestionCategory | 'ALL'
): QuestionCategory {
  if (raw === 'vocab_grammar' || raw === 'reading' || raw === 'dialogue') {
    return raw;
  }
  if (requested !== 'ALL') return requested;
  return 'vocab_grammar';
}

export async function generateTopikQuestionsWithGemini(
  params: GenerateQuestionsParams
): Promise<TopikQuestion[]> {
  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey) {
    throw new Error('請先填入您的 Gemini API Key。');
  }

  let response: Response;
  try {
    response = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': trimmedKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: buildPrompt(params) }],
          },
        ],
        generationConfig: {
          temperature: 0.75,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    });
  } catch {
    throw new Error('無法連線至 Google Gemini API，請檢查網路連線後重試。');
  }

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    if (
      response.status === 400 ||
      response.status === 401 ||
      response.status === 403
    ) {
      if (errBody.toLowerCase().includes('api key')) {
        throw new Error(
          'Gemini API Key 無效或尚未啟用，請確認您輸入的金鑰是否正確。'
        );
      }
      throw new Error(
        `Gemini API 驗證失敗（狀態碼 ${response.status}），請檢查 API Key 權限設定。`
      );
    }
    if (response.status === 429) {
      throw new Error(
        'Gemini API 請求次數已達上限或額度不足，請稍後再試或檢查帳戶配額。'
      );
    }
    throw new Error(
      `Gemini API 發生錯誤（狀態碼 ${response.status}），請稍後重試。`
    );
  }

  const data = await response.json();
  const rawText: string | undefined =
    data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    throw new Error('AI 未回傳有效試題內容，請稍後重試。');
  }

  let parsed: { questions?: unknown[] };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('AI 回傳格式解析失敗，請再試一次。');
  }

  const rawList = Array.isArray(parsed?.questions) ? parsed.questions : [];
  if (rawList.length === 0) {
    throw new Error('AI 未生成任何題目，請調整條件後再試。');
  }

  const timestamp = Date.now();
  return rawList.slice(0, params.count).map((item: any, idx: number) => {
    const level = normalizeLevel(item?.level, params.level);
    const category = normalizeCategory(item?.category, params.category);
    const options = normalizeFourItems(item?.options, '選項');
    const rawCorrect = Number(item?.correctIndex);
    const correctIndex =
      Number.isInteger(rawCorrect) && rawCorrect >= 0 && rawCorrect <= 3
        ? rawCorrect
        : 0;

    const exp = item?.explanation ?? {};
    const keyPoints: VocabOrGrammarItem[] = Array.isArray(exp.keyPoints)
      ? exp.keyPoints
          .filter((kp: any) => kp?.term && kp?.meaning)
          .map((kp: any) => ({
            term: String(kp.term),
            meaning: String(kp.meaning),
            ...(kp.note ? { note: String(kp.note) } : {}),
          }))
      : [];

    const passageText =
      typeof item?.passage === 'string' && item.passage.trim()
        ? item.passage.trim()
        : undefined;

    return {
      id: `ai-${timestamp}-${idx + 1}`,
      level,
      gradeLabel:
        typeof item?.gradeLabel === 'string' && item.gradeLabel.trim()
          ? item.gradeLabel.trim()
          : level === 'TOPIK_1'
          ? '2級'
          : level === 'TOPIK_2_MID'
          ? '4級'
          : '5級',
      category,
      questionTypeLabel:
        typeof item?.questionTypeLabel === 'string' &&
        item.questionTypeLabel.trim()
          ? item.questionTypeLabel.trim()
          : 'AI 模擬試題',
      instruction:
        typeof item?.instruction === 'string' && item.instruction.trim()
          ? item.instruction.trim()
          : '다음 물음에 가장 알맞은 것을 고르십시오.',
      ...(passageText ? { passage: passageText } : {}),
      prompt: String(item?.prompt ?? '').trim(),
      options,
      correctIndex,
      explanation: {
        translation: String(exp.translation ?? '').trim(),
        optionTranslations: normalizeFourItems(
          exp.optionTranslations,
          '選項翻譯'
        ),
        summary: String(exp.summary ?? '').trim(),
        keyPoints,
        distractorNotes: normalizeFourItems(
          exp.distractorNotes,
          '選項解析'
        ),
      },
    };
  });
}
