import { ArrowRight, LogIn } from "lucide-react";
import { useState, type FormEvent } from "react";

import { EvidenceStack } from "../components/EvidenceStack";
import { BrandMark } from "../components/Layout";
import { WaveLines } from "../components/motion";
import { Button, Callout } from "../components/ui";
import { useAuth } from "../lib/auth";

export function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <aside className="login__brand">
        <WaveLines className="login__waves" color="rgb(27 58 92 / 0.11)" xGap={14} />
        <a href="/product" className="brand" aria-label="About TenderShield">
          <BrandMark />
          <div>
            <div className="brand__name">TenderShield</div>
            <div className="brand__tag">Procurement assurance</div>
          </div>
        </a>
        <div className="login__pitch">
          <div className="login__visual">
            <EvidenceStack
              status="idle"
              size={130}
              layers={["Rulebook", "Compliance", "Documents", "Findings", "Audit trail"].map((l) => ({ key: l, label: l }))}
            />
          </div>
          <h1>Tender assurance <em>auditors can defend.</em></h1>
          <ul>
            <li><span>01</span>Every flag cites its clause, page and rule</li>
            <li><span>02</span>Missing evidence is never counted as a fail</li>
            <li><span>03</span>Evidence snapshots are anchored on MST Testnet</li>
          </ul>
        </div>
        <a className="login__more" href="/product">See how TenderShield works <ArrowRight size={14} /></a>
      </aside>
      <main className="login__panel">
        <div className="login__form">
          <h2>Sign in</h2>
          <p className="dim">Use the account your administrator issued.</p>
          <form className="stack" onSubmit={submit} style={{ marginTop: 22 }}>
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input id="login-email" className="input" type="email" autoComplete="username" required autoFocus
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input id="login-password" className="input" type="password" autoComplete="current-password" required
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button variant="brand" size="lg" icon={<LogIn size={16} />} loading={busy}>Sign in</Button>
            {error && <Callout tone="danger">{error}</Callout>}
          </form>
          <p className="muted" style={{ fontSize: 12.5, marginTop: 18 }}>
            Need access or a password reset? Contact your administrator.
          </p>
        </div>
      </main>
    </div>
  );
}
