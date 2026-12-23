import { createContext, useContext, useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import { apiRequest } from "./api.js";
import "./App.css";

const AuthContext = createContext(null);
const SearchStateContext = createContext(null);
const statuses = ["interested", "working", "pr_raised", "merged", "dropped"];
const priorities = ["low", "medium", "high"];

function useAuth() {
  return useContext(AuthContext);
}

function useSearchState() {
  return useContext(SearchStateContext);
}

function GuestOnly() {
  const { token } = useAuth();
  return token ? <Navigate to="/search" replace /> : <Outlet />;
}

function ProtectedLayout() {
  const { token, userName, signOut } = useAuth();
  const [language, setLanguage] = useState("JavaScript");
  const [level, setLevel] = useState("beginner");
  const [issues, setIssues] = useState([]);
  const [searched, setSearched] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [savedIds, setSavedIds] = useState([]);

  if (!token) return <Navigate to="/login" replace />;

  const searchState = {
    language,
    setLanguage,
    level,
    setLevel,
    issues,
    setIssues,
    searched,
    setSearched,
    loading: searchLoading,
    setLoading: setSearchLoading,
    error: searchError,
    setError: setSearchError,
    saveMessage,
    setSaveMessage,
    savingId,
    setSavingId,
    savedIds,
    setSavedIds,
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/search" aria-label="DevTrails home">
          <span className="brand-mark">D</span>
          <span>DevTrails</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/search">Find issues</NavLink>
          <NavLink to="/board">My board</NavLink>
        </nav>
        <div className="account">
          <span className="account-name">{userName}</span>
          <button className="button button-quiet" type="button" onClick={signOut}>
            Log out
          </button>
        </div>
      </header>
      <main className="page-content">
        <SearchStateContext.Provider value={searchState}>
          <Outlet />
        </SearchStateContext.Provider>
      </main>
      <footer className="footer">DevTrails · Find an issue. Make a contribution.</footer>
    </div>
  );
}

function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const payload = {
      email: formData.get("email"),
      password: formData.get("password"),
    };
    if (isRegister) payload.name = formData.get("name");

    try {
      const data = await apiRequest(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      signIn(data.token, data.user);
      navigate("/search", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-intro">
        <Link className="brand brand-light" to="/login">
          <span className="brand-mark">D</span>
          <span>DevTrails</span>
        </Link>
        <div className="intro-copy">
          <p className="eyebrow">OPEN SOURCE, ONE STEP AT A TIME</p>
          <h1>Find your next contribution.</h1>
          <p>
            Search approachable GitHub issues, see why they stand out, and keep
            track of the work you want to do.
          </p>
        </div>
        <p className="intro-note">A simple trail from curious to contributor.</p>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <p className="eyebrow">{isRegister ? "GET STARTED" : "WELCOME BACK"}</p>
          <h2>{isRegister ? "Create your account" : "Log in to DevTrails"}</h2>
          <p className="muted">
            {isRegister
              ? "Save issues and keep your contribution plans in one place."
              : "Pick up where your next contribution begins."}
          </p>
          <form className="form-stack" onSubmit={handleSubmit}>
            {isRegister && (
              <label>
                Name
                <input
                  autoComplete="name"
                  name="name"
                  minLength="2"
                  maxLength="100"
                  placeholder="Your name"
                  required
                />
              </label>
            )}
            <label>
              Email
              <input
                autoComplete="email"
                name="email"
                placeholder="you@example.com"
                type="email"
                required
              />
            </label>
            <label>
              Password
              <input
                autoComplete={isRegister ? "new-password" : "current-password"}
                name="password"
                minLength={isRegister ? "8" : "1"}
                maxLength="72"
                placeholder={isRegister ? "At least 8 characters" : "Your password"}
                type="password"
                required
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary button-wide" disabled={loading} type="submit">
              {loading ? "Please wait..." : isRegister ? "Create account" : "Log in"}
            </button>
          </form>
          <p className="auth-switch">
            {isRegister ? "Already have an account?" : "New to DevTrails?"}{" "}
            <Link to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Log in" : "Create an account"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

function SearchPage() {
  const { token } = useAuth();
  const {
    language,
    setLanguage,
    level,
    setLevel,
    issues,
    setIssues,
    searched,
    setSearched,
    loading,
    setLoading,
    error,
    setError,
    saveMessage,
    setSaveMessage,
    savingId,
    setSavingId,
    savedIds,
    setSavedIds,
  } = useSearchState();

  async function handleSearch(event) {
    event.preventDefault();
    setLoading(true);
    setSearched(true);
    setError("");
    setSaveMessage("");

    try {
      const query = new URLSearchParams({ language, level });
      const data = await apiRequest(`/issues/search?${query}`, { token });
      setIssues(data.issues);
    } catch (requestError) {
      setIssues([]);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function saveIssue(issue) {
    setSavingId(issue.id);
    setSaveMessage("");
    try {
      await apiRequest("/saved-issues", {
        method: "POST",
        token,
        body: JSON.stringify(issue),
      });
      setSavedIds((current) => [...current, issue.id]);
      setSaveMessage("Issue added to your board.");
    } catch (requestError) {
      setSaveMessage(requestError.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section>
      <div className="page-heading">
        <h1>Discover</h1>
        <p className="muted">Browse open issues by language and experience level.</p>
      </div>

      <form className="search-form" onSubmit={handleSearch}>
        <label>
          Language
          <input
            maxLength="40"
            onChange={(event) => setLanguage(event.target.value)}
            placeholder="e.g. JavaScript"
            required
            value={language}
          />
        </label>
        <label>
          Level
          <select onChange={(event) => setLevel(event.target.value)} value={level}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
        <button className="button button-primary search-button" disabled={loading} type="submit">
          {loading ? "Searching..." : "Search issues"}
        </button>
      </form>

      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {saveMessage && <p className="notice" role="status">{saveMessage}</p>}
      {loading && <p className="state-message" role="status">Looking for matching issues...</p>}
      {!loading && searched && !error && issues.length === 0 && (
        <div className="empty-state">
          <h2>No matching issues found</h2>
          <p>Try another language or level and search again.</p>
        </div>
      )}
      {!searched && !loading && (
        <div className="empty-state">
          <h2>Your next contribution starts here</h2>
          <p>Choose your filters above to see matching open issues.</p>
        </div>
      )}
      {!loading && issues.length > 0 && (
        <div className="results-list">
          <p className="results-count">{issues.length} issues found</p>
          {issues.map((issue) => (
            <article className="issue-card" key={issue.id}>
              <div className="issue-card-top">
                <span className="score-badge">{issue.score}<small>/100</small></span>
                <div className="issue-title">
                  <a href={issue.url} rel="noreferrer" target="_blank">{issue.title}</a>
                  <p>{issue.repository} · #{issue.number}</p>
                </div>
              </div>
              <p className="issue-description">{issue.body || "No description provided."}</p>
              <div className="label-list">
                {issue.labels.map((label) => <span className="tag" key={label}>{label}</span>)}
              </div>
              <div className="issue-actions">
                <details className="score-reasons">
                  <summary>Why this score?</summary>
                  <ul>{issue.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
                </details>
                <button
                  className="button button-secondary"
                  disabled={savingId === issue.id || savedIds.includes(issue.id)}
                  onClick={() => saveIssue(issue)}
                  type="button"
                >
                  {savedIds.includes(issue.id)
                    ? "On your board"
                    : savingId === issue.id ? "Saving..." : "Save issue"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function BoardPage() {
  const { token } = useAuth();
  const [savedIssues, setSavedIssues] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/saved-issues", { token })
      .then((data) => {
        if (!active) return;
        setSavedIssues(data.savedIssues);
        setDrafts(Object.fromEntries(
          data.savedIssues.map((issue) => [
            issue._id,
            { status: issue.status, priority: issue.priority, notes: issue.notes },
          ])
        ));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token]);

  function updateDraft(id, field, value) {
    setDrafts((current) => ({
      ...current,
      [id]: { ...current[id], [field]: value },
    }));
  }

  async function saveChanges(id) {
    setBusyId(id);
    setError("");
    try {
      const data = await apiRequest(`/saved-issues/${id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify(drafts[id]),
      });
      setSavedIssues((current) => current.map((item) => item._id === id ? data.savedIssue : item));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  async function removeIssue(id) {
    setBusyId(id);
    setError("");
    try {
      await apiRequest(`/saved-issues/${id}`, { method: "DELETE", token });
      setSavedIssues((current) => current.filter((item) => item._id !== id));
      setDrafts((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <div className="page-heading">
        <h1>My issues</h1>
        <p className="muted">Track your saved issues and next steps.</p>
      </div>

      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {loading && <p className="state-message" role="status">Loading your saved issues...</p>}
      {!loading && !error && savedIssues.length === 0 && (
        <div className="empty-state">
          <h2>Your board is clear</h2>
          <p>Search for an issue and save it here to keep track of your next step.</p>
          <Link className="button button-primary" to="/search">Find issues</Link>
        </div>
      )}
      {!loading && savedIssues.length > 0 && (
        <div className="board-list">
          {savedIssues.map((issue) => {
            const draft = drafts[issue._id] ?? issue;
            return (
              <article className="board-card" key={issue._id}>
                <div className="board-card-heading">
                  <div>
                    <a className="board-issue-title" href={issue.url} rel="noreferrer" target="_blank">
                      {issue.title}
                    </a>
                    <p className="muted">{issue.repository} · #{issue.number}</p>
                  </div>
                  {typeof issue.score === "number" && <span className="tag">Score {issue.score}</span>}
                </div>
                <div className="board-controls">
                  <label>
                    Status
                    <select
                      onChange={(event) => updateDraft(issue._id, "status", event.target.value)}
                      value={draft.status}
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      onChange={(event) => updateDraft(issue._id, "priority", event.target.value)}
                      value={draft.priority}
                    >
                      {priorities.map((priority) => (
                        <option key={priority} value={priority}>{priority}</option>
                      ))}
                    </select>
                  </label>
                  <label className="notes-field">
                    Notes
                    <textarea
                      maxLength="5000"
                      onChange={(event) => updateDraft(issue._id, "notes", event.target.value)}
                      placeholder="Add a note about your next step"
                      rows="3"
                      value={draft.notes}
                    />
                  </label>
                </div>
                <div className="board-actions">
                  <button
                    className="button button-primary"
                    disabled={busyId === issue._id}
                    onClick={() => saveChanges(issue._id)}
                    type="button"
                  >
                    {busyId === issue._id ? "Saving..." : "Save changes"}
                  </button>
                  <button
                    className="button button-quiet"
                    disabled={busyId === issue._id}
                    onClick={() => removeIssue(issue._id)}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("devtrails-token"));
  const [userName, setUserName] = useState(() => localStorage.getItem("devtrails-user-name") ?? "");

  function signIn(nextToken, user) {
    localStorage.setItem("devtrails-token", nextToken);
    localStorage.setItem("devtrails-user-name", user.name);
    setToken(nextToken);
    setUserName(user.name);
  }

  function signOut() {
    localStorage.removeItem("devtrails-token");
    localStorage.removeItem("devtrails-user-name");
    setToken(null);
    setUserName("");
  }

  return (
    <AuthContext.Provider value={{ token, userName, signIn, signOut }}>
      <BrowserRouter>
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
          </Route>
          <Route element={<ProtectedLayout />}>
            <Route path="/search" element={<SearchPage />} />
            <Route path="/board" element={<BoardPage />} />
          </Route>
          <Route path="*" element={<Navigate to={token ? "/search" : "/login"} replace />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

export default App;
