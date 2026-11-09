import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Spinner from "react-bootstrap/Spinner";
import { INITIAL_CEPHEID_RANGE, cepheidRangeError } from "./lib/cepheidCalibration";
import { CepheidGridPage } from "./pages/CepheidGridPage";
import { CepheidFeedPage } from "./pages/CepheidFeedPage";
import { CepheidLoginPage } from "./pages/CepheidLoginPage";
import { CepheidDraftPage } from "./pages/CepheidDraftPage";
import { CepheidNavigation } from "./components/CepheidNavigation";
import { expiryHandled } from "./store/cepheidAuth";
import { useCepheidDispatch, useCepheidSelector } from "./store/store";

export function CepheidsApp() {
  const { session, expired } = useCepheidSelector((state) => state.cepheidAuth);
  const dispatch = useCepheidDispatch();
  const navigate = useNavigate();
  useEffect(() => {
    if (!expired) return;
    navigate("/login", { replace: true });
    dispatch(expiryHandled());
  }, [expired, dispatch, navigate]);
  return <CepheidInterface key={session?.user.id ?? "guest"} creator={Boolean(session)} />;
}

function CepheidInterface({ creator }: { creator: boolean }) {
  const [range, setRange] = useState(INITIAL_CEPHEID_RANGE);
  const [applied, setApplied] = useState(INITIAL_CEPHEID_RANGE);
  const [error, setError] = useState("");
  const { pathname } = useLocation();
  const pending = useCepheidSelector(({ cepheids, cepheidAuth }) =>
    cepheidAuth.pending || Boolean(
      cepheids.grid.requestId || cepheids.feed.requestId ||
      cepheids.draft.requestId || cepheids.mutation.requestId,
    ),
  );
  useEffect(() => {
    const page = pathname.startsWith("/feed") ? "лента" :
      pathname === "/login" ? "вход" : pathname === "/add" ? "добавление" : "плитка";
    document.title = "Атлас цефеид — " + page;
  }, [pathname]);
  function applyRange() {
    const validationError = cepheidRangeError(range);
    setError(validationError);
    if (!validationError) setApplied({ ...range });
  }
  return (
    <div className="cepheids-app" aria-busy={pending}>
      <div inert={pending}>
        <Routes>
          <Route path="/" element={<Navigate to="/classes" replace />} />
          <Route path="/classes" element={
            <CepheidGridPage range={range} applied={applied} error={error}
              onChange={setRange} onApply={applyRange} />
          } />
          <Route path="/feed/:id?" element={<CepheidFeedPage range={applied} />} />
          <Route path="/login" element={creator ? <Navigate to="/classes" replace /> : <CepheidLoginPage />} />
          <Route path="/add" element={creator ? <CepheidDraftPage /> : <Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/classes" replace />} />
        </Routes>
        <CepheidNavigation />
      </div>
      {pending && (
        <div className="cepheid-request-overlay" role="status" aria-label="Загрузка">
          <Spinner animation="border" />
        </div>
      )}
    </div>
  );
}
