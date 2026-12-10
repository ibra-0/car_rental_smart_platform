import type { Dispatch, SetStateAction } from "react";
import type { LocationInput } from "../../types";
import { useI18n } from "../../i18n";
import { Button } from "../ui/Button";
import { Modal } from "../ui/ConfirmDialog";

export interface EditingLocation extends LocationInput {
  id?: number;
}

interface Props {
  editing: EditingLocation | null;
  setEditing: Dispatch<SetStateAction<EditingLocation | null>>;
  error: string;
  saving: boolean;
  onSubmit: (loc: EditingLocation) => Promise<void>;
}

export function LocationEditor({
  editing,
  setEditing,
  error,
  saving,
  onSubmit,
}: Props) {
  const { t } = useI18n();
  return (
    <Modal
      open={!!editing}
      onOpenChange={(v) => {
        if (!v) setEditing(null);
      }}
      title={editing?.id ? t("admin.editLocation") : t("admin.newLocation")}
      description={t("admin.subtitle")}
    >
      {editing && (
        <form
          className="vehicle-form"
          onSubmit={(e) => {
            e.preventDefault();
            void onSubmit(editing);
          }}
        >
          <div className="form-grid">
            <label>
              {t("admin.locationName")}
              <input
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
              />
            </label>
            <label>
              {t("admin.district")}
              <input
                required
                value={editing.district}
                onChange={(e) =>
                  setEditing({ ...editing, district: e.target.value })
                }
              />
            </label>
            <label>
              {t("admin.address")}
              <input
                required
                value={editing.address}
                onChange={(e) =>
                  setEditing({ ...editing, address: e.target.value })
                }
              />
            </label>
            <label>
              {t("admin.workingHours")}
              <input
                required
                value={editing.workingHours}
                onChange={(e) =>
                  setEditing({ ...editing, workingHours: e.target.value })
                }
              />
            </label>
            <label>
              {t("admin.phone")}
              <input
                required
                value={editing.phone}
                onChange={(e) =>
                  setEditing({ ...editing, phone: e.target.value })
                }
              />
            </label>
          </div>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={editing.isActive}
              onChange={(e) =>
                setEditing({ ...editing, isActive: e.target.checked })
              }
            />
            {t("status.available")}
          </label>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <Button type="submit" disabled={saving}>
            {t("admin.saveLocation")}
          </Button>
        </form>
      )}
    </Modal>
  );
}
