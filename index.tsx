import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  AppMode, 
  UserSelection, 
  ImportantQuestionsResponse, 
  MockTestResponse, 
  VideoExplanationResponse,
  MockTestQuestion
} from './types';
import { 
  fetchLessonList, 
  fetchShortExplanation, 
  fetchImportantQuestions, 
  fetchMockTest, 
  fetchVideoExplanation 
} from './services/gemini';

// --- Components ---

const BuddyLogo = () => (
  <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M50 95C50 95 90 75 90 30V15H10V30C10 75 50 95 50 95Z" fill="#7C3AED" stroke="white" strokeWidth="4"/>
    <path d="M30 40C30 40 35 45 40 40" stroke="white" strokeWidth="3" strokeLinecap="round"/>
    <path d="M60 40C60 40 65 45 70 40" stroke="white" strokeWidth="3" strokeLinecap="round"/>
    <path d="M35 60C35 60 50 70 65 60" stroke="white" strokeWidth="3" strokeLinecap="round"/>
  </svg>
);

const Header = ({ reset }: { reset: () => void }) => (
  <header className="header" onClick={reset} style={{ cursor: 'pointer' }}>
    <BuddyLogo />
    <h1>Buddy AI</h1>
  </header>
);

const Loading = () => (
  <div className="loading-container">
    <div className="spinner"></div>
    <p>Buddy AI is thinking...</p>
  </div>
);

const ErrorBanner = ({ message, onDismiss }: { message: string, onDismiss: () => void }) => (
  <div className="error-banner">
    <span>⚠️ {message}</span>
    <button onClick={onDismiss}>✕</button>
  </div>
);

// --- Main App ---

const App = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.HOME);
  const [selection, setSelection] = useState<UserSelection>({ studentClass: '', subject: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lessons, setLessons] = useState<string[]>([]);
  
  // Data States
  const [shortExp, setShortExp] = useState<string>('');
  const [impQuestions, setImpQuestions] = useState<ImportantQuestionsResponse | null>(null);
  const [mockTest, setMockTest] = useState<MockTestResponse | null>(null);
  const [videoExp, setVideoExp] = useState<VideoExplanationResponse | null>(null);

  // Mock Test Interaction State
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);

  // -- Handlers --

  const handleClassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selection.studentClass || !selection.subject) return;
    
    setLoading(true);
    setError(null);
    try {
      const lessonList = await fetchLessonList(selection.studentClass, selection.subject);
      if (lessonList.length === 0) {
        throw new Error("No lessons found. Please check Class and Subject.");
      }
      setLessons(lessonList);
      setMode(AppMode.LESSON_LIST);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to fetch lessons. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLessonSelect = (lesson: string) => {
    setSelection(prev => ({ ...prev, lesson }));
    setMode(AppMode.LESSON_DETAIL);
  };

  const handleBackToLessons = () => {
    setMode(AppMode.LESSON_LIST);
  };

  const handleReset = () => {
    setMode(AppMode.HOME);
    setSelection({ studentClass: '', subject: '' });
    setLessons([]);
    setError(null);
  };

  const handleDismissError = () => setError(null);

  // Feature Handlers

  const loadShortExplanation = async () => {
    if (!selection.lesson) return;
    setLoading(true);
    setError(null);
    try {
      const text = await fetchShortExplanation(selection.lesson, selection.studentClass, selection.subject);
      setShortExp(text);
      setMode(AppMode.SHORT_EXP);
    } catch (err: any) { 
      setError("Could not generate explanation. Try again.");
    } finally { 
      setLoading(false); 
    }
  };

  const loadImpQuestions = async () => {
    if (!selection.lesson) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchImportantQuestions(selection.lesson, selection.studentClass, selection.subject);
      setImpQuestions(data);
      setMode(AppMode.IMP_QUESTIONS);
    } catch (err: any) { 
      setError("Could not generate questions. Try again.");
    } finally { 
      setLoading(false); 
    }
  };

  const loadMockTest = async () => {
    if (!selection.lesson) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMockTest(selection.lesson, selection.studentClass, selection.subject);
      if (!data.questions || data.questions.length === 0) throw new Error("Invalid test data");
      setMockTest(data);
      // Reset Test State
      setCurrentQuestionIdx(0);
      setScore(0);
      setShowResult(false);
      setSelectedOption(null);
      setIsAnswered(false);
      setMode(AppMode.MOCK_TEST);
    } catch (err: any) { 
      setError("Could not generate test. Try again.");
    } finally { 
      setLoading(false); 
    }
  };

  const loadVideoExp = async () => {
    if (!selection.lesson) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchVideoExplanation(selection.lesson, selection.studentClass, selection.subject);
      setVideoExp(data);
      setMode(AppMode.VIDEO_EXP);
    } catch (err: any) { 
      setError("Could not generate video plan. Try again.");
    } finally { 
      setLoading(false); 
    }
  };

  // Mock Test Logic
  const handleAnswer = (option: string, correctOption: string) => {
    if (isAnswered) return;
    setSelectedOption(option);
    setIsAnswered(true);
    if (option === correctOption) {
      setScore(s => s + 1);
    }
  };

  const nextQuestion = () => {
    if (mockTest && currentQuestionIdx < mockTest.questions.length - 1) {
      setCurrentQuestionIdx(p => p + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setShowResult(true);
    }
  };

  // -- Renderers --

  return (
    <div className="app-container">
      <style>{`
        :root {
          --primary: #7C3AED;
          --primary-light: #DDD6FE;
          --bg: #F3F4F6;
          --text: #1F2937;
          --white: #FFFFFF;
          --error-bg: #FEE2E2;
          --error-text: #DC2626;
        }
        
        body { 
          margin: 0; 
          font-family: 'Segoe UI', system-ui, sans-serif; 
          background: var(--bg); 
          color: var(--text); 
          -webkit-tap-highlight-color: transparent;
        }
        
        .app-container { 
          max-width: 600px; 
          margin: 0 auto; 
          min-height: 100vh; /* Fallback */
          min-height: 100dvh; /* Mobile browser friendly */
          background: var(--white); 
          display: flex; 
          flex-direction: column; 
          position: relative;
        }
        
        .header { 
          background: var(--primary); 
          color: white; 
          padding: 1rem; 
          display: flex; 
          align-items: center; 
          gap: 1rem; 
          position: sticky; 
          top: 0; 
          z-index: 10; 
          box-shadow: 0 2px 4px rgba(0,0,0,0.1); 
        }
        .header h1 { margin: 0; font-size: 1.4rem; font-weight: 700; }
        
        .content { 
          padding: 1.5rem; 
          flex: 1; 
          overflow-y: auto; 
          padding-bottom: 3rem; /* Extra space for scrolling on mobile */
        }
        
        @media (max-width: 400px) {
          .content { padding: 1rem; }
          .header h1 { font-size: 1.25rem; }
        }

        .card { 
          background: white; 
          border: 1px solid #E5E7EB; 
          border-radius: 12px; 
          padding: 1.5rem; 
          margin-bottom: 1rem; 
          box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); 
        }
        
        .btn { 
          background: var(--primary); 
          color: white; 
          border: none; 
          padding: 1rem; 
          border-radius: 12px; 
          font-weight: 600; 
          cursor: pointer; 
          width: 100%; 
          font-size: 1rem; 
          margin-top: 1rem; 
          transition: opacity 0.2s; 
          -webkit-appearance: none; 
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .btn:active { transform: scale(0.98); }
        .btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .btn-outline { background: transparent; border: 2px solid var(--primary); color: var(--primary); margin-top: 0.5rem; }
        
        .input-group { margin-bottom: 1rem; }
        .input-group label { display: block; margin-bottom: 0.5rem; font-weight: 600; }
        .input-group input, .input-group select { width: 100%; padding: 0.9rem; border: 1px solid #D1D5DB; border-radius: 12px; box-sizing: border-box; font-size: 1rem; background: white; -webkit-appearance: none; }
        
        .lesson-item { padding: 1.2rem 1rem; border-bottom: 1px solid #E5E7EB; cursor: pointer; display: flex; justify-content: space-between; align-items: center; }
        .lesson-item:hover { background: var(--primary-light); }
        .lesson-item:active { background: #C4B5FD; }
        
        /* Responsive Grid Menu */
        .grid-menu { 
          display: grid; 
          grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); 
          gap: 1rem; 
        }
        .menu-card { 
          background: var(--bg); 
          padding: 1.5rem; 
          border-radius: 12px; 
          text-align: center; 
          cursor: pointer; 
          font-weight: 600; 
          border: 2px solid transparent; 
          transition: all 0.2s; 
          display: flex; 
          flex-direction: column; 
          align-items: center; 
          justify-content: center; 
          min-height: 110px; 
        }
        .menu-card:active { background: var(--primary-light); border-color: var(--primary); }
        .menu-icon { font-size: 2.5rem; display: block; margin-bottom: 0.5rem; }

        .section-title { color: var(--primary); border-bottom: 2px solid var(--primary-light); padding-bottom: 0.5rem; margin-top: 1.5rem; }
        
        .option-btn { 
          display: block; 
          width: 100%; 
          text-align: left; 
          padding: 1rem; 
          margin-bottom: 0.8rem; 
          border: 1px solid #D1D5DB; 
          border-radius: 12px; 
          background: white; 
          cursor: pointer; 
          font-size: 1rem; 
          transition: all 0.2s; 
          line-height: 1.4;
        }
        .option-btn:active { background-color: #F9FAFB; }
        .option-btn.selected { background: var(--primary-light); border-color: var(--primary); font-weight: 600; }
        .option-btn.correct { background: #D1FAE5; border-color: #059669; }
        .option-btn.wrong { background: #FEE2E2; border-color: #DC2626; }
        
        .loading-container { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 50vh; width: 100%; }
        .spinner { width: 40px; height: 40px; border: 4px solid var(--primary-light); border-top: 4px solid var(--primary); border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 1rem; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

        .error-banner { background: var(--error-bg); color: var(--error-text); padding: 1rem; margin: 1rem; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .error-banner button { background: none; border: none; font-size: 1.2rem; cursor: pointer; color: var(--error-text); padding: 0.5rem; }
      `}</style>

      <Header reset={handleReset} />

      {error && <ErrorBanner message={error} onDismiss={handleDismissError} />}

      {loading ? (
        <Loading />
      ) : (
        <div className="content">
          
          {/* HOME VIEW */}
          {mode === AppMode.HOME && (
            <div className="card">
              <h2>Welcome, Student! 👋</h2>
              <p>Select your class and subject to start learning.</p>
              <form onSubmit={handleClassSubmit}>
                <div className="input-group">
                  <label>Class</label>
                  <select 
                    value={selection.studentClass} 
                    onChange={e => setSelection({...selection, studentClass: e.target.value})}
                    required
                    style={{ fontSize: '16px' }} // Prevents zoom on iOS
                  >
                    <option value="">Select Class</option>
                    {[...Array(12)].map((_, i) => (
                      <option key={i+1} value={String(i+1)}>Class {i+1}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label>Subject</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Science, Maths, History"
                    value={selection.subject}
                    onChange={e => setSelection({...selection, subject: e.target.value})}
                    required 
                    style={{ fontSize: '16px' }} // Prevents zoom on iOS
                  />
                </div>
                <button type="submit" className="btn">Find Lessons</button>
              </form>
            </div>
          )}

          {/* LESSON LIST VIEW */}
          {mode === AppMode.LESSON_LIST && (
            <div>
              <h3>📘 Class {selection.studentClass} - {selection.subject}</h3>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {lessons.map((lesson, idx) => (
                  <div key={idx} className="lesson-item" onClick={() => handleLessonSelect(lesson)}>
                    <span style={{flex: 1, paddingRight: '0.5rem'}}>{idx + 1}. {lesson}</span>
                    <span style={{fontSize: '1.2rem'}}>👉</span>
                  </div>
                ))}
              </div>
              <button className="btn btn-outline" onClick={handleReset}>Change Class/Subject</button>
            </div>
          )}

          {/* LESSON DETAIL DASHBOARD */}
          {mode === AppMode.LESSON_DETAIL && (
            <div>
              <h3>📖 {selection.lesson}</h3>
              <div className="grid-menu">
                <div className="menu-card" onClick={loadShortExplanation}>
                  <span className="menu-icon">✍️</span>
                  Short Notes
                </div>
                <div className="menu-card" onClick={loadImpQuestions}>
                  <span className="menu-icon">🎯</span>
                  Important Qs
                </div>
                <div className="menu-card" onClick={loadMockTest}>
                  <span className="menu-icon">🧪</span>
                  Mock Test
                </div>
                <div className="menu-card" onClick={loadVideoExp}>
                  <span className="menu-icon">🎥</span>
                  Video Plan
                </div>
              </div>
              <button className="btn btn-outline" onClick={handleBackToLessons}>Back to Lessons</button>
            </div>
          )}

          {/* FEATURE: SHORT EXPLANATION */}
          {mode === AppMode.SHORT_EXP && (
            <div>
              <h3>✍️ Short Explanation</h3>
              <div className="card">
                <h4>{selection.lesson}</h4>
                <p style={{ lineHeight: '1.6', fontSize: '1.05rem' }}>{shortExp}</p>
              </div>
              <button className="btn" onClick={() => setMode(AppMode.LESSON_DETAIL)}>Back</button>
            </div>
          )}

          {/* FEATURE: IMPORTANT QUESTIONS */}
          {mode === AppMode.IMP_QUESTIONS && impQuestions && (
            <div>
              <h3>🎯 Important Questions</h3>
              
              <div className="card">
                <h4 className="section-title">🔹 One-Word Questions</h4>
                <ul style={{ paddingLeft: '1.2rem' }}>
                  {impQuestions.oneWord.map((q, i) => <li key={i} style={{marginBottom:'0.5rem'}}>{q}</li>)}
                </ul>

                <h4 className="section-title">🔹 One-Mark Questions</h4>
                <ul style={{ paddingLeft: '1.2rem' }}>
                  {impQuestions.oneMark.map((q, i) => <li key={i} style={{marginBottom:'0.5rem'}}>{q}</li>)}
                </ul>

                <h4 className="section-title">🔹 Important Questions</h4>
                <ul style={{ paddingLeft: '1.2rem' }}>
                  {impQuestions.important.map((q, i) => <li key={i} style={{marginBottom:'0.5rem'}}>{q}</li>)}
                </ul>

                <h4 className="section-title">🔹 MCQs</h4>
                {impQuestions.mcqs.map((mcq, i) => (
                  <div key={i} style={{ marginBottom: '1.5rem' }}>
                    <p style={{ fontWeight: 600 }}>Q{i+1}: {mcq.question}</p>
                    <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                      {mcq.options.map((opt, oi) => <li key={oi} style={{marginBottom:'0.2rem'}}>• {opt}</li>)}
                    </ul>
                    <p style={{ color: '#059669', fontSize: '0.95rem', fontWeight: '500' }}>✅ Ans: {mcq.answer}</p>
                  </div>
                ))}
              </div>
              <button className="btn" onClick={() => setMode(AppMode.LESSON_DETAIL)}>Back</button>
            </div>
          )}

          {/* FEATURE: MOCK TEST (INTERACTIVE) */}
          {mode === AppMode.MOCK_TEST && mockTest && (
            <div>
              {!showResult ? (
                <div>
                  <h3>🧪 Mock Test ({currentQuestionIdx + 1}/10)</h3>
                  <div className="card">
                    <p style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1.5rem', lineHeight: '1.4' }}>
                      {mockTest.questions[currentQuestionIdx].question}
                    </p>
                    
                    {mockTest.questions[currentQuestionIdx].options.map((option, idx) => {
                      const isSelected = selectedOption === option;
                      const isCorrect = option === mockTest.questions[currentQuestionIdx].correctOption;
                      
                      let className = "option-btn";
                      if (isAnswered) {
                        if (isSelected && !isCorrect) className += " wrong";
                        if (isCorrect) className += " correct";
                      } else if (isSelected) {
                        className += " selected";
                      }

                      return (
                        <button 
                          key={idx} 
                          className={className} 
                          onClick={() => handleAnswer(option, mockTest.questions[currentQuestionIdx].correctOption)}
                          disabled={isAnswered}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div style={{ textAlign: 'center', marginTop: '1rem', animation: 'fadeIn 0.3s' }}>
                      <p style={{ 
                          fontWeight: 'bold', 
                          color: selectedOption === mockTest.questions[currentQuestionIdx].correctOption ? '#059669' : '#DC2626',
                          fontSize: '1.2rem'
                        }}>
                        {selectedOption === mockTest.questions[currentQuestionIdx].correctOption ? "Correct! 🎉" : "Wrong ❌"}
                      </p>
                      <button className="btn" onClick={nextQuestion}>
                        {currentQuestionIdx < 9 ? "Next Question" : "Finish Test"}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="card" style={{ textAlign: 'center' }}>
                  <h2>🏁 Test Complete!</h2>
                  <div style={{ fontSize: '4rem', margin: '2rem 0', fontWeight: 'bold', color: 'var(--primary)' }}>
                    {score} / 10
                  </div>
                  <p style={{fontSize: '1.2rem'}}>{score > 7 ? "Excellent Work! 🌟" : score > 4 ? "Good job! Keep practicing 👍" : "Needs improvement, try again! 💪"}</p>
                  <button className="btn" onClick={() => setMode(AppMode.LESSON_DETAIL)}>Return to Lesson</button>
                </div>
              )}
            </div>
          )}

          {/* FEATURE: VIDEO EXPLANATION */}
          {mode === AppMode.VIDEO_EXP && videoExp && (
            <div>
              <h3>🎥 Video Explanation</h3>
              
              <div className="card" style={{ background: '#FDF2F8', borderColor: '#FBCFE8' }}>
                <h4 style={{ color: '#BE185D', marginTop: 0 }}>Watch on YouTube</h4>
                <p>We found related explanations for this lesson:</p>
                <a 
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(selection.lesson || '')}+Samacheer+Kalvi+Explanation`} 
                  target="_blank" 
                  rel="noreferrer"
                  className="btn"
                  style={{ display: 'block', textAlign: 'center', textDecoration: 'none', background: '#FF0000' }}
                >
                  ▶️ Search on YouTube
                </a>
              </div>

              <div className="card">
                <h4>🎬 AI Video Concept: {videoExp.title}</h4>
                
                <h5 className="section-title">🎙 Narration Script</h5>
                <p style={{ fontStyle: 'italic', background: '#F3F4F6', padding: '1rem', borderRadius: '8px', lineHeight: '1.6' }}>
                  "{videoExp.script}"
                </p>

                <h5 className="section-title">🎞 Scene Plan</h5>
                <ol style={{ paddingLeft: '1.5rem' }}>
                  {videoExp.scenes.map((scene, i) => (
                    <li key={i} style={{ marginBottom: '0.8rem' }}>{scene}</li>
                  ))}
                </ol>

                <h5 className="section-title">🎨 Style Guide</h5>
                <ul style={{ paddingLeft: '1.5rem' }}>
                  {videoExp.styleGuide.map((style, i) => (
                    <li key={i} style={{marginBottom: '0.5rem'}}>{style}</li>
                  ))}
                </ul>
              </div>
              <button className="btn" onClick={() => setMode(AppMode.LESSON_DETAIL)}>Back</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);