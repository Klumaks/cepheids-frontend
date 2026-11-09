import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { cepheidAuthReducer } from "./cepheidAuth";
import { cepheidsReducer } from "./cepheids";

export const store = configureStore({
  reducer: { cepheidAuth: cepheidAuthReducer, cepheids: cepheidsReducer },
});
export type RootState = ReturnType<typeof store.getState>;
export const useCepheidDispatch = useDispatch.withTypes<typeof store.dispatch>();
export const useCepheidSelector = useSelector.withTypes<RootState>();
