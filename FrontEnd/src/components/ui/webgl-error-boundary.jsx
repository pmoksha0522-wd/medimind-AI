import * as React from "react";
import { cn } from "@/lib/utils";

export class WebGLErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.props.onError?.(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <WebGLFallback />;
    }
    return this.props.children;
  }
}

export function WebGLFallback({
  className,
  message = "Interactive WebGL background is unavailable on this browser.",
}) {
  return (
    <div
      className={cn("aurora-fallback-status", className)}
      role="status"
      aria-live="polite"
    >
      <p>{message}</p>
    </div>
  );
}
