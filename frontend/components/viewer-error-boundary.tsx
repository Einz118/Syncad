"use client";

import React from "react";

export class ViewerErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid h-full place-items-center bg-zinc-950 text-center">
          <div>
            <p className="font-semibold text-rose-300">Model too heavy</p>
            <p className="mt-2 text-sm text-zinc-500">The WebGL viewer could not load this model safely.</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
