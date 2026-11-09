import { useEffect, useState, type FormEvent } from "react";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import { useNavigate } from "react-router-dom";
import { CepheidMedia } from "../components/CepheidMedia";
import type { DsSpectralClass } from "../api/CepheidApi";
import { createCepheidDraft, loadCepheidDraft, publishCepheid } from "../store/cepheids";
import { useCepheidDispatch, useCepheidSelector } from "../store/store";

export function CepheidDraftPage() {
  const dispatch = useCepheidDispatch();
  const { draft, mutation } = useCepheidSelector((state) => state.cepheids);

  useEffect(() => {
    const request = dispatch(loadCepheidDraft());
    return () => request.abort();
  }, [dispatch]);

  return (
    <main className="cepheid-page">
      <h1>Добавление спектрального класса</h1>
      {(draft.error || mutation.error) && <p role="alert">{draft.error || mutation.error}</p>}
      {draft.error && <Button onClick={() => dispatch(loadCepheidDraft())}>Повторить</Button>}
      {draft.ready && (draft.data ?
        <CepheidPublicationForm key={draft.data.id} draft={draft.data} /> : <CepheidCreationForm />)}
    </main>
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
      <Form.Group controlId="cepheid-name">
        <Form.Label>Название</Form.Label>
        <Form.Control name="name" required maxLength={100} pattern=".*\S.*" />
      </Form.Group>
      <Form.Group controlId="cepheid-image">
        <Form.Label>Изображение</Form.Label>
        <Form.Control name="image" type="file" accept=".jpg,.jpeg,.png,.webp" />
      </Form.Group>
      <Form.Group controlId="cepheid-video">
        <Form.Label>Видео</Form.Label>
        <Form.Control name="video" type="file" accept=".mp4,.webm" />
      </Form.Group>
      <Button type="submit">Далее</Button>
    </Form>
  );
}

function CepheidPublicationForm({ draft }: { draft: DsSpectralClass }) {
  const dispatch = useCepheidDispatch();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const description = String(form.get("description") ?? "").trim();
    const slope = String(form.get("pl_slope") ?? "");
    const intercept = String(form.get("pl_intercept") ?? "");
    if (!description || !slope || !intercept || !Number.isFinite(Number(slope)) || !Number.isFinite(Number(intercept))) {
      setError("Заполните описание и оба коэффициента.");
      return;
    }
    if (draft.id === undefined) return;
    setError("");
    const result = await dispatch(publishCepheid({
      id: draft.id, description, pl_slope: Number(slope), pl_intercept: Number(intercept),
    }));
    if (publishCepheid.fulfilled.match(result)) navigate("/classes");
  }

  return (
    <Form className="cepheid-editor" onSubmit={submit}>
      <h2>{draft.name}</h2>
      <div className="cepheid-draft-media">
        <CepheidMedia kind="image" name={draft.name ?? ""} source={draft.image_url ?? ""} />
        {draft.video_url && <CepheidMedia kind="video" name={draft.name ?? ""} source={draft.video_url} />}
      </div>
      <Form.Group controlId="cepheid-description">
        <Form.Label>Описание</Form.Label>
        <Form.Control name="description" as="textarea" required maxLength={500} defaultValue={draft.description} />
      </Form.Group>
      <Form.Group controlId="cepheid-slope">
        <Form.Label>Наклон a</Form.Label>
        <Form.Control name="pl_slope" type="number" step="any" required defaultValue={draft.pl_slope ?? ""} />
      </Form.Group>
      <Form.Group controlId="cepheid-intercept">
        <Form.Label>Свободный член b</Form.Label>
        <Form.Control name="pl_intercept" type="number" step="any" required defaultValue={draft.pl_intercept ?? ""} />
      </Form.Group>
      {error && <p role="alert">{error}</p>}
      <Button type="submit">Опубликовать</Button>
    </Form>
  );
}
