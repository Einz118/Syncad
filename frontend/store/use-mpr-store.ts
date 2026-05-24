"use client";

import { create } from "zustand";
import type { Annotation } from "@/lib/types";

type MprState = {
  annotations: Annotation[];
  selectedId: string | null;
  unchangedOpacity: number;
  showAdded: boolean;
  showRemoved: boolean;
  showUnchanged: boolean;
  addAnnotation: (position: [number, number, number]) => void;
  setAnnotations: (annotations: Annotation[]) => void;
  updateAnnotation: (id: string, body: string) => void;
  selectAnnotation: (id: string | null) => void;
  setUnchangedOpacity: (value: number) => void;
  toggleLayer: (layer: "added" | "removed" | "unchanged") => void;
};

export const useMprStore = create<MprState>((set) => ({
  annotations: [],
  selectedId: null,
  unchangedOpacity: 0.4,
  showAdded: true,
  showRemoved: true,
  showUnchanged: true,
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
  setAnnotations: (annotations) => set({ annotations }),
  updateAnnotation: (id, body) =>
    set((state) => ({
      annotations: state.annotations.map((annotation) =>
        annotation.id === id ? { ...annotation, body } : annotation,
      ),
    })),
  selectAnnotation: (id) => set({ selectedId: id }),
  setUnchangedOpacity: (value) => set({ unchangedOpacity: value }),
  toggleLayer: (layer) =>
    set((state) => ({
      showAdded: layer === "added" ? !state.showAdded : state.showAdded,
      showRemoved: layer === "removed" ? !state.showRemoved : state.showRemoved,
      showUnchanged: layer === "unchanged" ? !state.showUnchanged : state.showUnchanged,
    })),
}));
