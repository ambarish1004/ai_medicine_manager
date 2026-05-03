import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, register } from '../api/authService.js';

const Login = () => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setStatus(null);

    try {
      const data = isRegistering
        ? await register({ email, password, name })
        : await login({ email, password });

      localStorage.setItem(import.meta.env.VITE_AUTH_TOKEN_KEY, data.token);
      navigate('/dashboard');
    } catch (error) {
      const message = error?.response?.data?.message || 'Unable to authenticate. Please check your credentials.';
      setStatus({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container auth-page">
      <header>
        <h1>AI Medicine Manager</h1>
        <p>{isRegistering ? 'Create an account to manage medications and adherence.' : 'Sign in to continue to your healthcare dashboard.'}</p>
      </header>

      <main>
        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegistering && (
            <label>
              Name
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
                required
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
            />
          </label>

          <button type="submit" disabled={submitting}>
            {submitting ? 'Processing...' : isRegistering ? 'Register' : 'Sign In'}
          </button>

          <div className="auth-toggle">
            {isRegistering ? (
              <p>
                Already have an account?{' '}
                <button type="button" onClick={() => setIsRegistering(false)}>
                  Sign in
                </button>
              </p>
            ) : (
              <p>
                New here?{' '}
                <button type="button" onClick={() => setIsRegistering(true)}>
                  Create an account
                </button>
              </p>
            )}
          </div>

          {status && <p className={status.type === 'error' ? 'status-error' : 'status-success'}>{status.message}</p>}
        </form>
      </main>
    </div>
  );
};

export default Login;
