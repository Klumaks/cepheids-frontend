import axios from "axios";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

const jwtKey = "cepheids.access_token";
export const cepheidHttp = axios.create({ timeout: 15000 });

export interface CepheidCredentials {
  login: string;
  password: string;
}

interface CepheidSession {
  access_token: string;
  user: { id: number; login: string };
}

interface CepheidAuthState {
  session: CepheidSession | null;
  pending: boolean;
  expired: boolean;
  error: string;
}

const initialState: CepheidAuthState = { session: null, pending: false, expired: false, error: "" };

const cepheidAuth = createSlice({
  name: "cepheidAuth",
  initialState,
  reducers: {
    authStarted(state) {
      state.pending = true;
      state.error = "";
    },
    authFailed(state, action: PayloadAction<string>) {
      state.pending = false;
      state.error = action.payload;
    },
    authCompleted(state, action: PayloadAction<CepheidSession>) {
      state.session = action.payload;
      state.pending = false;
    },
    cepheidSessionExpired() {
      return { ...initialState, expired: true };
    },
    expiryHandled(state) {
      state.expired = false;
      state.error = "Срок сеанса истёк. Войдите снова.";
    },
    cepheidSessionEnded() {
      return initialState;
    },
  },
});

export const cepheidAuthReducer = cepheidAuth.reducer;
export const { authStarted, authFailed, authCompleted, cepheidSessionEnded, cepheidSessionExpired, expiryHandled } =
  cepheidAuth.actions;

export async function loginCepheidObserver(credentials: CepheidCredentials) {
  const { data } = await cepheidHttp.post<CepheidSession>("/api/users/login", credentials);
  localStorage.setItem(jwtKey, data.access_token);
  return data;
}

export async function registerCepheidObserver(credentials: CepheidCredentials) {
  await cepheidHttp.post("/api/users/register", credentials);
}

export async function logoutCepheidObserver(token: string) {
  try {
    await cepheidHttp.post("/api/users/logout", undefined, {
      headers: { Authorization: "Bearer " + token },
    });
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) throw error;
  }
  clearCepheidToken();
}

export function clearCepheidToken() {
  localStorage.removeItem(jwtKey);
}
