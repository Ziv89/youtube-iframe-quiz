import { useEffect, useState } from 'react';
import {
  createQuestion,
  createQuestionnaire,
  QUESTION_TYPES,
  TIME_LIMIT_OPTIONS,
  loadQuestionnaire,
  saveQuestionnaire,
} from '../services/questionnaireService';

const choiceTypes = ['single_choice', 'multiple_choice', 'dropdown'];

function PreviewQuestion({ question, index }) {
  return (
    <fieldset className="preview-question">
      <legend>
        {question.title || `Question ${index + 1}`}
        {question.required && <span className="required-mark"> *</span>}
      </legend>
      {question.description && <p className="muted">{question.description}</p>}
      {question.type === 'short_text' && (
        <input className="preview-input" placeholder="Your answer" aria-label="Your answer" />
      )}
      {question.type === 'long_text' && (
        <textarea className="preview-input preview-input--long" placeholder="Your answer" aria-label="Your answer" />
      )}
      {question.type === 'dropdown' && (
        <select className="preview-input" defaultValue="" aria-label="Choose an option">
          <option value="" disabled>Choose an option</option>
          {question.options.map((option, optionIndex) => (
            <option key={optionIndex} value={option}>{option}</option>
          ))}
        </select>
      )}
      {['single_choice', 'multiple_choice'].includes(question.type) && (
        <div className="preview-options">
          {question.options.map((option, optionIndex) => (
            <label key={optionIndex}>
              <input type={question.type === 'single_choice' ? 'radio' : 'checkbox'} name={`preview-${question.id}`} />
              {option}
            </label>
          ))}
        </div>
      )}
      {question.type === 'rating' && (
        <div className="preview-rating" role="group" aria-label={`Rate from 1 to ${question.ratingScale}`}>
          {Array.from({ length: question.ratingScale }, (_, ratingIndex) => (
            <button type="button" key={ratingIndex} aria-label={`Rate ${ratingIndex + 1}`}>
              {ratingIndex + 1}
            </button>
          ))}
        </div>
      )}
    </fieldset>
  );
}

export default function QuestionnairePage() {
  const [loadResult] = useState(() => {
    try {
      return { questionnaire: loadQuestionnaire(), error: '' };
    } catch (error) {
      return {
        questionnaire: createQuestionnaire(),
        error: 'Your saved questionnaire could not be loaded. Editing will save a fresh questionnaire instead.',
      };
    }
  });
  const [questionnaire, setQuestionnaire] = useState(loadResult.questionnaire);
  const [preview, setPreview] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(!loadResult.error);
  const [hasEdited, setHasEdited] = useState(false);

  useEffect(() => {
    if (loadResult.error && !hasEdited) {
      setSaveError(loadResult.error);
      return;
    }
    try {
      saveQuestionnaire(questionnaire);
      setSaved(true);
      setSaveError('');
    } catch (error) {
      setSaved(false);
      setSaveError('Changes could not be saved on this device. Check your browser storage settings.');
    }
  }, [questionnaire, loadResult.error, hasEdited]);

  const updateQuestionnaire = (updates) => {
    setQuestionnaire((current) => ({ ...current, ...updates }));
    setSaved(false);
    setHasEdited(true);
  };

  const updateQuestion = (id, updates) => {
    updateQuestionnaire({
      questions: questionnaire.questions.map((question) => (
        question.id === id ? { ...question, ...updates } : question
      )),
    });
  };

  const addQuestion = (type = 'short_text') => {
    updateQuestionnaire({
      questions: [...questionnaire.questions, createQuestion(type)],
    });
  };

  const moveQuestion = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= questionnaire.questions.length) return;
    const questions = [...questionnaire.questions];
    [questions[index], questions[target]] = [questions[target], questions[index]];
    updateQuestionnaire({ questions });
  };

  const duplicateQuestion = (question) => {
    const copy = { ...question, id: createQuestion(question.type).id, title: `${question.title} (copy)`, options: [...question.options] };
    const index = questionnaire.questions.findIndex((item) => item.id === question.id);
    const questions = [...questionnaire.questions];
    questions.splice(index + 1, 0, copy);
    updateQuestionnaire({ questions });
  };

  const deleteQuestion = (id) => {
    updateQuestionnaire({
      questions: questionnaire.questions.filter((question) => question.id !== id),
    });
  };

  return (
    <main className="page builder">
      <div className="builder__topline">
        <div>
          <p className="eyebrow">QUESTIONNAIRE STUDIO</p>
          <h1>Build your questionnaire</h1>
          <p className="muted">Create a flow that feels clear, considered, and easy to answer.</p>
        </div>
        <div className="builder__actions">
          <span className={saveError ? 'save-status save-status--error' : 'save-status'} role="status">
            {saveError || (saved ? 'Saved on this device' : 'Saving…')}
          </span>
          <button className={`btn ${preview ? 'btn--ghost' : ''}`} onClick={() => setPreview(!preview)}>
            {preview ? 'Back to editor' : 'Preview'}
          </button>
        </div>
      </div>

      <section className="questionnaire-cover">
        <div className="questionnaire-cover__mark" aria-hidden="true">Q</div>
        <label className="builder-label" htmlFor="questionnaire-title">Questionnaire title</label>
        <input
          id="questionnaire-title"
          className="cover-title-input"
          value={questionnaire.title}
          onChange={(event) => updateQuestionnaire({ title: event.target.value })}
          placeholder="Give your questionnaire a name"
        />
        <label className="builder-label" htmlFor="questionnaire-description">Welcome message <span>OPTIONAL</span></label>
        <textarea
          id="questionnaire-description"
          className="cover-description-input"
          value={questionnaire.description}
          onChange={(event) => updateQuestionnaire({ description: event.target.value })}
          placeholder="Tell people what this is about..."
          rows={2}
        />
        <label className="time-limit-editor">
          <span className="builder-label">Time limit to answer</span>
          <select
            className="type-select"
            value={questionnaire.timeLimitMinutes}
            onChange={(event) => updateQuestionnaire({ timeLimitMinutes: Number(event.target.value) })}
          >
            {TIME_LIMIT_OPTIONS.map((minutes) => (
              <option key={minutes} value={minutes}>{minutes === 0 ? 'No limit' : `${minutes} min`}</option>
            ))}
          </select>
        </label>
        <div className="questionnaire-cover__footer">
          <span>{questionnaire.questions.length} {questionnaire.questions.length === 1 ? 'question' : 'questions'}</span>
          <span>Private · Only you can see this</span>
        </div>
      </section>

      {preview ? (
        <section className="preview-panel" aria-label="Questionnaire preview">
          <div className="preview-panel__intro">
            <p className="eyebrow">LIVE PREVIEW</p>
            <h2>{questionnaire.title || 'Untitled questionnaire'}</h2>
            {questionnaire.description && <p className="muted">{questionnaire.description}</p>}
          </div>
          {questionnaire.questions.length === 0 ? (
            <div className="empty-questions">
              <p>Your questionnaire is empty.</p>
              <button className="link-btn" onClick={() => setPreview(false)}>Add your first question</button>
            </div>
          ) : (
            questionnaire.questions.map((question, index) => (
              <PreviewQuestion key={question.id} question={question} index={index} />
            ))
          )}
          {questionnaire.questions.length > 0 && <button className="btn" disabled>Preview only</button>}
        </section>
      ) : (
        <section className="builder__questions" aria-label="Questions">
          <div className="builder__section-heading">
            <div>
              <p className="eyebrow">YOUR QUESTIONS</p>
              <h2>Make it yours</h2>
            </div>
            {questionnaire.questions.length > 0 && (
              <span className="question-count">{String(questionnaire.questions.length).padStart(2, '0')} total</span>
            )}
          </div>

          {questionnaire.questions.length === 0 && (
            <div className="empty-questions">
              <div className="empty-questions__icon" aria-hidden="true">✦</div>
              <h3>Start with a good question</h3>
              <p className="muted">Choose a response type to add your first question. You can edit and reorder everything later.</p>
              <button className="btn" onClick={() => addQuestion()}>+ Add your first question</button>
            </div>
          )}

          {questionnaire.questions.map((question, index) => (
            <article className="question-card" key={question.id}>
              <div className="question-card__rail">
                <span className="question-card__number">{String(index + 1).padStart(2, '0')}</span>
                <div className="question-card__move">
                  <button type="button" onClick={() => moveQuestion(index, -1)} disabled={index === 0} aria-label={`Move question ${index + 1} up`}>↑</button>
                  <button type="button" onClick={() => moveQuestion(index, 1)} disabled={index === questionnaire.questions.length - 1} aria-label={`Move question ${index + 1} down`}>↓</button>
                </div>
              </div>

              <div className="question-card__content">
                <div className="question-card__toolbar">
                  <label className="builder-label" htmlFor={`type-${question.id}`}>Response type</label>
                  <select
                    id={`type-${question.id}`}
                    className="type-select"
                    value={question.type}
                    onChange={(event) => {
                      const type = event.target.value;
                      updateQuestion(question.id, {
                        type,
                        options: choiceTypes.includes(type)
                          ? (question.options.length ? question.options : ['Option 1', 'Option 2'])
                          : [],
                      });
                    }}
                  >
                    {Object.entries(QUESTION_TYPES).map(([type, details]) => (
                      <option key={type} value={type}>{details.icon}  {details.label}</option>
                    ))}
                  </select>
                </div>

                <label className="builder-label" htmlFor={`title-${question.id}`}>Question</label>
                <input
                  id={`title-${question.id}`}
                  className="question-title-input"
                  value={question.title}
                  onChange={(event) => updateQuestion(question.id, { title: event.target.value })}
                  placeholder="Write your question here"
                />
                <label className="builder-label" htmlFor={`description-${question.id}`}>Description <span>OPTIONAL</span></label>
                <input
                  id={`description-${question.id}`}
                  className="question-description-input"
                  value={question.description}
                  onChange={(event) => updateQuestion(question.id, { description: event.target.value })}
                  placeholder="Add a little more context"
                />

                {choiceTypes.includes(question.type) && (
                  <div className="choice-editor">
                    <span className="builder-label">Answer options</span>
                    {question.options.map((option, optionIndex) => (
                      <div className="choice-editor__row" key={optionIndex}>
                        <span className={question.type === 'multiple_choice' ? 'choice-dot choice-dot--square' : 'choice-dot'} aria-hidden="true" />
                        <input
                          aria-label={`Option ${optionIndex + 1}`}
                          value={option}
                          onChange={(event) => {
                            const options = [...question.options];
                            options[optionIndex] = event.target.value;
                            updateQuestion(question.id, { options });
                          }}
                          placeholder={`Option ${optionIndex + 1}`}
                        />
                        <button
                          type="button"
                          className="icon-action"
                          aria-label={`Remove option ${optionIndex + 1}`}
                          disabled={question.options.length <= 1}
                          onClick={() => updateQuestion(question.id, {
                            options: question.options.filter((_, i) => i !== optionIndex),
                          })}
                        >×</button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="add-option"
                      onClick={() => updateQuestion(question.id, { options: [...question.options, `Option ${question.options.length + 1}`] })}
                    >+ Add option</button>
                  </div>
                )}

                {question.type === 'rating' && (
                  <label className="rating-editor">
                    <span className="builder-label">Scale</span>
                    <span>1 to</span>
                    <select
                      className="type-select"
                      value={question.ratingScale}
                      onChange={(event) => updateQuestion(question.id, { ratingScale: Number(event.target.value) })}
                    >
                      {[3, 5, 7, 10].map((scale) => <option value={scale} key={scale}>{scale}</option>)}
                    </select>
                  </label>
                )}

                <div className="question-card__footer">
                  <label className="required-toggle">
                    <input
                      type="checkbox"
                      checked={question.required}
                      onChange={(event) => updateQuestion(question.id, { required: event.target.checked })}
                    />
                    <span>Required</span>
                  </label>
                  <div className="question-card__tools">
                    <button type="button" onClick={() => duplicateQuestion(question)}>Duplicate</button>
                    <button type="button" className="delete-action" onClick={() => deleteQuestion(question.id)}>Delete</button>
                  </div>
                </div>
              </div>
            </article>
          ))}

          {questionnaire.questions.length > 0 && (
            <button className="add-question-button" onClick={() => addQuestion()}>
              <span>+</span> Add question
            </button>
          )}
        </section>
      )}
      <footer className="builder__footnote">
        <span>Made for curious minds.</span>
        <span>Audio support is on the roadmap</span>
      </footer>
    </main>
  );
}
