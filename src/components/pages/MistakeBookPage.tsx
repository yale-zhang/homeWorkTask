import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../../services/apiService';
import { useAppStore } from '../../store/appStore';
import { MistakeBookItem, Question } from '../../types';
import {
  Loader2, BrainCircuit, BookOpen, ArrowLeft, Check, X,
  RotateCcw, Trophy, Sparkles, AlertTriangle, Zap
} from 'lucide-react';

const MistakeBookPage: React.FC = () => {
  const navigate = useNavigate();
  const language = useAppStore((s) => s.language);
  const setMistakeBook = useAppStore((s) => s.setMistakeBook);
  const removeMistakeItem = useAppStore((s) => s.removeMistakeItem);
  const storeItems = useAppStore((s) => s.mistakeBook);

  const [items, setItems] = useState<MistakeBookItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingId, setMarkingId] = useState<string | null>(null);

  // Review mode state
  const [reviewQuestions, setReviewQuestions] = useState<Question[] | null>(null);
  const [reviewAnswers, setReviewAnswers] = useState<Record<string, string>>({});
  const [reviewResult, setReviewResult] = useState<boolean[] | null>(null);
  const [isReviewSubmitting, setIsReviewSubmitting] = useState(false);
  const reviewStartRef = useRef<number>(0);

  useEffect(() => {
    const userId = localStorage.getItem('intellitask_current_uid');
    if (!userId) {
      setIsLoading(false);
      setError(language === 'zh' ? '请先登录' : 'Please login first');
      return;
    }
    setIsLoading(true);
    apiService.getMistakeBook(userId)
      .then((data) => {
        setItems(data);
        setMistakeBook(data);
      })
      .catch((err) => {
        setError(language === 'zh' ? '加载错题本失败' : 'Failed to load mistake book');
        console.error(err);
      })
      .finally(() => setIsLoading(false));
  }, [language, setMistakeBook]);

  const handleMarkMastered = async (itemId: string) => {
    const userId = localStorage.getItem('intellitask_current_uid') || '';
    setMarkingId(itemId);
    try {
      await apiService.markMistakeAsMastered(itemId, userId);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      removeMistakeItem(itemId);
    } catch (err) {
      console.error(err);
    } finally {
      setMarkingId(null);
    }
  };

  const startReview = async () => {
    const userId = localStorage.getItem('intellitask_current_uid') || '';
    setIsLoading(true);
    try {
      const questions = await apiService.generateReview(userId, 10);
      setReviewQuestions(questions);
      setReviewAnswers({});
      setReviewResult(null);
      reviewStartRef.current = Date.now();
    } catch (err) {
      setError(language === 'zh' ? '生成复习练习失败' : 'Failed to generate review');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReviewAnswer = (qid: string, value: string) => {
    setReviewAnswers((prev) => ({ ...prev, [qid]: value }));
  };

  const submitReview = () => {
    if (!reviewQuestions) return;
    setIsReviewSubmitting(true);
    const results = reviewQuestions.map((q) => {
      const userAns = (reviewAnswers[q.id] || '').trim();
      const correctAns = (q.correctAnswer || '').trim();
      if (q.type === 'multi_choice') {
        const u = new Set(userAns.split(',').map((s) => s.trim()).filter(Boolean));
        const c = new Set(correctAns.split(',').map((s) => s.trim()).filter(Boolean));
        return u.size === c.size && Array.from(u).every((x) => c.has(x));
      }
      return userAns.toLowerCase() === correctAns.toLowerCase();
    });
    setReviewResult(results);
    setIsReviewSubmitting(false);
  };

  const parseQuestionText = (item: MistakeBookItem): string => {
    if (!item.questionSnapshot) return language === 'zh' ? '未知题目' : 'Unknown question';
    try {
      const parsed = JSON.parse(item.questionSnapshot);
      return parsed.question || parsed.text || (language === 'zh' ? '未知题目' : 'Unknown question');
    } catch {
      return item.questionSnapshot.slice(0, 100);
    }
  };

  if (isLoading && items.length === 0 && !reviewQuestions) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center space-y-6">
        <div className="relative">
          <Loader2 className="animate-spin text-indigo-600" size={64} />
          <BrainCircuit className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-400" size={24} />
        </div>
        <p className="text-slate-900 font-bold text-lg">
          {language === 'zh' ? '正在加载错题本...' : 'Loading mistake book...'}
        </p>
      </div>
    );
  }

  if (reviewQuestions) {
    const allAnswered = reviewQuestions.every((q) => (reviewAnswers[q.id] || '').trim() !== '');
    const correctCount = reviewResult?.filter(Boolean).length ?? 0;

    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8 animate-in fade-in duration-500">
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              setReviewQuestions(null);
              setReviewResult(null);
            }}
            className="text-slate-400 hover:text-indigo-600 font-bold text-sm transition-colors flex items-center gap-1"
          >
            <ArrowLeft size={16} /> {language === 'zh' ? '返回错题本' : 'Back'}
          </button>
          <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            {language === 'zh' ? '错题复习' : 'Mistake Review'}
          </div>
        </div>

        {reviewResult && (
          <div className="bg-white rounded-[2.5rem] border border-slate-200 p-10 text-center shadow-sm">
            <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 mx-auto mb-4">
              <Trophy size={40} />
            </div>
            <h2 className="text-2xl font-black text-slate-900">
              {language === 'zh' ? '复习完成！' : 'Review Completed!'}
            </h2>
            <p className="text-slate-500 mt-2">
              {language === 'zh'
                ? `答对 ${correctCount} / ${reviewResult.length} 题`
                : `Correct ${correctCount} / ${reviewResult.length}`}
            </p>
          </div>
        )}

        <div className="space-y-6">
          {reviewQuestions.map((q, idx) => {
            const isCorrect = reviewResult ? reviewResult[idx] : null;
            return (
              <div
                key={q.id}
                className={`bg-white rounded-3xl border p-6 transition-all ${
                  isCorrect === true ? 'border-emerald-200 bg-emerald-50/10' :
                  isCorrect === false ? 'border-rose-200 bg-rose-50/10' :
                  'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3 mb-4">
                  <span className="shrink-0 w-8 h-8 rounded-xl bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <p className="font-bold text-slate-800">{q.question}</p>
                </div>

                {q.type === 'choice' && q.options && (
                  <div className="pl-11 space-y-2">
                    {q.options.map((opt) => {
                      const selected = reviewAnswers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          onClick={() => !reviewResult && handleReviewAnswer(q.id, opt)}
                          disabled={!!reviewResult}
                          className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-bold transition-all ${
                            selected
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {(q.type === 'fill_blank' || q.type === 'short_answer') && (
                  <div className="pl-11">
                    {q.type === 'fill_blank' ? (
                      <input
                        type="text"
                        value={reviewAnswers[q.id] || ''}
                        onChange={(e) => !reviewResult && handleReviewAnswer(q.id, e.target.value)}
                        disabled={!!reviewResult}
                        placeholder={language === 'zh' ? '请输入答案...' : 'Enter answer...'}
                        className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    ) : (
                      <textarea
                        value={reviewAnswers[q.id] || ''}
                        onChange={(e) => !reviewResult && handleReviewAnswer(q.id, e.target.value)}
                        disabled={!!reviewResult}
                        placeholder={language === 'zh' ? '请输入你的回答...' : 'Enter your response...'}
                        rows={4}
                        className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                      />
                    )}
                  </div>
                )}

                {reviewResult && isCorrect === false && (
                  <div className="pl-11 mt-3 text-sm">
                    <span className="text-emerald-600 font-bold">
                      {language === 'zh' ? '正确答案: ' : 'Correct: '}{q.correctAnswer}
                    </span>
                  </div>
                )}

                {q.explanation && reviewResult && (
                  <div className="pl-11 mt-3 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-sm text-slate-600">
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles size={14} className="text-indigo-500" />
                      <span className="font-bold text-indigo-700 text-xs uppercase tracking-widest">
                        {language === 'zh' ? '解析' : 'Explanation'}
                      </span>
                    </div>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!reviewResult && (
          <button
            onClick={submitReview}
            disabled={!allAnswered || isReviewSubmitting}
            className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isReviewSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                {language === 'zh' ? '提交中...' : 'Submitting...'}
              </>
            ) : (
              <>
                <Check size={18} /> {language === 'zh' ? '提交答案' : 'Submit'}
              </>
            )}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/learning')}
          className="text-slate-400 hover:text-indigo-600 font-bold text-sm transition-colors flex items-center gap-1"
        >
          <ArrowLeft size={16} /> {language === 'zh' ? '返回学习中心' : 'Back to Learning'}
        </button>
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <AlertTriangle size={24} className="text-amber-500" />
          {language === 'zh' ? '错题本' : 'Mistake Book'}
        </h2>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-rose-600 font-bold">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-slate-500 text-sm">
          {language === 'zh'
            ? `共 ${items.length} 道未掌握错题`
            : `${items.length} unmastered mistakes`}
        </p>
        {items.length > 0 && (
          <button
            onClick={startReview}
            className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all text-sm"
          >
            <Zap size={16} />
            {language === 'zh' ? '重新练习' : 'Review Mistakes'}
          </button>
        )}
      </div>

      {items.length === 0 && !isLoading ? (
        <div className="bg-white rounded-[2.5rem] border border-slate-200 p-16 text-center shadow-sm">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mx-auto mb-4">
            <Check size={40} />
          </div>
          <h3 className="text-xl font-black text-slate-900">
            {language === 'zh' ? '太棒了！' : 'Great job!'}
          </h3>
          <p className="text-slate-500 mt-2">
            {language === 'zh' ? '当前没有未掌握的错题' : 'No unmastered mistakes'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="shrink-0 w-10 h-10 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center font-black text-sm">
                  {item.mistakeCount}x
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800 line-clamp-2">{parseQuestionText(item)}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                    {item.knowledgePoint && (
                      <span className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-bold">
                        {item.knowledgePoint}
                      </span>
                    )}
                    <span>
                      {language === 'zh' ? '你的答案: ' : 'Your answer: '}
                      <span className="text-rose-500 font-bold">{item.userAnswer || '-'}</span>
                    </span>
                    <span>
                      {language === 'zh' ? '正确答案: ' : 'Correct: '}
                      <span className="text-emerald-600 font-bold">{item.correctAnswer || '-'}</span>
                    </span>
                  </div>
                  {item.explanation && (
                    <div className="mt-3 p-3 bg-slate-50 rounded-xl text-xs text-slate-600">
                      <span className="font-bold text-slate-500">{language === 'zh' ? '解析: ' : 'Explanation: '}</span>
                      {item.explanation}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleMarkMastered(item.id)}
                  disabled={markingId === item.id}
                  className="shrink-0 flex items-center gap-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white px-4 py-2 rounded-xl font-bold text-xs transition-all disabled:opacity-60"
                >
                  {markingId === item.id ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Check size={14} />
                  )}
                  {language === 'zh' ? '标记掌握' : 'Mastered'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MistakeBookPage;
