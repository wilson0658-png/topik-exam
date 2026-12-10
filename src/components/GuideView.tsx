interface GuideViewProps {
  onStartLevel: (level: 'TOPIK_1' | 'TOPIK_2_MID' | 'TOPIK_2_HIGH') => void;
}

const GRADE_RUBRIC = [
  {
    exam: 'TOPIK I（初級）',
    grade: '1 級',
    score: '80 分以上（滿分 200）',
    ability: '能進行自我介紹、購物、點餐等基本生活對話，掌握約 800 個基礎詞彙與基本語法結構。',
  },
  {
    exam: 'TOPIK I（初級）',
    grade: '2 級',
    score: '140 分以上（滿分 200）',
    ability: '能打電話、拜託他人與使用公共設施，掌握約 1,500–2,000 個詞彙，能區分正式與非正式場合用語。',
  },
  {
    exam: 'TOPIK II（中級）',
    grade: '3 級',
    score: '120 分以上（滿分 300）',
    ability: '在日常生活無明顯障礙，能理解社會生活基本題材文章，並使用基本連接語表達段落邏輯。',
  },
  {
    exam: 'TOPIK II（中級）',
    grade: '4 級',
    score: '150 分以上（滿分 300）',
    ability: '能使用公共機構與一般職場業務韓語，理解新聞報導與平易社論，掌握常見慣用語與韓國文化概念。',
  },
  {
    exam: 'TOPIK II（高級）',
    grade: '5 級',
    score: '190 分以上（滿分 300）',
    ability: '具備專門領域研究或業務執行所需之語言能力，能理解政治、經濟、社會文化等抽象議論並準確使用書面語。',
  },
  {
    exam: 'TOPIK II（高級）',
    grade: '6 級',
    score: '230 分以上（滿分 300）',
    ability: '流利且精確運用韓語進行學術與專業溝通，能判讀高階四字漢字成語、隱喻修辭與複雜長篇論說文。',
  },
];

export function GuideView({ onStartLevel }: GuideViewProps) {
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <section className="max-w-3xl space-y-2">
        <p className="text-xs font-medium text-[#1E3A8A]">
          韓國國立國際教育院（NIIED）分級基準參考
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          TOPIK 韓檢等級評分標準與應考指南
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          TOPIK 分為 TOPIK I（1–2 級，考聽力與閱讀）與 TOPIK II（3–6 級，考聽力、寫作與閱讀），總分達成指定門檻即核發對應級數證書。
        </p>
      </section>

      {/* Level Breakdown Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <h2 className="text-base font-semibold text-slate-900">
            1–6 級合格分數與語言能力對照表
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3.5 px-6 whitespace-nowrap">測驗類別</th>
                <th className="py-3.5 px-6 whitespace-nowrap">級數</th>
                <th className="py-3.5 px-6 whitespace-nowrap">合格總分基準</th>
                <th className="py-3.5 px-6">語言能力指標</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {GRADE_RUBRIC.map((row) => (
                <tr key={row.grade} className="hover:bg-slate-50/60">
                  <td className="py-4 px-6 font-medium text-slate-600 whitespace-nowrap">
                    {row.exam}
                  </td>
                  <td className="py-4 px-6 font-bold text-[#1E3A8A] whitespace-nowrap">
                    {row.grade}
                  </td>
                  <td className="py-4 px-6 font-mono-tabular text-slate-800 whitespace-nowrap">
                    {row.score}
                  </td>
                  <td className="py-4 px-6 text-slate-700 leading-relaxed">
                    {row.ability}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Practice Launch Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">初級 · 1–2 級</p>
            <h3 className="text-lg font-bold text-slate-900">
              打好助詞與不規則變化基礎
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              初級考試最常失分於「에 / 에서」場所時間助詞、ㄷ/ㅂ 不規則活用以及敬語「-(으)시-」主體尊稱一致性。
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartLevel('TOPIK_1')}
            className="w-full py-2.5 px-4 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
          >
            練習 TOPIK I 試題
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">中級 · 3–4 級</p>
            <h3 className="text-lg font-bold text-slate-900">
              掌握複合語法與段落排序
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              中級閱讀開始出現大量社會趨勢短文與句序排列，練習時務必留意「따라서、반면에、이러한」等指代與轉折線索。
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartLevel('TOPIK_2_MID')}
            className="w-full py-2.5 px-4 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
          >
            練習 TOPIK II 中級試題
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">高級 · 5–6 級</p>
            <h3 className="text-lg font-bold text-slate-900">
              攻克新聞標題與高階讓步句
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              5–6 級著重同義高階文法替換（如 -다 한들、-거니와）、四字漢字成語以及作者立場態度判斷，建議詳讀逐題選項辨析。
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartLevel('TOPIK_2_HIGH')}
            className="w-full py-2.5 px-4 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
          >
            練習 TOPIK II 高級試題
          </button>
        </div>
      </section>
    </main>
  );
}
