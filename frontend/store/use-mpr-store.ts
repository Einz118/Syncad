"use client";

import { create } from "zustand";
import type { Annotation } from "@/lib/types";

type MprState = {
  annotations: Annotation[];
  selectedId: string | null;
  unchangedOpacity: number;
  addAnnotation: (position: [number, number, number]) => void;
  updateAnnotation: (id: string, body: string) => void;
  selectAnnotation: (id: string | null) => void;
  setUnchangedOpacity: (value: number) => void;
};

export const useMprStore = create<MprState>((set) => ({
  annotations: [],
  selectedId: null,
  unchangedOpacity: 0.4,
  addAnnotation: (position) =>
    set((state) => ({
      annotations: [
        ...state.annotations,
        {
          id: crypto.randomUUID(),
          index: state.annotations.length + 1,
          position,
          body: "",
        },
      ],
    })),
  updateAnnotation: (id, body) =>
    set((state) => ({
      annotations: state.annotations.map((annotation) =>
        annotation.id === id ? { ...annotation, body } : annotation,
      ),
    })),
  selectAnnotation: (id) => set({ selectedId: id }),
  setUnchangedOpacity: (value) => set({ unchangedOpacity: value }),
}));
