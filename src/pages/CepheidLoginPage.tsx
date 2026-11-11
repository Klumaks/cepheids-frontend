import { useState, type FormEvent } from "react";
import axios from "axios";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import {
  authCompleted, authFailed, authStarted, loginCepheidObserver,
} from "../store/cepheidAuth";
import { useCepheidDispatch, useCepheidSelector } from "../store/store";

export function CepheidLoginPage() {
  const dispatch = useCepheidDispatch();
  const error = useCepheidSelector((state) => state.cepheidAuth.error);
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch(authStarted());
    try {
      const credentials = { login: login.trim(), password };
      dispatch(authCompleted(await loginCepheidObserver(credentials)));
    } catch (failure) {
      const status = axios.isAxiosError(failure) ? failure.response?.status : undefined;
      dispatch(authFailed(status === 401 ? "Проверьте логин и пароль." :
        status === 400 ? "Проверьте требования к логину и паролю." : "Веб-сервис недоступен."));
    }
  }

  return (
    <main className="cepheid-page">
      <h1>Вход</h1>
      <Form onSubmit={submit} className="cepheid-editor">
        <Form.Group controlId="observer-login">
          <Form.Label>Логин</Form.Label>
          <Form.Control required autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} />
        </Form.Group>
        <Form.Group controlId="observer-password">
          <Form.Label>Пароль</Form.Label>
          <Form.Control required type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} />
        </Form.Group>
        {error && <p role="alert">{error}</p>}
        <div className="d-grid gap-2">
          <Button type="submit" className="cepheid-action">Войти</Button>
        </div>
      </Form>
    </main>
  );
}
