import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import type { Role } from "../types";
import { useApp } from "../context/AppContext";
import { useI18n } from "../i18n";
import { Button } from "./ui/Button";

export function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: ReactNode;
  requiredRole?: Role;
}) {
  const { user } = useApp();
  const { t } = useI18n();
  const location = useLocation();

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return (
      <div className="container page">
        <div className="empty-state">
          <ShieldAlert size={40} />
          <h1>{t("error.forbiddenTitle")}</h1>
          <p>{t("error.forbiddenText")}</p>
          <Button asChild>
            <Link to="/">{t("error.backHome")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
