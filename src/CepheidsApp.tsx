import { useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Spinner from "react-bootstrap/Spinner";
import type { CepheidCalibrationRange } from "./types/spectralClass";
import { CepheidGridPage } from "./pages/CepheidGridPage";
import { CepheidFeedPage } from "./pages/CepheidFeedPage";
import { CepheidLoginPage } from "./pages/CepheidLoginPage";
import { CepheidDraftPage } from "./pages/CepheidDraftPage";
import { CepheidNavigation } from "./components/CepheidNavigation";
import { loadCepheidFeed } from "./store/cepheids";
import { expiryHandled } from "./store/cepheidAuth";
import { useCepheidDispatch, useCepheidSelector } from "./store/store";

export function CepheidsApp() {
  const { authorized, session, expired } = useCepheidSelector((state) => state.cepheidAuth);
  const dispatch = useCepheidDispatch();
  const navigate = useNavigate();
  useEffect(() => {
    if (!expired) return;
    navigate("/login", { replace: true });
    dispatch(expiryHandled());
  }, [expired, dispatch, navigate]);
  return <CepheidInterface key={session?.user.id ?? "guest"} creator={authorized === 1} />;
}

function CepheidInterface({ creator }: { creator: boolean }) {
  const dispatch = useCepheidDispatch();
  const [applied, setApplied] = useState<Partial<CepheidCalibrationRange> | null>(null);
  const { pathname } = useLocation();
  const feedInitialized = useRef(false);
  useEffect(() => {
    if (!feedInitialized.current && !window.location.pathname.startsWith("/feed")) {
      feedInitialized.current = true;
      dispatch(loadCepheidFeed({ range: null }));
    }
  }, [dispatch]);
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
  return (
    <div className="cepheids-app" aria-busy={pending}>
      <div inert={pending}>
        <Routes>
          <Route path="/" element={<Navigate to="/classes" replace />} />
          <Route path="/classes" element={
            <CepheidGridPage applied={applied} onApply={setApplied} />
          } />
          <Route path="/feed/:id?" element={<CepheidFeedPage range={applied} />} />
          <Route path="/login" element={creator ? <Navigate to="/classes" replace /> : <CepheidLoginPage />} />
          <Route path="/add" element={creator ? <CepheidDraftPage onPublished={() => setApplied(null)} /> : <Navigate to="/login" replace />} />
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
