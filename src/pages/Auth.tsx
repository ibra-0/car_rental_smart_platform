import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Button } from "../components/ui/Button";
import { useApp } from "../context/AppContext";
import { useI18n } from "../i18n";

export default function Auth({ register = false }: { register?: boolean }) {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, register: registerUser } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const nextPath = params.get("next") || "/dashboard";

  return (
    <div className="auth-layout container page">
      <div className="auth-photo">
        <img src="/images/hero.jpg" alt="DriveRent vehicle" />
        <div>
          <h2>
            {t("auth.photoTitle1")}
            <br />
            {t("auth.photoTitle2")}
          </h2>
          <p>{t("auth.photoText")}</p>
        </div>
      </div>
      <div className="auth-form">
        <span className="eyebrow">{t("auth.eyebrow")}</span>
        <h1>{register ? t("auth.createHeading") : t("auth.welcomeBack")}</h1>
        <p>{register ? t("auth.registerSub") : t("auth.signInSub")}</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            setSubmitting(true);
            try {
              const user = register
                ? await registerUser(name, email, password)
                : await login(email, password);
              setPassword("");
              navigate(
                nextPath === "/dashboard" && user.role === "admin"
                  ? "/admin"
                  : nextPath,
              );
            } catch (err) {
              setError(err instanceof Error ? err.message : t("error.generic"));
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {register && (
            <label>
              {t("auth.fullName")}
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
                minLength={2}
              />
            </label>
          )}
          <label>
            {t("auth.email")}
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              required
            />
          </label>
          <label>
            {t("auth.password")}
            <div className="password-field">
              <input
                aria-label={t("auth.password")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={show ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                minLength={8}
                required
              />
              <button
                type="button"
                aria-label={
                  show ? t("auth.hidePassword") : t("auth.showPassword")
                }
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            <small>{t("auth.passwordHint")}</small>
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={submitting}>
            {submitting
              ? t("auth.submitting")
              : register
                ? t("auth.registerBtn")
                : t("auth.signInBtn")}
          </Button>
        </form>
        <p>
          {register ? t("auth.haveAccount") : t("auth.newHere")}{" "}
          <Link className="text-link" to={register ? "/login" : "/register"}>
            {register ? t("auth.switchToSignIn") : t("auth.switchToRegister")}
          </Link>
        </p>
        <div className="panel-note">
          <ShieldCheck size={18} /> {t("auth.securityNote")}
        </div>
      </div>
    </div>
  );
}
