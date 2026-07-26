import { useState } from 'react';
import { api } from '../api/client';

const BUDGET_RANGES = [
  'Under $1,000',
  '$1,000 - $5,000',
  '$5,000 - $15,000',
  '$15,000 - $50,000',
  '$50,000+',
];

const initialForm = { name: '', email: '', budgetRange: '', message: '', company: '' };

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Enter your full name (2+ characters).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!BUDGET_RANGES.includes(form.budgetRange)) errors.budgetRange = 'Select a budget range.';
  if (form.message.trim().length < 10) errors.message = 'Tell us a little more (10+ characters).';
  return errors;
}

export default function LeadForm() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [serverError, setServerError] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    setForm(next);
    if (touched[name]) {
      setErrors(validate(next));
    }
  }

  function handleBlur(e) {
    const { name } = e.target;
    setTouched((t) => ({ ...t, [name]: true }));
    setErrors(validate(form));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const fieldErrors = validate(form);
    setErrors(fieldErrors);
    setTouched({ name: true, email: true, budgetRange: true, message: true });
    if (Object.keys(fieldErrors).length > 0) return;

    setStatus('submitting');
    setServerError('');
    try {
      await api.submitLead(form);
      setStatus('success');
      setForm(initialForm);
      setTouched({});
    } catch (err) {
      setStatus('error');
      if (err.fieldErrors?.length) {
        const mapped = {};
        err.fieldErrors.forEach((fe) => (mapped[fe.field] = fe.message));
        setErrors(mapped);
      }
      setServerError(err.message || 'Something went wrong. Please try again.');
    }
  }

  if (status === 'success') {
    return (
      <div className="intake-card intake-card--success" role="status">
        <span className="intake-card__stamp">RECEIVED</span>
        <h3>Your slip is in the queue.</h3>
        <p>Thanks — we got your message and someone from the desk will reach out shortly.</p>
        <button className="btn btn--ghost" onClick={() => setStatus('idle')}>
          Send another
        </button>
      </div>
    );
  }

  return (
    <form className="intake-card" onSubmit={handleSubmit} noValidate>
      <div className="intake-card__header">
        <span className="intake-card__eyebrow">Intake Slip</span>
        <span className="intake-card__no">No. 001</span>
      </div>

      {/* Honeypot - hidden from real users, catches simple bots */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input
          id="company"
          name="company"
          type="text"
          tabIndex="-1"
          autoComplete="off"
          value={form.company}
          onChange={handleChange}
        />
      </div>

      <div className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          name="name"
          type="text"
          placeholder="Jordan Lee"
          value={form.name}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(touched.name && errors.name)}
          aria-describedby="name-error"
        />
        {touched.name && errors.name && (
          <p className="field__error" id="name-error">{errors.name}</p>
        )}
      </div>

      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          placeholder="jordan@company.com"
          value={form.email}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(touched.email && errors.email)}
          aria-describedby="email-error"
        />
        {touched.email && errors.email && (
          <p className="field__error" id="email-error">{errors.email}</p>
        )}
      </div>

      <div className="field">
        <label htmlFor="budgetRange">Budget range</label>
        <select
          id="budgetRange"
          name="budgetRange"
          value={form.budgetRange}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(touched.budgetRange && errors.budgetRange)}
          aria-describedby="budget-error"
        >
          <option value="" disabled>
            Select a range
          </option>
          {BUDGET_RANGES.map((range) => (
            <option key={range} value={range}>
              {range}
            </option>
          ))}
        </select>
        {touched.budgetRange && errors.budgetRange && (
          <p className="field__error" id="budget-error">{errors.budgetRange}</p>
        )}
      </div>

      <div className="field">
        <label htmlFor="message">What are you looking to build?</label>
        <textarea
          id="message"
          name="message"
          rows="4"
          placeholder="A couple sentences about the project, timeline, or problem you're solving."
          value={form.message}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(touched.message && errors.message)}
          aria-describedby="message-error"
        />
        {touched.message && errors.message && (
          <p className="field__error" id="message-error">{errors.message}</p>
        )}
      </div>

      {serverError && <p className="form__server-error">{serverError}</p>}

      <button className="btn btn--primary" type="submit" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Sending…' : 'Submit intake slip'}
      </button>
    </form>
  );
}
