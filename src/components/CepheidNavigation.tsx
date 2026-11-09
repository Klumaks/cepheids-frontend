import Navbar from "react-bootstrap/Navbar";
import Nav from "react-bootstrap/Nav";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { authFailed, authStarted, cepheidSessionEnded, logoutCepheidObserver } from "../store/cepheidAuth";
import { useCepheidDispatch, useCepheidSelector } from "../store/store";

export function CepheidNavigation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useCepheidDispatch();
  const { session, error } = useCepheidSelector((state) => state.cepheidAuth);

  async function logout() {
    if (!session) return;
    dispatch(authStarted());
    try {
      await logoutCepheidObserver(session.access_token);
      dispatch(cepheidSessionEnded());
      navigate("/classes");
    } catch {
      dispatch(authFailed("Не удалось выйти. Повторите запрос."));
    }
  }

  return (
    <Navbar className="cepheid-tabbar" aria-label="Навигация по атласу">
      {session && error && <p className="cepheid-nav-error" role="alert">{error}</p>}
      <Nav>
        <Nav.Link as={NavLink} to="/feed"
          className={pathname.startsWith("/feed") ? "active" : ""}>
          <span aria-hidden="true">≡</span>Лента
        </Nav.Link>
        {session ? (
          <Nav.Link as={NavLink} to="/add"><span aria-hidden="true">＋</span>Добавление</Nav.Link>
        ) : (
          <Nav.Link as="button" type="button" disabled><span aria-hidden="true">＋</span>Добавление</Nav.Link>
        )}
        <Nav.Link as={NavLink} to="/classes"><span aria-hidden="true">⊞</span>Плитка</Nav.Link>
        {session ? (
          <Nav.Link as="button" type="button" onClick={logout}><span aria-hidden="true">⇤</span>Выход</Nav.Link>
        ) : (
          <Nav.Link as={NavLink} to="/login"><span aria-hidden="true">⇥</span>Вход</Nav.Link>
        )}
      </Nav>
    </Navbar>
  );
}
