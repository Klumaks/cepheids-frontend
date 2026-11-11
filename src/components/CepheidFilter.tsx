import { useState, type FormEvent } from "react";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Alert from "react-bootstrap/Alert";
import { CEPHEID_COEFFICIENTS, cepheidRangeError, fitCepheidRange } from "../lib/cepheidCalibration";
import type { CepheidCalibrationRange } from "../types/spectralClass";

interface CepheidFilterProps {
  bounds: Partial<CepheidCalibrationRange>;
  applied: Partial<CepheidCalibrationRange> | null;
  onApply: (range: Partial<CepheidCalibrationRange> | null) => void;
}

export function CepheidFilter({ bounds, applied, onApply }: CepheidFilterProps) {
  const [draft, setDraft] = useState<Partial<CepheidCalibrationRange> | null>(null);
  const [error, setError] = useState("");
  const range = fitCepheidRange(draft ?? applied, bounds);

  function submit(event: FormEvent) {
    event.preventDefault();
    const validationError = cepheidRangeError(range);
    setError(validationError);
    if (!validationError) onApply(range);
  }

  function reset() {
    setDraft(null);
    setError("");
    onApply(null);
  }

  return (
    <Form className="cepheid-filter" onSubmit={submit}>
      {CEPHEID_COEFFICIENTS.map(({ title, min, max }) => {
        const lower = bounds[min];
        const upper = bounds[max];
        return (
          <fieldset key={min}>
            <legend>
              {title}: <output>{range[min] ?? "—"}</output>
              {lower !== undefined && lower !== upper && <> — <output>{range[max]}</output></>}
            </legend>
            {lower !== undefined && upper !== undefined && (
              <>
                <Form.Range
                  aria-label={title + ": минимум"}
                  min={lower}
                  max={upper}
                  step="any"
                  value={range[min]}
                  disabled={lower === upper}
                  onChange={(event) => setDraft({ ...range, [min]: Number(event.target.value) })}
                />
                <Form.Range
                  aria-label={title + ": максимум"}
                  min={lower}
                  max={upper}
                  step="any"
                  value={range[max]}
                  disabled={lower === upper}
                  onChange={(event) => setDraft({ ...range, [max]: Number(event.target.value) })}
                />
              </>
            )}
          </fieldset>
        );
      })}
      {error && <Alert variant="danger" role="alert">{error}</Alert>}
      <div className="d-grid gap-2">
        <Button type="submit" className="cepheid-action" disabled={!Object.keys(bounds).length}>Найти</Button>
        <Button type="button" className="cepheid-action" onClick={reset}>Сбросить</Button>
      </div>
    </Form>
  );
}
