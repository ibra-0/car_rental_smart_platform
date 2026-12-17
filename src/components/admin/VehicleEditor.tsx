import type { Dispatch, SetStateAction } from "react";
import type { CarClass, CarInput, Transmission } from "../../types";
import { useI18n } from "../../i18n";
import { Button } from "../ui/Button";
import { Modal } from "../ui/ConfirmDialog";

export interface EditingCar extends CarInput {
  id?: number;
}

interface Props {
  editing: EditingCar | null;
  setEditing: Dispatch<SetStateAction<EditingCar | null>>;
  error: string;
  saving: boolean;
  onSubmit: (car: EditingCar) => Promise<void>;
}

export function VehicleEditor({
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
      title={editing?.id ? t("admin.editVehicle") : t("admin.newVehicle")}
      description={t("admin.vehicleDesc")}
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
              {t("admin.brand")}
              <input
                required
                value={editing.brand}
                onChange={(e) =>
                  setEditing({ ...editing, brand: e.target.value })
                }
              />
            </label>
            <label>
              {t("admin.model")}
              <input
                required
                value={editing.model}
                onChange={(e) =>
                  setEditing({ ...editing, model: e.target.value })
                }
              />
            </label>
            <label>
              {t("admin.year")}
              <input
                required
                type="number"
                min="1990"
                max="2100"
                value={editing.year}
                onChange={(e) =>
                  setEditing({ ...editing, year: +e.target.value })
                }
              />
            </label>
            <label>
              {t("admin.colClass")}
              <select
                value={editing.carClass}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    carClass: e.target.value as CarClass,
                  })
                }
              >
                <option value="economy">{t("class.economy")}</option>
                <option value="comfort">{t("class.comfort")}</option>
                <option value="suv">{t("class.suv")}</option>
              </select>
            </label>
            <label>
              {t("admin.hourlyPrice")}
              <input
                required
                type="number"
                min="100"
                value={editing.hourlyPrice}
                onChange={(e) =>
                  setEditing({ ...editing, hourlyPrice: +e.target.value })
                }
              />
            </label>
            <label>
              {t("admin.dailyPrice")}
              <input
                required
                type="number"
                min="1000"
                value={editing.dailyPrice}
                onChange={(e) =>
                  setEditing({ ...editing, dailyPrice: +e.target.value })
                }
              />
            </label>
            <label>
              {t("admin.seats")}
              <input
                required
                type="number"
                min="1"
                max="9"
                value={editing.seats}
                onChange={(e) =>
                  setEditing({ ...editing, seats: +e.target.value })
                }
              />
            </label>
            <label>
              {t("details.transmission")}
              <select
                value={editing.transmission}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    transmission: e.target.value as Transmission,
                  })
                }
              >
                <option value="automatic">{t("transmission.automatic")}</option>
                <option value="manual">{t("transmission.manual")}</option>
              </select>
            </label>
          </div>
          <label>
            {t("admin.imageUrl")}
            <input
              required
              value={editing.imageUrl}
              onChange={(e) =>
                setEditing({ ...editing, imageUrl: e.target.value })
              }
              type="url"
              pattern="https?://.+"
              maxLength={2048}
              placeholder="https://example.com/car.jpg"
            />
          </label>
          <label>
            {t("admin.description")}
            <textarea
              required
              value={editing.description}
              onChange={(e) =>
                setEditing({ ...editing, description: e.target.value })
              }
            />
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={editing.isActive}
              onChange={(e) =>
                setEditing({ ...editing, isActive: e.target.checked })
              }
            />
            {t("admin.activeLabel")}
          </label>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <Button type="submit" disabled={saving}>
            {t("admin.saveVehicle")}
          </Button>
        </form>
      )}
    </Modal>
  );
}
