import axios from "axios";
import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";
import { Api, type DsSpectralClass, type HandlerCepheidPublication } from "../api/CepheidApi";
import { CEPHEID_CLASSES } from "../data/cepheidClasses";
import { cepheidBounds, filterCepheidClasses, fitCepheidRange, nextCepheidClass } from "../lib/cepheidCalibration";
import type { CepheidCalibrationRange, SpectralClass } from "../types/spectralClass";
import { cepheidSessionEnded, cepheidSessionExpired, clearCepheidToken } from "./cepheidAuth";


const api = new Api({ baseURL: "/api", timeout: 15000 });
type CepheidRequest = { signal: AbortSignal; headers: { Authorization?: string } };

function cepheidThunk<Args, Result>(
  name: string,
  request: (args: Args, config: CepheidRequest, guest: boolean) => Promise<Result>,
) {
  return createAsyncThunk<Result, Args, { state: { cepheidAuth: { session: { access_token: string } | null } }; rejectValue: string }>(
    "cepheids/" + name,
    async (args, { getState, signal, dispatch, rejectWithValue }) => {
      const token = getState().cepheidAuth.session?.access_token;
      try {
        return await request(args, {
          signal,
          headers: token ? { Authorization: "Bearer " + token } : {},
        }, !token);
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        if (status === 401 && token && token === getState().cepheidAuth.session?.access_token) {
          clearCepheidToken();
          dispatch(cepheidSessionExpired());
        }
        return rejectWithValue(
          status ? "Запрос не выполнен (HTTP " + status + ")." : "Веб-сервис недоступен.",
        );
      }
    },
  );
}

function publishedCepheid(entry: DsSpectralClass): SpectralClass {
  const { id, name, pl_slope, pl_intercept } = entry;
  if (id === undefined || name === undefined) {
    throw new Error("Некорректные данные опубликованного класса.");
  }
  return {
    id, name, pl_slope: pl_slope ?? null, pl_intercept: pl_intercept ?? null,
    description: entry.description ?? "",
    image_url: entry.image_url ?? "",
    video_url: entry.video_url ?? "",
    likes_count: entry.likes_count ?? 0,
    is_mine: entry.is_mine,
    is_liked: entry.is_liked,
  };
}

function isCepheidBackendUnavailable(error: unknown) {
  return axios.isAxiosError(error) && !axios.isCancel(error) &&
    (!error.response || [502, 503, 504].includes(error.response.status));
}

export const loadCepheidGrid = cepheidThunk(
  "loadCepheidGrid",
  async (range: Partial<CepheidCalibrationRange> | null, config, guest) => {
    try {
      const all = (await api.cepheids.listCepheids(undefined, config)).data ?? [];
      const classes = all.map(publishedCepheid);
      const bounds = cepheidBounds(classes);
      const query = range ? fitCepheidRange(range, bounds) : null;
      const filtered = query && Object.keys(query).length
        ? ((await api.cepheids.listCepheids(query, config)).data ?? []).map(publishedCepheid)
        : classes;
      return {
        bounds,
        classes: filtered,
        mock: false,
      };
    } catch (error) {
      if (guest && isCepheidBackendUnavailable(error)) {
        const bounds = cepheidBounds(CEPHEID_CLASSES);
        return { bounds, classes: filterCepheidClasses(CEPHEID_CLASSES, range ? fitCepheidRange(range, bounds) : null), mock: true };
      }
      throw error;
    }
  },
);

export const loadCepheidFeed = cepheidThunk(
  "loadCepheidFeed",
  async ({ id, next, range }: { id?: number; next?: boolean; range: Partial<CepheidCalibrationRange> | null }, config, guest) => {
    try {
      if (id === undefined) {
        const { data } = await api.cepheids.listCepheids(undefined, config);
        const first = data?.[0];
        return { spectralClass: first ? publishedCepheid(first) : null, mock: false };
      }
      const response = await api.cepheids.getCepheidFeedById(id, next ? { next: true } : {}, config);

      return { spectralClass: publishedCepheid(response.data), mock: false };
    } catch (error) {
      if (guest && isCepheidBackendUnavailable(error)) {
        const matching = filterCepheidClasses(CEPHEID_CLASSES, range);
        const sequence = matching.some((entry) => entry.id === id) ? matching : CEPHEID_CLASSES;
        const spectralClass = id === undefined ? matching[0] :
          next ? nextCepheidClass(sequence, id) : CEPHEID_CLASSES.find((entry) => entry.id === id);
        return { spectralClass: spectralClass ?? null, mock: true };
      }
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return { spectralClass: null, mock: false };
      }
      throw error;
    }
  },
);

async function getCepheidDraft(config: CepheidRequest) {
  try {
    return (await api.cepheids.getCepheidDraft(config)).data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
}

export const loadCepheidDraft = cepheidThunk(
  "loadCepheidDraft", async (_: void, config) => getCepheidDraft(config),
);
export const createCepheidDraft = cepheidThunk(
  "createCepheidDraft",
  async (draft: { name: string; image?: File; video?: File }, config) => {
    try {
      return (await api.cepheids.createCepheidDraft(draft, config)).data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        const existing = await getCepheidDraft(config);
        if (existing) return existing;
      }
      throw error;
    }
  },
);
export const publishCepheid = cepheidThunk(
  "publishCepheid",
  async ({ id, description, pl_slope, pl_intercept }: HandlerCepheidPublication & { id: number }, config) => {
    await api.cepheids.publishCepheid(id, { description, pl_slope, pl_intercept }, config);
  },
);
export const deleteCepheid = cepheidThunk("deleteCepheid", async (id: number, config) => {
  await api.cepheids.deleteCepheid(id, config);
});
export const likeCepheid = cepheidThunk(
  "likeCepheid", async ({ id, like }: { id: number; like: 0 | 1 }, config) => {
    await api.cepheids.likeCepheid(id, { like }, config);
  },
);

interface CepheidRequestState<T> {
  data: T;
  requestId: string | null;
  error: string;
  ready: boolean;
}

const requestState = <T>(data: T): CepheidRequestState<T> => ({
  data, requestId: null, error: "", ready: false,
});
const initialState = {
  grid: requestState<ReturnType<typeof loadCepheidGrid.fulfilled>["payload"] | null>(null),

  feed: requestState<ReturnType<typeof loadCepheidFeed.fulfilled>["payload"] | null>(null),
  draft: requestState<ReturnType<typeof loadCepheidDraft.fulfilled>["payload"]>(null),
  mutation: requestState(null),
};

const cepheids = createSlice({
  name: "cepheids",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(cepheidSessionEnded, () => initialState);
    builder.addCase(cepheidSessionExpired, () => initialState);
    builder.addAsyncThunk(loadCepheidGrid, {
      pending: (state, { meta }) => { state.grid = { ...requestState(null), requestId: meta.requestId }; },
      fulfilled: (state, { meta, payload }) => {
        if (state.grid.requestId === meta.requestId) state.grid = { ...requestState(payload), ready: true };
      },
      rejected: (state, { meta, payload }) => {
        if (state.grid.requestId === meta.requestId) state.grid = { ...requestState(null), error: payload ?? "" };
      },
    });
    builder.addAsyncThunk(loadCepheidFeed, {
      pending: (state, { meta }) => { state.feed = { ...state.feed, error: "", requestId: meta.requestId }; },
      fulfilled: (state, { meta, payload }) => {
        if (state.feed.requestId === meta.requestId) state.feed = { ...requestState(payload), ready: true };
      },
      rejected: (state, { meta, payload }) => {
        if (state.feed.requestId === meta.requestId) state.feed = { ...state.feed, requestId: null, error: payload ?? "" };
      },
    });
    builder.addAsyncThunk(loadCepheidDraft, {
      pending: (state, { meta }) => { state.draft = { ...requestState(null), requestId: meta.requestId }; },
      fulfilled: (state, { meta, payload }) => {
        if (state.draft.requestId === meta.requestId) state.draft = { ...requestState(payload), ready: true };
      },
      rejected: (state, { meta, payload }) => {
        if (state.draft.requestId === meta.requestId) state.draft = { ...requestState(null), error: payload ?? "" };
      },
    });
    builder.addCase(createCepheidDraft.fulfilled, (state, { payload }) => {
      state.draft = { ...requestState(payload), ready: true };
    });
    builder.addCase(publishCepheid.fulfilled, (state) => {
      state.draft = requestState(null);
    });
    builder.addMatcher(
      isAnyOf(createCepheidDraft.pending, publishCepheid.pending, deleteCepheid.pending, likeCepheid.pending),
      (state, action) => { state.mutation = { ...requestState(null), requestId: action.meta.requestId }; },
    );
    builder.addMatcher(
      isAnyOf(createCepheidDraft.settled, publishCepheid.settled, deleteCepheid.settled, likeCepheid.settled),
      (state, action) => {
        if (state.mutation.requestId === action.meta.requestId) {
          state.mutation = { ...requestState(null), error: "error" in action ? String(action.payload ?? "") : "" };
        }
      },
    );
  },
});

export const cepheidsReducer = cepheids.reducer;
