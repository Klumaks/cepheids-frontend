import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "react-bootstrap/Button";
import type { CepheidCalibrationRange, SpectralClass } from "../types/spectralClass";
import { previewCepheidDescription } from "../lib/cepheidDescription";
import { CepheidMedia } from "../components/CepheidMedia";
import { likeCepheid, loadCepheidFeed } from "../store/cepheids";
import { useCepheidDispatch, useCepheidSelector } from "../store/store";

export function CepheidFeedPage({ range }: { range: Partial<CepheidCalibrationRange> | null }) {
  const { id } = useParams();
  const validId = id === undefined || (/^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0);
  const dispatch = useCepheidDispatch();
  const { feed, mutation } = useCepheidSelector((state) => state.cepheids);
  const creator = useCepheidSelector((state) => Boolean(state.cepheidAuth.session));

  useEffect(() => {
    if (!validId) return;
    const request = dispatch(loadCepheidFeed({ id: id === undefined ? undefined : Number(id), range }));
    return () => request.abort();
  }, [dispatch, id, range, validId]);

  const spectralClass = validId ? feed.data?.spectralClass : null;
  if (!spectralClass) return (
    <main className="cepheid-page">
      {feed.error ? <p role="alert">{feed.error}</p> :
        (!validId || feed.ready) && <h1>{id ? "Спектральный класс не найден" : "Лента пуста"}</h1>}
      <Link to="/classes">Вернуться к плитке</Link>
    </main>
  );

  async function toggleLike(entry: SpectralClass) {
    const result = await dispatch(likeCepheid({ id: entry.id, like: entry.is_liked === 1 ? 0 : 1 }));
    if (likeCepheid.fulfilled.match(result)) await dispatch(loadCepheidFeed({ id: entry.id, range }));
  }

  return (
    <>
      {(feed.error || mutation.error) && <p className="cepheid-feed-status" role="alert">{feed.error || mutation.error}</p>}
      {feed.data?.mock && !feed.error && <p className="cepheid-feed-status" role="status">Демонстрационные данные</p>}
      <CepheidFeedCard key={spectralClass.id} spectralClass={spectralClass}
        onNext={() => dispatch(loadCepheidFeed({ id: spectralClass.id, next: true, range }))}
        onLike={creator ? () => toggleLike(spectralClass) : undefined} />
    </>
  );
}
function CepheidFeedCard({
  spectralClass,
  onNext,
  onLike,
}: {
  spectralClass: SpectralClass;
  onNext: () => void;
  onLike?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const liked = Boolean(onLike) && spectralClass.is_liked === 1;
  const { preview, isLong: longDescription } = previewCepheidDescription(
    spectralClass.description,
  );
  return (
    <main className="cepheid-feed">
      <CepheidMedia
        kind="video"
        source={spectralClass.video_url}
        name={spectralClass.name}
      />
      <div className="cepheid-feed-shade" />
      <aside
        className="cepheid-rail"
        aria-label="Параметры спектрального класса"
      >
        <div>
          <button
            type="button"
            className="cepheid-circle cepheid-like"
            disabled={!onLike}
            aria-pressed={liked}
            aria-label={!onLike ? "Войдите, чтобы поставить лайк" : liked ? "Снять лайк" : "Поставить лайк"}
            onClick={onLike}
          >
            <span aria-hidden="true">♥</span>
          </button>
          <span aria-label="Количество лайков">
            {spectralClass.likes_count}
          </span>
        </div>
        <div>
          <span className="cepheid-circle">a</span>
          <span>{spectralClass.pl_slope ?? "—"}</span>
        </div>
        <div>
          <span className="cepheid-circle">b</span>
          <span>{spectralClass.pl_intercept ?? "—"}</span>
        </div>
        <button type="button" onClick={onNext} aria-label="Следующий спектральный класс"
          className="cepheid-circle cepheid-accent">↓</button>
      </aside>
      <section className="cepheid-feed-info">
        <h1>{spectralClass.name}</h1>
        <p>
          {expanded || !longDescription
            ? spectralClass.description
            : `${preview}…`}
        </p>
        {longDescription && (
          <Button
            variant="link"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "Свернуть" : "Больше"}
          </Button>
        )}
      </section>
    </main>
  );
}
