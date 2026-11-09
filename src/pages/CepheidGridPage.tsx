import { useEffect } from "react";
import Button from "react-bootstrap/Button";
import type { CepheidCalibrationRange } from "../types/spectralClass";
import { CepheidFilter } from "../components/CepheidFilter";
import { SpectralClassCard } from "../components/SpectralClassCard";
import { deleteCepheid, loadCepheidGrid } from "../store/cepheids";
import { useCepheidDispatch, useCepheidSelector } from "../store/store";

interface CepheidGridProps {
  range: CepheidCalibrationRange;
  applied: CepheidCalibrationRange;
  error: string;
  onChange: (range: CepheidCalibrationRange) => void;
  onApply: () => void;
}

export function CepheidGridPage({ range, applied, error, onChange, onApply }: CepheidGridProps) {
  const dispatch = useCepheidDispatch();
  const { grid, mutation } = useCepheidSelector((state) => state.cepheids);
  const creator = useCepheidSelector((state) => Boolean(state.cepheidAuth.session));

  useEffect(() => {
    const request = dispatch(loadCepheidGrid(applied));
    return () => request.abort();
  }, [dispatch, applied]);

  async function remove(id: number) {
    const result = await dispatch(deleteCepheid(id));
    if (deleteCepheid.fulfilled.match(result)) await dispatch(loadCepheidGrid(applied));
  }

  return (
    <main className="cepheid-page">
      <h1>Плитка</h1>
      <CepheidFilter range={range} error={error} onChange={onChange} onApply={onApply} />
      {grid.data?.mock && <p role="status">Демонстрационные данные</p>}
      {(grid.error || mutation.error) && <p role="alert">{grid.error || mutation.error}</p>}
      <div className="cepheid-grid">
        {grid.data?.classes.map((entry) => (
          <div key={entry.id}>
            <SpectralClassCard spectralClass={entry} />
            {creator && entry.is_mine === 1 && (
              <Button variant="outline-danger" className="mt-2" onClick={() => remove(entry.id)}
                aria-label={"Удалить " + entry.name}>Удалить</Button>
            )}
          </div>
        ))}
      </div>
      {grid.ready && !grid.data?.classes.length && (
        <p role="status">Спектральные классы не найдены. Измените диапазон коэффициентов.</p>
      )}
    </main>
  );
}
