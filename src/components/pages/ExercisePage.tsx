import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiService } from '../../services/apiService';
import { useAppStore } from '../../store/appStore';
import { Exercise, ExerciseAttempt, Question } from '../../types';
import {
  Loader2, BrainCircuit, Check, X, ArrowRight, ArrowLeft,
  RotateCcw, Trophy, BookOpen, Sparkles, ChevronUp, ChevronDown
} from 'lucide-react';

const ExercisePage: React.FC = () => {
  const { exerciseId } = useParams<{ exerciseId: string }>();
  const navigate = useNavigate();
  const language = useAppStore((s) => s.language);

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<ExerciseAttempt | null>(null);

  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    if (!exerciseId) return;
    setIsLoading(true);
    apiService.getExercise(exerciseId)
      .then((ex) => {
        setExercise(ex);
        // 初始化 ordering 题型的默认顺序
        const initial: Record<string, string> = {};
        ex.questions.forEach((q) => {
          if (q.type === 'ordering' && q.options) {
            initial[q.id] = q.options.join(',');
          }
        });
        setAnswers(initial);
        startTimeRef.current = Date.now();
      })
      .catch((err) => {
        setError(language === 'zh' ? '加载练习失败' : 'Failed to load exercise');
        console.error(err);
      })
      .finally(() => setIsLoading(false));
  }, [exerciseId, language]);

  const questions = exercise?.questions || [];
  const currentQuestion = questions[currentIndex];

  const handleAnswer = (qid: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
  };

  const toggleMultiChoice = (qid: string, opt: string) => {
    setAnswers((prev) => {
      const current = prev[qid] || '';
      const set = new Set(current.split(',').map((s) => s.trim()).filter(Boolean));
      if (set.has(opt)) {
        set.delete(opt);
      } else {
        set.add(opt);
      }
      return { ...prev, [qid]: Array.from(set).join(',') };
    });
  };

  const moveOrdering = (qid: string, index: number, direction: -1 | 1) => {
    setAnswers((prev) => {
      const current = prev[qid] || '';
      const arr = current.split(',').map((s) => s.trim()).filter(Boolean);
      const newIndex = index + direction;
      if (newIndex < 0 || newIndex >= arr.length) return prev;
      [arr[index], arr[newIndex]] = [arr[newIndex], arr[index]];
      return { ...prev, [qid]: arr.join(',') };
    });
  };

  const handleSubmit = async () => {
    if (!exercise || !exerciseId) return;
    setIsSubmitting(true);
    const durationSec = Math.floor((Date.now() - startTimeRef.current) / 1000);
    try {
      const userId = localStorage.getItem('intellitask_current_uid') || '';
      const attempt = await apiService.submitAttempt(userId, exerciseId, answers, durationSec);
      setResult(attempt);
      useAppStore.getState().addExerciseAttempt(attempt);
    } catch (err: any) {
      setError(language === 'zh' ? '提交失败' : 'Submit failed');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCorrectness = (qid: string, qtype: string) => {
    if (!result) return null;
    const question = questions.find((q) => q.id === qid);
    if (!question) return null;
    if (qtype === 'short_answer') {
      // Phase 2: AI 评分结果决定正误
      const fb = result.aiFeedback?.[qid];
      if (fb) return fb.score >= 60;
      return true; // fallback
    }
    const userAns = (answers[qid] || '').trim();
    const correctAns = (question.correctAnswer || '').trim();
    if (qtype === 'multi_choice') {
      const u = new Set(userAns.split(',').map((s) => s.trim()).filter(Boolean));
      const c = new Set(correctAns.split(',').map((s) => s.trim()).filter(Boolean));
      return u.size === c.size && Array.from(u).every((x) => c.has(x));
    }
    return userAns.toLowerCase() === correctAns.toLowerCase();
  };

  const getAiFeedback = (qid: string) => {
    if (!result?.aiFeedback) return null;
    return result.aiFeedback[qid] || null;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center space-y-6">
        <div className="relative">
          <Loader2 className="animate-spin text-indigo-600" size={64} />
          <BrainCircuit className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-400" size={24} />
        </div>
        <p className="text-slate-900 font-bold text-lg">
          {language === 'zh' ? '正在加载练习...' : 'Loading exercise...'}
        </p>
      </div>
    );
  }

  if (error || !exercise) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center space-y-6 text-center px-4">
        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center text-rose-500">
          <X size={40} />
        </div>
        <h2 className="text-xl font-bold text-slate-800">{error || (language === 'zh' ? '练习不存在' : 'Exercise not found')}</h2>
        <button
          onClick={() => navigate('/learning')}
          className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-bold shadow-lg hover:bg-indigo-500 transition-all"
        >
          {language === 'zh' ? '返回学习中心' : 'Back to Learning'}
        </button>
      </div>
    );
  }

  if (result) {
    const percentage = result.totalScore > 0 ? Math.round((result.score / result.totalScore) * 100) : 0;
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8 animate-in fade-in duration-500">
        <div className="bg-white rounded-[2.5rem] border border-slate-200 p-10 text-center shadow-sm">
          <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 mx-auto mb-4">
            <Trophy size={40} />
          </div>
          <h2 className="text-2xl font-black text-slate-900">
            {language === 'zh' ? '练习完成！' : 'Exercise Completed!'}
          </h2>
          <p className="text-slate-500 mt-2">
            {language === 'zh' ? `得分 ${result.score} / ${result.totalScore}` : `Score ${result.score} / ${result.totalScore}`}
          </p>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-full font-bold text-sm">
            {percentage}%
          </div>
        </div>

        <div className="space-y-4">
          {questions.map((q, idx) => {
            const isCorrect = getCorrectness(q.id, q.type);
            const aiFb = getAiFeedback(q.id);
            return (
              <div
                key={q.id}
                className={`bg-white rounded-3xl border p-6 transition-all ${
                  isCorrect === true ? 'border-emerald-200 bg-emerald-50/10' :
                  isCorrect === false ? 'border-rose-200 bg-rose-50/10' :
                  'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3 mb-3">
                  <span className="shrink-0 w-8 h-8 rounded-xl bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div className="flex-1">
                    <p className="font-bold text-slate-800">{q.question}</p>
                    {isCorrect !== null && (
                      <div className="flex items-center gap-1 mt-1">
                        {isCorrect ? (
                          <>
                            <Check size={14} className="text-emerald-500" />
                            <span className="text-xs font-bold text-emerald-600">{language === 'zh' ? '正确' : 'Correct'}</span>
                          </>
                        ) : (
                          <>
                            <X size={14} className="text-rose-500" />
                            <span className="text-xs font-bold text-rose-600">{language === 'zh' ? '错误' : 'Incorrect'}</span>
                          </>
                        )}
                      </div>
                    )}
                    {aiFb && (
                      <div className="mt-1 text-xs font-bold text-amber-600">
                        AI {language === 'zh' ? '评分' : 'Score'}: {aiFb.score}/{aiFb.totalScore}
                        {aiFb.needsReview && (
                          <span className="ml-2 px-1.5 py-0.5 bg-rose-100 text-rose-600 rounded-md">
                            {language === 'zh' ? '需复核' : 'Needs Review'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pl-11 space-y-2">
                  {(q.type === 'choice' || q.type === 'multi_choice') && q.options && (
                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const selected = answers[q.id]?.split(',').map((s) => s.trim()).includes(opt);
                        const isOptCorrect = q.correctAnswer?.split(',').map((s) => s.trim()).includes(opt);
                        let optClass = 'border-slate-200 bg-white text-slate-700';
                        if (result) {
                          if (isOptCorrect) optClass = 'border-emerald-300 bg-emerald-50 text-emerald-800';
                          else if (selected && !isOptCorrect) optClass = 'border-rose-300 bg-rose-50 text-rose-800';
                        } else if (selected) {
                          optClass = 'border-indigo-300 bg-indigo-50 text-indigo-800';
                        }
                        return (
                          <div key={opt} className={`px-4 py-2 rounded-xl border text-sm ${optClass}`}>
                            {opt}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'ordering' && q.options && (
                    <div className="space-y-2">
                      {q.options.map((opt, i) => {
                        const userOrder = (answers[q.id] || '').split(',').map((s) => s.trim());
                        const correctOrder = (q.correctAnswer || '').split(',').map((s) => s.trim());
                        const isPosCorrect = userOrder[i] === correctOrder[i];
                        return (
                          <div key={opt} className={`flex items-center gap-3 px-4 py-2 rounded-xl border text-sm ${
                            result ? (isPosCorrect ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800')
                            : 'border-slate-200 bg-white text-slate-700'
                          }`}>
                            <span className="font-bold text-xs w-5">{i + 1}.</span>
                            <span className="flex-1">{opt}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'true_false' && (
                    <div className="text-sm">
                      <span className="text-slate-500">{language === 'zh' ? '你的答案: ' : 'Your answer: '}</span>
                      <span className={`font-bold ${isCorrect === false ? 'text-rose-600' : 'text-slate-800'}`}>{answers[q.id] || '-'}</span>
                      {isCorrect === false && (
                        <span className="ml-2 text-emerald-600 font-bold">{language === 'zh' ? '正确答案: ' : 'Correct: '}{q.correctAnswer}</span>
                      )}
                    </div>
                  )}

                  {(q.type === 'fill_blank') && (
                    <div className="text-sm">
                      <span className="text-slate-500">{language === 'zh' ? '你的答案: ' : 'Your answer: '}</span>
                      <span className={`font-bold ${isCorrect === false ? 'text-rose-600' : 'text-slate-800'}`}>{answers[q.id] || '-'}</span>
                      {isCorrect === false && (
                        <span className="ml-2 text-emerald-600 font-bold">{language === 'zh' ? '正确答案: ' : 'Correct: '}{q.correctAnswer}</span>
                      )}
                    </div>
                  )}

                  {q.type === 'short_answer' && (
                    <div className="text-sm">
                      <span className="text-slate-500">{language === 'zh' ? '你的回答: ' : 'Your answer: '}</span>
                      <span className="text-slate-800 font-bold">{answers[q.id] || '-'}</span>
                    </div>
                  )}

                  {aiFb && (
                    <div className={`mt-3 p-4 rounded-2xl border text-sm text-slate-600 ${
                      aiFb.needsReview
                        ? 'bg-rose-50/50 border-rose-100'
                        : 'bg-amber-50/50 border-amber-100'
                    }`}>
                      <div className="flex items-center gap-2 mb-1">
                        <Sparkles size={14} className={aiFb.needsReview ? 'text-rose-500' : 'text-amber-500'} />
                        <span className={`font-bold text-xs uppercase tracking-widest ${
                          aiFb.needsReview ? 'text-rose-700' : 'text-amber-700'
                        }`}>
                          {aiFb.needsReview
                            ? (language === 'zh' ? '需人工复核' : 'Needs Manual Review')
                            : (language === 'zh' ? 'AI 评语' : 'AI Feedback')}
                        </span>
                      </div>
                      <p className="font-medium text-slate-700 mb-1">{aiFb.feedback}</p>
                      {aiFb.reasoning && (
                        <p className="text-xs text-slate-500">{aiFb.reasoning}</p>
                      )}
                    </div>
                  )}

                  {q.explanation && !aiFb && (
                    <div className="mt-3 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-sm text-slate-600">
                      <div className="flex items-center gap-2 mb-1">
                        <Sparkles size={14} className="text-indigo-500" />
                        <span className="font-bold text-indigo-700 text-xs uppercase tracking-widest">{language === 'zh' ? '解析' : 'Explanation'}</span>
                      </div>
                      {q.explanation}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-4">
          <button
            onClick={() => {
              setResult(null);
              setAnswers({});
              setCurrentIndex(0);
              startTimeRef.current = Date.now();
              // 重新初始化 ordering
              const initial: Record<string, string> = {};
              exercise.questions.forEach((q) => {
                if (q.type === 'ordering' && q.options) {
                  initial[q.id] = q.options.join(',');
                }
              });
              setAnswers(initial);
            }}
            className="flex-1 bg-white border border-slate-200 text-slate-700 py-4 rounded-2xl font-bold shadow-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
          >
            <RotateCcw size={18} /> {language === 'zh' ? '再做一次' : 'Retry'}
          </button>
          <button
            onClick={() => navigate('/learning')}
            className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
          >
            <BookOpen size={18} /> {language === 'zh' ? '返回学习中心' : 'Back to Learning'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/learning')}
          className="text-slate-400 hover:text-indigo-600 font-bold text-sm transition-colors flex items-center gap-1"
        >
          <ArrowLeft size={16} /> {language === 'zh' ? '返回' : 'Back'}
        </button>
        <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">
          {language === 'zh' ? `第 ${currentIndex + 1} / ${questions.length} 题` : `Question ${currentIndex + 1} / ${questions.length}`}
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 md:p-10 shadow-sm">
        {currentQuestion ? (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <span className="shrink-0 w-10 h-10 rounded-2xl bg-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-lg shadow-indigo-100">
                {currentIndex + 1}
              </span>
              <h3 className="text-lg font-black text-slate-900 pt-2">{currentQuestion.question}</h3>
            </div>

            {/* choice */}
            {currentQuestion.type === 'choice' && currentQuestion.options && (
              <div className="space-y-3 pl-14">
                {currentQuestion.options.map((opt) => {
                  const selected = answers[currentQuestion.id] === opt;
                  return (
                    <button
                      key={opt}
                      onClick={() => handleAnswer(currentQuestion.id, opt)}
                      className={`w-full text-left px-5 py-4 rounded-2xl border transition-all text-sm font-bold ${
                        selected
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-800 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {/* multi_choice */}
            {currentQuestion.type === 'multi_choice' && currentQuestion.options && (
              <div className="space-y-3 pl-14">
                {currentQuestion.options.map((opt) => {
                  const selected = (answers[currentQuestion.id] || '').split(',').map((s) => s.trim()).includes(opt);
                  return (
                    <button
                      key={opt}
                      onClick={() => toggleMultiChoice(currentQuestion.id, opt)}
                      className={`w-full text-left px-5 py-4 rounded-2xl border transition-all text-sm font-bold flex items-center gap-3 ${
                        selected
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-800 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${
                        selected ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300'
                      }`}>
                        {selected && <Check size={12} className="text-white" />}
                      </div>
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {/* ordering */}
            {currentQuestion.type === 'ordering' && currentQuestion.options && (
              <div className="pl-14 space-y-2">
                {(answers[currentQuestion.id] || currentQuestion.options.join(','))
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((item, idx, arr) => (
                    <div key={item + idx} className="flex items-center gap-3 px-5 py-3 rounded-2xl border border-slate-200 bg-white">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="flex-1 text-sm font-bold text-slate-700">{item}</span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => moveOrdering(currentQuestion.id, idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 transition-colors"
                        >
                          <ChevronUp size={16} className="text-slate-500" />
                        </button>
                        <button
                          onClick={() => moveOrdering(currentQuestion.id, idx, 1)}
                          disabled={idx === arr.length - 1}
                          className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 transition-colors"
                        >
                          <ChevronDown size={16} className="text-slate-500" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* true_false */}
            {currentQuestion.type === 'true_false' && (
              <div className="pl-14 flex gap-4">
                {['true', 'false'].map((val) => {
                  const label = val === 'true'
                    ? (language === 'zh' ? '正确' : 'True')
                    : (language === 'zh' ? '错误' : 'False');
                  const selected = answers[currentQuestion.id] === val;
                  return (
                    <button
                      key={val}
                      onClick={() => handleAnswer(currentQuestion.id, val)}
                      className={`flex-1 py-4 rounded-2xl border font-bold text-sm transition-all ${
                        selected
                          ? val === 'true'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 shadow-sm'
                            : 'border-rose-300 bg-rose-50 text-rose-800 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* fill_blank */}
            {currentQuestion.type === 'fill_blank' && (
              <div className="pl-14">
                <input
                  type="text"
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) => handleAnswer(currentQuestion.id, e.target.value)}
                  placeholder={language === 'zh' ? '请输入答案...' : 'Enter your answer...'}
                  className="w-full px-5 py-4 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                />
              </div>
            )}

            {/* short_answer */}
            {currentQuestion.type === 'short_answer' && (
              <div className="pl-14">
                <textarea
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) => handleAnswer(currentQuestion.id, e.target.value)}
                  placeholder={language === 'zh' ? '请输入你的回答...' : 'Enter your response...'}
                  rows={5}
                  className="w-full px-5 py-4 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-slate-500 py-10">{language === 'zh' ? '没有题目' : 'No questions'}</div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          disabled={currentIndex === 0}
          className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={16} /> {language === 'zh' ? '上一题' : 'Previous'}
        </button>

        {currentIndex < questions.length - 1 ? (
          <button
            onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-100"
          >
            {language === 'zh' ? '下一题' : 'Next'} <ArrowRight size={16} />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-8 py-3 rounded-2xl font-bold text-sm transition-all bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-100 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" /> {language === 'zh' ? '提交中...' : 'Submitting...'}
              </>
            ) : (
              <>
                <Check size={16} /> {language === 'zh' ? '提交答案' : 'Submit'}
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default ExercisePage;
