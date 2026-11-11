import { useEffect, useRef, useState, type FormEvent } from "react";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import { useNavigate } from "react-router-dom";
import { CepheidMedia } from "../components/CepheidMedia";
import type { DsSpectralClass } from "../api/CepheidApi";
import { createCepheidDraft, loadCepheidDraft, publishCepheid } from "../store/cepheids";
import { useCepheidDispatch, useCepheidSelector } from "../store/store";

export function CepheidDraftPage({ onPublished }: { onPublished: () => void }) {
  const dispatch = useCepheidDispatch();
  const { draft, mutation } = useCepheidSelector((state) => state.cepheids);

  useEffect(() => {
    const request = dispatch(loadCepheidDraft());
    return () => request.abort();
  }, [dispatch]);

  return (
    <main className="cepheid-page">
      <h1>Добавление класса</h1>
      {(draft.error || mutation.error) && <p role="alert">{draft.error || mutation.error}</p>}
      {draft.error && <Button className="cepheid-action" onClick={() => dispatch(loadCepheidDraft())}>Повторить</Button>}
      {draft.ready && (draft.data ?
        <CepheidPublicationForm key={draft.data.id} draft={draft.data} onPublished={onPublished} /> : <CepheidCreationForm />)}
    </main>
  );
}

function CepheidMediaPicker({ kind, label, accept }: {
  kind: "image" | "video"; label: string; accept: string;
}) {
  const [preview, setPreview] = useState("");
  const objectUrl = useRef("");
  useEffect(() => () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);

  return (
    <figure>
      <div className="cepheid-media-picker">
        <CepheidMedia kind={kind} name={label} source={preview} />
        <label className="cepheid-action">
          <input className="visually-hidden" type="file" name={kind} accept={accept}
            aria-label={label}
            onChange={(event) => {
              if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
              const file = event.currentTarget.files?.[0];
              objectUrl.current = file ? URL.createObjectURL(file) : "";
              setPreview(objectUrl.current);
            }} />
          Выбрать
        </label>
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function CepheidCreationForm() {
  const dispatch = useCepheidDispatch();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    if (!name) return;
    const image = form.get("image");
    const video = form.get("video");
    void dispatch(createCepheidDraft({
      name,
      ...(image instanceof File && image.name ? { image } : {}),
      ...(video instanceof File && video.name ? { video } : {}),
    }));
  }

  return (
    <Form className="cepheid-editor" onSubmit={submit}>
      <section className="cepheid-editor-section">
        <h2>Медиафайлы</h2>
        <div className="cepheid-draft-media">
          <CepheidMediaPicker kind="image" label="Изображение" accept=".jpg,.jpeg,.png,.webp" />
          <CepheidMediaPicker kind="video" label="Видео" accept=".mp4,.webm" />
        </div>
      </section>
      <section className="cepheid-editor-section">
        <h2>Идентификация</h2>
        <Form.Group controlId="cepheid-name">
          <Form.Label>Название</Form.Label>
          <Form.Control name="name" required maxLength={100} pattern=".*\S.*"
            placeholder="Введите название класса" />
        </Form.Group>
      </section>
      <Button type="submit" className="cepheid-action">Далее</Button>
    </Form>
  );
}

function CepheidPublicationForm({ draft, onPublished }: { draft: DsSpectralClass; onPublished: () => void }) {
  const dispatch = useCepheidDispatch();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const description = String(form.get("description") ?? "").trim();
    const slope = String(form.get("pl_slope") ?? "");
    const intercept = String(form.get("pl_intercept") ?? "");
    if ((slope && !Number.isFinite(Number(slope))) || (intercept && !Number.isFinite(Number(intercept)))) {
      setError("Коэффициенты должны быть конечными числами.");
      return;
    }
    if (draft.id === undefined) return;
    setError("");
    const result = await dispatch(publishCepheid({
      id: draft.id, description,
      ...(slope ? { pl_slope: Number(slope) } : {}),
      ...(intercept ? { pl_intercept: Number(intercept) } : {}),
    }));
    if (publishCepheid.fulfilled.match(result)) {
      onPublished();
      navigate("/classes");
    }
  }

  return (
    <Form className="cepheid-editor" onSubmit={submit}>
      <section className="cepheid-editor-section">
        <h2>Медиафайлы</h2>
        <div className="cepheid-draft-media">
          <figure>
            <CepheidMedia kind="image" name="Изображение" source={draft.image_url ?? ""} />
            <figcaption>Изображение</figcaption>
          </figure>
          <figure>
            <CepheidMedia kind="video" name="Видео" source={draft.video_url ?? ""} />
            <figcaption>Видео</figcaption>
          </figure>
        </div>
      </section>
      <section className="cepheid-editor-section">
        <h2>Идентификация</h2>
        <Form.Group controlId="cepheid-published-name">
          <Form.Label>Название</Form.Label>
          <Form.Control readOnly value={draft.name ?? ""} />
        </Form.Group>
        <Form.Group controlId="cepheid-description">
          <Form.Label>Описание</Form.Label>
          <Form.Control name="description" as="textarea" rows={6} maxLength={500}
            placeholder="Введите описание (необязательно)" defaultValue={draft.description} />
        </Form.Group>
      </section>
      <section className="cepheid-editor-section">
        <h2>Математические параметры</h2>
        <Form.Group controlId="cepheid-slope">
          <Form.Label>Наклон a (необязательно)</Form.Label>
          <Form.Control name="pl_slope" type="number" step="any"
            placeholder="Например, -2.75" defaultValue={draft.pl_slope ?? ""} />
        </Form.Group>
        <Form.Group controlId="cepheid-intercept">
          <Form.Label>Свободный член b (необязательно)</Form.Label>
          <Form.Control name="pl_intercept" type="number" step="any"
            placeholder="Например, -1.30" defaultValue={draft.pl_intercept ?? ""} />
        </Form.Group>
      </section>
      {error && <p role="alert">{error}</p>}
      <Button type="submit" className="cepheid-action">Опубликовать</Button>
    </Form>
  );
}
