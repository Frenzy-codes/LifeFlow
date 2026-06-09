import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children?: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error in ErrorBoundary:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 border border-red-200 bg-red-50 rounded-lg text-center space-y-4 my-4">
          <div className="flex justify-center">
            <AlertTriangle className="h-10 w-10 text-red-500" />
          </div>
          <h3 className="font-semibold text-lg text-red-800">
            {this.props.fallbackTitle || "Something went wrong"}
          </h3>
          <p className="text-sm text-red-600 max-w-md mx-auto">
            {this.state.error?.message || "An error occurred in this component."}
          </p>
          <Button 
            variant="outline" 
            className="border-red-200 text-red-800 hover:bg-red-100"
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Try again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
