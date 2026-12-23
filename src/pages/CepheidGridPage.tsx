import { useEffect, useState } from "react";
import Button from "react-bootstrap/Button";
import type { CepheidCalibrationRange } from "../types/spectralClass";
import { CepheidFilter } from "../components/CepheidFilter";
import { SpectralClassCard } from "../components/SpectralClassCard";
import { deleteCepheid, loadCepheidGrid } from "../store/cepheids";
import { useCepheidDispatch, useCepheidSelector } from "../store/store";

interface CepheidGridProps {
  applied: Partial<CepheidCalibrationRange> | null;
  onApply: (range: Partial<CepheidCalibrationRange> | null) => void;
}

export function CepheidGridPage({ applied, onApply }: CepheidGridProps) {
  const dispatch = useCepheidDispatch();
  const [page, setPage] = useState(1);
  const { grid, mutation } = useCepheidSelector((state) => state.cepheids);
  const creator = useCepheidSelector((state) => Boolean(state.cepheidAuth.session));

  useEffect(() => {
    const request = dispatch(loadCepheidGrid({ range: applied, page }));
    return () => request.abort();
  }, [dispatch, applied, page]);

  async function remove(id: number) {
    const result = await dispatch(deleteCepheid(id));
    if (deleteCepheid.fulfilled.match(result)) {
      if (page > 1 && grid.data?.classes.length === 1) setPage(page - 1);
      else await dispatch(loadCepheidGrid({ range: applied, page }));
    }
  }

  return (
    <main className="cepheid-page">
      <h1>Плитка</h1>
      {grid.data && <CepheidFilter bounds={grid.data.bounds} applied={applied} onApply={(range) => { setPage(1); onApply(range); }} />}
      {grid.data?.mock && <p role="status">Демонстрационные данные</p>}
      {(grid.error || mutation.error) && <p role="alert">{grid.error || mutation.error}</p>}
      <div className="cepheid-grid">
        {grid.data?.classes.map((entry) => (
          <div key={entry.id}>
            <SpectralClassCard spectralClass={entry} />
            {creator && entry.is_mine === 1 && (
              <Button className="cepheid-action mt-2" onClick={() => remove(entry.id)}
                aria-label={"Удалить " + entry.name}>Удалить</Button>
            )}
          </div>
        ))}
      </div>
      {grid.data && grid.data.total > 0 && (
        <nav className="cepheid-pagination d-flex flex-column align-items-center gap-2 my-3" aria-label="Страницы каталога">
          <div className="d-flex justify-content-center gap-2">
            <Button className="cepheid-action" disabled={page === 1} onClick={() => setPage(page - 1)}>Назад</Button>
            <Button className="cepheid-action" disabled={page >= Math.ceil(grid.data.total / 12)} onClick={() => setPage(page + 1)}>Далее</Button>
          </div>
          <span className="text-center">Страница {page} из {Math.ceil(grid.data.total / 12)} · {grid.data.total} классов</span>
        </nav>
      )}
      {grid.ready && !grid.data?.classes.length && (
        <p role="status">Спектральные классы не найдены. Измените диапазон коэффициентов.</p>
      )}
    </main>
  );
}
