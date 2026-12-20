import React, { useState } from 'react';
import { contactService } from '../Innovation-Academy/services/api';
import './index.css';

const TOPICS = [
  { title: 'Book an appointment', description: 'Come meet us' },
  { title: 'Book an event space', description: 'Reserve a space' },
  { title: 'Book a co-working space', description: 'Work from TRACE' },
  { title: 'Book a workstation space', description: 'Work from TRACE' },
  { title: 'Support us', description: 'Partner with us' },
];

const SUBMISSION_ERROR = 'We could not send your message. Please try again or email connect@trace.lk.';

export default function ContactPage() {
  const [topics] = useState(() => {
    const startup = new URLSearchParams(window.location.search).get('startup')?.trim().slice(0, 120);
    return startup ? [{
      title: 'Startup inquiry',
      description: startup,
      message: `I would like more details about ${startup}.`,
    }, ...TOPICS] : TOPICS;
  });
  const [topic, setTopic] = useState(topics[0]);
  const [drafts, setDrafts] = useState({});
  const draftKey = topic.message ? 'startup' : 'general';
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    const name = values.get('name').trim();
    const email = values.get('email').trim();
    const message = values.get('message').trim();

    if (!name || !email || !message) {
      setFeedback({ type: 'error', message: 'Please enter your name, email, and message.' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);
    try {
      const result = await contactService.submitContact({
        name,
        email,
        message,
        subject: topic.title,
        programOfInterest: topic.title,
      });
      if (!result?.success) {
        setFeedback({ type: 'error', message: result?.message || SUBMISSION_ERROR });
        return;
      }

      form.reset();
      setDrafts((current) => ({ ...current, [draftKey]: '' }));
      setFeedback({ type: 'success', message: 'Thank you. TRACE has received your message.' });
    } catch (error) {
      setFeedback({ type: 'error', message: error.response?.data?.message || SUBMISSION_ERROR });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="contact-page">
        <div className="contact-page-grid">
          <div className="contact-topic-list" role="group" aria-label="Inquiry topic">
            {topics.map((item) => (
              <button
                className="contact-topic"
                key={item.title}
                type="button"
                aria-pressed={topic === item}
                disabled={isSubmitting}
                onClick={() => {
                  setTopic(item);
                  setFeedback(null);
                }}
              >
                <span className="contact-topic-title">{item.title}</span>
                <span className="contact-topic-description">{item.description}</span>
              </button>
            ))}
          </div>

          <div className="contact-inquiry-panel">
            <h1 id="contact-topic-title">{topic.title}</h1>
            <p className="contact-topic-description">{topic.description}</p>

            <form className="contact-inquiry-form" aria-labelledby="contact-topic-title" onSubmit={handleSubmit}>
              <fieldset disabled={isSubmitting}>
                <input type="text" name="name" placeholder="Name" aria-label="Name" autoComplete="name" required />
                <input type="email" name="email" placeholder="Email" aria-label="Email" autoComplete="email" required />
                <textarea
                  name="message"
                  placeholder="Message"
                  aria-label="Message"
                  rows={5}
                  value={drafts[draftKey] ?? topic.message ?? ''}
                  onChange={(event) => setDrafts({ ...drafts, [draftKey]: event.target.value })}
                  required
                />
                <button className="contact-submit" type="submit">
                  {isSubmitting ? 'Sending…' : 'Get in Touch'}
                </button>
              </fieldset>

              {feedback && (
                <p className="contact-feedback" data-type={feedback.type} role={feedback.type === 'error' ? 'alert' : 'status'}>
                  {feedback.message}
                </p>
              )}
            </form>
          </div>
        </div>
    </main>
  );
}
