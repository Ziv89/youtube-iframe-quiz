import { QuestionImage } from './QuestionImage';
import SpeakButton from './SpeakButton';
import { questionSpeechText } from '../services/speechService';

// One Build-page question with a working answer control.
// `value` shape per type: text → string, single_choice/dropdown → option string,
// multiple_choice → array of option strings, rating → number.
export default function QuestionField({ question, index, value, onChange, disabled, wrong = false }) {
  const name = `answer-${question.id}`;

  return (
    <fieldset className={wrong ? 'preview-question preview-question--wrong' : 'preview-question'} disabled={disabled}>
      <legend>
        {question.title || `Question ${index + 1}`}
        {question.required && <span className="required-mark"> *</span>}
        <SpeakButton text={questionSpeechText(question, index)} label={`Read question ${index + 1} aloud`} />
      </legend>
      {question.description && <p className="muted">{question.description}</p>}
      <QuestionImage image={question.image} />

      {question.type === 'short_text' && (
        <input
          className="preview-input"
          placeholder="Your answer"
          aria-label="Your answer"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {question.type === 'long_text' && (
        <textarea
          className="preview-input preview-input--long"
          placeholder="Your answer"
          aria-label="Your answer"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {question.type === 'dropdown' && (
        <select
          className="preview-input"
          aria-label="Choose an option"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="" disabled>Choose an option</option>
          {question.options.map((option, i) => (
            <option key={i} value={option}>{option}</option>
          ))}
        </select>
      )}
      {question.type === 'single_choice' && (
        <div className="preview-options">
          {question.options.map((option, i) => (
            <label key={i}>
              <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
              {option}
            </label>
          ))}
        </div>
      )}
      {question.type === 'multiple_choice' && (
        <div className="preview-options">
          {question.options.map((option, i) => {
            const picked = Array.isArray(value) ? value : [];
            return (
              <label key={i}>
                <input
                  type="checkbox"
                  name={name}
                  checked={picked.includes(option)}
                  onChange={(e) => onChange(e.target.checked ? [...picked, option] : picked.filter((o) => o !== option))}
                />
                {option}
              </label>
            );
          })}
        </div>
      )}
      {question.type === 'rating' && (
        <div className="preview-rating" role="group" aria-label={`Rate from 1 to ${question.ratingScale}`}>
          {Array.from({ length: question.ratingScale }, (_, i) => (
            <button
              type="button"
              key={i}
              aria-label={`Rate ${i + 1}`}
              aria-pressed={value === i + 1}
              onClick={() => onChange(i + 1)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
      {wrong && <p className="error">Not correct. Try again.</p>}
    </fieldset>
  );
}
