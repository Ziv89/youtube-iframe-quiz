import { useRef, useState } from 'react';
import { imageFileToQuestionImage } from '../services/imageService';

/** The picture a question is about, as shown in the preview and the quiz. */
export function QuestionImage({ image }) {
  if (!image) return null;
  return (
    <figure className="question-image">
      <img src={image.src} alt={image.alt || 'Question image'} />
    </figure>
  );
}

/** Build-page control: upload, replace, describe or remove a question's image. */
export function QuestionImageEditor({ questionId, image, onChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow picking the same file again later
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange(await imageFileToQuestionImage(file));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="image-editor">
      <span className="builder-label">Image <span>OPTIONAL</span></span>
      <input
        ref={inputRef}
        id={`image-${questionId}`}
        type="file"
        accept="image/*"
        className="visually-hidden"
        aria-label="Upload image"
        onChange={onFile}
      />

      {image ? (
        <div className="image-editor__preview">
          <img src={image.src} alt={image.alt || 'Question image'} />
          <div className="image-editor__side">
            <label className="builder-label" htmlFor={`image-alt-${questionId}`}>Image description</label>
            <input
              id={`image-alt-${questionId}`}
              className="question-description-input"
              value={image.alt}
              onChange={(e) => onChange({ ...image, alt: e.target.value })}
              placeholder="Describe the image for screen readers"
            />
            <div className="image-editor__actions">
              <button type="button" className="add-option" onClick={() => inputRef.current?.click()} disabled={busy}>
                {busy ? 'Uploading…' : 'Replace image'}
              </button>
              <button type="button" className="delete-action-link" onClick={() => onChange(null)}>Remove image</button>
            </div>
          </div>
        </div>
      ) : (
        <button type="button" className="image-editor__drop" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? 'Uploading…' : '🖼  Upload an image to ask about'}
        </button>
      )}
      {error && <p className="error image-editor__error" role="alert">{error}</p>}
    </div>
  );
}
